import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Medal,
  Swords,
  Target,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { QuizPublic, QuizResponse, SubmitQuizResponse } from '../../types/quiz';
import { AchievementUnlockSummary } from '../../types/achievement';
import { ProgressBar } from '../../components/common/ProgressBar';
import { Loader } from '../../components/common/Loader';
import { ErrorCard, ErrorBanner } from '../../components/common/ErrorCard';

const WIZARD_NAME = 'Packet Wizard';
const USER_MAX_HP = 100;
/** Wizard max HP scales with the quiz length: one question is worth this much HP. */
const HP_PER_QUESTION = 110;
/** Random damage dealt to the wizard on a correct answer. */
const DAMAGE_RANGE: [number, number] = [90, 140];
/** Random damage the wizard deals back on a wrong answer. */
const COUNTER_RANGE: [number, number] = [18, 32];

function randInt([min, max]: [number, number]): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

interface LogEntry {
  id: number;
  kind: 'strike' | 'taken' | 'info';
  text: string;
}

interface DamagePopup {
  id: number;
  on: 'wizard' | 'user';
  amount: number;
}

interface BattleFx {
  id: number;
  /** Which sprite lunges forward for the attack. */
  lunge: 'right' | 'left';
  /** Which sprite takes the hit (shake + flash). */
  hit: 'wizard' | 'user';
}

function hpBarColor(percent: number): string {
  if (percent > 50) {
    return 'bg-emerald-500';
  }
  if (percent > 25) {
    return 'bg-amber-500';
  }
  return 'bg-red-500';
}

export default function QuizTake() {
  const { quizId } = useParams<{ quizId: string }>();
  const { user, refreshUser } = useAuth();

  const [quiz, setQuiz] = useState<QuizPublic | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [resolving, setResolving] = useState(false);

  const [wizardHp, setWizardHp] = useState(0);
  const [userHp, setUserHp] = useState(USER_MAX_HP);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [popup, setPopup] = useState<DamagePopup | null>(null);
  const [fx, setFx] = useState<BattleFx | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<SubmitQuizResponse | null>(null);

  const logIdRef = useRef(1);

  const resetBattle = useCallback((questionCount: number) => {
    setWizardHp(questionCount * HP_PER_QUESTION);
    setUserHp(USER_MAX_HP);
    setCurrent(0);
    setSelected(null);
    setResolving(false);
    setPopup(null);
    setFx(null);
    setLog([
      {
        id: logIdRef.current++,
        kind: 'info',
        text: `The ${WIZARD_NAME} appears! Answer correctly to attack its HP.`,
      },
    ]);
  }, []);

  const load = useCallback(async () => {
    if (!quizId) {
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const response = await apiRequest<QuizResponse>(`/quizzes/${quizId}`);
      setQuiz(response.quiz);
      setAnswers(new Array(response.quiz.questions.length).fill(-1));
      resetBattle(response.quiz.questions.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load this quiz.');
    } finally {
      setLoading(false);
    }
  }, [quizId, resetBattle]);

  useEffect(() => {
    void load();
  }, [load]);

  const addLog = (kind: LogEntry['kind'], text: string) => {
    setLog((prev) => [...prev.slice(-30), { id: logIdRef.current++, kind, text }]);
  };

  const submitQuiz = useCallback(
    async (finalAnswers: number[]) => {
      if (!quiz) {
        return;
      }
      setSubmitting(true);
      setError('');
      try {
        const response = await apiRequest<SubmitQuizResponse>(`/quizzes/${quiz.id}/submit`, {
          method: 'POST',
          body: { answers: finalAnswers },
        });
        setResult(response);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        refreshUser().catch(() => undefined);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to submit the quiz.');
      } finally {
        setSubmitting(false);
      }
    },
    [quiz, refreshUser]
  );

  const resolveAttack = async () => {
    if (!quiz || selected === null || resolving || submitting) {
      return;
    }
    const questionIndex = current;
    setResolving(true);
    setError('');

    try {
      // The server only reveals whether this single answer was correct.
      const { correct } = await apiRequest<{ correct: boolean }>(`/quizzes/${quiz.id}/check`, {
        method: 'POST',
        body: { questionIndex, answer: selected },
      });

      const newAnswers = [...answers];
      newAnswers[questionIndex] = selected;
      setAnswers(newAnswers);

      const fxId = logIdRef.current++;
      if (correct) {
        const damage = randInt(DAMAGE_RANGE);
        setWizardHp((hp) => Math.max(0, hp - damage));
        addLog('strike', `Critical hit! You strike the ${WIZARD_NAME} for ${damage} damage.`);
        setPopup({ id: fxId, on: 'wizard', amount: damage });
        setFx({ id: fxId, lunge: 'right', hit: 'wizard' });
      } else {
        const damage = randInt(COUNTER_RANGE);
        setUserHp((hp) => Math.max(0, hp - damage));
        addLog('taken', `Wrong answer! The ${WIZARD_NAME} hits you for ${damage} damage.`);
        setPopup({ id: fxId, on: 'user', amount: damage });
        setFx({ id: fxId, lunge: 'left', hit: 'user' });
      }
      window.setTimeout(() => setFx((current) => (current && current.id === fxId ? null : current)), 850);

      const isLast = questionIndex + 1 >= quiz.questions.length;
      window.setTimeout(() => {
        setResolving(false);
        setSelected(null);
        if (!isLast) {
          setCurrent(questionIndex + 1);
        } else {
          void submitQuiz(newAnswers);
        }
      }, 1150);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to check the answer.');
      setResolving(false);
    }
  };

  const retryQuiz = () => {
    if (!quiz) {
      return;
    }
    setAnswers(new Array(quiz.questions.length).fill(-1));
    setResult(null);
    setError('');
    resetBattle(quiz.questions.length);
  };

  if (loading) {
    return <Loader text="Preparing the battle..." />;
  }

  if (error && !quiz) {
    return <ErrorCard message={error} onRetry={load} />;
  }

  if (!quiz) {
    return <ErrorCard message="Quiz not found." />;
  }

  const wizardMaxHp = quiz.questions.length * HP_PER_QUESTION;
  const wizardPercent = wizardMaxHp > 0 ? (wizardHp / wizardMaxHp) * 100 : 0;
  const userPercent = (userHp / USER_MAX_HP) * 100;

  /* ------------------------------ Result view ------------------------------ */
  if (result) {
    const wizardDefeated = wizardHp <= 0;
    const playerDefeated = userHp <= 0;

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          to="/quizzes"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition-colors hover:text-cyan-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to quizzes
        </Link>

        {/* Battle outcome banner */}
        {wizardDefeated ? (
          <div className="card flex items-center gap-4 border-emerald-500/40">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10">
              <Trophy className="h-6 w-6 text-emerald-400" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-white">Victory!</h2>
              <p className="text-sm text-emerald-300">
                You defeated the {WIZARD_NAME} with {result.attempt.percentage}% accuracy.
              </p>
            </div>
          </div>
        ) : playerDefeated ? (
          <div className="card flex items-center gap-4 border-red-500/40">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-500/10">
              <XCircle className="h-6 w-6 text-red-400" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-white">Defeated...</h2>
              <p className="text-sm text-red-300">
                The {WIZARD_NAME} was too strong this time. Study the review below and take revenge!
              </p>
            </div>
          </div>
        ) : (
          <div className="card flex items-center gap-4 border-cyan-500/40">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-500/10">
              <Swords className="h-6 w-6 text-cyan-400" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-white">The wizard retreats!</h2>
              <p className="text-sm text-cyan-300">
                A stalemate at {result.attempt.percentage}% — finish the {WIZARD_NAME} off next time.
              </p>
            </div>
          </div>
        )}

        <div
          className={`card text-center ${
            result.attempt.passed ? 'border-emerald-500/40' : 'border-red-500/40'
          }`}
        >
          <span
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
              result.attempt.passed ? 'bg-emerald-500/10' : 'bg-red-500/10'
            }`}
          >
            {result.attempt.passed ? (
              <Trophy className="h-8 w-8 text-emerald-400" />
            ) : (
              <Target className="h-8 w-8 text-red-400" />
            )}
          </span>
          <h1 className="mt-4 text-2xl font-bold text-white">
            {result.attempt.passed ? 'Quiz passed!' : 'Quiz submitted'}
          </h1>
          <p className="mt-2 text-4xl font-bold text-cyan-400">{result.attempt.percentage}%</p>
          <p className="mt-1 text-sm text-slate-400">
            {result.attempt.score} of {result.attempt.total} correct · passing score:{' '}
            {quiz.passingScore}%
          </p>
          {result.xpEarned > 0 ? (
            <p className="mt-3 text-sm font-semibold text-amber-400">
              You earned +{result.xpEarned} XP (total {result.totalXP.toLocaleString()} XP · Level{' '}
              {result.level})
            </p>
          ) : (
            <p className="mt-3 text-sm text-slate-500">
              XP is only awarded on your first attempt at a quiz.
            </p>
          )}

          {result.achievementsUnlocked.length > 0 && (
            <div className="mt-4 space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-left">
              {result.achievementsUnlocked.map((achievement: AchievementUnlockSummary) => (
                <div key={achievement.id} className="flex items-center gap-3">
                  <Medal className="h-5 w-5 shrink-0 text-amber-400" />
                  <p className="text-sm text-amber-300">
                    Achievement unlocked:{' '}
                    <span className="font-semibold">{achievement.title}</span>{' '}
                    <span className="text-amber-400/80">(+{achievement.xpReward} XP)</span>
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" onClick={retryQuiz} className="btn-secondary">
              <Swords className="h-4 w-4" />
              Battle again
            </button>
            <Link to="/quizzes" className="btn-primary">
              Back to quizzes
            </Link>
          </div>
        </div>

        {/* Review */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-white">Review answers</h2>
          {quiz.questions.map((question, questionIndex) => {
            const userAnswer = answers[questionIndex];
            const correct = result.correctAnswers[questionIndex];
            return (
              <div key={questionIndex} className="card">
                <p className="font-medium text-white">
                  {questionIndex + 1}. {question.question}
                </p>
                <ul className="mt-3 space-y-2">
                  {question.options.map((option, optionIndex) => {
                    const isCorrect = optionIndex === correct;
                    const isUserChoice = optionIndex === userAnswer;
                    let style = 'border-slate-800 bg-slate-950/50 text-slate-300';
                    if (isCorrect) {
                      style = 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300';
                    } else if (isUserChoice) {
                      style = 'border-red-500/40 bg-red-500/10 text-red-300';
                    }
                    return (
                      <li
                        key={optionIndex}
                        className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm ${style}`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                        ) : isUserChoice ? (
                          <XCircle className="h-4 w-4 shrink-0" />
                        ) : null}
                        {option}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* --------------------------- 2D battle view ---------------------------- */
  const question = quiz.questions[current];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to="/quizzes"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition-colors hover:text-cyan-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Retreat to quizzes
      </Link>

      <div className="card">
        <h1 className="text-2xl font-bold tracking-tight text-white">{quiz.title}</h1>
        {quiz.topicTitle && <p className="mt-0.5 text-sm text-cyan-400">{quiz.topicTitle}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="badge bg-slate-800 text-slate-300">
            <Target className="h-3.5 w-3.5" />
            {quiz.questions.length} questions
          </span>
          <span className="badge bg-amber-500/10 text-amber-400">
            <Zap className="h-3.5 w-3.5" />
            up to +{quiz.xpReward} XP
          </span>
          <span className="badge bg-purple-500/10 text-purple-300">
            Pass at {quiz.passingScore}%
          </span>
        </div>
      </div>

      {/* 2D battle scene */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/20 bg-gradient-to-b from-slate-950 via-purple-950/40 to-slate-950 px-4 pb-5 pt-6 sm:px-8">
        {/* arena floor glow */}
        <div className="pointer-events-none absolute inset-x-10 bottom-4 h-6 rounded-[100%] bg-cyan-500/10 blur-md" />
        <div className="pointer-events-none absolute right-6 top-6 h-2 w-2 rounded-full bg-cyan-400/40" />
        <div className="pointer-events-none absolute right-16 top-12 h-1.5 w-1.5 rounded-full bg-purple-400/40" />
        <div className="pointer-events-none absolute left-8 top-10 h-1.5 w-1.5 rounded-full bg-purple-400/30" />

        <div className="relative flex items-end justify-between gap-2 sm:gap-6">
          {/* Learner fighter */}
          <div className="flex w-36 flex-col items-center sm:w-48">
            <div className="relative flex h-32 items-end justify-center sm:h-40">
              {popup?.on === 'user' && (
                <span
                  key={popup.id}
                  className="damage-float absolute top-0 z-10 text-lg font-bold text-red-400"
                >
                  -{popup.amount}
                </span>
              )}
              <div className="battle-idle h-full w-full">
                <img
                  src="/battle/warrior.png"
                  alt="Warrior"
                  className={`h-full w-full object-contain object-bottom ${
                    fx?.lunge === 'right' ? 'battle-lunge-right' : ''
                  } ${fx?.hit === 'user' ? 'battle-hit' : ''}`}
                />
              </div>
            </div>
            <p className="mt-1 w-full truncate text-center text-sm font-semibold text-white">
              {user?.username ?? 'You'}
            </p>
            <div className="mt-1 w-full">
              <ProgressBar
                value={userPercent}
                barClassName={hpBarColor(userPercent)}
                heightClass="h-2.5"
              />
              <p className="mt-1 text-center text-[11px] text-slate-500">
                {userHp} / {USER_MAX_HP} HP
              </p>
            </div>
          </div>

          {/* VS */}
          <div className="flex flex-col items-center pb-10 sm:pb-14">
            <Swords className="h-5 w-5 text-slate-600 sm:h-6 sm:w-6" />
            <span className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-600">
              VS
            </span>
          </div>

          {/* Wizard fighter */}
          <div className="flex w-36 flex-col items-center sm:w-48">
            <div className="relative flex h-32 items-end justify-center sm:h-40">
              {popup?.on === 'wizard' && (
                <span
                  key={popup.id}
                  className="damage-float absolute top-0 z-10 text-lg font-bold text-red-400"
                >
                  -{popup.amount}
                </span>
              )}
              <div className="battle-idle h-full w-full">
                <img
                  src="/battle/wizard.png"
                  alt={WIZARD_NAME}
                  className={`h-full w-full object-contain object-bottom ${
                    fx?.lunge === 'left' ? 'battle-lunge-left' : ''
                  } ${fx?.hit === 'wizard' ? 'battle-hit' : ''}`}
                />
              </div>
            </div>
            <p className="mt-1 w-full truncate text-center text-sm font-semibold text-purple-300">
              {WIZARD_NAME}
            </p>
            <div className="mt-1 w-full">
              <ProgressBar
                value={wizardPercent}
                barClassName={hpBarColor(wizardPercent)}
                heightClass="h-2.5"
              />
              <p className="mt-1 text-center text-[11px] text-slate-500">
                {wizardHp} / {wizardMaxHp} HP
              </p>
            </div>
          </div>
        </div>

        {/* Battle log */}
        <div className="mt-4 max-h-24 space-y-1 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs">
          {log.map((entry) => (
            <p
              key={entry.id}
              className={
                entry.kind === 'strike'
                  ? 'text-emerald-300'
                  : entry.kind === 'taken'
                    ? 'text-red-300'
                    : 'text-slate-400'
              }
            >
              {entry.text}
            </p>
          ))}
          {submitting && <p className="text-cyan-300">Resolving the battle...</p>}
        </div>
      </div>

      {/* Current question */}
      <div className="card">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-cyan-400">
            Question {current + 1} of {quiz.questions.length}
          </p>
          <p className="text-xs text-slate-500">Answer correctly to attack!</p>
        </div>
        <p className="mt-3 font-medium text-white">{question.question}</p>
        <ul className="mt-4 space-y-2">
          {question.options.map((option, optionIndex) => {
            const isSelected = selected === optionIndex;
            return (
              <li key={optionIndex}>
                <button
                  type="button"
                  onClick={() => {
                    if (!resolving && !submitting) {
                      setSelected(optionIndex);
                    }
                  }}
                  disabled={resolving || submitting}
                  className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors disabled:cursor-not-allowed ${
                    isSelected
                      ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-200'
                      : 'border-slate-800 bg-slate-950/50 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                        : 'border-slate-600 text-slate-500'
                    }`}
                  >
                    {String.fromCharCode(65 + optionIndex)}
                  </span>
                  {option}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-4">
          <ErrorBanner message={error} />
        </div>
        <button
          type="button"
          onClick={() => void resolveAttack()}
          disabled={selected === null || resolving || submitting}
          className="btn-primary mt-4 w-full"
        >
          {submitting ? (
            <Target className="h-4 w-4 animate-pulse" />
          ) : (
            <Swords className="h-4 w-4" />
          )}
          {resolving
            ? 'Attacking...'
            : submitting
              ? 'Resolving...'
              : selected === null
                ? 'Choose an answer to attack'
                : `Attack! (Question ${current + 1}/${quiz.questions.length})`}
        </button>
      </div>
    </div>
  );
}

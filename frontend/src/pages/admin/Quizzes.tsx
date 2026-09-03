import { useCallback, useEffect, useState } from 'react';
import { ListChecks, Pencil, Plus, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../services/api';
import {
  AdminQuiz,
  AdminQuizzesResponse,
  QuizInput,
  QuizQuestionAdmin,
} from '../../types/quiz';
import { AdminTopic, AdminTopicsResponse } from '../../types/topic';
import { Modal } from '../../components/common/Modal';
import { Loader } from '../../components/common/Loader';
import { ErrorCard, ErrorBanner } from '../../components/common/ErrorCard';
import { EmptyState } from '../../components/common/EmptyState';

const EMPTY_QUESTION: QuizQuestionAdmin = {
  question: '',
  options: ['', ''],
  correctIndex: 0,
};

const EMPTY_FORM: QuizInput = {
  topic: '',
  title: '',
  description: '',
  questions: [{ ...EMPTY_QUESTION }],
  xpReward: 50,
  passingScore: 60,
  published: true,
};

export default function AdminQuizzes() {
  const [quizzes, setQuizzes] = useState<AdminQuiz[]>([]);
  const [topics, setTopics] = useState<AdminTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminQuiz | null>(null);
  const [form, setForm] = useState<QuizInput>(EMPTY_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [topicsResponse, quizzesResponse] = await Promise.all([
        apiRequest<AdminTopicsResponse>('/topics/admin/all'),
        apiRequest<AdminQuizzesResponse>('/quizzes/admin/all'),
      ]);
      setTopics(topicsResponse.topics);
      setQuizzes(quizzesResponse.quizzes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load quizzes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, questions: [{ ...EMPTY_QUESTION, options: ['', ''] }] });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (quiz: AdminQuiz) => {
    setEditing(quiz);
    setForm({
      topic: quiz.topic,
      title: quiz.title,
      description: quiz.description,
      questions: quiz.questions.map((question) => ({ ...question })),
      xpReward: quiz.xpReward,
      passingScore: quiz.passingScore,
      published: quiz.published,
    });
    setFormError('');
    setModalOpen(true);
  };

  const updateQuestion = (index: number, patch: Partial<QuizQuestionAdmin>) => {
    setForm((prev) => {
      const questions = prev.questions.map((question, i) =>
        i === index ? { ...question, ...patch } : question
      );
      return { ...prev, questions };
    });
  };

  const setQuestions = (questions: QuizQuestionAdmin[]) => {
    setForm((prev) => ({ ...prev, questions }));
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      setFormError('Quiz title is required.');
      return;
    }
    if (form.questions.length === 0) {
      setFormError('A quiz needs at least one question.');
      return;
    }
    for (let i = 0; i < form.questions.length; i += 1) {
      const question = form.questions[i];
      if (!question.question.trim()) {
        setFormError(`Question ${i + 1} needs text.`);
        return;
      }
      const filledOptions = question.options.filter((option) => option.trim());
      if (filledOptions.length < 2) {
        setFormError(`Question ${i + 1} needs at least 2 non-empty answer options.`);
        return;
      }
      if (question.correctIndex < 0 || question.correctIndex >= question.options.length) {
        setFormError(`Question ${i + 1} needs a valid correct answer.`);
        return;
      }
    }
    setSaving(true);
    setFormError('');
    try {
      const payload: QuizInput = {
        ...form,
        questions: form.questions.map((question) => ({
          ...question,
          options: question.options.filter((option) => option.trim()),
        })),
      };
      if (editing) {
        await apiRequest<{ quiz: AdminQuiz }>(`/quizzes/${editing.id}`, {
          method: 'PUT',
          body: payload,
        });
      } else {
        await apiRequest<{ quiz: AdminQuiz }>('/quizzes', { method: 'POST', body: payload });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save the quiz.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (quiz: AdminQuiz) => {
    try {
      await apiRequest(`/quizzes/${quiz.id}/status`, {
        method: 'PUT',
        body: { published: !quiz.published },
      });
      setQuizzes((prev) =>
        prev.map((item) => (item.id === quiz.id ? { ...item, published: !item.published } : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update the quiz.');
    }
  };

  const handleDelete = async (quiz: AdminQuiz) => {
    const confirmed = window.confirm(
      `Delete quiz "${quiz.title}"? All learner attempts for this quiz will also be deleted.`
    );
    if (!confirmed) {
      return;
    }
    try {
      await apiRequest(`/quizzes/${quiz.id}`, { method: 'DELETE' });
      setQuizzes((prev) => prev.filter((item) => item.id !== quiz.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete the quiz.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">Quizzes</h1>
          <p className="mt-1 text-sm text-slate-400">Build practice quizzes for learners.</p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          New quiz
        </button>
      </div>

      {error && <ErrorCard message={error} onRetry={load} />}

      {loading ? (
        <Loader text="Loading quizzes..." />
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No quizzes"
          message="Create a quiz so learners can test their knowledge."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              New quiz
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-4 font-medium">Quiz</th>
                  <th className="px-4 py-4 font-medium">Questions</th>
                  <th className="px-4 py-4 font-medium">XP</th>
                  <th className="px-4 py-4 font-medium">Pass</th>
                  <th className="px-4 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {quizzes.map((quiz) => (
                  <tr key={quiz.id} className="transition-colors hover:bg-slate-800/30">
                    <td className="max-w-[280px] px-6 py-4">
                      <p className="truncate font-semibold text-white">{quiz.title}</p>
                      <p className="truncate text-xs text-slate-500">
                        {quiz.topicTitle || 'No topic'}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-slate-300">{quiz.questionCount}</td>
                    <td className="px-4 py-4 text-amber-400">+{quiz.xpReward}</td>
                    <td className="px-4 py-4 text-slate-300">{quiz.passingScore}%</td>
                    <td className="px-4 py-4">
                      <span
                        className={`badge ${
                          quiz.published
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-slate-700/50 text-slate-400'
                        }`}
                      >
                        {quiz.published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(quiz)}
                          className="rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-xs font-semibold text-slate-300 transition-colors hover:text-white"
                        >
                          {quiz.published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(quiz)}
                          className="rounded-lg border border-slate-700 bg-slate-800/60 p-2 text-slate-300 transition-colors hover:text-cyan-400"
                          title="Edit quiz"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(quiz)}
                          className="btn-danger p-2"
                          title="Delete quiz"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Edit quiz' : 'Create quiz'}
        onClose={() => setModalOpen(false)}
        wide
      >
        <div className="space-y-4">
          <ErrorBanner message={formError} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="quiz-title" className="label">
                Title
              </label>
              <input
                id="quiz-title"
                className="input"
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="e.g. Subnetting Practice"
              />
            </div>
            <div>
              <label htmlFor="quiz-topic" className="label">
                Topic (optional)
              </label>
              <select
                id="quiz-topic"
                className="input"
                value={form.topic}
                onChange={(event) => setForm({ ...form, topic: event.target.value })}
              >
                <option value="">No topic</option>
                {topics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="quiz-description" className="label">
              Description
            </label>
            <input
              id="quiz-description"
              className="input"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="What does this quiz cover?"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="quiz-xp" className="label">
                Max XP reward
              </label>
              <input
                id="quiz-xp"
                type="number"
                min={0}
                className="input"
                value={form.xpReward}
                onChange={(event) => setForm({ ...form, xpReward: Number(event.target.value) })}
              />
            </div>
            <div>
              <label htmlFor="quiz-passing" className="label">
                Passing score (%)
              </label>
              <input
                id="quiz-passing"
                type="number"
                min={0}
                max={100}
                className="input"
                value={form.passingScore}
                onChange={(event) => setForm({ ...form, passingScore: Number(event.target.value) })}
              />
            </div>
          </div>
          <label className="flex items-center gap-3 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(event) => setForm({ ...form, published: event.target.checked })}
              className="h-4 w-4 rounded border-slate-700 bg-slate-950 accent-cyan-500"
            />
            Published (visible to learners)
          </label>

          {/* Questions editor */}
          <div className="space-y-4 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-white">Questions</h3>
              <button
                type="button"
                onClick={() =>
                  setQuestions([
                    ...form.questions,
                    { ...EMPTY_QUESTION, options: ['', ''] },
                  ])
                }
                className="btn-secondary px-3 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add question
              </button>
            </div>

            {form.questions.map((question, questionIndex) => (
              <div
                key={questionIndex}
                className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Question {questionIndex + 1}
                  </span>
                  {form.questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuestions(form.questions.filter((_, i) => i !== questionIndex))
                      }
                      className="rounded-lg p-1 text-slate-500 transition-colors hover:bg-slate-800 hover:text-red-400"
                      title="Remove question"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <input
                  className="input mt-3"
                  value={question.question}
                  onChange={(event) => updateQuestion(questionIndex, { question: event.target.value })}
                  placeholder="What is the question?"
                />

                <div className="mt-3 space-y-2">
                  {question.options.map((option, optionIndex) => (
                    <div key={optionIndex} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${questionIndex}`}
                        checked={question.correctIndex === optionIndex}
                        onChange={() => updateQuestion(questionIndex, { correctIndex: optionIndex })}
                        className="h-4 w-4 shrink-0 accent-cyan-500"
                        title="Mark as correct answer"
                      />
                      <input
                        className="input py-2"
                        value={option}
                        onChange={(event) =>
                          updateQuestion(questionIndex, {
                            options: question.options.map((opt, i) =>
                              i === optionIndex ? event.target.value : opt
                            ),
                          })
                        }
                        placeholder={`Option ${String.fromCharCode(65 + optionIndex)}`}
                      />
                      {question.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateQuestion(questionIndex, {
                              options: question.options.filter((_, i) => i !== optionIndex),
                              correctIndex:
                                question.correctIndex >= optionIndex
                                  ? Math.max(0, question.correctIndex - 1)
                                  : question.correctIndex,
                            })
                          }
                          className="shrink-0 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-800 hover:text-red-400"
                          title="Remove option"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    updateQuestion(questionIndex, {
                      options: [...question.options, ''],
                    })
                  }
                  className="mt-3 text-xs font-medium text-cyan-400 hover:text-cyan-300"
                >
                  + Add answer option
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
              disabled={saving}
            >
              Cancel
            </button>
            <button type="button" onClick={handleSave} disabled={saving} className="btn-primary">
              {editing ? 'Save changes' : 'Create quiz'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

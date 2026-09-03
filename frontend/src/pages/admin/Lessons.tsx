import { useCallback, useEffect, useState } from 'react';
import { FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../services/api';
import {
  AdminLesson,
  AdminLessonsResponse,
  LessonInput,
} from '../../types/lesson';
import { AdminTopic, AdminTopicsResponse } from '../../types/topic';
import { Modal } from '../../components/common/Modal';
import { Loader } from '../../components/common/Loader';
import { ErrorCard, ErrorBanner } from '../../components/common/ErrorCard';
import { EmptyState } from '../../components/common/EmptyState';

const EMPTY_FORM: LessonInput = {
  topic: '',
  title: '',
  description: '',
  content: '',
  estimatedMinutes: 10,
  xpReward: 50,
  published: true,
};

export default function AdminLessons() {
  const [lessons, setLessons] = useState<AdminLesson[]>([]);
  const [topics, setTopics] = useState<AdminTopic[]>([]);
  const [topicFilter, setTopicFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminLesson | null>(null);
  const [form, setForm] = useState<LessonInput>(EMPTY_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [topicsResponse, lessonsResponse] = await Promise.all([
        apiRequest<AdminTopicsResponse>('/topics/admin/all'),
        apiRequest<AdminLessonsResponse>('/lessons/admin/all'),
      ]);
      setTopics(topicsResponse.topics);
      setLessons(lessonsResponse.lessons);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load lessons.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, topic: topicFilter || topics[0]?.id || '' });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (lesson: AdminLesson) => {
    setEditing(lesson);
    setForm({
      topic: lesson.topic,
      title: lesson.title,
      description: lesson.description,
      content: '',
      estimatedMinutes: lesson.estimatedMinutes,
      xpReward: lesson.xpReward,
      published: lesson.published,
    });
    setFormError('');
    // Fetch full lesson content for editing.
    void apiRequest<{ lesson: { content: string } }>(`/lessons/${lesson.id}`)
      .then((response) => {
        setForm((prev) => ({ ...prev, content: response.lesson.content }));
      })
      .catch(() => setFormError('Could not load the lesson content for editing.'));
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.topic) {
      setFormError('Please choose a topic.');
      return;
    }
    if (!form.title.trim()) {
      setFormError('Lesson title is required.');
      return;
    }
    if (!form.content.trim()) {
      setFormError('Lesson content is required.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        ...form,
        ...(editing ? { content: form.content } : {}),
      };
      if (editing) {
        await apiRequest<{ lesson: AdminLesson }>(`/lessons/${editing.id}`, {
          method: 'PUT',
          body: payload,
        });
      } else {
        await apiRequest<{ lesson: AdminLesson }>('/lessons', { method: 'POST', body: payload });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save the lesson.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (lesson: AdminLesson) => {
    try {
      await apiRequest(`/lessons/${lesson.id}/status`, {
        method: 'PUT',
        body: { published: !lesson.published },
      });
      setLessons((prev) =>
        prev.map((item) =>
          item.id === lesson.id ? { ...item, published: !item.published } : item
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update the lesson.');
    }
  };

  const handleDelete = async (lesson: AdminLesson) => {
    const confirmed = window.confirm(
      `Delete lesson "${lesson.title}"? Learner progress for this lesson will also be deleted.`
    );
    if (!confirmed) {
      return;
    }
    try {
      await apiRequest(`/lessons/${lesson.id}`, { method: 'DELETE' });
      setLessons((prev) => prev.filter((item) => item.id !== lesson.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete the lesson.');
    }
  };

  const filteredLessons = topicFilter
    ? lessons.filter((lesson) => lesson.topic === topicFilter)
    : lessons;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">Lessons</h1>
          <p className="mt-1 text-sm text-slate-400">Create and manage lessons for every topic.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <select
            value={topicFilter}
            onChange={(event) => setTopicFilter(event.target.value)}
            className="input sm:w-56"
            aria-label="Filter by topic"
          >
            <option value="">All topics</option>
            {topics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={openCreate}
            disabled={topics.length === 0}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            New lesson
          </button>
        </div>
      </div>

      {error && <ErrorCard message={error} onRetry={load} />}

      {loading ? (
        <Loader text="Loading lessons..." />
      ) : topics.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Create a topic first"
          message="Lessons belong to topics. Create a topic before adding lessons."
        />
      ) : filteredLessons.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No lessons"
          message="Add your first lesson to this topic."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              New lesson
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-4 font-medium">Lesson</th>
                  <th className="px-4 py-4 font-medium">Topic</th>
                  <th className="px-4 py-4 font-medium">Order</th>
                  <th className="px-4 py-4 font-medium">Minutes</th>
                  <th className="px-4 py-4 font-medium">XP</th>
                  <th className="px-4 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredLessons.map((lesson) => (
                  <tr key={lesson.id} className="transition-colors hover:bg-slate-800/30">
                    <td className="max-w-[260px] px-6 py-4">
                      <p className="truncate font-semibold text-white">{lesson.title}</p>
                      <p className="truncate text-xs text-slate-500">{lesson.slug}</p>
                    </td>
                    <td className="px-4 py-4 text-slate-300">{lesson.topicTitle}</td>
                    <td className="px-4 py-4 text-slate-300">{lesson.order}</td>
                    <td className="px-4 py-4 text-slate-300">{lesson.estimatedMinutes}</td>
                    <td className="px-4 py-4 text-amber-400">+{lesson.xpReward}</td>
                    <td className="px-4 py-4">
                      <span
                        className={`badge ${
                          lesson.published
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-slate-700/50 text-slate-400'
                        }`}
                      >
                        {lesson.published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(lesson)}
                          className="rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-xs font-semibold text-slate-300 transition-colors hover:text-white"
                        >
                          {lesson.published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(lesson)}
                          className="rounded-lg border border-slate-700 bg-slate-800/60 p-2 text-slate-300 transition-colors hover:text-cyan-400"
                          title="Edit lesson"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(lesson)}
                          className="btn-danger p-2"
                          title="Delete lesson"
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
        title={editing ? 'Edit lesson' : 'Create lesson'}
        onClose={() => setModalOpen(false)}
        wide
      >
        <div className="space-y-4">
          <ErrorBanner message={formError} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lesson-topic" className="label">
                Topic
              </label>
              <select
                id="lesson-topic"
                className="input"
                value={form.topic}
                onChange={(event) => setForm({ ...form, topic: event.target.value })}
              >
                <option value="">Choose a topic...</option>
                {topics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="lesson-title" className="label">
                Title
              </label>
              <input
                id="lesson-title"
                className="input"
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="e.g. The TCP Handshake"
              />
            </div>
          </div>
          <div>
            <label htmlFor="lesson-description" className="label">
              Description
            </label>
            <input
              id="lesson-description"
              className="input"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="One-line summary shown in lesson lists"
            />
          </div>
          <div>
            <label htmlFor="lesson-content" className="label">
              Content (blank line = new paragraph, "## Heading" for section titles)
            </label>
            <textarea
              id="lesson-content"
              className="input min-h-[220px] resize-y font-mono text-xs"
              value={form.content}
              onChange={(event) => setForm({ ...form, content: event.target.value })}
              placeholder={'Paragraph one.\n\n## A section heading\n\nParagraph two.'}
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label htmlFor="lesson-minutes" className="label">
                Minutes
              </label>
              <input
                id="lesson-minutes"
                type="number"
                min={1}
                className="input"
                value={form.estimatedMinutes}
                onChange={(event) =>
                  setForm({ ...form, estimatedMinutes: Number(event.target.value) })
                }
              />
            </div>
            <div>
              <label htmlFor="lesson-xp" className="label">
                XP reward
              </label>
              <input
                id="lesson-xp"
                type="number"
                min={0}
                className="input"
                value={form.xpReward}
                onChange={(event) => setForm({ ...form, xpReward: Number(event.target.value) })}
              />
            </div>
            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(event) => setForm({ ...form, published: event.target.checked })}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-950 accent-cyan-500"
                />
                Published
              </label>
            </div>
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
              {editing ? 'Save changes' : 'Create lesson'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

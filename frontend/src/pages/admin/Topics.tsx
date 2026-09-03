import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { AdminTopic, AdminTopicsResponse, TopicInput } from '../../types/topic';
import { MessageResponse } from '../../types/user';
import { AchievementIcon } from '../../components/common/AchievementIcon';
import { Modal } from '../../components/common/Modal';
import { Loader } from '../../components/common/Loader';
import { ErrorCard, ErrorBanner } from '../../components/common/ErrorCard';
import { EmptyState } from '../../components/common/EmptyState';

const EMPTY_FORM: TopicInput = {
  title: '',
  description: '',
  icon: 'Network',
  order: 0,
  published: true,
};

export default function AdminTopics() {
  const [topics, setTopics] = useState<AdminTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminTopic | null>(null);
  const [form, setForm] = useState<TopicInput>(EMPTY_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiRequest<AdminTopicsResponse>('/topics/admin/all');
      setTopics(response.topics);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load topics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (topic: AdminTopic) => {
    setEditing(topic);
    setForm({
      title: topic.title,
      description: topic.description,
      icon: topic.icon,
      order: topic.order,
      published: topic.published,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.description.trim()) {
      setFormError('Title and description are required.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        const response = await apiRequest<{ topic: { id: string } & AdminTopic }>(
          `/topics/${editing.id}`,
          { method: 'PUT', body: form }
        );
        setTopics((prev) =>
          prev.map((topic) =>
            topic.id === editing.id ? { ...topic, ...form, id: topic.id } : topic
          )
        );
        void response;
      } else {
        await apiRequest<{ topic: AdminTopic }>('/topics', { method: 'POST', body: form });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save the topic.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (topic: AdminTopic) => {
    try {
      await apiRequest<MessageResponse>(`/topics/${topic.id}/status`, {
        method: 'PUT',
        body: { published: !topic.published },
      });
      setTopics((prev) =>
        prev.map((item) => (item.id === topic.id ? { ...item, published: !item.published } : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update the topic.');
    }
  };

  const handleDelete = async (topic: AdminTopic) => {
    const confirmed = window.confirm(
      `Delete topic "${topic.title}"? All of its lessons, quizzes and user progress will also be deleted. This cannot be undone.`
    );
    if (!confirmed) {
      return;
    }
    try {
      await apiRequest<MessageResponse>(`/topics/${topic.id}`, { method: 'DELETE' });
      setTopics((prev) => prev.filter((item) => item.id !== topic.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete the topic.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">Topics</h1>
          <p className="mt-1 text-sm text-slate-400">Create and organize learning topics.</p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          New topic
        </button>
      </div>

      {error && <ErrorCard message={error} onRetry={load} />}

      {loading ? (
        <Loader text="Loading topics..." />
      ) : topics.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No topics"
          message="Create your first topic to start building the curriculum."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              New topic
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-4 font-medium">Topic</th>
                  <th className="px-4 py-4 font-medium">Lessons</th>
                  <th className="px-4 py-4 font-medium">Order</th>
                  <th className="px-4 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {topics.map((topic) => (
                  <tr key={topic.id} className="transition-colors hover:bg-slate-800/30">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
                          <AchievementIcon icon={topic.icon} className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">{topic.title}</p>
                          <p className="truncate text-xs text-slate-500">{topic.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-slate-300">{topic.lessonCount}</td>
                    <td className="px-4 py-4 text-slate-300">{topic.order}</td>
                    <td className="px-4 py-4">
                      <span
                        className={`badge ${
                          topic.published
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-slate-700/50 text-slate-400'
                        }`}
                      >
                        {topic.published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(topic)}
                          className="rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-xs font-semibold text-slate-300 transition-colors hover:text-white"
                        >
                          {topic.published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(topic)}
                          className="rounded-lg border border-slate-700 bg-slate-800/60 p-2 text-slate-300 transition-colors hover:text-cyan-400"
                          title="Edit topic"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(topic)}
                          className="btn-danger p-2"
                          title="Delete topic"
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
        title={editing ? 'Edit topic' : 'Create topic'}
        onClose={() => setModalOpen(false)}
      >
        <div className="space-y-4">
          <ErrorBanner message={formError} />
          <div>
            <label htmlFor="topic-title" className="label">
              Title
            </label>
            <input
              id="topic-title"
              className="input"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="e.g. Subnetting"
            />
          </div>
          <div>
            <label htmlFor="topic-description" className="label">
              Description
            </label>
            <textarea
              id="topic-description"
              className="input min-h-[90px] resize-y"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="What will learners study in this topic?"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="topic-icon" className="label">
                Icon (Lucide name)
              </label>
              <input
                id="topic-icon"
                className="input"
                value={form.icon}
                onChange={(event) => setForm({ ...form, icon: event.target.value })}
                placeholder="Network"
              />
            </div>
            <div>
              <label htmlFor="topic-order" className="label">
                Order
              </label>
              <input
                id="topic-order"
                type="number"
                className="input"
                value={form.order}
                onChange={(event) => setForm({ ...form, order: Number(event.target.value) })}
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
              {editing ? 'Save changes' : 'Create topic'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

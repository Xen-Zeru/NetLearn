import { useCallback, useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { TopicsResponse, TopicWithProgress } from '../../types/topic';
import { TopicCard } from '../../components/user/TopicCard';
import { Loader } from '../../components/common/Loader';
import { ErrorCard } from '../../components/common/ErrorCard';
import { EmptyState } from '../../components/common/EmptyState';

export default function Topics() {
  const [topics, setTopics] = useState<TopicWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiRequest<TopicsResponse>('/topics');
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">Topics</h1>
        <p className="mt-1 text-sm text-slate-400">
          Explore networking subjects and track your progress through each one.
        </p>
      </div>

      {loading ? (
        <Loader text="Loading topics..." />
      ) : error ? (
        <ErrorCard message={error} onRetry={load} />
      ) : topics.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No topics yet"
          message="Topics will appear here once an administrator publishes learning content."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {topics.map((topic) => (
            <TopicCard key={topic.id} topic={topic} />
          ))}
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader, LoadingState, ErrorState, EmptyState, asList, formatDateTime } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api, { getErrorMessage } from '../services/api.js';

export default function CommunityPage() {
  const { data, loading, error, reload } = useApiResource(() => api.get('/community/posts', { params: { limit: 30 } }), []);
  const [body, setBody] = useState('');
  const [title, setTitle] = useState('');

  const posts = asList(data, 'posts');

  const submitPost = async (event) => {
    event.preventDefault();
    try {
      await api.post('/community/posts', { title: title || undefined, body });
      setBody('');
      setTitle('');
      toast.success('Post published');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const react = async (id) => {
    try {
      await api.post(`/community/posts/${id}/react`, { reactionType: 'like' });
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title="Community" subtitle="Share ideas, ask questions and connect with campus life." />
      <form onSubmit={submitPost} className="card mb-6 space-y-3 p-5">
        <input className="input" placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea className="input" rows={3} placeholder="What is on your mind?" required value={body} onChange={(e) => setBody(e.target.value)} />
        <button type="submit" className="btn-primary">Publish post</button>
      </form>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && posts.length === 0 && <EmptyState title="No posts yet" />}

      <div className="space-y-4">
        {posts.map((post) => (
          <article key={post.id} className="card p-5">
            <div className="flex items-center justify-between text-xs text-ink-400">
              <span className="font-medium text-ink-700">{post.authorName || post.author?.fullName || 'Student'}</span>
              <span>{formatDateTime(post.createdAt || post.created_at)}</span>
            </div>
            {post.title && <h2 className="mt-2 text-base font-semibold text-ink-900">{post.title}</h2>}
            <p className="mt-2 whitespace-pre-wrap text-sm text-ink-700">{post.body}</p>
            <div className="mt-4">
              <button type="button" className="btn-secondary !py-1 text-xs" onClick={() => react(post.id)}>
                Like {post.reactionsCount || post.likesCount ? `(${post.reactionsCount || post.likesCount})` : ''}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

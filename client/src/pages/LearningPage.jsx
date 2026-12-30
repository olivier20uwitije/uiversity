import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader } from '../components/common/UI.jsx';
import api, { getErrorMessage, unwrap } from '../services/api.js';

export default function LearningPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    api.get('/learning/status').then((res) => setStatus(unwrap(res))).catch(() => {});
  }, []);

  const sendMessage = async (event) => {
    event.preventDefault();
    if (!input.trim()) return;
    const userText = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userText }]);
    setSending(true);
    try {
      const res = await api.post('/learning/chat', {
        message: userText,
        conversationId: conversationId || undefined,
      });
      const data = unwrap(res);
      if (data?.conversationId) setConversationId(data.conversationId);
      const reply = data?.message?.content || data?.reply || data?.response || data?.content || 'Response received.';
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="AI Learning Assistant"
        subtitle="Ask questions, get explanations and study smarter."
        actions={status && <span className="text-xs text-ink-500">{status.configured || status.aiConfigured ? 'AI online' : 'Fallback tutor active'}</span>}
      />
      <div className="card flex h-[60vh] flex-col p-4">
        <div className="flex-1 space-y-3 overflow-y-auto pr-1">
          {messages.length === 0 && (
            <p className="text-center text-sm text-ink-400">Start a conversation — ask about a course topic, revision plan or exam question.</p>
          )}
          {messages.map((msg, index) => (
            <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${
                  msg.role === 'user' ? 'bg-navy-500 text-white' : 'bg-ink-100 text-ink-900'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={sendMessage} className="mt-4 flex gap-2 border-t border-ink-100 pt-4">
          <input className="input" placeholder="Ask a study question..." value={input} onChange={(e) => setInput(e.target.value)} />
          <button type="submit" disabled={sending} className="btn-primary">{sending ? 'Sending...' : 'Send'}</button>
        </form>
      </div>
    </div>
  );
}

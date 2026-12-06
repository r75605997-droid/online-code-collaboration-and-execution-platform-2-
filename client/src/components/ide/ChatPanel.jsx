import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, Loader2 } from 'lucide-react';

export default function ChatPanel({ messages, onSendMessage, currentUserId }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    try {
      await onSendMessage(trimmed);
      setText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <aside className="w-72 lg:w-80 shrink-0 border-l border-white/10 bg-[#181526] text-white flex flex-col">
      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-cyan-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Room Chat
          </span>
        </div>
        <span className="text-[11px] text-slate-400">{messages.length} msgs</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 ? (
          <div className="text-center py-10 text-xs text-slate-500">
            No messages yet. Say hello to your team!
          </div>
        ) : (
          messages.map((msg) => {
            const sender = msg.sender || {};
            const isMine = String(sender._id || sender) === String(currentUserId);
            const timeLabel = msg.timestamp
              ? new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';

            return (
              <div
                key={msg._id}
                className={`flex gap-2.5 ${isMine ? 'flex-row-reverse text-right' : ''}`}
              >
                <img
                  src={sender.avatar}
                  alt={sender.fullName}
                  className="h-7 w-7 rounded-full object-cover shrink-0 mt-0.5 border border-white/15"
                />
                <div className={`max-w-[80%] space-y-1 ${isMine ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`flex items-center gap-2 text-[10px] text-slate-400 ${
                      isMine ? 'justify-end' : ''
                    }`}
                  >
                    <span className="font-bold text-slate-300">
                      {isMine ? 'You' : sender.fullName || sender.username}
                    </span>
                    <span>{timeLabel}</span>
                  </div>
                  <div
                    className={`rounded-xl px-3 py-2 text-xs leading-relaxed break-words ${
                      isMine
                        ? 'bg-violet-600 text-white rounded-tr-none'
                        : 'bg-white/10 text-slate-100 rounded-tl-none'
                    }`}
                  >
                    {msg.message}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-3 border-t border-white/10 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message team..."
          className="flex-1 rounded-xl border border-white/10 bg-[#12101B] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label="Send message"
          className="rounded-xl bg-violet-600 px-3 py-2 text-white hover:bg-violet-500 disabled:opacity-40 transition-colors"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </aside>
  );
}

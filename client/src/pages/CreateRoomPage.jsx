import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Code2, Loader2, Plus, Sparkles } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';
import { LANGUAGES } from '../utils/languages';

export default function CreateRoomPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [roomName, setRoomName] = useState('');
  const [language, setLanguage] = useState(user?.preferredLanguage || 'javascript');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (roomName.trim().length < 2) {
      setErrorMsg('Room name must be at least 2 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/rooms', {
        roomName: roomName.trim(),
        language,
      });
      const room = res.data.room;
      toast.success(`Room "${room.roomName}" created (${room.roomId})`);
      navigate(`/room/${room.roomId}`);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to create room');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5B5B73] hover:text-violet-700 mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>

        <div className="rounded-3xl border border-[#E5E1F5] bg-white p-8 shadow-xl shadow-violet-500/5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-700 mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            Host a Collaborative Session
          </div>
          <h1 className="text-2xl font-extrabold text-[#181826]">Create a New Coding Room</h1>
          <p className="mt-1.5 text-sm text-[#5B5B73]">
            Configure your workspace name and starter language. A unique Room ID will be generated
            automatically.
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div>
              <label htmlFor="roomName" className="block text-sm font-bold text-[#181826] mb-2">
                Room Name
              </label>
              <input
                id="roomName"
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="e.g., Final Year Project Demo, Algorithm Practice"
                className="w-full rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-4 py-3 text-sm text-[#181826] focus:border-violet-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#181826] mb-2">
                Default Programming Language
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LANGUAGES.map((lang) => {
                  const selected = language === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => setLanguage(lang.id)}
                      className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-all ${
                        selected
                          ? 'border-violet-600 bg-violet-50 ring-2 ring-violet-500/20'
                          : 'border-[#E5E1F5] bg-[#F8F7FC]/60 hover:border-violet-300 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-lg border px-2 py-1 font-mono text-xs font-bold ${lang.color}`}
                        >
                          {lang.badge}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-[#181826]">{lang.name}</p>
                          <p className="text-xs text-[#5B5B73]">{lang.version}</p>
                        </div>
                      </div>
                      <Code2
                        className={`h-4 w-4 ${selected ? 'text-violet-600' : 'text-slate-300'}`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl cs-gradient-bg px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-600/25 hover:opacity-95 disabled:opacity-60 transition-all"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating Room...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Create Room &amp; Open Lobby
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}

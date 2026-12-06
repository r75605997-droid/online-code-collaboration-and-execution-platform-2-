import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, KeyRound, Loader2, LogIn } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';

export default function JoinRoomPage() {
  const [searchParams] = useSearchParams();
  const [roomId, setRoomId] = useState((searchParams.get('roomId') || '').toUpperCase());
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const prefilled = searchParams.get('roomId');
    if (prefilled) setRoomId(prefilled.toUpperCase());
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const code = roomId.trim().toUpperCase();
    if (!code || code.length < 4) {
      setErrorMsg('Please enter a valid Room ID (e.g., CS-84K2M9).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/rooms/join', { roomId: code });
      const room = res.data.room;
      toast.success(`Joined room "${room.roomName}"`);
      navigate(`/room/${room.roomId}`);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Invalid Room ID or room not found.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-lg mx-auto">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5B5B73] hover:text-violet-700 mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>

        <div className="rounded-3xl border border-[#E5E1F5] bg-white p-8 shadow-xl shadow-violet-500/5">
          <div className="h-12 w-12 rounded-2xl bg-cyan-100 text-cyan-700 flex items-center justify-center mb-4">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#181826]">Join Existing Room</h1>
          <p className="mt-1.5 text-sm text-[#5B5B73]">
            Enter the unique Room ID shared by your teammate to verify access and enter the room
            lobby.
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="roomId" className="block text-sm font-bold text-[#181826] mb-2">
                Room ID
              </label>
              <input
                id="roomId"
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                placeholder="CS-XXXXXX"
                className="w-full rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-4 py-3.5 font-mono text-base font-bold uppercase tracking-widest text-[#181826] focus:border-cyan-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl cs-gradient-bg px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-600/25 hover:opacity-95 disabled:opacity-60 transition-all"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Validating &amp; Joining...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Verify &amp; Join Room
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}

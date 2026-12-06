import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Crown,
  LogOut,
  Play,
  Settings,
  Share2,
  UserMinus,
  Users,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';
import { createSocketConnection } from '../services/socket';
import { LANGUAGES, getLanguageMeta } from '../utils/languages';

export default function RoomLobbyPage() {
  const { roomId } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [room, setRoom] = useState(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());
  const [copiedId, setCopiedId] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editLang, setEditLang] = useState('javascript');
  const [savingSettings, setSavingSettings] = useState(false);

  const loadRoom = useCallback(async () => {
    setLoading(true);
    setAccessDenied(false);
    setErrorMsg('');
    try {
      const res = await api.get(`/rooms/${roomId}`);
      setRoom(res.data.room);
      setEditName(res.data.room.roomName);
      setEditLang(res.data.room.language);
    } catch (err) {
      if (err?.response?.status === 403) {
        setAccessDenied(true);
      }
      setErrorMsg(extractErrorMessage(err, 'Could not load room'));
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    loadRoom();
  }, [loadRoom]);

  // Connect Socket.IO in lobby to track live online status of participants
  useEffect(() => {
    if (!room) return undefined;
    const socket = createSocketConnection();

    socket.on('connect', () => {
      socket.emit('join-room', { roomId: room.roomId }, (ack) => {
        if (ack?.ok && Array.isArray(ack.onlineUsers)) {
          setOnlineUserIds(new Set(ack.onlineUsers.map((u) => String(u.userId))));
        }
      });
    });

    socket.on('participant-update', ({ onlineUsers }) => {
      if (Array.isArray(onlineUsers)) {
        setOnlineUserIds(new Set(onlineUsers.map((u) => String(u.userId))));
      }
    });

    socket.on('user-joined', () => {
      loadRoom();
    });

    return () => {
      socket.emit('leave-room', { roomId: room.roomId });
      socket.disconnect();
    };
  }, [room?.roomId, loadRoom]);

  const handleCopyRoomId = async () => {
    try {
      await navigator.clipboard.writeText(room.roomId);
      setCopiedId(true);
      toast.success(`Copied Room ID: ${room.roomId}`);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      toast.info(`Room ID: ${room.roomId}`);
    }
  };

  const handleInviteMembers = async () => {
    const inviteUrl = `${window.location.origin}/join-room?roomId=${room.roomId}`;
    try {
      await navigator.clipboard.writeText(
        `Join my CodeSync room "${room.roomName}"!\nRoom ID: ${room.roomId}\nInvite Link: ${inviteUrl}`
      );
      toast.success('Invite link and Room ID copied to clipboard!');
    } catch {
      toast.info(`Share Room ID: ${room.roomId}`);
    }
  };

  const handleLeaveRoom = async () => {
    try {
      await api.post(`/rooms/${room.roomId}/leave`);
      toast.success('You left the room');
      navigate('/dashboard');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to leave room'));
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await api.put(`/rooms/${room.roomId}`, {
        roomName: editName.trim(),
        language: editLang,
      });
      setRoom(res.data.room);
      setSettingsOpen(false);
      toast.success('Room settings updated');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update settings'));
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRemoveParticipant = async (participantId, name) => {
    try {
      const res = await api.delete(`/rooms/${room.roomId}/participants/${participantId}`);
      setRoom(res.data.room);
      toast.success(`Removed ${name} from the room`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not remove participant'));
    }
  };

  const handleJoinAccessDenied = async () => {
    try {
      await api.post('/rooms/join', { roomId: roomId.toUpperCase() });
      toast.success('Joined room!');
      loadRoom();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not join room'));
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSpinner label="Entering room lobby..." />
      </DashboardLayout>
    );
  }

  if (errorMsg || !room) {
    return (
      <DashboardLayout>
        <div className="max-w-lg mx-auto rounded-3xl border border-[#E5E1F5] bg-white p-8 text-center shadow-sm">
          <ShieldAlert className="h-12 w-12 text-rose-500 mx-auto mb-3" />
          <h1 className="text-xl font-extrabold text-[#181826]">
            {accessDenied ? 'Room Membership Required' : 'Room Unavailable'}
          </h1>
          <p className="mt-2 text-sm text-[#5B5B73]">{errorMsg}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {accessDenied && (
              <button
                type="button"
                onClick={handleJoinAccessDenied}
                className="rounded-xl cs-gradient-bg px-5 py-2.5 text-sm font-bold text-white"
              >
                Join Room {roomId?.toUpperCase()}
              </button>
            )}
            <Link
              to="/dashboard"
              className="rounded-xl border border-[#E5E1F5] px-5 py-2.5 text-sm font-bold text-[#181826] hover:bg-violet-50"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const isHost = String(room.host?._id || room.host) === String(user?._id);
  const langMeta = getLanguageMeta(room.language);

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5B5B73] hover:text-violet-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Dashboard
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            {isHost && (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E1F5] bg-white px-4 py-2 text-sm font-bold text-[#181826] hover:border-violet-300"
              >
                <Settings className="h-4 w-4 text-violet-600" />
                Room Settings
              </button>
            )}
            <button
              type="button"
              onClick={handleLeaveRoom}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-100"
            >
              <LogOut className="h-4 w-4" />
              Leave Room
            </button>
          </div>
        </div>

        {/* Lobby Hero Card */}
        <div className="rounded-3xl border border-[#E5E1F5] bg-white p-6 sm:p-8 shadow-xl shadow-violet-500/5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Room Lobby Active
                </span>
                <span className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${langMeta.color}`}>
                  {langMeta.name} ({langMeta.fileName})
                </span>
              </div>

              <h1 className="text-3xl font-extrabold text-[#181826]">{room.roomName}</h1>

              <div className="flex flex-wrap items-center gap-4 text-sm text-[#5B5B73]">
                <div className="inline-flex items-center gap-2">
                  <span className="font-semibold">Room ID:</span>
                  <button
                    type="button"
                    onClick={handleCopyRoomId}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 border border-violet-200 px-3 py-1 font-mono font-bold text-violet-700 hover:bg-violet-100"
                  >
                    {room.roomId}
                    {copiedId ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>

                <div className="inline-flex items-center gap-1.5">
                  <Crown className="h-4 w-4 text-amber-500" />
                  <span>
                    Host: <strong className="text-[#181826]">{room.host?.fullName}</strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleInviteMembers}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#E5E1F5] bg-[#F8F7FC] px-5 py-3.5 text-sm font-bold text-[#181826] hover:border-violet-300 hover:bg-violet-50 transition-all"
              >
                <Share2 className="h-4 w-4 text-cyan-600" />
                Invite Members
              </button>

              <button
                type="button"
                onClick={() => navigate(`/room/${room.roomId}/editor`)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl cs-gradient-bg px-8 py-3.5 text-base font-extrabold text-white shadow-lg shadow-violet-600/30 hover:opacity-95 transition-all"
              >
                <Play className="h-5 w-5 fill-current" />
                START CODING
              </button>
            </div>
          </div>
        </div>

        {/* Participants & Room Summary */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-violet-600" />
                <h2 className="text-lg font-extrabold text-[#181826]">
                  Participants ({room.participants?.length || 0})
                </h2>
              </div>
              <span className="text-xs font-semibold text-emerald-700">
                {onlineUserIds.size} online now
              </span>
            </div>

            <div className="space-y-3">
              {room.participants?.map((entry) => {
                const member = entry.user;
                const memberId = String(member?._id || member);
                const memberIsHost = memberId === String(room.host?._id || room.host);
                const isOnline = onlineUserIds.has(memberId) || memberId === String(user?._id);

                return (
                  <div
                    key={memberId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E1F5] bg-[#F8F7FC]/60 p-3.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative">
                        <img
                          src={member?.avatar}
                          alt={member?.fullName}
                          className="h-10 w-10 rounded-full object-cover border border-violet-200"
                        />
                        <span
                          title={isOnline ? 'Online' : 'Offline'}
                          className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${
                            isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-sm text-[#181826] truncate">
                            {member?.fullName}
                            {memberId === String(user?._id) && ' (You)'}
                          </p>
                          {memberIsHost && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                              <Crown className="h-3 w-3" />
                              Host
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#5B5B73]">
                          @{member?.username} &bull;{' '}
                          <span className={isOnline ? 'text-emerald-600 font-semibold' : ''}>
                            {isOnline ? 'Online' : 'Offline'}
                          </span>
                        </p>
                      </div>
                    </div>

                    {isHost && !memberIsHost && (
                      <button
                        type="button"
                        onClick={() => handleRemoveParticipant(memberId, member?.fullName)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Code2 className="h-5 w-5 text-cyan-600" />
              <h2 className="text-lg font-extrabold text-[#181826]">Session Details</h2>
            </div>
            <div className="space-y-3 text-sm">
              <div className="rounded-xl bg-[#F8F7FC] p-3 border border-[#E5E1F5]">
                <p className="text-xs font-bold uppercase text-[#5B5B73]">Selected Language</p>
                <p className="mt-0.5 font-bold text-[#181826]">
                  {langMeta.name} ({langMeta.version})
                </p>
              </div>
              <div className="rounded-xl bg-[#F8F7FC] p-3 border border-[#E5E1F5]">
                <p className="text-xs font-bold uppercase text-[#5B5B73]">Collaboration Engine</p>
                <p className="mt-0.5 font-bold text-[#181826]">Yjs CRDT + Socket.IO</p>
              </div>
              <div className="rounded-xl bg-[#F8F7FC] p-3 border border-[#E5E1F5]">
                <p className="text-xs font-bold uppercase text-[#5B5B73]">Created</p>
                <p className="mt-0.5 font-semibold text-[#181826]">
                  {new Date(room.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Host Room Settings Modal */}
      <Modal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Room Settings"
      >
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-[#181826] mb-1.5">Room Name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-4 py-2.5 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-[#181826] mb-1.5">
              Default Language
            </label>
            <select
              value={editLang}
              onChange={(e) => setEditLang(e.target.value)}
              className="w-full rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-4 py-2.5 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="rounded-xl border border-[#E5E1F5] px-4 py-2 text-sm font-bold text-[#5B5B73]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 rounded-xl cs-gradient-bg px-5 py-2 text-sm font-bold text-white"
            >
              {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Code2,
  Copy,
  FolderGit2,
  LogIn,
  Plus,
  Trash2,
  Users,
  Sparkles,
  Loader2,
  Settings,
  User,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';
import { LANGUAGES, getLanguageMeta } from '../utils/languages';

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [rooms, setRooms] = useState([]);
  const [projects, setProjects] = useState([]);
  const [stats, setStats] = useState({
    totalCreated: 0,
    totalJoined: 0,
    savedProjects: 0,
    recentActivitiesCount: 0,
  });
  const [recentActivities, setRecentActivities] = useState([]);

  // Inline Quick Create Room state
  const [roomName, setRoomName] = useState('');
  const [language, setLanguage] = useState(user?.preferredLanguage || 'javascript');
  const [creatingRoom, setCreatingRoom] = useState(false);

  // Inline Quick Join Room state
  const [joinRoomId, setJoinRoomId] = useState('');
  const [joiningRoom, setJoiningRoom] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [roomsRes, projectsRes] = await Promise.all([api.get('/rooms'), api.get('/projects')]);
      setRooms(roomsRes.data.rooms || []);
      setStats(
        roomsRes.data.stats || {
          totalCreated: 0,
          totalJoined: 0,
          savedProjects: 0,
          recentActivitiesCount: 0,
        }
      );
      setRecentActivities(roomsRes.data.recentActivities || []);
      setProjects(projectsRes.data.projects || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load dashboard data'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickCreate = async (e) => {
    e.preventDefault();
    if (!roomName.trim()) {
      toast.error('Please enter a room name');
      return;
    }
    setCreatingRoom(true);
    try {
      const res = await api.post('/rooms', { roomName: roomName.trim(), language });
      toast.success(`Room ${res.data.room.roomId} created!`);
      navigate(`/room/${res.data.room.roomId}`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not create room'));
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleQuickJoin = async (e) => {
    e.preventDefault();
    const cleaned = joinRoomId.trim().toUpperCase();
    if (!cleaned) {
      toast.error('Please enter a Room ID');
      return;
    }
    setJoiningRoom(true);
    try {
      const res = await api.post('/rooms/join', { roomId: cleaned });
      toast.success(`Joined ${res.data.room.roomName}`);
      navigate(`/room/${res.data.room.roomId}`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Invalid Room ID or room not found'));
    } finally {
      setJoiningRoom(false);
    }
  };

  const handleDeleteProject = async (projectId, name) => {
    try {
      await api.delete(`/projects/${projectId}`);
      toast.success(`Deleted "${name}"`);
      setProjects((prev) => prev.filter((p) => p._id !== projectId));
      setStats((prev) => ({ ...prev, savedProjects: Math.max(0, prev.savedProjects - 1) }));
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete project'));
    }
  };

  const copyRoomId = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Copied Room ID: ${code}`);
    } catch {
      toast.info(`Room ID: ${code}`);
    }
  };

  const statCards = [
    {
      label: 'Total Rooms Created',
      value: stats.totalCreated,
      icon: Plus,
      color: 'bg-violet-100 text-violet-700',
    },
    {
      label: 'Rooms Joined',
      value: stats.totalJoined,
      icon: Users,
      color: 'bg-cyan-100 text-cyan-700',
    },
    {
      label: 'Saved Projects',
      value: stats.savedProjects,
      icon: FolderGit2,
      color: 'bg-teal-100 text-teal-700',
    },
    {
      label: 'Recent Activities',
      value: recentActivities.length,
      icon: Activity,
      color: 'bg-indigo-100 text-indigo-700',
    },
  ];

  return (
    <DashboardLayout>
      {/* Welcome Banner */}
      <div className="mb-8 rounded-3xl cs-gradient-bg p-6 sm:p-8 text-white shadow-xl shadow-violet-600/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm mb-3">
            <Sparkles className="h-3.5 w-3.5 text-cyan-200" />
            Collaborative Workspace Ready
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            Welcome back, {user?.fullName}!
          </h1>
          <p className="mt-1 text-sm sm:text-base text-violet-100">
            Create a room, invite your teammates, or jump straight into your saved projects.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/create-room"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-violet-700 shadow-sm hover:bg-violet-50 transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Room
          </Link>
          <Link
            to="/join-room"
            className="inline-flex items-center gap-2 rounded-xl bg-white/15 border border-white/25 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/25 transition-colors"
          >
            <LogIn className="h-4 w-4" />
            Join Room
          </Link>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your rooms and projects..." />
      ) : (
        <div className="space-y-8">
          {/* Statistics Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-2xl border border-[#E5E1F5] bg-white p-5 shadow-sm hover:border-violet-300 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5B5B73]">
                      {card.label}
                    </span>
                    <div className={`h-9 w-9 rounded-xl ${card.color} flex items-center justify-center`}>
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-[#181826]">{card.value}</p>
                </div>
              );
            })}
          </div>

          {/* Main Action Cards: Create New Room & Join Existing Room */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* CREATE NEW ROOM */}
            <div className="rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-[#181826]">Create New Room</h2>
                  <p className="text-sm text-[#5B5B73]">
                    Spin up a synchronized room and get a shareable Room ID.
                  </p>
                </div>
                <Link
                  to="/create-room"
                  className="text-xs font-bold text-violet-700 hover:underline"
                >
                  Full view &rarr;
                </Link>
              </div>

              <form onSubmit={handleQuickCreate} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#5B5B73] mb-1.5">
                    Room Name
                  </label>
                  <input
                    type="text"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="e.g., DSA Sprint Lab"
                    className="w-full rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-4 py-2.5 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#5B5B73] mb-1.5">
                    Default Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-4 py-2.5 text-sm font-medium focus:border-violet-500 focus:bg-white focus:outline-none"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang.id} value={lang.id}>
                        {lang.name} ({lang.version})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={creatingRoom}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl cs-gradient-bg px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-violet-600/20 hover:opacity-95 disabled:opacity-60"
                >
                  {creatingRoom ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Create Room
                </button>
              </form>
            </div>

            {/* JOIN EXISTING ROOM */}
            <div className="rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#181826]">Join Existing Room</h2>
                    <p className="text-sm text-[#5B5B73]">
                      Enter a Room ID shared by your host to enter the lobby.
                    </p>
                  </div>
                  <Link
                    to="/join-room"
                    className="text-xs font-bold text-cyan-700 hover:underline"
                  >
                    Full view &rarr;
                  </Link>
                </div>

                <form onSubmit={handleQuickJoin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#5B5B73] mb-1.5">
                      Room ID
                    </label>
                    <input
                      type="text"
                      value={joinRoomId}
                      onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
                      placeholder="e.g., CS-84K2M9"
                      className="w-full rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-4 py-2.5 font-mono text-sm uppercase tracking-wider focus:border-cyan-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={joiningRoom}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#181826] px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-900 disabled:opacity-60 transition-colors"
                  >
                    {joiningRoom ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LogIn className="h-4 w-4" />
                    )}
                    Join Room
                  </button>
                </form>
              </div>

              <div className="mt-5 rounded-xl bg-violet-50/80 border border-violet-100 p-3.5 text-xs text-[#5B5B73]">
                <strong className="text-violet-800">Tip:</strong> Room IDs look like{' '}
                <code className="font-mono font-bold text-violet-700">CS-XXXXXX</code>. Ask your
                teammate to copy it from their Room Lobby.
              </div>
            </div>
          </div>

          {/* Recent Rooms & My Projects */}
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Recent Rooms */}
            <div className="lg:col-span-7 rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-extrabold text-[#181826]">Recent Rooms</h2>
                <span className="text-xs font-semibold text-[#5B5B73]">{rooms.length} active</span>
              </div>

              {rooms.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E5E1F5] py-10 text-center">
                  <Users className="h-8 w-8 text-violet-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-[#181826]">No rooms yet</p>
                  <p className="text-xs text-[#5B5B73] mt-1">
                    Create your first room or join one using a Room ID.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {rooms.slice(0, 6).map((room) => {
                    const langMeta = getLanguageMeta(room.language);
                    const isHost = String(room.host?._id || room.host) === String(user?._id);
                    return (
                      <div
                        key={room._id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#E5E1F5] bg-[#F8F7FC]/60 p-4 hover:border-violet-300 hover:bg-white transition-all"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-[#181826] truncate">{room.roomName}</h3>
                            <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${langMeta.color}`}>
                              {langMeta.name}
                            </span>
                            {isHost && (
                              <span className="rounded-md bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-700">
                                Host
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-3 text-xs text-[#5B5B73]">
                            <button
                              type="button"
                              onClick={() => copyRoomId(room.roomId)}
                              className="inline-flex items-center gap-1 font-mono font-semibold text-violet-700 hover:underline"
                            >
                              {room.roomId}
                              <Copy className="h-3 w-3" />
                            </button>
                            <span>{room.participants?.length || 1} participant(s)</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Link
                            to={`/room/${room.roomId}`}
                            className="rounded-lg border border-[#E5E1F5] bg-white px-3 py-1.5 text-xs font-bold text-[#181826] hover:bg-violet-50"
                          >
                            Lobby
                          </Link>
                          <Link
                            to={`/room/${room.roomId}/editor`}
                            className="inline-flex items-center gap-1 rounded-lg cs-gradient-bg px-3 py-1.5 text-xs font-bold text-white"
                          >
                            Editor
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: Recent Activity + Profile + Quick Actions */}
            <div className="lg:col-span-5 space-y-6">
              {/* Recent Activity */}
              <div className="rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm">
                <h2 className="text-lg font-extrabold text-[#181826] mb-4">Recent Activity</h2>
                {recentActivities.length === 0 ? (
                  <p className="text-sm text-[#5B5B73]">No recent activity recorded yet.</p>
                ) : (
                  <div className="space-y-3">
                    {recentActivities.slice(0, 5).map((act) => (
                      <Link
                        key={act.id}
                        to={act.link || '/dashboard'}
                        className="flex items-start gap-3 rounded-xl p-2.5 hover:bg-violet-50/70 transition-colors"
                      >
                        <div className="mt-0.5 h-2.5 w-2.5 rounded-full bg-cyan-500 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#181826] truncate">{act.title}</p>
                          <p className="text-xs text-[#5B5B73] truncate">{act.meta}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Profile & Quick Actions */}
              <div className="rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm">
                <h2 className="text-lg font-extrabold text-[#181826] mb-4">Profile & Quick Actions</h2>
                <div className="flex items-center gap-3.5 mb-4">
                  <img
                    src={user?.avatar}
                    alt={user?.fullName}
                    className="h-12 w-12 rounded-full border border-violet-200 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-[#181826] truncate">{user?.fullName}</p>
                    <p className="text-xs text-[#5B5B73] truncate">
                      @{user?.username} &bull; {user?.email}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/profile"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-3 py-2 text-xs font-bold text-[#181826] hover:border-violet-300"
                  >
                    <User className="h-3.5 w-3.5 text-violet-600" />
                    View Profile
                  </Link>
                  <Link
                    to="/settings"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-3 py-2 text-xs font-bold text-[#181826] hover:border-violet-300"
                  >
                    <Settings className="h-3.5 w-3.5 text-cyan-600" />
                    Settings
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* My Saved Projects */}
          <div className="rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#181826]">My Saved Projects</h2>
                <p className="text-xs text-[#5B5B73]">Code snapshots saved from your collaborative sessions.</p>
              </div>
              <span className="text-xs font-semibold text-[#5B5B73]">{projects.length} saved</span>
            </div>

            {projects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E5E1F5] py-8 text-center">
                <Code2 className="h-8 w-8 text-cyan-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-[#181826]">No saved projects yet</p>
                <p className="text-xs text-[#5B5B73] mt-1">
                  Open any room editor and click Save Code to store your work in MongoDB.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {projects.map((proj) => {
                  const langMeta = getLanguageMeta(proj.language);
                  return (
                    <div
                      key={proj._id}
                      className="rounded-xl border border-[#E5E1F5] bg-[#F8F7FC]/60 p-4 flex flex-col justify-between gap-3 hover:border-violet-300 hover:bg-white transition-all"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-bold text-[#181826] truncate">{proj.projectName}</h3>
                          <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold shrink-0 ${langMeta.color}`}>
                            {langMeta.name}
                          </span>
                        </div>
                        <pre className="mt-2.5 rounded-lg bg-[#151321] p-2.5 text-[11px] font-mono text-slate-300 overflow-hidden max-h-20">
                          {proj.sourceCode.slice(0, 160)}
                        </pre>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#E5E1F5]">
                        <span className="text-[11px] text-[#5B5B73]">
                          {new Date(proj.updatedAt).toLocaleDateString()}
                        </span>
                        <div className="flex items-center gap-2">
                          {proj.roomIdCode && (
                            <Link
                              to={`/room/${proj.roomIdCode}/editor?projectId=${proj._id}`}
                              className="text-xs font-bold text-violet-700 hover:underline"
                            >
                              Open
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(proj._id, proj.projectName)}
                            aria-label={`Delete ${proj.projectName}`}
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Code2,
  FolderGit2,
  Loader2,
  LogOut,
  Mail,
  Save,
  Settings,
  Trash2,
  User as UserIcon,
  Users,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';
import { getLanguageMeta } from '../utils/languages';

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [createdRooms, setCreatedRooms] = useState([]);
  const [joinedRooms, setJoinedRooms] = useState([]);
  const [savedProjects, setSavedProjects] = useState([]);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const res = await api.get('/users/profile');
      const u = res.data.user;
      updateUser(u);
      setFullName(u.fullName);
      setBio(u.bio || '');
      setCreatedRooms(res.data.createdRooms || []);
      setJoinedRooms(res.data.joinedRooms || []);
      setSavedProjects(res.data.savedProjects || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load profile'));
    } finally {
      setLoading(false);
    }
  }, [toast, updateUser]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      toast.error('Full name must be at least 2 characters');
      return;
    }
    setSaving(true);
    try {
      const res = await api.put('/users/profile', {
        fullName: fullName.trim(),
        bio: bio.trim(),
      });
      updateUser(res.data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (id) => {
    try {
      await api.delete(`/projects/${id}`);
      setSavedProjects((prev) => prev.filter((p) => p._id !== id));
      toast.success('Project deleted');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete project'));
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/login');
  };

  return (
    <DashboardLayout>
      {loading ? (
        <LoadingSpinner label="Loading profile..." />
      ) : (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="rounded-3xl border border-[#E5E1F5] bg-white p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <img
                src={user?.avatar}
                alt={user?.fullName}
                className="h-20 w-20 rounded-2xl object-cover border-2 border-violet-200 shadow-sm"
              />
              <div>
                <h1 className="text-2xl font-extrabold text-[#181826]">{user?.fullName}</h1>
                <p className="text-sm font-semibold text-violet-700">@{user?.username}</p>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[#5B5B73]">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5" />
                    {user?.email}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Joined {new Date(user?.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/settings"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-4 py-2 text-sm font-bold text-[#181826] hover:border-violet-300"
              >
                <Settings className="h-4 w-4 text-violet-600" />
                Manage Settings
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-100"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Edit Profile Form */}
            <div className="lg:col-span-5 rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <UserIcon className="h-5 w-5 text-violet-600" />
                <h2 className="text-lg font-extrabold text-[#181826]">Edit Profile</h2>
              </div>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#5B5B73] mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-4 py-2.5 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#5B5B73] mb-1.5">
                    Bio
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell collaborators what you're building..."
                    className="w-full rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-4 py-2.5 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl cs-gradient-bg px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-violet-600/20 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Profile
                </button>
              </form>
            </div>

            {/* Created & Joined Rooms */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Code2 className="h-5 w-5 text-violet-600" />
                  <h2 className="text-lg font-extrabold text-[#181826]">
                    Created Rooms ({createdRooms.length})
                  </h2>
                </div>
                {createdRooms.length === 0 ? (
                  <p className="text-sm text-[#5B5B73]">You haven&apos;t created any rooms yet.</p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {createdRooms.map((r) => (
                      <Link
                        key={r._id}
                        to={`/room/${r.roomId}`}
                        className="rounded-xl border border-[#E5E1F5] bg-[#F8F7FC]/70 p-3.5 hover:border-violet-300 hover:bg-white transition-all"
                      >
                        <p className="font-bold text-sm text-[#181826] truncate">{r.roomName}</p>
                        <p className="text-xs font-mono text-violet-700 mt-1">
                          {r.roomId} &bull; {r.language.toUpperCase()}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Users className="h-5 w-5 text-cyan-600" />
                  <h2 className="text-lg font-extrabold text-[#181826]">
                    Joined Rooms ({joinedRooms.length})
                  </h2>
                </div>
                {joinedRooms.length === 0 ? (
                  <p className="text-sm text-[#5B5B73]">No joined rooms from other hosts yet.</p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {joinedRooms.map((r) => (
                      <Link
                        key={r._id}
                        to={`/room/${r.roomId}`}
                        className="rounded-xl border border-[#E5E1F5] bg-[#F8F7FC]/70 p-3.5 hover:border-cyan-300 hover:bg-white transition-all"
                      >
                        <p className="font-bold text-sm text-[#181826] truncate">{r.roomName}</p>
                        <p className="text-xs font-mono text-cyan-700 mt-1">
                          {r.roomId} &bull; {r.language.toUpperCase()}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Saved Projects */}
          <div className="rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <FolderGit2 className="h-5 w-5 text-teal-600" />
              <h2 className="text-lg font-extrabold text-[#181826]">
                Saved Projects ({savedProjects.length})
              </h2>
            </div>
            {savedProjects.length === 0 ? (
              <p className="text-sm text-[#5B5B73]">No saved projects yet.</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedProjects.map((p) => {
                  const meta = getLanguageMeta(p.language);
                  return (
                    <div
                      key={p._id}
                      className="rounded-xl border border-[#E5E1F5] bg-[#F8F7FC]/60 p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-sm text-[#181826] truncate">{p.projectName}</p>
                          <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${meta.color}`}>
                            {meta.name}
                          </span>
                        </div>
                        <pre className="mt-2 rounded-lg bg-[#151321] p-2.5 text-[11px] font-mono text-slate-300 max-h-24 overflow-hidden">
                          {p.sourceCode.slice(0, 180)}
                        </pre>
                      </div>
                      <div className="flex items-center justify-between text-xs text-[#5B5B73]">
                        <span>{new Date(p.updatedAt).toLocaleDateString()}</span>
                        <div className="flex items-center gap-2">
                          {p.roomIdCode && (
                            <Link
                              to={`/room/${p.roomIdCode}/editor?projectId=${p._id}`}
                              className="font-bold text-violet-700 hover:underline"
                            >
                              Open in Editor
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(p._id)}
                            className="text-slate-400 hover:text-rose-600"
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

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, Loader2, LogOut, Save, Sliders } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';
import { LANGUAGES } from '../utils/languages';

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [preferredLanguage, setPreferredLanguage] = useState(
    user?.preferredLanguage || 'javascript'
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPw, setShowPw] = useState(false);
  const [changingPw, setChangingPw] = useState(false);

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await api.put('/users/profile', { preferredLanguage });
      updateUser(res.data.user);
      toast.success('Preferences saved');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save preferences'));
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setChangingPw(true);
    try {
      await api.put('/users/change-password', pwForm);
      toast.success('Password changed successfully');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to change password'));
    } finally {
      setChangingPw(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/login');
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#181826]">Account Settings</h1>
          <p className="text-sm text-[#5B5B73]">
            Customize your default coding environment and keep your account secure.
          </p>
        </div>

        {/* Workspace Preferences */}
        <div className="rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Sliders className="h-5 w-5 text-violet-600" />
            <h2 className="text-lg font-extrabold text-[#181826]">Workspace Preferences</h2>
          </div>

          <form onSubmit={handleSavePreferences} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#181826] mb-1.5">
                Default Programming Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full max-w-sm rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-4 py-2.5 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.version})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={savingPrefs}
              className="inline-flex items-center gap-2 rounded-xl cs-gradient-bg px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-violet-600/20 disabled:opacity-60"
            >
              {savingPrefs ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Preferences
            </button>
          </form>
        </div>

        {/* Change Password */}
        <div className="rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-cyan-600" />
              <h2 className="text-lg font-extrabold text-[#181826]">Change Password</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowPw((p) => !p)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700"
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showPw ? 'Hide' : 'Show'}
            </button>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
            <div>
              <label className="block text-xs font-bold uppercase text-[#5B5B73] mb-1.5">
                Current Password
              </label>
              <input
                type={showPw ? 'text' : 'password'}
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                className="w-full rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-4 py-2.5 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-[#5B5B73] mb-1.5">
                New Password
              </label>
              <input
                type={showPw ? 'text' : 'password'}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                placeholder="Min 8 chars with letters & numbers"
                className="w-full rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-4 py-2.5 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-[#5B5B73] mb-1.5">
                Confirm New Password
              </label>
              <input
                type={showPw ? 'text' : 'password'}
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                className="w-full rounded-xl border border-[#E5E1F5] bg-[#F8F7FC] px-4 py-2.5 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={changingPw}
              className="inline-flex items-center gap-2 rounded-xl bg-[#181826] px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-900 disabled:opacity-60"
            >
              {changingPw && <Loader2 className="h-4 w-4 animate-spin" />}
              Update Password
            </button>
          </form>
        </div>

        {/* Session Control */}
        <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-extrabold text-rose-900">Sign Out of Session</h2>
            <p className="text-xs text-rose-700 mt-0.5">
              End your active authentication session on this browser.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}

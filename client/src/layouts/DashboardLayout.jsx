import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusSquare,
  LogIn,
  User,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import CodeSyncLogo from '../components/CodeSyncLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/create-room', label: 'Create Room', icon: PlusSquare },
    { to: '/join-room', label: 'Join Room', icon: LogIn },
    { to: '/profile', label: 'Profile', icon: User },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
      isActive
        ? 'bg-violet-600 text-white shadow-md shadow-violet-600/20'
        : 'text-[#5B5B73] hover:bg-violet-50 hover:text-violet-700'
    }`;

  return (
    <div className="min-h-screen bg-[#F8F7FC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-[#E5E1F5] bg-white">
        <div className="p-5 border-b border-[#E5E1F5]">
          <Link to="/">
            <CodeSyncLogo />
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} className={linkClass}>
                <Icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E5E1F5] space-y-3">
          <div className="flex items-center gap-3 rounded-xl bg-[#F8F7FC] p-2.5 border border-[#E5E1F5]">
            <img
              src={user?.avatar}
              alt={user?.fullName}
              className="h-9 w-9 rounded-full object-cover border border-violet-200"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#181826] truncate">{user?.fullName}</p>
              <p className="text-xs text-[#5B5B73] truncate">@{user?.username}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-68 max-w-[80vw] bg-white h-full flex flex-col border-r border-[#E5E1F5]">
            <div className="p-5 border-b border-[#E5E1F5] flex items-center justify-between">
              <Link to="/" onClick={() => setSidebarOpen(false)}>
                <CodeSyncLogo />
              </Link>
              <button type="button" onClick={() => setSidebarOpen(false)} className="p-1 text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={linkClass}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#E5E1F5]">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-[#E5E1F5] bg-white px-4 py-3">
          <Link to="/">
            <CodeSyncLogo size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
            className="rounded-lg p-2 text-[#181826] hover:bg-violet-50"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

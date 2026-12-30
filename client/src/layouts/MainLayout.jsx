import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Bell,
  Briefcase,
  CalendarDays,
  FolderKanban,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Rocket,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api, { unwrap } from '../services/api.js';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/courses', label: 'Courses', icon: GraduationCap },
  { to: '/learning', label: 'AI Learning', icon: Sparkles },
  { to: '/planner', label: 'Planner', icon: CalendarDays },
  { to: '/tasks', label: 'Tasks', icon: Home },
  { to: '/skills', label: 'Skills', icon: Target },
  { to: '/career', label: 'Career', icon: Wrench },
  { to: '/opportunities', label: 'Opportunities', icon: Briefcase },
  { to: '/projects', label: 'Projects', icon: Rocket },
  { to: '/portfolio', label: 'Portfolio', icon: FolderKanban },
  { to: '/community', label: 'Community', icon: MessageSquare },
  { to: '/study-groups', label: 'Study Groups', icon: Users },
  { to: '/mentorship', label: 'Mentorship', icon: Users },
  { to: '/finance', label: 'Finance', icon: Wallet },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/reports', label: 'Reports', icon: ShieldCheck },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function MainLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .get('/notifications/unread-count')
      .then((res) => {
        if (!active) return;
        const data = unwrap(res);
        setUnread(Number(data?.count ?? data?.unreadCount ?? 0));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/login');
  };

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-screen bg-ink-50">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-ink-200 bg-navy-900 text-white transition-transform lg:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <div className="flex items-center gap-2 font-bold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-500 text-sm">U</span>
            <span className="text-lg">UNI360</span>
          </div>
          <button type="button" className="lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="space-y-1 overflow-y-auto px-3 pb-6" style={{ maxHeight: 'calc(100vh - 4rem)' }}>
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-navy-500 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{label}</span>
              {to === '/notifications' && unread > 0 && (
                <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">{unread}</span>
              )}
            </NavLink>
          ))}
          {user?.role && user.role.includes('admin') && (
            <NavLink
              to="/admin"
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-navy-500 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin</span>
            </NavLink>
          )}
        </nav>
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setMenuOpen(false)} aria-hidden="true" />
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-ink-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg p-2 text-ink-700 hover:bg-ink-100 lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-ink-500">Your University Life. Connected.</span>
          </div>
          <div className="flex items-center gap-3">
            <NavLink to="/notifications" className="relative rounded-lg p-2 text-ink-500 hover:bg-ink-100" aria-label="Notifications">
              <Bell className="h-5 w-5" />
              {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />}
            </NavLink>
            <NavLink to="/settings" className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-ink-100">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-100 text-xs font-bold text-navy-700">
                {initials}
              </span>
              <span className="hidden text-sm font-medium text-ink-700 sm:inline">{user?.fullName || 'Account'}</span>
            </NavLink>
            <button type="button" onClick={handleLogout} className="btn-secondary !px-3" aria-label="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

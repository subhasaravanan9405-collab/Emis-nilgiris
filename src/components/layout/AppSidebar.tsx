import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, School, AlertTriangle, BarChart3, FileText, Settings, Brain, Shield, Bell } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useUnreadNotificationCount } from '@/hooks/useNotifications';

const roleLabels: Record<string, string> = {
  deo: 'District Education Officer',
  beo: 'Block Education Officer',
  headmaster: 'Headmaster',
  teacher: 'Teacher',
  data_entry: 'Data Entry Operator',
};

const allNavItems = [
  { path: '/dashboard', label: 'District Dashboard', schoolLabel: 'School Dashboard', beoLabel: 'Taluk Dashboard', icon: LayoutDashboard },
  { path: '/students', label: 'Student Master', beoLabel: 'Students Dataset', icon: Users, hideForSchool: true },
  { path: '/schools', label: 'School Master', icon: School, adminOnly: true },
  { path: '/risk-analysis', label: 'ML Risk Analysis', icon: Brain },
  { path: '/alerts', label: 'Early Warnings', icon: AlertTriangle },
  { path: '/transitions', label: 'Post-10th Tracking', icon: BarChart3 },
  { path: '/interventions', label: 'Interventions', icon: Shield },
  { path: '/notifications', label: 'Notifications', icon: Bell, hideForTeacher: true },
  { path: '/reports', label: 'Reports', icon: FileText, adminOnly: true },
];

export const AppSidebar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const isSchoolRole = user?.role === 'headmaster' || user?.role === 'teacher';
  const isBeo = user?.role === 'beo';
  const unreadCount = useUnreadNotificationCount();

  const navItems = allNavItems.filter(item => {
    if (item.hideForSchool && isSchoolRole) return false;
    if (item.adminOnly && isSchoolRole) return false;
    if ((item as any).hideForTeacher && user?.role === 'teacher') return false;
    return true;
  });

  return (
    <aside className="flex w-64 flex-col bg-sidebar text-sidebar-foreground">
      <div className="border-b border-sidebar-border p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sidebar-primary font-bold text-sidebar-primary-foreground text-sm">
            EMIS
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold text-sidebar-foreground">Nilgiris EMIS</h1>
            <p className="truncate text-xs opacity-60">Dropout Prevention</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map(item => {
          const isActive = location.pathname === item.path;
          let label = item.label;
          if (isSchoolRole && item.schoolLabel) label = item.schoolLabel;
          else if (isBeo && item.beoLabel) label = item.beoLabel;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
              }`}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="truncate flex-1">{label}</span>
              {item.path === '/notifications' && unreadCount > 0 && (
                <span className="rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">{unreadCount}</span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-4">
        <div className="mb-3">
          <p className="text-sm font-semibold text-sidebar-foreground">{user?.name}</p>
          <p className="text-xs text-sidebar-foreground/60">{user ? roleLabels[user.role] : ''}</p>
          {user?.selectedTaluk && (
            <p className="text-xs text-sidebar-foreground/50 mt-0.5">Taluk: {user.selectedTaluk}</p>
          )}
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
        >
          <Settings className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </aside>
  );
};

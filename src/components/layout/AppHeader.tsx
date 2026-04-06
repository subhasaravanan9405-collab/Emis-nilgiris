import { Bell, Search, GraduationCap } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { useUnreadNotificationCount } from '@/hooks/useNotifications';

const pageTitles: Record<string, string> = {
  '/dashboard': 'District Dashboard',
  '/students': 'Student Master',
  '/schools': 'School Master',
  '/risk-analysis': 'ML Risk Analysis',
  '/alerts': 'Early Warning System',
  '/transitions': 'Post-10th Transition Tracking',
  '/interventions': 'Intervention Management',
  '/reports': 'Reports & Analytics',
};

const schoolPageTitles: Record<string, string> = {
  '/dashboard': 'School Dashboard',
};

const beoPageTitles: Record<string, string> = {
  '/dashboard': 'Taluk Dashboard',
  '/students': 'Students Dataset',
  '/reports': 'Taluk Reports',
};

export const AppHeader = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const unreadCount = useUnreadNotificationCount();
  const isSchoolRole = user?.role === 'headmaster' || user?.role === 'teacher';
  const isBeo = user?.role === 'beo';
  const isTeacher = user?.role === 'teacher';

  let title: string;
  if (isSchoolRole && schoolPageTitles[location.pathname]) {
    title = schoolPageTitles[location.pathname];
  } else if (isBeo && beoPageTitles[location.pathname]) {
    title = beoPageTitles[location.pathname];
  } else {
    title = pageTitles[location.pathname] || 'EMIS';
  }

  const isStudentProfile = location.pathname.startsWith('/students/');

  return (
    <header className="border-b border-border bg-card shadow-gov">
      {/* keyframe styles injected inline */}
      <style>{`
        @keyframes badge-pop {
          0%   { transform: scale(0); opacity: 0; }
          60%  { transform: scale(1.35); opacity: 1; }
          80%  { transform: scale(0.9); }
          100% { transform: scale(1); opacity: 1; }
        }
        .badge-pop {
          animation: badge-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        @keyframes bell-shake {
          0%, 100% { transform: rotate(0deg); }
          15%       { transform: rotate(-15deg); }
          30%       { transform: rotate(12deg); }
          45%       { transform: rotate(-10deg); }
          60%       { transform: rotate(8deg); }
          75%       { transform: rotate(-5deg); }
        }
        .bell-shake {
          animation: bell-shake 0.6s ease 0.2s;
        }
      `}</style>

      <div className="gradient-gov px-6 py-1.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-3.5 w-3.5 text-primary-foreground/80" />
            <p className="text-[11px] font-medium text-primary-foreground/80 tracking-wide">
              Government of Tamil Nadu — School Education Department
            </p>
          </div>
          {user?.selectedTaluk && (
            <p className="text-[11px] text-primary-foreground/60">
              Taluk: <span className="font-semibold text-primary-foreground/90">{user.selectedTaluk}</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between px-6 py-3">
        <div>
          <h1 className="text-lg font-bold text-foreground">
            Nilgiris EMIS — {isStudentProfile ? 'Student Profile' : title}
          </h1>
          <p className="text-xs text-muted-foreground">
            {isBeo && user?.selectedTaluk
              ? `${user.selectedTaluk} Taluk — Dropout Prevention Analytics`
              : 'Nilgiris District — Dropout Prevention Analytics'}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative hidden md:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search students, schools..." className="w-64 pl-9 text-sm" />
          </div>

          {/* Bell button — hidden entirely for teacher role */}
          {!isTeacher && (
            <button
              onClick={() => navigate('/notifications')}
              className="relative rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {/* Pulse ring when there are unread notifications */}
              {unreadCount > 0 && (
                <span
                  className="absolute inset-0 rounded-lg pointer-events-none"
                  style={{
                    background: 'radial-gradient(circle, hsl(0 72% 51% / 0.15) 0%, transparent 70%)',
                    animation: 'ping 2s cubic-bezier(0, 0, 0.2, 1) infinite',
                  }}
                />
              )}

              {/* Bell icon — shakes + turns red when there are unread items */}
              <Bell
                key={unreadCount}
                className={`h-5 w-5 transition-colors ${unreadCount > 0 ? 'text-danger bell-shake' : ''}`}
              />

              {/* Animated pop badge */}
              {unreadCount > 0 && (
                <span
                  key={`badge-${unreadCount}`}
                  className="badge-pop absolute -right-1.5 -top-1.5 flex items-center justify-center rounded-full bg-danger text-white font-bold shadow-lg border-2 border-background"
                  style={{
                    minWidth: '1.25rem',
                    height: '1.25rem',
                    fontSize: '10px',
                    lineHeight: 1,
                    padding: '0 3px',
                  }}
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

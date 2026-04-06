import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, AlertTriangle, FileCheck, CheckCircle, Eye, ClipboardCheck,
  School, CheckCheck, UserCheck, UserX, Users, MapPin, Calendar,
  User, X, Search, CheckCircle2, Minus,
} from 'lucide-react';
import { useNotifications, useMarkNotificationRead, useMarkAllNotificationsRead } from '@/hooks/useNotifications';
import type { Notification } from '@/hooks/useNotifications';
import { useNavigate } from 'react-router-dom';
import { CardListSkeleton } from '@/components/shared/DashboardSkeleton';
import { Input } from '@/components/ui/input';

/* ─── Type icon map ─────────────────────────────────────────── */
const typeConfig: Record<string, { icon: JSX.Element; color: string; bg: string }> = {
  high_risk:             { icon: <AlertTriangle  className="h-4 w-4" />, color: 'text-danger',      bg: 'bg-danger/10'      },
  verification_submitted:{ icon: <FileCheck      className="h-4 w-4" />, color: 'text-primary',     bg: 'bg-primary/10'     },
  action_initiated:      { icon: <Bell           className="h-4 w-4" />, color: 'text-warning',     bg: 'bg-warning/10'     },
  action_completed:      { icon: <CheckCircle    className="h-4 w-4" />, color: 'text-success',     bg: 'bg-success/10'     },
  attendance_submitted:  { icon: <ClipboardCheck className="h-4 w-4" />, color: 'text-emerald-600', bg: 'bg-emerald-500/10' },
};

/* ─── Parsed report types ───────────────────────────────────── */
interface StudentRecord {
  name: string; emisId: string; class: string | number;
  gender: string; status: string; reason: string;
}
interface AttendanceReport {
  summary: string; schoolName: string; dateStr: string;
  submittedBy: string; present: number; absent: number;
  marked: number; taluk: string;
  students: StudentRecord[];
}

function parseReport(msg: string): AttendanceReport | null {
  try {
    const data = JSON.parse(msg);
    if (data?.students) return data as AttendanceReport;
  } catch { /* old plain-text */ }
  return null;
}

/* ─── Class tabs (matches SchoolAccessPanel) ─────────────────── */
const CLASS_TABS = ['All', '10', '11', '12'] as const;
type ClassTab = typeof CLASS_TABS[number];
type StatusFilter = 'all' | 'present' | 'absent' | 'unmarked';

/* ─── Full Attendance Report Modal ───────────────────────────── */
function AttendanceReportModal({ n, onClose }: { n: Notification; onClose: () => void }) {
  const [search,    setSearch]    = useState('');
  const [classTab,  setClassTab]  = useState<ClassTab>('All');
  const [statusTab, setStatusTab] = useState<StatusFilter>('all');

  const report = parseReport(n.message);

  // Counts from the stored JSON or from the full student list
  const allStudents  = report?.students ?? [];
  const presentCount = allStudents.filter(s => s.status === 'present').length;
  const absentCount  = allStudents.filter(s => s.status === 'absent').length;
  const unmarkedCount= allStudents.filter(s => s.status === 'unmarked').length;
  const totalCount   = allStudents.length;
  const attendanceRate = (presentCount + absentCount) > 0
    ? Math.round((presentCount / (presentCount + absentCount)) * 100)
    : 0;

  /* Filter by class tab + status tab + search */
  const filtered = allStudents.filter(s => {
    const matchClass  = classTab === 'All' || String(s.class) === classTab;
    const matchStatus = statusTab === 'all' || s.status === statusTab;
    const matchSearch = !search
      || s.name.toLowerCase().includes(search.toLowerCase())
      || String(s.emisId).toLowerCase().includes(search.toLowerCase());
    return matchClass && matchStatus && matchSearch;
  });

  // Counts for the CURRENT class tab (for accurate mini-cards when filtered by class)
  const tabStudents     = classTab === 'All' ? allStudents : allStudents.filter(s => String(s.class) === classTab);
  const tabPresent      = tabStudents.filter(s => s.status === 'present').length;
  const tabAbsent       = tabStudents.filter(s => s.status === 'absent').length;
  const tabUnmarked     = tabStudents.filter(s => s.status === 'unmarked').length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm overflow-y-auto p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ type: 'spring', stiffness: 280, damping: 28 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-5xl my-6 rounded-xl border-2 border-primary/20 bg-card shadow-gov overflow-hidden"
      >

        {/* ── gradient-gov header ── */}
        <div className="gradient-gov px-5 py-4 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-primary-foreground/80" />
            <h3 className="text-sm font-bold text-primary-foreground">
              Full Attendance Report
              <span className="ml-2 rounded-full bg-amber-400/20 border border-amber-300/30 px-2 py-0.5 text-[11px] font-medium text-amber-200">
                View Only
              </span>
            </h3>
          </div>
          <div className="flex items-center gap-3">
            {report?.dateStr && (
              <div className="flex items-center gap-2 rounded-lg bg-white/10 border border-white/20 px-3 py-1.5">
                <Calendar className="h-3.5 w-3.5 text-primary-foreground/70" />
                <span className="text-xs font-semibold text-primary-foreground">{report.dateStr}</span>
              </div>
            )}
            <span className="flex items-center gap-1.5 rounded-full bg-green-500/20 px-3 py-1 text-xs font-semibold text-green-200 border border-green-400/30">
              <CheckCircle2 className="h-3.5 w-3.5" /> Submitted to EMIS
            </span>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/25 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* ── School meta row ── */}
        <div className="border-b border-border bg-muted/20 px-5 py-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-muted-foreground">
          {(n.schoolName ?? report?.schoolName) && (
            <span className="flex items-center gap-1.5 font-medium text-foreground">
              <School className="h-3.5 w-3.5 text-primary" />
              {n.schoolName ?? report?.schoolName}
            </span>
          )}
          {(n.taluk ?? report?.taluk) && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              Taluk: <span className="font-medium text-foreground ml-0.5">{n.taluk ?? report?.taluk}</span>
            </span>
          )}
          {report?.submittedBy && (
            <span className="flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" />
              Submitted by: <span className="font-medium text-foreground ml-0.5">{report.submittedBy}</span>
            </span>
          )}
        </div>

        {/* ── Class tabs ── */}
        <div className="border-b border-border bg-muted/30 px-5 py-2 flex items-center gap-1">
          {CLASS_TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setClassTab(tab)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
                classTab === tab
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              {tab === 'All' ? 'All Classes' : `${tab}th Standard`}
            </button>
          ))}
        </div>

        {/* ── Summary mini-cards ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 px-5 py-4 bg-muted/20 border-b border-border">
          <div className="rounded-lg border border-border bg-card px-4 py-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10">
              <Users className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Students</p>
              <p className="text-xl font-bold text-foreground">{tabStudents.length}</p>
            </div>
          </div>
          <div className="rounded-lg border border-green-200 bg-green-50/50 dark:bg-green-950/20 dark:border-green-800 px-4 py-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-green-500/10">
              <UserCheck className="h-4 w-4 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Present</p>
              <p className="text-xl font-bold text-green-600">{tabPresent}</p>
            </div>
          </div>
          <div className="rounded-lg border border-red-200 bg-red-50/50 dark:bg-red-950/20 dark:border-red-800 px-4 py-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/10">
              <UserX className="h-4 w-4 text-red-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Absent</p>
              <p className="text-xl font-bold text-red-600">{tabAbsent}</p>
            </div>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-800 px-4 py-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10">
              <Minus className="h-4 w-4 text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Unmarked</p>
              <p className="text-xl font-bold text-amber-600">{tabUnmarked}</p>
            </div>
          </div>
        </div>

        {/* ── Table controls: search + status filter tabs ── */}
        <div className="flex items-center justify-between border-b border-border px-5 py-3 flex-wrap gap-3">
          {/* Status filter pills */}
          <div className="flex rounded-lg border border-border overflow-hidden text-xs font-semibold">
            {(['all', 'present', 'absent', 'unmarked'] as StatusFilter[]).map(f => (
              <button
                key={f}
                onClick={() => setStatusTab(f)}
                className={`px-3 py-1.5 capitalize border-r border-border last:border-r-0 transition-colors ${
                  statusTab === f
                    ? f === 'absent'   ? 'bg-red-600 text-white'
                    : f === 'present'  ? 'bg-green-600 text-white'
                    : f === 'unmarked' ? 'bg-amber-500 text-white'
                    : 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                {f === 'all'      ? `All (${tabStudents.length})`
                : f === 'present' ? `Present (${tabPresent})`
                : f === 'absent'  ? `Absent (${tabAbsent})`
                :                   `Unmarked (${tabUnmarked})`}
              </button>
            ))}
          </div>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name or EMIS ID..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>
        </div>

        {/* ── Full student table ── */}
        {report?.students && report.students.length > 0 ? (
          <>
            <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 z-10">
                  <tr className="border-b border-border bg-muted/80 backdrop-blur-sm">
                    {['#', 'EMIS ID', 'Student Name', 'Class', 'Gender', 'Status', 'Reason for Absence'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s, idx) => {
                    const isPresent  = s.status === 'present';
                    const isAbsent   = s.status === 'absent';
                    const isUnmarked = s.status === 'unmarked';
                    return (
                      <tr
                        key={s.emisId + idx}
                        className={`border-b border-border last:border-0 transition-colors ${
                          isPresent  ? 'bg-green-50/30 dark:bg-green-950/10 hover:bg-green-50/60' :
                          isAbsent   ? 'bg-red-50/30 dark:bg-red-950/10 hover:bg-red-50/60' :
                                       'hover:bg-muted/20'
                        }`}
                      >
                        {/* # */}
                        <td className="px-4 py-3 text-xs text-muted-foreground font-mono">{idx + 1}</td>

                        {/* EMIS ID */}
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{s.emisId}</td>

                        {/* Name */}
                        <td className="px-4 py-3">
                          <span className="font-medium text-foreground">{s.name}</span>
                        </td>

                        {/* Class */}
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                            {s.class}th
                          </span>
                        </td>

                        {/* Gender */}
                        <td className="px-4 py-3 text-muted-foreground text-xs">{s.gender}</td>

                        {/* Status badge — same style as SchoolAccessPanel isViewingPast */}
                        <td className="px-4 py-3">
                          {isUnmarked ? (
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold border bg-muted/60 border-border text-muted-foreground">
                              <Minus className="h-3 w-3" /> Unmarked
                            </span>
                          ) : (
                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold border ${
                              isPresent
                                ? 'bg-green-50 border-green-300 text-green-700 dark:bg-green-950/30 dark:text-green-300'
                                : 'bg-red-50 border-red-300 text-red-700 dark:bg-red-950/30 dark:text-red-300'
                            }`}>
                              {isPresent ? '✅ Present' : '❌ Absent'}
                            </span>
                          )}
                        </td>

                        {/* Reason — amber chip same as SchoolAccessPanel */}
                        <td className="px-4 py-3 min-w-[180px]">
                          {isAbsent && s.reason ? (
                            <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/60 px-2.5 py-1.5 text-xs font-medium text-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
                              {s.reason}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground/40 italic">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground text-sm">
                        No students match your search/filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="border-t border-border px-5 py-2.5 flex items-center justify-between bg-muted/20">
              <p className="text-[11px] text-muted-foreground">
                Showing <span className="font-semibold text-foreground">{filtered.length}</span> of{' '}
                <span className="font-semibold text-foreground">{tabStudents.length}</span> students
              </p>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-green-500 inline-block" />{presentCount} present</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500 inline-block" />{absentCount} absent</span>
                {unmarkedCount > 0 && <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400 inline-block" />{unmarkedCount} unmarked</span>}
                <span className="font-semibold text-foreground">{attendanceRate}% rate</span>
              </div>
            </div>
          </>
        ) : (
          /* Fallback for old plain-text notifications */
          <div className="flex items-start gap-3 border-t border-border bg-amber-50/40 dark:bg-amber-950/10 px-5 py-5">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1">
                This is an older notification — full student data not available.
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">{n.message}</p>
              <p className="text-[11px] text-muted-foreground/60 mt-2">
                Submit a new attendance report to see the full student-level breakdown.
              </p>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

/* ─── Main Notifications page ───────────────────────────────── */
const Notifications = () => {
  const navigate = useNavigate();
  const { data: notifications = [], isLoading } = useNotifications();
  const markRead    = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const [modalNotif, setModalNotif] = useState<Notification | null>(null);

  if (isLoading) return <CardListSkeleton count={8} />;

  const handleRowClick = (n: Notification) => {
    if (!n.isRead) markRead.mutate(n.id);
    if (n.type === 'attendance_submitted') { setModalNotif(n); return; }
    if (n.linkUrl) navigate(n.linkUrl);
  };

  const handleEye = (e: React.MouseEvent, n: Notification) => {
    e.stopPropagation();
    if (!n.isRead) markRead.mutate(n.id);
    if (n.type === 'attendance_submitted') { setModalNotif(n); return; }
    if (n.linkUrl) navigate(n.linkUrl);
  };

  const unread = notifications.filter(n => !n.isRead).length;

  return (
    <>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold text-foreground">Notifications</h2>
            {unread > 0 && (
              <span className="rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-white">{unread}</span>
            )}
          </div>
          {unread > 0 && (
            <button
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
              className="flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors disabled:opacity-50"
            >
              <CheckCheck className="h-4 w-4" />
              Mark all as read
            </button>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card shadow-gov overflow-hidden divide-y divide-border">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">No notifications</div>
          ) : notifications.map((n, i) => {
            const cfg = typeConfig[n.type] || typeConfig.high_risk;
            const isAttendance = n.type === 'attendance_submitted';
            const summary = isAttendance
              ? (parseReport(n.message)?.summary ?? n.message)
              : n.message;

            return (
              <motion.div
                key={n.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.02 }}
                onClick={() => handleRowClick(n)}
                className={`flex items-start gap-4 p-4 cursor-pointer transition-colors ${
                  n.isRead ? 'hover:bg-muted/20' : 'bg-primary/5 hover:bg-primary/10'
                }`}
              >
                <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cfg.bg} ${cfg.color}`}>
                  {cfg.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{n.title}</span>
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-primary shrink-0" />}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{summary}</p>
                  <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                    {n.riskScore && <span className="font-medium text-danger">Score: {n.riskScore}%</span>}
                    {n.schoolName && isAttendance && (
                      <span className="flex items-center gap-1 font-medium text-emerald-600">
                        <School className="h-3 w-3" /> {n.schoolName}
                      </span>
                    )}
                    {n.taluk && <span>Taluk: {n.taluk}</span>}
                    <span>{new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                </div>
                <button
                  onClick={e => handleEye(e, n)}
                  title={isAttendance ? 'View full attendance report' : 'View'}
                  className={`shrink-0 mt-1 rounded-lg p-1.5 transition-colors ${
                    isAttendance
                      ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <Eye className="h-4 w-4" />
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {modalNotif && (
          <AttendanceReportModal n={modalNotif} onClose={() => setModalNotif(null)} />
        )}
      </AnimatePresence>
    </>
  );
};

export default Notifications;

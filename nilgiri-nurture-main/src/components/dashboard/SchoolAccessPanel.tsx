import { useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  School, Users, AlertTriangle, BookOpen, Search, MapPin, Building2,
  ChevronLeft, ChevronRight, Download, TrendingUp, CheckCircle2,
  XCircle, ClipboardCheck, Send, Save, UserCheck, UserX, Calendar, Eye, Pencil
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { StatsCard } from '@/components/shared/StatsCard';
import { StatsGridSkeleton, TableSkeleton } from '@/components/shared/DashboardSkeleton';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import type { Student, School as SchoolType, User } from '@/types/emis';
import { exportStudentsToCSV } from '@/lib/csvExport';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface SchoolAccessPanelProps {
  students: Student[];
  schools: SchoolType[];
  userSchool?: string;
  userBlock?: string;
  isLoading?: boolean;
  user?: User | null;
}

const PAGE_SIZE = 20;
const COLORS = ['hsl(0,72%,51%)', 'hsl(38,90%,55%)', 'hsl(145,60%,40%)'];

const CLASS_TABS = ['All', '10', '11', '12'] as const;
type ClassTab = typeof CLASS_TABS[number];

const ABSENCE_REASONS = [
  'Financial Issue',
  'Health Issue',
  'Family Problem',
  'Lack of Interest',
  'Transportation Issue',
  'Marriage / Early Marriage',
  'Migration',
  'Others',
] as const;

type AttendanceStatus = 'present' | 'absent' | '';

interface AttendanceEntry {
  status: AttendanceStatus;
  reason: string;
  touched: boolean;
}

// Generate last 30 days for the date dropdown
function getLast30Days(): { label: string; value: string; isToday: boolean }[] {
  const days = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const value = d.toISOString().split('T')[0]; // YYYY-MM-DD
    const label = i === 0
      ? `Today — ${d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
      : d.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
    days.push({ label, value, isToday: i === 0 });
  }
  return days;
}

// Deterministically simulate historical attendance for a student+date
function simulateHistoricalStatus(studentId: string, dateStr: string): { status: 'present' | 'absent'; reason: string } {
  // Use a simple hash of id+date to get consistent fake data
  let hash = 0;
  for (let i = 0; i < (studentId + dateStr).length; i++) {
    hash = ((hash << 5) - hash) + (studentId + dateStr).charCodeAt(i);
    hash |= 0;
  }
  const isAbsent = Math.abs(hash) % 7 === 0; // ~14% absence rate
  const reasons = ABSENCE_REASONS;
  const reason = isAbsent ? reasons[Math.abs(hash) % reasons.length] : '';
  return { status: isAbsent ? 'absent' : 'present', reason };
}

export const SchoolAccessPanel = ({ students, schools, userSchool, userBlock, isLoading, user }: SchoolAccessPanelProps) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [classTab, setClassTab] = useState<ClassTab>('All');
  const [attendance, setAttendance] = useState<Record<string, AttendanceEntry>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showValidation, setShowValidation] = useState(false);

  const dateOptions = useMemo(() => getLast30Days(), []);
  const todayValue = dateOptions[0].value;
  const [selectedDate, setSelectedDate] = useState<string>(todayValue);
  const isViewingPast = selectedDate !== todayValue;

  const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const selectedDateLabel = dateOptions.find(d => d.value === selectedDate)?.label ?? today;

  const assignedSchool = useMemo(() => {
    if (userSchool) return schools.find(s => s.name === userSchool || s.id === userSchool);
    if (userBlock) return schools.find(s => s.block === userBlock);
    return schools[0];
  }, [schools, userSchool, userBlock]);

  const schoolStudents = useMemo(() => {
    if (!assignedSchool) return [];
    return students.filter(s => s.schoolId === assignedSchool.id);
  }, [students, assignedSchool]);

  // Filter by class tab
  const classFilteredStudents = useMemo(() => {
    if (classTab === 'All') return schoolStudents;
    return schoolStudents.filter(s => String(s.class) === classTab);
  }, [schoolStudents, classTab]);

  const filtered = useMemo(() => {
    if (!search) return classFilteredStudents;
    const q = search.toLowerCase();
    return classFilteredStudents.filter(s => s.name.toLowerCase().includes(q) || s.emisId.includes(q));
  }, [classFilteredStudents, search]);

  useMemo(() => setPage(1), [search, classTab]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginatedStudents = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const stats = useMemo(() => {
    const total = schoolStudents.length;
    const high = schoolStudents.filter(s => s.riskCategory === 'High').length;
    const medium = schoolStudents.filter(s => s.riskCategory === 'Medium').length;
    const low = schoolStudents.filter(s => s.riskCategory === 'Low').length;
    const avgAtt = total > 0 ? Math.round(schoolStudents.reduce((a, s) => a + s.attendancePercentage, 0) / total) : 0;
    const tribal = schoolStudents.filter(s => s.tribalStatus);
    const tribalHigh = tribal.filter(s => s.riskCategory === 'High').length;
    const female = schoolStudents.filter(s => s.gender === 'Female');
    const femaleHigh = female.filter(s => s.riskCategory === 'High').length;
    const dropoutFlagged = schoolStudents.filter(s => s.dropoutFlag).length;

    const reasonCounts: Record<string, number> = {};
    schoolStudents.filter(s => s.dropoutFlag && s.dropoutReason).forEach(s => {
      reasonCounts[s.dropoutReason!] = (reasonCounts[s.dropoutReason!] || 0) + 1;
    });
    const reasonData = Object.entries(reasonCounts).map(([name, value]) => ({ name, value }));
    return { total, high, medium, low, avgAtt, tribalTotal: tribal.length, tribalHigh, femaleTotal: female.length, femaleHigh, dropoutFlagged, reasonData };
  }, [schoolStudents]);

  // Attendance summary for current class view
  const attendanceSummary = useMemo(() => {
    const inView = classFilteredStudents;
    let present = 0, absent = 0, unmarked = 0;
    inView.forEach(s => {
      const entry = attendance[s.id];
      if (!entry || entry.status === '') unmarked++;
      else if (entry.status === 'present') present++;
      else absent++;
    });
    return { total: inView.length, present, absent, unmarked };
  }, [classFilteredStudents, attendance]);

  const setStudentAttendance = useCallback((studentId: string, status: AttendanceStatus) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: { status, reason: prev[studentId]?.reason ?? '', touched: true },
    }));
    setSubmitted(false);
  }, []);

  const setStudentReason = useCallback((studentId: string, reason: string) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], reason, touched: true },
    }));
  }, []);

  const handleSave = () => {
    setShowValidation(true);
    // Check for absent students with no reason
    const missingReasons = classFilteredStudents.filter(s => {
      const entry = attendance[s.id];
      return entry?.status === 'absent' && !entry.reason;
    });
    if (missingReasons.length > 0) {
      toast.error(`Please enter reason for ${missingReasons.length} absent student(s) before saving.`);
      return;
    }
    toast.success('Attendance saved successfully! Ready to submit to EMIS.');
  };

  const handleSubmit = async () => {
    setShowValidation(true);
    const missingReasons = classFilteredStudents.filter(s => {
      const entry = attendance[s.id];
      return entry?.status === 'absent' && !entry.reason;
    });
    if (missingReasons.length > 0) {
      toast.error(`Cannot submit: ${missingReasons.length} absent student(s) missing reason.`);
      return;
    }

    // Build summary counts across ALL school students (not just current class filter)
    const presentCount = schoolStudents.filter(s => attendance[s.id]?.status === 'present').length;
    const absentCount  = schoolStudents.filter(s => attendance[s.id]?.status === 'absent').length;
    const markedCount  = presentCount + absentCount;
    const schoolName   = assignedSchool?.name ?? 'School';
    const taluk        = assignedSchool?.block ?? user?.block ?? '';
    const dateStr      = selectedDateLabel;
    const submittedBy  = user?.name ?? 'Teacher';

    // Full per-student record — ALL school students so admins see the complete class list
    const studentRecords = schoolStudents.map(s => ({
      name:    s.name,
      emisId:  s.emisId,
      class:   s.class,
      gender:  s.gender,
      status:  attendance[s.id]?.status || 'unmarked',
      reason:  attendance[s.id]?.reason ?? '',
    }));

    // Store as JSON so the notification panel can render the full report
    const messagePayload = JSON.stringify({
      summary:    `${schoolName} — ${dateStr}: ${presentCount} present, ${absentCount} absent out of ${markedCount} marked. Submitted by ${submittedBy}.`,
      schoolName, dateStr, submittedBy,
      present: presentCount, absent: absentCount, marked: markedCount,
      taluk,
      students: studentRecords,
    });

    const title = `📋 Attendance Report — ${schoolName}`;

    // Insert notifications for headmaster, beo (with taluk), deo, data_entry
    const notificationRows = [
      { target_role: 'headmaster', target_taluk: taluk },
      { target_role: 'beo',        target_taluk: taluk },
      { target_role: 'deo',        target_taluk: null  },
      { target_role: 'data_entry', target_taluk: null  },
    ].map(r => ({
      type:         'attendance_submitted',
      title,
      message:      messagePayload,
      school_name:  schoolName,
      taluk:        taluk || null,
      target_role:  r.target_role,
      target_taluk: r.target_taluk,
      is_read:      false,
      link_url:     '/notifications',
    }));

    const { error } = await supabase.from('notifications').insert(notificationRows);
    if (error) {
      toast.error(`Submission failed: ${error.message}`);
      return;
    }

    setSubmitted(true);
    setShowValidation(false);
    toast.success('✅ Attendance submitted! Headmaster, BEO & DEO have been notified.', { duration: 5000 });
  };

  const topRiskStudents = useMemo(() =>
    [...schoolStudents].sort((a, b) => b.riskScore - a.riskScore).slice(0, 8),
    [schoolStudents]
  );

  const riskPieData = [
    { name: 'High', value: stats.high },
    { name: 'Medium', value: stats.medium },
    { name: 'Low', value: stats.low },
  ];

  if (isLoading) {
    return (
      <div className="space-y-5 animate-fade-in">
        <StatsGridSkeleton count={4} />
        <TableSkeleton rows={10} cols={8} />
      </div>
    );
  }

  if (!assignedSchool) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-center">
        <Building2 className="h-12 w-12 text-muted-foreground/40 mb-3" />
        <p className="text-muted-foreground">No school assigned. Contact your administrator.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* School Info Card */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card p-5 shadow-gov">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <School className="h-6 w-6 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-foreground">{assignedSchool.name}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> Taluk: <span className="font-medium text-foreground">{assignedSchool.block}</span></span>
              <span>District: <span className="font-medium text-foreground">Nilgiris</span></span>
              <span>Type: <span className="font-medium text-foreground">{assignedSchool.type}</span></span>
              <span>Infrastructure: <span className="font-medium text-foreground">{assignedSchool.infrastructureScore}/10</span></span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard title="Total Students" value={stats.total} icon={<Users className="h-5 w-5" />} />
        <StatsCard title="High Risk" value={stats.high} subtitle={`${((stats.high / Math.max(stats.total, 1)) * 100).toFixed(1)}% of total`} icon={<AlertTriangle className="h-5 w-5" />} trend={{ value: 3.2, positive: false }} />
        <StatsCard title="Avg Attendance" value={`${stats.avgAtt}%`} subtitle="School average" icon={<BookOpen className="h-5 w-5" />} />
        <StatsCard title="School Monitored" value={1} subtitle="Government school" icon={<School className="h-5 w-5" />} />
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <h3 className="mb-4 text-sm font-semibold text-foreground">Risk Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={riskPieData} cx="50%" cy="50%" outerRadius={80} innerRadius={45} paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                {riskPieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="lg:col-span-2 rounded-xl border border-border bg-card p-5 shadow-gov">
          <h3 className="mb-4 text-sm font-semibold text-foreground">Top At-Risk Students</h3>
          <div className="space-y-2 max-h-[220px] overflow-y-auto">
            {topRiskStudents.map(s => (
              <div key={s.id} onClick={() => navigate(`/students/${s.id}`)} className="flex items-center justify-between rounded-lg border border-border p-3 cursor-pointer hover:bg-muted/30 transition-colors">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{s.name}</p>
                  <p className="text-xs text-muted-foreground">Class {s.class} — Att: {s.attendancePercentage}%</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-bold text-danger">{s.riskScore}%</span>
                  <RiskBadge category={s.riskCategory} />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* ===== ATTENDANCE ENTRY SECTION ===== */}
      <div className="rounded-xl border-2 border-primary/20 bg-card shadow-gov overflow-hidden">
        {/* Section Header */}
        <div className="gradient-gov px-5 py-4 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-primary-foreground/80" />
            <h3 className="text-sm font-bold text-primary-foreground">
              {isViewingPast ? 'Previous Attendance' : 'Daily Attendance Entry'}
              {isViewingPast && <span className="ml-2 rounded-full bg-amber-400/20 border border-amber-300/30 px-2 py-0.5 text-[11px] font-medium text-amber-200">View Only</span>}
            </h3>
          </div>
          <div className="flex items-center gap-3">
            {/* Date Dropdown */}
            <div className="flex items-center gap-2 rounded-lg bg-white/10 border border-white/20 px-3 py-1.5">
              <Calendar className="h-3.5 w-3.5 text-primary-foreground/70" />
              <select
                value={selectedDate}
                onChange={e => {
                  setSelectedDate(e.target.value);
                  setSubmitted(false);
                  setShowValidation(false);
                }}
                className="bg-transparent text-xs font-semibold text-primary-foreground outline-none cursor-pointer"
              >
                {dateOptions.map(opt => (
                  <option key={opt.value} value={opt.value} className="text-foreground bg-card">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            {/* View/Edit badge */}
            {isViewingPast ? (
              <span className="flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-200 border border-amber-400/30">
                <Eye className="h-3.5 w-3.5" /> Viewing Past Record
              </span>
            ) : submitted ? (
              <span className="flex items-center gap-1.5 rounded-full bg-green-500/20 px-3 py-1 text-xs font-semibold text-green-200 border border-green-400/30">
                <CheckCircle2 className="h-3.5 w-3.5" /> Submitted to EMIS
              </span>
            ) : (
              <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-primary-foreground/70 border border-white/20">
                <Pencil className="h-3.5 w-3.5" /> Entry Mode
              </span>
            )}
          </div>
        </div>

        {/* Class Tabs */}
        <div className="border-b border-border bg-muted/30 px-5 py-2 flex items-center gap-1">
          {CLASS_TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setClassTab(tab)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${classTab === tab
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
            >
              {tab === 'All' ? 'All Classes' : `${tab}th Standard`}
            </button>
          ))}
        </div>

        {/* Attendance Summary Mini-Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 px-5 py-4 bg-muted/20 border-b border-border">
          <div className="rounded-lg border border-border bg-card px-4 py-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10">
              <Users className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Students</p>
              <p className="text-xl font-bold text-foreground">{attendanceSummary.total}</p>
            </div>
          </div>
          <div className="rounded-lg border border-green-200 bg-green-50/50 dark:bg-green-950/20 dark:border-green-800 px-4 py-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-green-500/10">
              <UserCheck className="h-4 w-4 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Present Today</p>
              <p className="text-xl font-bold text-green-600">{attendanceSummary.present}</p>
            </div>
          </div>
          <div className="rounded-lg border border-red-200 bg-red-50/50 dark:bg-red-950/20 dark:border-red-800 px-4 py-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/10">
              <UserX className="h-4 w-4 text-red-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Absent Today</p>
              <p className="text-xl font-bold text-red-600">{attendanceSummary.absent}</p>
            </div>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-800 px-4 py-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Unmarked</p>
              <p className="text-xl font-bold text-amber-600">{attendanceSummary.unmarked}</p>
            </div>
          </div>
        </div>

        {/* Table Controls */}
        <div className="flex items-center justify-between border-b border-border px-5 py-3 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground font-medium">
              {classTab === 'All' ? 'All Students' : `Class ${classTab} Students`}
              <span className="ml-1 text-primary font-bold">({filtered.length})</span>
            </span>
            <button
              onClick={() => {
                exportStudentsToCSV(schoolStudents, `${assignedSchool?.name || 'school'}_students.csv`);
                toast.success(`Exported ${schoolStudents.length} students to CSV`);
              }}
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search by name or EMIS ID..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-sm" />
          </div>
        </div>

        {/* Attendance Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                {['EMIS ID', 'Student Name', 'Class', 'Gender', 'Attendance %', 'Risk Level',
                  isViewingPast ? 'Attendance Record' : "Today's Attendance",
                  'Reason for Absence / Risk Factor', 'Action'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">{h}</th>
                  ))}
              </tr>
            </thead>
            <tbody>
              {paginatedStudents.map(s => {
                // For past dates: use simulated historical data (read-only)
                // For today: use live editable attendance state
                const historical = isViewingPast ? simulateHistoricalStatus(s.id, selectedDate) : null;
                const entry = isViewingPast ? null : attendance[s.id];

                const isAbsent = isViewingPast ? historical!.status === 'absent' : entry?.status === 'absent';
                const isPresent = isViewingPast ? historical!.status === 'present' : entry?.status === 'present';
                const displayReason = isViewingPast ? historical!.reason : (entry?.reason ?? '');
                const missingReason = !isViewingPast && showValidation && isAbsent && !entry?.reason;
                const isHighAbsentee = s.attendancePercentage < 65;

                return (
                  <tr
                    key={s.id}
                    className={`border-b border-border transition-colors ${isAbsent ? 'bg-red-50/30 dark:bg-red-950/10' : isPresent ? 'bg-green-50/30 dark:bg-green-950/10' : 'hover:bg-muted/20'
                      }`}
                  >
                    {/* EMIS ID */}
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{s.emisId}</td>

                    {/* Name + high absentee indicator */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`font-medium ${isHighAbsentee ? 'text-danger' : 'text-foreground'}`}>{s.name}</span>
                        {isHighAbsentee && (
                          <span className="flex items-center gap-0.5 rounded-full bg-danger/10 px-1.5 py-0.5 text-[10px] font-bold text-danger border border-danger/20">
                            <AlertTriangle className="h-2.5 w-2.5" /> High Absentee
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Class */}
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">{s.class}th</span>
                    </td>

                    {/* Gender */}
                    <td className="px-4 py-3 text-muted-foreground text-xs">{s.gender}</td>

                    {/* Attendance % */}
                    <td className={`px-4 py-3 font-bold text-xs ${s.attendancePercentage < 65 ? 'text-danger' : s.attendancePercentage < 80 ? 'text-warning' : 'text-success'}`}>
                      {s.attendancePercentage}%
                    </td>

                    {/* Risk Level */}
                    <td className="px-4 py-3"><RiskBadge category={s.riskCategory} /></td>

                    {/* Attendance — editable today, read-only badge for past */}
                    <td className="px-4 py-3">
                      {isViewingPast ? (
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold border ${isPresent
                          ? 'bg-green-50 border-green-300 text-green-700 dark:bg-green-950/30 dark:text-green-300'
                          : 'bg-red-50 border-red-300 text-red-700 dark:bg-red-950/30 dark:text-red-300'
                          }`}>
                          {isPresent ? '✅ Present' : '❌ Absent'}
                        </span>
                      ) : (
                        <select
                          value={entry?.status ?? ''}
                          onChange={e => setStudentAttendance(s.id, e.target.value as AttendanceStatus)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer outline-none focus:ring-2 ${isPresent
                            ? 'border-green-400 bg-green-50 text-green-700 focus:ring-green-300 dark:bg-green-950/30 dark:text-green-300'
                            : isAbsent
                              ? 'border-red-400 bg-red-50 text-red-700 focus:ring-red-300 dark:bg-red-950/30 dark:text-red-300'
                              : 'border-border bg-background text-muted-foreground focus:ring-primary/30'
                            }`}
                        >
                          <option value="">-- Mark --</option>
                          <option value="present">✅ Present</option>
                          <option value="absent">❌ Absent</option>
                        </select>
                      )}
                    </td>

                    {/* Reason Column */}
                    <td className="px-4 py-3 min-w-[210px]">
                      {isViewingPast ? (
                        isAbsent && displayReason ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/60 px-2.5 py-1.5 text-xs font-medium text-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
                            {displayReason}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground/40 italic">—</span>
                        )
                      ) : (
                        <AnimatePresence>
                          {isAbsent ? (
                            <motion.div
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.15 }}
                            >
                              <select
                                value={entry?.reason ?? ''}
                                onChange={e => setStudentReason(s.id, e.target.value)}
                                className={`w-full rounded-lg border px-2 py-1.5 text-xs outline-none focus:ring-2 transition-all ${missingReason
                                  ? 'border-danger bg-danger/5 text-danger focus:ring-danger/30 ring-1 ring-danger/40'
                                  : entry?.reason
                                    ? 'border-border bg-background text-foreground focus:ring-primary/30'
                                    : 'border-amber-400 bg-amber-50/50 text-amber-700 focus:ring-amber-300 dark:bg-amber-950/20 dark:text-amber-300'
                                  }`}
                              >
                                <option value="">-- Select Reason --</option>
                                {ABSENCE_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
                              </select>
                              {missingReason && (
                                <p className="mt-1 flex items-center gap-1 text-[10px] font-medium text-danger">
                                  <XCircle className="h-3 w-3" /> Reason is required
                                </p>
                              )}
                            </motion.div>
                          ) : (
                            <span className="text-xs text-muted-foreground/40 italic">—</span>
                          )}
                        </AnimatePresence>
                      )}
                    </td>

                    {/* View Action */}
                    <td className="px-4 py-3">
                      <button onClick={() => navigate(`/students/${s.id}`)} className="rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground">
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-muted-foreground">No students found</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-border px-5 py-3">
          <p className="text-xs text-muted-foreground">
            Showing {filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} students
          </p>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed">
              <ChevronLeft className="h-4 w-4" />
            </button>
            {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => {
              let pageNum: number;
              if (totalPages <= 5) pageNum = i + 1;
              else if (page <= 3) pageNum = i + 1;
              else if (page >= totalPages - 2) pageNum = totalPages - 4 + i;
              else pageNum = page - 2 + i;
              return (
                <button key={pageNum} onClick={() => setPage(pageNum)}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-medium transition-colors ${page === pageNum ? 'bg-primary text-primary-foreground' : 'border border-border text-muted-foreground hover:bg-muted'}`}>
                  {pageNum}
                </button>
              );
            })}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Save & Submit Buttons — hidden when viewing a past date */}
        {isViewingPast ? (
          <div className="flex items-center gap-3 border-t border-border bg-amber-50/40 dark:bg-amber-950/10 px-5 py-4">
            <Eye className="h-4 w-4 text-amber-600 shrink-0" />
            <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">
              You are viewing the attendance record for <span className="font-bold">{selectedDateLabel}</span>. Switch to <span className="font-bold">Today</span> in the dropdown above to enter or edit attendance.
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-end gap-3 border-t border-border bg-muted/30 px-5 py-4">
            <button
              onClick={handleSave}
              className="flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-all hover:bg-muted active:scale-95"
            >
              <Save className="h-4 w-4" />
              Save Draft
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitted}
              className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Send className="h-4 w-4" />
              {submitted ? 'Submitted ✓' : 'Submit to EMIS / Admin'}
            </button>
          </div>
        )}
      </div>

      {/* Bottom Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <MapPin className="h-4 w-4" />
            <span className="text-xs font-medium uppercase tracking-wider">Tribal Students</span>
          </div>
          <p className="text-2xl font-bold text-foreground">{stats.tribalTotal}</p>
          <p className="text-xs text-danger font-medium">{stats.tribalHigh} at high risk ({((stats.tribalHigh / Math.max(stats.tribalTotal, 1)) * 100).toFixed(1)}%)</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <TrendingUp className="h-4 w-4" />
            <span className="text-xs font-medium uppercase tracking-wider">Gender Analysis</span>
          </div>
          <p className="text-2xl font-bold text-foreground">{stats.femaleTotal} Female</p>
          <p className="text-xs text-danger font-medium">{stats.femaleHigh} at high risk ({((stats.femaleHigh / Math.max(stats.femaleTotal, 1)) * 100).toFixed(1)}%)</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <AlertTriangle className="h-4 w-4" />
            <span className="text-xs font-medium uppercase tracking-wider">Dropout Flagged</span>
          </div>
          <p className="text-2xl font-bold text-foreground">{stats.dropoutFlagged}</p>
          <p className="text-xs text-muted-foreground">Students flagged for dropout</p>
        </div>
      </div>
    </div>
  );
};

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Users, School, AlertTriangle, TrendingUp, BookOpen, MapPin, Database, FileCheck, Clock, CheckCircle } from 'lucide-react';
import { useStudents, useSchools, useStudentsBySchool, useStudentsByBlock, useSchoolsByBlock, useSchoolById, useInterventions, blockList } from '@/hooks/useEmisData';
import { useAuth } from '@/contexts/AuthContext';
import { StatsCard } from '@/components/shared/StatsCard';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { SchoolAccessPanel } from '@/components/dashboard/SchoolAccessPanel';
import { StatsGridSkeleton, ChartSkeleton } from '@/components/shared/DashboardSkeleton';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useIsSchoolRole, useSchoolId, useIsBeoRole, useBeoTaluk } from '@/hooks/useSchoolAccess';

const COLORS = ['hsl(0,72%,51%)', 'hsl(38,90%,55%)', 'hsl(145,60%,40%)'];

const Dashboard = () => {
  const { user } = useAuth();
  const isSchoolLevel = useIsSchoolRole();
  const isBeo = useIsBeoRole();
  const selectedTaluk = useBeoTaluk();
  const schoolId = useSchoolId();

  const { data: schoolStudents = [], isLoading: schoolStudentsLoading } = useStudentsBySchool(schoolId);
  const { data: assignedSchool, isLoading: assignedSchoolLoading } = useSchoolById(schoolId);
  const { data: talukStudents = [], isLoading: talukStudentsLoading } = useStudentsByBlock(selectedTaluk);
  const { data: talukSchools = [], isLoading: talukSchoolsLoading } = useSchoolsByBlock(selectedTaluk);
  const { data: allStudents = [], isLoading: studentsLoading } = useStudents();
  const { data: schools = [], isLoading: schoolsLoading } = useSchools();
  const { data: allInterventions = [] } = useInterventions();

  const students = isSchoolLevel ? schoolStudents : isBeo ? talukStudents : allStudents;
  const displaySchools = isBeo ? talukSchools : schools;
  const loading = isSchoolLevel
    ? (schoolStudentsLoading || assignedSchoolLoading)
    : isBeo
      ? (talukStudentsLoading || talukSchoolsLoading)
      : (studentsLoading || schoolsLoading);

  // Filter interventions by role
  const studentIds = useMemo(() => new Set(students.map(s => s.id)), [students]);
  const interventions = useMemo(() => {
    if (isSchoolLevel || isBeo) return allInterventions.filter(i => studentIds.has(i.studentId));
    return allInterventions;
  }, [allInterventions, isSchoolLevel, isBeo, studentIds]);

  const handleSeed = async () => {
    toast.info('Seeding database... This may take a minute.');
    try {
      const { data, error } = await supabase.functions.invoke('seed-database');
      if (error) throw error;
      toast.success(data?.message || 'Database seeded successfully!');
      window.location.reload();
    } catch (e: any) {
      toast.error(`Seed failed: ${e.message}`);
    }
  };

  const stats = useMemo(() => {
    if (isSchoolLevel) return null;
    const total = students.length;
    if (total === 0) return null;
    const high = students.filter(s => s.riskCategory === 'High').length;
    const medium = students.filter(s => s.riskCategory === 'Medium').length;
    const low = students.filter(s => s.riskCategory === 'Low').length;
    const tribal = students.filter(s => s.tribalStatus);
    const tribalHigh = tribal.filter(s => s.riskCategory === 'High').length;
    const female = students.filter(s => s.gender === 'Female');
    const femaleHigh = female.filter(s => s.riskCategory === 'High').length;
    const avgAttendance = Math.round(students.reduce((a, s) => a + s.attendancePercentage, 0) / total);

    // For BEO: school-wise risk; for DEO: block-wise risk
    const groupKey = isBeo ? 'schoolName' : 'block';
    const groupList = isBeo
      ? [...new Set(students.map(s => s.schoolName))]
      : blockList.filter(b => students.some(s => s.block === b));

    const groupData = groupList.map(g => {
      const gs = students.filter(s => (s as any)[groupKey] === g);
      return { name: g, total: gs.length, high: gs.filter(s => s.riskCategory === 'High').length, medium: gs.filter(s => s.riskCategory === 'Medium').length, low: gs.filter(s => s.riskCategory === 'Low').length };
    }).filter(b => b.total > 0);

    const reasonCounts: Record<string, number> = {};
    students.filter(s => s.dropoutFlag && s.dropoutReason).forEach(s => {
      reasonCounts[s.dropoutReason!] = (reasonCounts[s.dropoutReason!] || 0) + 1;
    });
    const reasonData = Object.entries(reasonCounts).map(([name, value]) => ({ name, value }));

    return { total, high, medium, low, tribalHigh, tribalTotal: tribal.length, femaleHigh, femaleTotal: female.length, avgAttendance, groupData, reasonData };
  }, [students, isSchoolLevel, isBeo]);

  // School-level view
  if (isSchoolLevel) {
    return (
      <SchoolAccessPanel
        students={schoolStudents}
        schools={assignedSchool ? [assignedSchool] : []}
        userSchool={user?.school}
        userBlock={user?.selectedTaluk}
        isLoading={loading}
        user={user}
      />
    );
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <StatsGridSkeleton count={4} />
        <div className="grid gap-6 lg:grid-cols-3">
          <ChartSkeleton />
          <div className="lg:col-span-2"><ChartSkeleton /></div>
        </div>
      </div>
    );
  }

  if (!stats || students.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-center space-y-4">
        <Database className="h-16 w-16 text-muted-foreground/40" />
        <h2 className="text-xl font-bold text-foreground">Database is empty</h2>
        <p className="text-sm text-muted-foreground">Seed the database with the EMIS dataset to get started.</p>
        <button onClick={handleSeed} className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors">
          Seed Database
        </button>
      </div>
    );
  }

  const riskPieData = [
    { name: 'High', value: stats.high },
    { name: 'Medium', value: stats.medium },
    { name: 'Low', value: stats.low },
  ];

  const topRiskStudents = [...students].sort((a, b) => b.riskScore - a.riskScore).slice(0, 8);
  const chartTitle = isBeo ? `${selectedTaluk} School-wise Risk Analysis` : 'Block-wise Risk Analysis';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard title="Total Students" value={stats.total} subtitle={`Across ${displaySchools.length} schools`} icon={<Users className="h-5 w-5" />} />
        <StatsCard title="High Risk" value={stats.high} subtitle={`${((stats.high / stats.total) * 100).toFixed(1)}% of total`} icon={<AlertTriangle className="h-5 w-5" />} trend={{ value: 3.2, positive: false }} />
        <StatsCard title="Avg Attendance" value={`${stats.avgAttendance}%`} subtitle={isBeo ? 'Taluk average' : 'District average'} icon={<BookOpen className="h-5 w-5" />} trend={{ value: 1.5, positive: true }} />
        <StatsCard title="Schools Monitored" value={displaySchools.length} subtitle="Government schools" icon={<School className="h-5 w-5" />} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <div className="flex items-center gap-2 text-muted-foreground mb-2"><AlertTriangle className="h-4 w-4" /><span className="text-xs font-medium uppercase tracking-wider">High Risk Students</span></div>
          <p className="text-2xl font-bold text-danger">{stats.high}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <div className="flex items-center gap-2 text-muted-foreground mb-2"><FileCheck className="h-4 w-4" /><span className="text-xs font-medium uppercase tracking-wider">Verifications</span></div>
          <p className="text-2xl font-bold text-primary">{interventions.filter(i => i.status === 'Completed').length}</p>
          <p className="text-xs text-muted-foreground">Submitted</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <div className="flex items-center gap-2 text-muted-foreground mb-2"><Clock className="h-4 w-4" /><span className="text-xs font-medium uppercase tracking-wider">Pending Actions</span></div>
          <p className="text-2xl font-bold text-warning">{interventions.filter(i => i.status === 'Pending' || i.status === 'In Progress').length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <div className="flex items-center gap-2 text-muted-foreground mb-2"><CheckCircle className="h-4 w-4" /><span className="text-xs font-medium uppercase tracking-wider">Completed</span></div>
          <p className="text-2xl font-bold text-success">{interventions.filter(i => i.status === 'Completed').length}</p>
        </div>
      </div>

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

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="col-span-1 rounded-xl border border-border bg-card p-5 shadow-gov lg:col-span-2">
          <h3 className="mb-4 text-sm font-semibold text-foreground">{chartTitle}</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.groupData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,88%)" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={isBeo ? -20 : 0} textAnchor={isBeo ? 'end' : 'middle'} height={isBeo ? 60 : 30} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend iconSize={10} wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="high" name="High" fill={COLORS[0]} radius={[3, 3, 0, 0]} />
              <Bar dataKey="medium" name="Medium" fill={COLORS[1]} radius={[3, 3, 0, 0]} />
              <Bar dataKey="low" name="Low" fill={COLORS[2]} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {stats.reasonData.length > 0 && (
          <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
            <h3 className="mb-4 text-sm font-semibold text-foreground">Dropout Reasons</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={stats.reasonData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {stats.reasonData.map((_, i) => <Cell key={i} fill={['hsl(0,72%,51%)', 'hsl(38,90%,55%)', 'hsl(215,65%,25%)', 'hsl(175,45%,40%)', 'hsl(280,60%,50%)', 'hsl(20,80%,50%)', 'hsl(145,60%,40%)', 'hsl(330,60%,50%)'][i % 8]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <h3 className="mb-4 text-sm font-semibold text-foreground">Top At-Risk Students</h3>
          <div className="space-y-2 max-h-[260px] overflow-y-auto">
            {topRiskStudents.map(s => (
              <div key={s.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{s.name}</p>
                  <p className="text-xs text-muted-foreground">Class {s.class} — {s.schoolName}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-bold text-danger">{s.riskScore}%</span>
                  <RiskBadge category={s.riskCategory} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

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
          <p className="text-2xl font-bold text-foreground">{students.filter(s => s.dropoutFlag).length}</p>
          <p className="text-xs text-muted-foreground">Students flagged for dropout</p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

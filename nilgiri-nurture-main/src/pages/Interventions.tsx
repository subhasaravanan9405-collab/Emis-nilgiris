import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useInterventions, useStudents, useStudentsBySchool, useStudentsByBlock } from '@/hooks/useEmisData';
import { useIsSchoolRole, useSchoolId, useIsBeoRole, useBeoTaluk } from '@/hooks/useSchoolAccess';
import { useAuth } from '@/contexts/AuthContext';
import { Shield, CheckCircle, Clock, AlertCircle, Bell, ArrowLeft, Send, Eye, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { StatsGridSkeleton, CardListSkeleton } from '@/components/shared/DashboardSkeleton';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { useVerificationDocsByStudent } from '@/hooks/useVerificationDocs';
import { useInterventionActionsByStudent, useTakeAction, useCompleteAction } from '@/hooks/useInterventionActions';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import type { Student } from '@/types/emis';

const STATUS_FLOW = ['High Risk Detected', 'Verification Submitted', 'Under Review', 'Action Initiated', 'Action Completed'];

const StudentInterventionDetail = ({ student, onBack }: { student: Student; onBack: () => void }) => {
  const { user } = useAuth();
  const isAdminRole = user?.role === 'deo' || user?.role === 'beo' || user?.role === 'data_entry';
  const isSchoolRole = user?.role === 'headmaster' || user?.role === 'teacher';
  const { data: verDocs = [] } = useVerificationDocsByStudent(student.id);
  const { data: actions = [] } = useInterventionActionsByStudent(student.id);
  const takeAction = useTakeAction();
  const completeAction = useCompleteAction();
  const [remarks, setRemarks] = useState('');

  const latestStatus = actions.length > 0 ? actions[0].status : 'High Risk Detected';
  const currentIdx = STATUS_FLOW.indexOf(latestStatus);

  const handleTakeAction = async () => {
    if (!remarks.trim() || !user) return;
    try {
      await takeAction.mutateAsync({
        studentId: student.id,
        actionBy: user.name,
        actionRole: user.role,
        remarks,
        studentName: student.name,
        schoolName: student.schoolName,
        taluk: student.block,
      });
      toast.success('Action initiated successfully');
      setRemarks('');
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleComplete = async () => {
    if (!remarks.trim() || !user) return;
    try {
      await completeAction.mutateAsync({
        studentId: student.id,
        actionBy: user.name,
        actionRole: user.role,
        remarks,
        studentName: student.name,
        schoolName: student.schoolName,
        taluk: student.block,
      });
      toast.success('Action marked as completed');
      setRemarks('');
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="h-4 w-4" /> Back to Interventions
      </button>

      {/* Student header */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-gov">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary text-lg font-bold">{student.name.charAt(0)}</div>
          <div>
            <h2 className="text-lg font-bold text-foreground">{student.name}</h2>
            <p className="text-xs text-muted-foreground">EMIS: {student.emisId} · Class {student.class}-{student.section}</p>
            <p className="text-xs text-muted-foreground">{student.schoolName} · {student.block}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-2xl font-bold text-danger">{student.riskScore}%</span>
          <RiskBadge category={student.riskCategory} size="lg" />
        </div>
      </div>

      {/* Case Status Workflow */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
        <h3 className="text-sm font-semibold text-foreground mb-3">Case Status</h3>
        <div className="flex items-center gap-1 overflow-x-auto pb-2">
          {STATUS_FLOW.map((status, i) => (
            <div key={status} className="flex items-center gap-1">
              <div className={`rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                i <= currentIdx ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              }`}>{status}</div>
              {i < STATUS_FLOW.length - 1 && <div className={`h-0.5 w-4 ${i < currentIdx ? 'bg-primary' : 'bg-border'}`} />}
            </div>
          ))}
        </div>
      </div>

      {/* Student Details Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Attendance', value: `${student.attendancePercentage}%`, danger: student.attendancePercentage < 65 },
          { label: 'Marks', value: `${student.currentMarksPercentage}%`, danger: student.currentMarksPercentage < 40 },
          { label: 'Income', value: student.parentIncomeCategory, danger: student.parentIncomeCategory === 'BPL' },
          { label: 'Distance', value: `${student.distanceFromSchool} km`, danger: student.distanceFromSchool > 10 },
        ].map(f => (
          <div key={f.label} className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{f.label}</p>
            <p className={`text-lg font-bold ${f.danger ? 'text-danger' : 'text-foreground'}`}>{f.value}</p>
          </div>
        ))}
      </div>

      {/* Risk Factors */}
      {student.riskFactors.length > 0 && (
        <div className="flex flex-wrap gap-2 rounded-xl border border-danger/20 bg-danger/5 p-4">
          {student.riskFactors.map(f => (
            <span key={f} className="rounded-full bg-danger/10 px-3 py-1 text-xs font-medium text-danger">{f}</span>
          ))}
        </div>
      )}

      {/* Verification Documents */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
        <h3 className="text-sm font-semibold text-foreground mb-3">Verification & Documents ({verDocs.length})</h3>
        {verDocs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No verification documents submitted yet.</p>
        ) : (
          <div className="space-y-2">
            {verDocs.map(d => (
              <div key={d.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{d.verificationType}</p>
                  <p className="text-xs text-muted-foreground">{d.fileName} · {d.comments}</p>
                  <p className="text-[10px] text-muted-foreground">By {d.submittedBy} · {d.submittedSchool} · {new Date(d.createdAt).toLocaleString()}</p>
                  <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium mt-1 ${
                    d.status === 'Submitted' ? 'bg-primary/10 text-primary' : 'bg-success/10 text-success'
                  }`}>{d.status}</span>
                </div>
                <div className="flex gap-2 shrink-0">
                  {d.fileUrl && (
                    <>
                      <a href={d.fileUrl} target="_blank" rel="noopener noreferrer" className="rounded border border-border p-1.5 hover:bg-muted"><Eye className="h-3.5 w-3.5" /></a>
                      <a href={d.fileUrl} download className="rounded border border-border p-1.5 hover:bg-muted"><Download className="h-3.5 w-3.5" /></a>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Action History */}
      {actions.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <h3 className="text-sm font-semibold text-foreground mb-3">Action History</h3>
          <div className="space-y-2">
            {actions.map(a => (
              <div key={a.id} className="rounded-lg border border-border p-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">{a.actionType}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    a.status === 'Action Completed' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
                  }`}>{a.status}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{a.remarks}</p>
                <p className="text-[10px] text-muted-foreground mt-1">By {a.actionBy} ({a.actionRole}) · {new Date(a.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Take Action / Complete Action */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
        <h3 className="text-sm font-semibold text-foreground mb-3">
          {isAdminRole ? 'Take Action' : 'Mark Action Completed'}
        </h3>
        <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Enter remarks or instructions..." rows={3} className="mb-3" />
        <div className="flex gap-3">
          {isAdminRole && (
            <button onClick={handleTakeAction} disabled={!remarks.trim() || takeAction.isPending}
              className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors">
              <Send className="h-4 w-4" /> {takeAction.isPending ? 'Sending...' : 'Take Action'}
            </button>
          )}
          {isSchoolRole && (
            <button onClick={handleComplete} disabled={!remarks.trim() || completeAction.isPending}
              className="flex items-center gap-2 rounded-lg bg-success px-5 py-2 text-sm font-medium text-white hover:bg-success/90 disabled:opacity-50 transition-colors">
              <CheckCircle className="h-4 w-4" /> {completeAction.isPending ? 'Completing...' : 'Action Completed'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const Interventions = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSchoolRole = useIsSchoolRole();
  const schoolId = useSchoolId();
  const isBeo = useIsBeoRole();
  const beoTaluk = useBeoTaluk();
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const { data: allInterventions = [], isLoading: intLoading } = useInterventions();
  const { data: allStudents = [], isLoading: allStudLoading } = useStudents();
  const { data: schoolStudents = [], isLoading: schoolStudLoading } = useStudentsBySchool(schoolId);
  const { data: talukStudents = [], isLoading: talukStudLoading } = useStudentsByBlock(beoTaluk);

  const students = isSchoolRole ? schoolStudents : isBeo ? talukStudents : allStudents;
  const studLoading = isSchoolRole ? schoolStudLoading : isBeo ? talukStudLoading : allStudLoading;

  const schoolStudentIds = useMemo(() => new Set(students.map(s => s.id)), [students]);

  const highRiskForIntervention = useMemo(() => {
    if (!isSchoolRole) return [];
    return [...students]
      .filter(s => s.riskCategory === 'High')
      .sort((a, b) => b.riskScore - a.riskScore)
      .slice(0, 30);
  }, [students, isSchoolRole]);

  const interventions = useMemo(() => {
    if (isSchoolRole || isBeo) return allInterventions.filter(i => schoolStudentIds.has(i.studentId));
    return allInterventions;
  }, [allInterventions, isSchoolRole, isBeo, schoolStudentIds]);

  if (intLoading || studLoading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <StatsGridSkeleton count={3} />
        <CardListSkeleton count={6} />
      </div>
    );
  }

  if (selectedStudent) {
    return <StudentInterventionDetail student={selectedStudent} onBack={() => setSelectedStudent(null)} />;
  }

  const pending = interventions.filter(i => i.status === 'Pending');
  const inProgress = interventions.filter(i => i.status === 'In Progress');
  const completed = interventions.filter(i => i.status === 'Completed');

  const statusConfig: Record<string, { icon: JSX.Element; color: string; bg: string }> = {
    Pending: { icon: <AlertCircle className="h-4 w-4" />, color: 'text-warning', bg: 'bg-warning/10' },
    'In Progress': { icon: <Clock className="h-4 w-4" />, color: 'text-primary', bg: 'bg-primary/10' },
    Completed: { icon: <CheckCircle className="h-4 w-4" />, color: 'text-success', bg: 'bg-success/10' },
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {isBeo && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm font-semibold text-foreground">Interventions for <span className="text-primary">{beoTaluk}</span> Taluk schools</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {[{ label: 'Pending', count: pending.length, color: 'text-warning' },
          { label: 'In Progress', count: inProgress.length, color: 'text-primary' },
          { label: 'Completed', count: completed.length, color: 'text-success' }
        ].map(s => (
          <div key={s.label} className="rounded-xl border border-border bg-card p-5 shadow-gov text-center">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{s.label}</p>
            <p className={`text-3xl font-bold mt-1 ${s.color}`}>{s.count}</p>
          </div>
        ))}
      </div>

      {isSchoolRole && highRiskForIntervention.length > 0 && (
        <div className="rounded-xl border border-danger/30 bg-card shadow-gov overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border bg-danger/5 px-5 py-3">
            <Bell className="h-4 w-4 text-danger" />
            <h3 className="text-sm font-semibold text-foreground">High-Risk Students — Intervention Required ({highRiskForIntervention.length})</h3>
          </div>
          <div className="divide-y divide-border max-h-[400px] overflow-y-auto">
            {highRiskForIntervention.map(s => (
              <div key={s.id} onClick={() => setSelectedStudent(s)}
                className="flex items-center justify-between p-4 hover:bg-muted/20 transition-colors cursor-pointer">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{s.name}</p>
                  <p className="text-xs text-muted-foreground">Class {s.class}-{s.section} · Attendance: {s.attendancePercentage}% · Marks: {s.currentMarksPercentage}%</p>
                  <p className="text-xs text-danger mt-0.5">Risk factors: {s.riskFactors.slice(0, 3).join(', ')}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-bold text-danger">{s.riskScore}%</span>
                  <RiskBadge category={s.riskCategory} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card shadow-gov overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border bg-muted/30 px-5 py-3">
          <Shield className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">All Interventions</h3>
        </div>
        <div className="divide-y divide-border">
          {interventions.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">No interventions found</div>
          ) : interventions.map((intervention, i) => {
            const student = students.find(s => s.id === intervention.studentId);
            const cfg = statusConfig[intervention.status] || statusConfig.Pending;
            return (
              <motion.div key={intervention.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                className="flex items-start gap-4 p-4 hover:bg-muted/20 transition-colors cursor-pointer"
                onClick={() => student && setSelectedStudent(student)}
              >
                <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cfg.bg} ${cfg.color}`}>
                  {cfg.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-foreground">{intervention.type}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${cfg.bg} ${cfg.color}`}>{intervention.status}</span>
                  </div>
                  {student && <p className="text-xs text-muted-foreground mt-0.5">Student: {student.name} · {student.schoolName}</p>}
                  <p className="text-xs text-muted-foreground mt-1">{intervention.notes}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">{intervention.date} · Officer: {intervention.officer}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Interventions;

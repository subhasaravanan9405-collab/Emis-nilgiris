import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, User, BookOpen, MapPin, Phone, AlertTriangle, Brain, TrendingDown } from 'lucide-react';
import { useStudent, useRiskPrediction, useInterventionsByStudent } from '@/hooks/useEmisData';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Progress } from '@/components/ui/progress';
import VerificationModule from '@/components/student/VerificationModule';

const StudentProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: student, isLoading: studentLoading } = useStudent(id);
  const { data: prediction } = useRiskPrediction();
  const { data: interventions = [] } = useInterventionsByStudent(student?.id);

  if (studentLoading) return <div className="p-8 text-center text-muted-foreground">Loading student...</div>;
  if (!student) return <div className="p-8 text-center text-muted-foreground">Student not found</div>;

  const featureData = (prediction?.featureImportance || []).map(f => ({ ...f, importance: Math.round(f.importance * 100) }));

  const Section = ({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) => (
    <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
      <div className="mb-4 flex items-center gap-2">
        <span className="text-primary">{icon}</span>
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      </div>
      {children}
    </div>
  );

  const Field = ({ label, value, danger }: { label: string; value: string | number; danger?: boolean }) => (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-sm font-medium ${danger ? 'text-danger' : 'text-foreground'}`}>{value}</p>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="h-4 w-4" /> Back to Students
      </button>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-card p-6 shadow-gov">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary text-lg font-bold">
            {student.name.charAt(0)}
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">{student.name}</h2>
            <p className="text-sm text-muted-foreground">EMIS: {student.emisId} · Class {student.class}-{student.section}</p>
            <p className="text-xs text-muted-foreground">{student.schoolName}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Risk Score</p>
            <p className="text-3xl font-bold text-foreground">{student.riskScore}</p>
          </div>
          <RiskBadge category={student.riskCategory} size="lg" />
        </div>
      </motion.div>

      {student.riskFactors.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-danger/20 bg-danger/5 p-4">
          <AlertTriangle className="h-4 w-4 text-danger shrink-0" />
          <span className="text-sm font-medium text-danger mr-2">Risk Factors:</span>
          {student.riskFactors.map(f => (
            <span key={f} className="rounded-full bg-danger/10 px-3 py-1 text-xs font-medium text-danger">{f}</span>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Personal Information" icon={<User className="h-4 w-4" />}>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Gender" value={student.gender} />
            <Field label="Age" value={student.age} />
            <Field label="Date of Birth" value={student.dob} />
            <Field label="Community" value={`${student.community}${student.tribalStatus ? ' (Tribal)' : ''}`} />
            <Field label="Parent Name" value={student.parentName} />
            <Field label="Mobile Number" value={student.mobile} />
            <Field label="Email ID" value={student.email} />
            <Field label="Block / Taluk" value={student.block} />
            <div className="col-span-2"><Field label="Address" value={student.address} /></div>
            <div className="col-span-2"><Field label="Currently Studying School" value={student.schoolName} /></div>
          </div>
        </Section>

        <Section title="Academic Performance" icon={<BookOpen className="h-4 w-4" />}>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Current Marks" value={`${student.currentMarksPercentage}%`} danger={student.currentMarksPercentage < 40} />
            <Field label="Previous Result" value={student.previousYearResult} danger={student.previousYearResult === 'Fail'} />
            <Field label="Failed Subjects" value={student.failedSubjectsCount} danger={student.failedSubjectsCount > 0} />
            <Field label="Attendance" value={`${student.attendancePercentage}%`} danger={student.attendancePercentage < 65} />
            <div className="col-span-2">
              <p className="text-xs text-muted-foreground mb-1">Attendance Progress</p>
              <Progress value={student.attendancePercentage} className="h-2" />
              <p className="text-xs text-muted-foreground mt-1">{student.presentDays} / {student.totalWorkingDays} days</p>
            </div>
          </div>
        </Section>

        <Section title="Socio-Economic Details" icon={<MapPin className="h-4 w-4" />}>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Parent Occupation" value={student.parentOccupation} />
            <Field label="Income Category" value={student.parentIncomeCategory} danger={student.parentIncomeCategory === 'BPL'} />
            <Field label="Single Parent" value={student.singleParent ? 'Yes' : 'No'} />
            <Field label="Siblings" value={student.siblings} />
            <Field label="Distance from School" value={`${student.distanceFromSchool} km`} danger={student.distanceFromSchool > 10} />
            <Field label="Transport Facility" value={student.transportFacility ? 'Available' : 'Not Available'} danger={!student.transportFacility} />
          </div>
        </Section>

        <Section title="ML Dropout Prediction" icon={<Brain className="h-4 w-4" />}>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <Field label="Dropout Probability" value={`${student.riskScore}%`} danger={student.riskScore >= 65} />
            <Field label="Continuation Probability" value={`${student.continuationProbability}%`} />
            <Field label="Status" value={student.continuationStatus} />
            <Field label="Model Accuracy" value={`${prediction?.modelAccuracy || 0}%`} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-2">Feature Importance</p>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={featureData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,88%)" />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="feature" tick={{ fontSize: 10 }} width={100} />
                <Tooltip />
                <Bar dataKey="importance" fill="hsl(215,65%,25%)" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>
      </div>

      {interventions.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <div className="mb-4 flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Intervention History</h3>
          </div>
          <div className="space-y-3">
            {interventions.map(i => (
              <div key={i.id} className="flex items-start gap-3 rounded-lg border border-border p-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-foreground">{i.type}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      i.status === 'Completed' ? 'bg-success/10 text-success' :
                      i.status === 'In Progress' ? 'bg-warning/10 text-warning' :
                      'bg-muted text-muted-foreground'
                    }`}>{i.status}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{i.notes}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">{i.date} · {i.officer}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <VerificationModule student={student} />
    </div>
  );
};

export default StudentProfile;

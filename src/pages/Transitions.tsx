import { motion } from 'framer-motion';
import { useStudents, useStudentsBySchool, useStudentsByBlock } from '@/hooks/useEmisData';
import { useIsSchoolRole, useSchoolId, useIsBeoRole, useBeoTaluk } from '@/hooks/useSchoolAccess';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { useNavigate } from 'react-router-dom';
import { StatsCard } from '@/components/shared/StatsCard';
import { ArrowRightLeft, CheckCircle2, XCircle, HelpCircle } from 'lucide-react';
import { StatsGridSkeleton, CardListSkeleton } from '@/components/shared/DashboardSkeleton';

const Transitions = () => {
  const navigate = useNavigate();
  const isSchoolRole = useIsSchoolRole();
  const schoolId = useSchoolId();
  const isBeo = useIsBeoRole();
  const beoTaluk = useBeoTaluk();

  const { data: allStudents = [], isLoading: allLoading } = useStudents();
  const { data: schoolStudents = [], isLoading: schoolLoading } = useStudentsBySchool(schoolId);
  const { data: talukStudents = [], isLoading: talukLoading } = useStudentsByBlock(beoTaluk);

  const students = isSchoolRole ? schoolStudents : isBeo ? talukStudents : allStudents;
  const isLoading = isSchoolRole ? schoolLoading : isBeo ? talukLoading : allLoading;

  if (isLoading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <StatsGridSkeleton count={4} />
        <CardListSkeleton count={4} />
      </div>
    );
  }

  const class10 = students.filter(s => s.class === 10);
  const continuing = class10.filter(s => s.continuationStatus === 'Continuing');
  const discontinued = class10.filter(s => s.continuationStatus === 'Discontinued');
  const unknown = class10.filter(s => s.continuationStatus === 'Unknown');

  return (
    <div className="space-y-6 animate-fade-in">
      {isBeo && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm font-semibold text-foreground">Post-10th tracking for <span className="text-primary">{beoTaluk}</span> Taluk schools</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-4">
        <StatsCard title="Class 10 Students" value={class10.length} icon={<ArrowRightLeft className="h-5 w-5" />} />
        <StatsCard title="Continuing to 11th" value={continuing.length} subtitle={`${((continuing.length / Math.max(class10.length, 1)) * 100).toFixed(0)}%`} icon={<CheckCircle2 className="h-5 w-5" />} />
        <StatsCard title="Discontinued" value={discontinued.length} icon={<XCircle className="h-5 w-5" />} />
        <StatsCard title="Status Unknown" value={unknown.length} icon={<HelpCircle className="h-5 w-5" />} />
      </div>

      {[{ title: 'Students with Unknown Status (Require Follow-up)', list: unknown, color: 'border-warning/30' },
        { title: 'Discontinued Students', list: discontinued, color: 'border-danger/30' }
      ].map(section => section.list.length > 0 && (
        <motion.div key={section.title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`rounded-xl border ${section.color} bg-card p-5 shadow-gov`}>
          <h3 className="text-sm font-semibold text-foreground mb-3">{section.title}</h3>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {section.list.map(s => (
              <div key={s.id} onClick={() => navigate(`/students/${s.id}`)}
                className="flex items-center justify-between rounded-lg border border-border p-3 cursor-pointer hover:bg-muted/30 transition-colors">
                <div>
                  <p className="text-sm font-medium text-foreground">{s.name}</p>
                  <p className="text-xs text-muted-foreground">{s.schoolName} · Continuation: {s.continuationProbability}%</p>
                </div>
                <RiskBadge category={s.riskCategory} />
              </div>
            ))}
          </div>
        </motion.div>
      ))}
    </div>
  );
};

export default Transitions;

import { motion } from 'framer-motion';
import { AlertTriangle, Bell, UserX, MapPin, Heart } from 'lucide-react';
import { useStudents, useStudentsBySchool, useStudentsByBlock } from '@/hooks/useEmisData';
import { useIsSchoolRole, useSchoolId, useIsBeoRole, useBeoTaluk } from '@/hooks/useSchoolAccess';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { useNavigate } from 'react-router-dom';
import { CardListSkeleton } from '@/components/shared/DashboardSkeleton';

const Alerts = () => {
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
    return <div className="space-y-6 animate-fade-in"><CardListSkeleton count={4} /></div>;
  }

  const earlyMarriageRisk = students.filter(s =>
    s.gender === 'Female' && s.age >= 15 && s.age <= 17 && s.parentIncomeCategory === 'BPL'
  );
  const workRisk = students.filter(s =>
    s.gender === 'Male' && ['Daily Wage Labor', 'Tea Estate Worker'].includes(s.parentOccupation) && s.attendancePercentage < 65
  );
  const migrationRisk = students.filter(s =>
    ['Gudalur', 'Pandalur'].includes(s.block) && s.riskScore >= 50
  );
  const remoteRisk = students.filter(s =>
    s.distanceFromSchool > 10 && !s.transportFacility
  );

  const sections = [
    { title: 'Early Marriage Risk', icon: <Heart className="h-4 w-4" />, students: earlyMarriageRisk, desc: 'Female students aged 15–17 from BPL families', color: 'border-danger/30 bg-danger/5' },
    { title: 'Child Labor / Work Risk', icon: <UserX className="h-4 w-4" />, students: workRisk, desc: 'Male students with daily-wage parents and declining attendance', color: 'border-warning/30 bg-warning/5' },
    { title: 'Migration Risk', icon: <MapPin className="h-4 w-4" />, students: migrationRisk, desc: 'Students in border blocks (Gudalur & Pandalur) with elevated risk', color: 'border-primary/30 bg-primary/5' },
    { title: 'Remote Area Risk', icon: <AlertTriangle className="h-4 w-4" />, students: remoteRisk, desc: 'Distance > 10km with no transport facility', color: 'border-secondary/30 bg-secondary/5' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {isBeo && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm font-semibold text-foreground">Early warnings for <span className="text-primary">{beoTaluk}</span> Taluk schools</p>
        </div>
      )}

      <div className="flex items-center gap-3 rounded-xl border border-warning/30 bg-warning/5 p-4">
        <Bell className="h-5 w-5 text-warning shrink-0" />
        <div>
          <p className="text-sm font-semibold text-foreground">Active Alerts</p>
          <p className="text-xs text-muted-foreground">
            {earlyMarriageRisk.length + workRisk.length + migrationRisk.length + remoteRisk.length} students flagged across 4 risk categories
          </p>
        </div>
      </div>

      {sections.map((section, i) => (
        <motion.div key={section.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
          className={`rounded-xl border p-5 ${section.color}`}>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-foreground">{section.icon}</span>
            <h3 className="text-sm font-bold text-foreground">{section.title}</h3>
            <span className="ml-auto rounded-full bg-foreground/10 px-2 py-0.5 text-xs font-semibold text-foreground">{section.students.length}</span>
          </div>
          <p className="text-xs text-muted-foreground mb-3">{section.desc}</p>
          {section.students.length > 0 ? (
            <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
              {section.students.slice(0, 10).map(s => (
                <div key={s.id} onClick={() => navigate(`/students/${s.id}`)}
                  className="flex items-center justify-between rounded-lg bg-card border border-border p-3 cursor-pointer hover:shadow-gov transition-shadow">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{s.name}</p>
                    <p className="text-xs text-muted-foreground">Class {s.class} · {s.block} · Age {s.age}</p>
                  </div>
                  <RiskBadge category={s.riskCategory} />
                </div>
              ))}
              {section.students.length > 10 && (
                <p className="text-xs text-muted-foreground text-center pt-1">+{section.students.length - 10} more students</p>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground italic">No students in this category</p>
          )}
        </motion.div>
      ))}
    </div>
  );
};

export default Alerts;

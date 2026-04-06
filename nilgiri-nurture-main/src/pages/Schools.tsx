import { motion } from 'framer-motion';
import { useSchools, useSchoolsByBlock, useStudents, useStudentsByBlock } from '@/hooks/useEmisData';
import { useIsBeoRole, useBeoTaluk } from '@/hooks/useSchoolAccess';
import { Building2, Users, Bus, TrendingUp } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { SchoolCardsSkeleton } from '@/components/shared/DashboardSkeleton';

const Schools = () => {
  const isBeo = useIsBeoRole();
  const beoTaluk = useBeoTaluk();

  const { data: allSchools = [], isLoading: allSchoolsLoading } = useSchools();
  const { data: talukSchools = [], isLoading: talukSchoolsLoading } = useSchoolsByBlock(beoTaluk);
  const { data: allStudents = [], isLoading: allStudentsLoading } = useStudents();
  const { data: talukStudents = [], isLoading: talukStudentsLoading } = useStudentsByBlock(beoTaluk);

  const schools = isBeo ? talukSchools : allSchools;
  const students = isBeo ? talukStudents : allStudents;
  const isLoading = isBeo ? (talukSchoolsLoading || talukStudentsLoading) : (allSchoolsLoading || allStudentsLoading);

  if (isLoading) {
    return <div className="space-y-6 animate-fade-in"><SchoolCardsSkeleton count={9} /></div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {isBeo && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm font-semibold text-foreground">Showing schools in <span className="text-primary">{beoTaluk}</span> Taluk</p>
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {schools.map((school, i) => {
          const schoolStudents = students.filter(s => s.schoolId === school.id);
          const highRisk = schoolStudents.filter(s => s.riskCategory === 'High').length;
          const avgAttendance = schoolStudents.length > 0
            ? Math.round(schoolStudents.reduce((a, s) => a + s.attendancePercentage, 0) / schoolStudents.length)
            : 0;

          return (
            <motion.div key={school.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="rounded-xl border border-border bg-card p-5 shadow-gov hover:shadow-gov-lg transition-shadow">
              <div className="flex items-start gap-3 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-foreground truncate">{school.name}</h3>
                  <p className="text-xs text-muted-foreground">{school.block} · {school.type}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <Users className="h-3.5 w-3.5 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Students</p>
                    <p className="text-sm font-semibold text-foreground">{schoolStudents.length}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-3.5 w-3.5 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Teachers</p>
                    <p className="text-sm font-semibold text-foreground">{school.totalTeachers}</p>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Infrastructure</span>
                    <span className="font-medium text-foreground">{school.infrastructureScore}%</span>
                  </div>
                  <Progress value={school.infrastructureScore} className="h-1.5" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Avg Attendance</span>
                    <span className="font-medium text-foreground">{avgAttendance}%</span>
                  </div>
                  <Progress value={avgAttendance} className="h-1.5" />
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-lg bg-muted/50 p-3">
                <div className="flex items-center gap-1.5">
                  <Bus className={`h-3.5 w-3.5 ${school.transportAvailability ? 'text-success' : 'text-danger'}`} />
                  <span className="text-xs text-muted-foreground">{school.transportAvailability ? 'Transport Available' : 'No Transport'}</span>
                </div>
                {highRisk > 0 && (
                  <span className="rounded-full bg-danger/10 px-2 py-0.5 text-[10px] font-semibold text-danger">{highRisk} high risk</span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default Schools;

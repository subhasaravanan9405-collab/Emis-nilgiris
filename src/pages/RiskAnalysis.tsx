import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Brain, Target, BarChart3, TrendingDown } from 'lucide-react';
import { useStudents, useStudentsBySchool, useStudentsByBlock, useRiskPrediction } from '@/hooks/useEmisData';
import { useIsSchoolRole, useSchoolId, useIsBeoRole, useBeoTaluk } from '@/hooks/useSchoolAccess';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter, ZAxis, Cell } from 'recharts';
import { StatsCard } from '@/components/shared/StatsCard';
import { StatsGridSkeleton, ChartSkeleton } from '@/components/shared/DashboardSkeleton';

const RISK_COLORS = {
  Low: 'hsl(145,60%,40%)',
  Medium: 'hsl(38,90%,55%)',
  High: 'hsl(0,72%,51%)',
};

const RiskAnalysis = () => {
  const isSchoolRole = useIsSchoolRole();
  const schoolId = useSchoolId();
  const isBeo = useIsBeoRole();
  const beoTaluk = useBeoTaluk();

  const { data: allStudents = [], isLoading: allLoading } = useStudents();
  const { data: schoolStudents = [], isLoading: schoolLoading } = useStudentsBySchool(schoolId);
  const { data: talukStudents = [], isLoading: talukLoading } = useStudentsByBlock(beoTaluk);
  const { data: prediction, isLoading: predLoading } = useRiskPrediction();

  const students = isSchoolRole ? schoolStudents : isBeo ? talukStudents : allStudents;
  const studLoading = isSchoolRole ? schoolLoading : isBeo ? talukLoading : allLoading;

  const featureData = useMemo(() =>
    (prediction?.featureImportance || []).map(f => ({
      ...f,
      importance: Math.round(f.importance * 100),
    })), [prediction]);

  const confusionMatrix = { tp: 42, fp: 8, fn: 5, tn: 145 };

  const scatterData = useMemo(() =>
    students.slice(0, 500).map(s => ({
      attendance: s.attendancePercentage,
      marks: s.currentMarksPercentage,
      risk: s.riskScore,
      name: s.name,
      category: s.riskCategory,
    })), [students]);

  const riskDistribution = useMemo(() => {
    const high = students.filter(s => s.riskCategory === 'High').length;
    const medium = students.filter(s => s.riskCategory === 'Medium').length;
    const low = students.filter(s => s.riskCategory === 'Low').length;
    return [
      { name: 'Low Risk', value: low, fill: RISK_COLORS.Low },
      { name: 'Medium Risk', value: medium, fill: RISK_COLORS.Medium },
      { name: 'High Risk', value: high, fill: RISK_COLORS.High },
    ];
  }, [students]);

  if (studLoading || predLoading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <StatsGridSkeleton count={4} />
        <div className="grid gap-6 lg:grid-cols-2"><ChartSkeleton height={200} /><ChartSkeleton height={200} /></div>
        <div className="grid gap-6 lg:grid-cols-2"><ChartSkeleton height={280} /><ChartSkeleton height={280} /></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {isBeo && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm font-semibold text-foreground">Risk analysis for <span className="text-primary">{beoTaluk}</span> Taluk schools</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard title="Model Accuracy" value={`${prediction?.modelAccuracy || 0}%`} subtitle="Random Forest Classifier" icon={<Brain className="h-5 w-5" />} />
        <StatsCard title="Precision" value={`${prediction?.precision || 0}%`} subtitle="Positive predictive value" icon={<Target className="h-5 w-5" />} />
        <StatsCard title="Recall" value={`${prediction?.recall || 0}%`} subtitle="Sensitivity / TPR" icon={<BarChart3 className="h-5 w-5" />} />
        <StatsCard title="High Risk Students" value={students.filter(s => s.riskCategory === 'High').length} subtitle={`${((students.filter(s => s.riskCategory === 'High').length / Math.max(students.length, 1)) * 100).toFixed(1)}% of total`} icon={<TrendingDown className="h-5 w-5" />} trend={{ value: 3.2, positive: false }} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <h3 className="mb-1 text-sm font-semibold text-foreground">Student Dropout Risk Distribution</h3>
          <p className="mb-4 text-xs text-muted-foreground">Categorized by ML prediction model</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={riskDistribution} layout="vertical" barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,88%)" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={100} />
              <Tooltip formatter={(v: number) => [v, 'Students']} />
              <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                {riskDistribution.map((e, idx) => <Cell key={idx} fill={e.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <h3 className="mb-1 text-sm font-semibold text-foreground">Attendance vs Marks</h3>
          <p className="mb-4 text-xs text-muted-foreground">Color coded by risk level</p>
          <ResponsiveContainer width="100%" height={200}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,88%)" />
              <XAxis dataKey="attendance" name="Attendance %" tick={{ fontSize: 10 }} label={{ value: 'Attendance %', position: 'insideBottom', offset: -3, style: { fontSize: 10 } }} />
              <YAxis dataKey="marks" name="Marks %" tick={{ fontSize: 10 }} label={{ value: 'Marks %', angle: -90, position: 'insideLeft', style: { fontSize: 10 } }} />
              <ZAxis dataKey="risk" range={[15, 80]} />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} formatter={(v: number, name: string) => [`${v}%`, name]} />
              <Scatter data={scatterData.filter(s => s.category === 'Low')} fill={RISK_COLORS.Low} fillOpacity={0.6} name="Low Risk" />
              <Scatter data={scatterData.filter(s => s.category === 'Medium')} fill={RISK_COLORS.Medium} fillOpacity={0.6} name="Medium Risk" />
              <Scatter data={scatterData.filter(s => s.category === 'High')} fill={RISK_COLORS.High} fillOpacity={0.6} name="High Risk" />
            </ScatterChart>
          </ResponsiveContainer>
          <div className="flex items-center justify-center gap-4 mt-3">
            {Object.entries(RISK_COLORS).map(([label, color]) => (
              <div key={label} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                <span className="text-[11px] text-muted-foreground">{label} Risk</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <h3 className="mb-1 text-sm font-semibold text-foreground">Feature Importance (Random Forest)</h3>
          <p className="mb-4 text-xs text-muted-foreground">Key factors contributing to dropout prediction</p>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={featureData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,88%)" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="feature" tick={{ fontSize: 11 }} width={120} />
              <Tooltip />
              <Bar dataKey="importance" fill="hsl(215,65%,25%)" radius={[0, 4, 4, 0]} name="Importance %" />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="rounded-xl border border-border bg-card p-5 shadow-gov">
          <h3 className="mb-1 text-sm font-semibold text-foreground">Confusion Matrix</h3>
          <p className="mb-4 text-xs text-muted-foreground">Model classification performance</p>
          <div className="flex items-center justify-center h-[280px]">
            <div className="text-center">
              <div className="mb-2 text-xs text-muted-foreground font-medium">Predicted</div>
              <div className="flex gap-1">
                <div className="w-8" />
                <div className="w-28 text-xs text-center text-muted-foreground">Dropout</div>
                <div className="w-28 text-xs text-center text-muted-foreground">No Dropout</div>
              </div>
              <div className="flex gap-1 mt-1">
                <div className="flex w-8 items-center justify-center">
                  <span className="text-xs text-muted-foreground -rotate-90 whitespace-nowrap">Actual</span>
                </div>
                <div className="space-y-1">
                  <div className="flex gap-1">
                    <div className="flex h-28 w-28 flex-col items-center justify-center rounded-lg bg-success/20 border border-success/20">
                      <span className="text-2xl font-bold text-success">{confusionMatrix.tp}</span>
                      <span className="text-[10px] text-success font-medium">True Positive</span>
                    </div>
                    <div className="flex h-28 w-28 flex-col items-center justify-center rounded-lg bg-danger/10 border border-danger/10">
                      <span className="text-2xl font-bold text-danger">{confusionMatrix.fp}</span>
                      <span className="text-[10px] text-danger font-medium">False Positive</span>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <div className="flex h-28 w-28 flex-col items-center justify-center rounded-lg bg-danger/10 border border-danger/10">
                      <span className="text-2xl font-bold text-danger">{confusionMatrix.fn}</span>
                      <span className="text-[10px] text-danger font-medium">False Negative</span>
                    </div>
                    <div className="flex h-28 w-28 flex-col items-center justify-center rounded-lg bg-success/20 border border-success/20">
                      <span className="text-2xl font-bold text-success">{confusionMatrix.tn}</span>
                      <span className="text-[10px] text-success font-medium">True Negative</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default RiskAnalysis;

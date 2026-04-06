import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Filter, Download, MapPin, School, Users } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStudentsByBlock, useStudentsBySchool, useSchoolsByBlock, blockList } from '@/hooks/useEmisData';
import { useIsSchoolRole, useSchoolId, useIsBeoRole, useBeoTaluk } from '@/hooks/useSchoolAccess';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { StatsCard } from '@/components/shared/StatsCard';
import { StatsGridSkeleton, TableSkeleton } from '@/components/shared/DashboardSkeleton';
import { exportStudentsToCSV } from '@/lib/csvExport';
import { toast } from 'sonner';

const Students = () => {
  const navigate = useNavigate();
  const isSchoolRole = useIsSchoolRole();
  const schoolId = useSchoolId();
  const isBeo = useIsBeoRole();
  const beoTaluk = useBeoTaluk();

  // For BEO: auto-select their taluk; for admin: manual selection
  const [selectedTaluk, setSelectedTaluk] = useState<string>('');
  const [selectedSchool, setSelectedSchool] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');

  const effectiveTaluk = isBeo ? beoTaluk : selectedTaluk;

  const { data: talukSchools = [] } = useSchoolsByBlock(isSchoolRole ? null : (effectiveTaluk || null));
  const { data: talukStudents = [], isLoading: talukLoading } = useStudentsByBlock(isSchoolRole ? null : (effectiveTaluk || null));
  const { data: schoolStudents = [], isLoading: schoolLoading } = useStudentsBySchool(isSchoolRole ? schoolId : null);

  const baseStudents = isSchoolRole ? schoolStudents : talukStudents;
  const isLoading = isSchoolRole ? schoolLoading : talukLoading;

  const filtered = useMemo(() => {
    return baseStudents.filter(s => {
      if (search && !s.name.toLowerCase().includes(search.toLowerCase()) && !s.emisId.includes(search)) return false;
      if (!isSchoolRole && selectedSchool !== 'all' && s.schoolId !== selectedSchool) return false;
      if (riskFilter !== 'all' && s.riskCategory !== riskFilter) return false;
      if (classFilter !== 'all' && String(s.class) !== classFilter) return false;
      return true;
    });
  }, [baseStudents, search, selectedSchool, riskFilter, classFilter, isSchoolRole]);

  const highRiskCount = filtered.filter(s => s.riskCategory === 'High').length;
  const pageTitle = isBeo ? `${beoTaluk} Taluk — Students Dataset` : 'Nilgiris District — Student Dataset';

  // BEO: auto-loaded, no taluk selector needed
  if (isBeo) {
    return (
      <div className="space-y-5 animate-fade-in">
        <div>
          <h1 className="text-xl font-bold text-foreground">{pageTitle}</h1>
          <p className="text-sm text-muted-foreground">Students from government schools in {beoTaluk} taluk</p>
        </div>

        {isLoading ? (
          <div className="space-y-5"><StatsGridSkeleton count={4} /><TableSkeleton rows={8} cols={8} /></div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatsCard title="Schools" value={talukSchools.length} icon={<School className="h-5 w-5" />} />
              <StatsCard title="Total Students" value={talukStudents.length} icon={<Users className="h-5 w-5" />} />
              <StatsCard title="Showing" value={filtered.length} icon={<Filter className="h-5 w-5" />} />
              <StatsCard title="High Risk" value={highRiskCount} icon={<Filter className="h-5 w-5" />} trend={{ value: Math.round(highRiskCount / (filtered.length || 1) * 100), positive: false }} />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input placeholder="Search by name or EMIS ID..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
              </div>
              <Select value={selectedSchool} onValueChange={setSelectedSchool}>
                <SelectTrigger className="w-[220px]"><SelectValue placeholder="School" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Schools</SelectItem>
                  {talukSchools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={riskFilter} onValueChange={setRiskFilter}>
                <SelectTrigger className="w-[140px]"><SelectValue placeholder="Risk" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Risk</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                </SelectContent>
              </Select>
              <Select value={classFilter} onValueChange={setClassFilter}>
                <SelectTrigger className="w-[120px]"><SelectValue placeholder="Class" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Classes</SelectItem>
                  <SelectItem value="10">Class 10</SelectItem>
                  <SelectItem value="11">Class 11</SelectItem>
                  <SelectItem value="12">Class 12</SelectItem>
                </SelectContent>
              </Select>
              <button onClick={() => { exportStudentsToCSV(filtered, `students_${beoTaluk}_export.csv`); toast.success(`Exported ${filtered.length} students to CSV`); }}
                className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted">
                <Download className="h-4 w-4" /> Export CSV
              </button>
            </div>

            <p className="text-sm text-muted-foreground">{filtered.length} students found in {beoTaluk} Taluk</p>

            <StudentTable students={filtered} navigate={navigate} showSchool />
          </>
        )}
      </div>
    );
  }

  // Admin/district view (DEO, Data Entry)
  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-foreground">Nilgiris District — Student Dataset</h1>
        <p className="text-sm text-muted-foreground">Select a taluk to view government school student records</p>
      </div>

      <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
        <div className="flex items-center gap-2 mb-3">
          <MapPin className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Select Taluk</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          {blockList.map(block => (
            <button key={block} onClick={() => { setSelectedTaluk(block); setSelectedSchool('all'); }}
              className={`rounded-lg border px-4 py-3 text-sm font-medium transition-all ${selectedTaluk === block ? 'border-primary bg-primary text-primary-foreground shadow-md' : 'border-border bg-background text-foreground hover:border-primary/50 hover:bg-muted'}`}>
              {block}
            </button>
          ))}
        </div>
      </div>

      {!selectedTaluk && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 p-16 text-center">
          <MapPin className="h-12 w-12 text-muted-foreground/40 mb-4" />
          <p className="text-lg font-medium text-muted-foreground">Select a taluk to load student datasets</p>
          <p className="text-sm text-muted-foreground/70 mt-1">Choose from the 6 taluks of Nilgiris District above</p>
        </div>
      )}

      {selectedTaluk && (
        <>
          {isLoading ? (
            <div className="space-y-5"><StatsGridSkeleton count={4} /><TableSkeleton rows={8} cols={8} /></div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatsCard title="Schools" value={talukSchools.length} icon={<School className="h-5 w-5" />} />
                <StatsCard title="Total Students" value={talukStudents.length} icon={<Users className="h-5 w-5" />} />
                <StatsCard title="Showing" value={filtered.length} icon={<Filter className="h-5 w-5" />} />
                <StatsCard title="High Risk" value={highRiskCount} icon={<Filter className="h-5 w-5" />} trend={{ value: Math.round(highRiskCount / (filtered.length || 1) * 100), positive: false }} />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input placeholder="Search by name or EMIS ID..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
                </div>
                <Select value={selectedSchool} onValueChange={setSelectedSchool}>
                  <SelectTrigger className="w-[220px]"><SelectValue placeholder="School" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Schools</SelectItem>
                    {talukSchools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={riskFilter} onValueChange={setRiskFilter}>
                  <SelectTrigger className="w-[140px]"><SelectValue placeholder="Risk" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Risk</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="Low">Low</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={classFilter} onValueChange={setClassFilter}>
                  <SelectTrigger className="w-[120px]"><SelectValue placeholder="Class" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Classes</SelectItem>
                    <SelectItem value="10">Class 10</SelectItem>
                    <SelectItem value="11">Class 11</SelectItem>
                    <SelectItem value="12">Class 12</SelectItem>
                  </SelectContent>
                </Select>
                <button onClick={() => { exportStudentsToCSV(filtered, `students_${selectedTaluk}_export.csv`); toast.success(`Exported ${filtered.length} students to CSV`); }}
                  className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted">
                  <Download className="h-4 w-4" /> Export CSV
                </button>
              </div>

              <p className="text-sm text-muted-foreground">{filtered.length} students found in {selectedTaluk} Taluk</p>
              <StudentTable students={filtered} navigate={navigate} showSchool />
            </>
          )}
        </>
      )}
    </div>
  );
};

const StudentTable = ({ students, navigate, showSchool }: { students: any[]; navigate: any; showSchool?: boolean }) => (
  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="overflow-x-auto rounded-xl border border-border bg-card shadow-gov">
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-border bg-muted/50">
          {['EMIS ID', 'Student Name', 'Class', ...(showSchool ? ['School'] : []), 'Attendance', 'Marks %', 'Risk Score', 'Risk Level'].map(h => (
            <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {students.slice(0, 100).map(s => (
          <tr key={s.id} onClick={() => navigate(`/students/${s.id}`)} className="cursor-pointer border-b border-border transition-colors hover:bg-muted/30">
            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{s.emisId}</td>
            <td className="px-4 py-3 font-medium text-foreground">{s.name}</td>
            <td className="px-4 py-3">{s.class}-{s.section}</td>
            {showSchool && <td className="px-4 py-3 text-xs text-muted-foreground max-w-[180px] truncate">{s.schoolName}</td>}
            <td className={`px-4 py-3 font-medium ${s.attendancePercentage < 65 ? 'text-danger' : s.attendancePercentage < 80 ? 'text-warning' : 'text-success'}`}>{s.attendancePercentage}%</td>
            <td className={`px-4 py-3 font-medium ${s.currentMarksPercentage < 40 ? 'text-danger' : 'text-foreground'}`}>{s.currentMarksPercentage}%</td>
            <td className="px-4 py-3 font-bold text-foreground">{s.riskScore}</td>
            <td className="px-4 py-3"><RiskBadge category={s.riskCategory} /></td>
          </tr>
        ))}
      </tbody>
    </table>
    {students.length > 100 && (
      <div className="border-t border-border px-4 py-3 text-center text-xs text-muted-foreground">
        Showing 100 of {students.length} students. Use filters to narrow results.
      </div>
    )}
  </motion.div>
);

export default Students;

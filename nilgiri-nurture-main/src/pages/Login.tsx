import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { blockList, useSchoolsByBlock } from '@/hooks/useEmisData';
import { Block, UserRole } from '@/types/emis';
import { Shield, GraduationCap, MapPin, ArrowLeft, Eye, EyeOff, Brain, School, Users, AlertTriangle, CheckCircle, Building2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import nilgirisMapImg from '@/assets/nilgiris-map.png';

const roleLabels: Record<string, string> = {
  deo: 'District Education Officer',
  beo: 'Block Education Officer',
  headmaster: 'Headmaster',
  teacher: 'Teacher',
  data_entry: 'Data Entry Operator',
};

const credentials: Record<UserRole, { username: string; password: string; name: string }> = {
  deo: { username: 'districtofficer', password: 'district123', name: 'Dr. K. Ramesh' },
  beo: { username: 'blockofficer', password: 'block123', name: 'S. Lakshmi' },
  headmaster: { username: 'headmaster', password: 'headmaster123', name: 'M. Selvakumar' },
  teacher: { username: 'teacher', password: 'teacher123', name: 'R. Priya' },
  data_entry: { username: 'dataentry', password: 'dataentry123', name: 'K. Murugan' },
};

// Roles that get full district access (no school selection needed)
const fullAccessRoles: UserRole[] = ['deo', 'beo', 'data_entry'];

const NilgirisMap = ({ selectedTaluk }: { selectedTaluk: Block | null }) => (
  <div className="relative w-full rounded-xl overflow-hidden border border-border bg-card shadow-gov">
    <img
      src={nilgirisMapImg}
      alt="Nilgiris District Map showing taluks: Ooty, Coonoor, Gudalur, Pandalur, Kotagiri, Kundah"
      className="w-full h-auto object-contain"
      width={800}
      height={700}
    />
    {selectedTaluk && (
      <div className="absolute bottom-2 left-2 rounded-lg bg-primary/90 px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-gov">
        Selected: {selectedTaluk}
      </div>
    )}
  </div>
);
const Login = () => {
  const { login } = useAuth();
  type Step = 'taluk' | 'credentials' | 'school_select';
  const [step, setStep] = useState<Step>('taluk');
  const [selectedTaluk, setSelectedTaluk] = useState<Block | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [authenticatedRole, setAuthenticatedRole] = useState<UserRole | null>(null);
  const [authenticatedName, setAuthenticatedName] = useState('');

  const { data: talukSchools = [], isLoading: schoolsLoading } = useSchoolsByBlock(
    (step === 'school_select' && selectedTaluk) ? selectedTaluk : null
  );

  const handleTalukSelect = (taluk: Block) => {
    setSelectedTaluk(taluk);
    setStep('credentials');
    setError('');
  };

  const handleLogin = () => {
    setError('');
    const entry = Object.entries(credentials).find(
      ([, cred]) => cred.username === username.toLowerCase().trim() && cred.password === password
    );
    if (!entry) {
      setError('Invalid username or password');
      return;
    }
    const [role, cred] = entry as [UserRole, typeof credentials['deo']];

    // Full-access roles go directly to dashboard
    if (fullAccessRoles.includes(role)) {
      login({
        id: role,
        name: cred.name,
        role,
        email: `${role}@tn.gov.in`,
        selectedTaluk: selectedTaluk!,
      });
      return;
    }

    // Headmaster/Teacher: need to pick a school
    setAuthenticatedRole(role);
    setAuthenticatedName(cred.name);
    setStep('school_select');
  };

  const handleSchoolSelect = (schoolId: string, schoolName: string) => {
    if (!authenticatedRole || !selectedTaluk) return;
    login({
      id: authenticatedRole,
      name: authenticatedName,
      role: authenticatedRole,
      email: `${authenticatedRole}@tn.gov.in`,
      selectedTaluk,
      school: schoolId,
    });
  };

  const roles: UserRole[] = ['deo', 'beo', 'headmaster', 'teacher', 'data_entry'];

  return (
    <div className="min-h-screen bg-background">
      {/* Government Header Bar */}
      <div className="gradient-gov px-6 py-3">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-foreground/15 backdrop-blur-sm">
              <GraduationCap className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <p className="text-xs font-semibold text-primary-foreground/90 tracking-wide uppercase">Government of Tamil Nadu</p>
              <p className="text-[11px] text-primary-foreground/60">Department of School Education</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full bg-primary-foreground/10 px-3 py-1">
              <Brain className="h-3.5 w-3.5 text-secondary" />
              <span className="text-[11px] font-medium text-primary-foreground/80">AI Enabled</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 sm:mb-8 text-center">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground tracking-tight">
            Nilgiris District Education Management
            <br />
            <span className="text-primary">Information System (EMIS)</span>
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted-foreground max-w-xl mx-auto">
            Machine Learning Enabled Early Warning System for School Dropout Prevention
          </p>
        </motion.div>

        <div className="grid gap-6 lg:gap-8 lg:grid-cols-5">
          {/* Left Panel */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-2 space-y-4 sm:space-y-5">
            <div className="rounded-2xl gradient-gov p-4 sm:p-6 shadow-gov-lg">
              <p className="text-xs sm:text-sm text-primary-foreground/80 leading-relaxed">
                A comprehensive data-driven platform designed for education officers, headmasters, and teachers to monitor student attendance, academic performance, and dropout risk across the Nilgiris district using predictive analytics.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <StatTile icon={<School className="h-4 w-4 sm:h-5 sm:w-5" />} value="60" label="Total Schools Monitored" />
              <StatTile icon={<Users className="h-4 w-4 sm:h-5 sm:w-5" />} value="9,000" label="Students Registered" />
              <StatTile icon={<AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5" />} value="Auto" label="High Risk Identified" accent />
              <StatTile icon={<CheckCircle className="h-4 w-4 sm:h-5 sm:w-5" />} value="87.3%" label="ML Model Accuracy" />
            </div>
            <NilgirisMap selectedTaluk={selectedTaluk} />
          </motion.div>

          {/* Right Panel — Auth */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-3">
            <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-gov-lg">
              <AnimatePresence mode="wait">
                {step === 'taluk' && (
                  <TalukStep key="taluk" onSelect={handleTalukSelect} />
                )}
                {step === 'credentials' && (
                  <CredentialsStep
                    key="credentials"
                    selectedTaluk={selectedTaluk!}
                    username={username}
                    password={password}
                    showPassword={showPassword}
                    error={error}
                    roles={roles}
                    onBack={() => { setStep('taluk'); setError(''); }}
                    onUsernameChange={setUsername}
                    onPasswordChange={setPassword}
                    onTogglePassword={() => setShowPassword(!showPassword)}
                    onLogin={handleLogin}
                  />
                )}
                {step === 'school_select' && (
                  <SchoolSelectStep
                    key="school_select"
                    selectedTaluk={selectedTaluk!}
                    role={authenticatedRole!}
                    schools={talukSchools}
                    isLoading={schoolsLoading}
                    onBack={() => { setStep('credentials'); setAuthenticatedRole(null); }}
                    onSelect={handleSchoolSelect}
                  />
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>

        <div className="mt-8 text-center">
          <p className="text-xs text-muted-foreground/60">
            © 2026 Government of Tamil Nadu — Department of School Education. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
};

/* ─── Sub-components ─── */

const TalukStep = ({ onSelect }: { onSelect: (t: Block) => void }) => (
  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.25 }}>
    <div className="flex items-center gap-2 mb-1">
      <MapPin className="h-5 w-5 text-primary" />
      <h2 className="text-xl font-bold text-foreground">Select Your Taluk</h2>
    </div>
    <p className="text-sm text-muted-foreground mb-6">Choose a taluk to access student datasets from that area</p>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
      {blockList.map(taluk => (
        <button
          key={taluk}
          onClick={() => onSelect(taluk as Block)}
          className="group relative flex items-center gap-2 sm:gap-3 rounded-xl border-2 border-border p-3 sm:p-4 text-left transition-all hover:border-primary hover:bg-primary/5 hover:shadow-gov"
        >
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </div>
          <span className="text-xs sm:text-sm font-semibold text-foreground">{taluk}</span>
        </button>
      ))}
    </div>
  </motion.div>
);

interface CredentialsStepProps {
  selectedTaluk: Block;
  username: string;
  password: string;
  showPassword: boolean;
  error: string;
  roles: UserRole[];
  onBack: () => void;
  onUsernameChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onTogglePassword: () => void;
  onLogin: () => void;
}

const CredentialsStep = ({ selectedTaluk, username, password, showPassword, error, roles, onBack, onUsernameChange, onPasswordChange, onTogglePassword, onLogin }: CredentialsStepProps) => (
  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.25 }}>
    <button onClick={onBack} className="mb-4 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
      <ArrowLeft className="h-4 w-4" /> Back to taluk selection
    </button>
    <h2 className="text-xl font-bold text-foreground">Sign In</h2>
    <p className="mt-1 text-sm text-muted-foreground">
      Taluk: <span className="font-semibold text-secondary">{selectedTaluk}</span>
    </p>
    <div className="mt-6 space-y-4">
      <div>
        <label className="text-sm font-medium text-foreground">Username</label>
        <Input className="mt-1.5" placeholder="Enter username" value={username} onChange={e => onUsernameChange(e.target.value)} onKeyDown={e => e.key === 'Enter' && onLogin()} />
      </div>
      <div>
        <label className="text-sm font-medium text-foreground">Password</label>
        <div className="relative mt-1.5">
          <Input type={showPassword ? 'text' : 'password'} placeholder="Enter password" value={password} onChange={e => onPasswordChange(e.target.value)} onKeyDown={e => e.key === 'Enter' && onLogin()} />
          <button type="button" onClick={onTogglePassword} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {error && <p className="text-sm text-destructive font-medium">{error}</p>}
      <button onClick={onLogin} className="w-full rounded-xl gradient-gov py-3 text-sm font-semibold text-primary-foreground transition-all hover:opacity-90 shadow-gov">
        Access Dashboard
      </button>
    </div>
    <div className="mt-6 rounded-xl border border-border bg-muted/30 p-4">
      <p className="text-xs font-semibold text-muted-foreground mb-3 flex items-center gap-1.5">
        <Shield className="h-3.5 w-3.5" /> Demo Credentials
      </p>
      <div className="space-y-1.5">
        {roles.map(role => (
          <div key={role} className="flex justify-between text-xs">
            <span className="text-muted-foreground">{roleLabels[role]}</span>
            <span className="font-mono text-foreground/70">{credentials[role].username} / {credentials[role].password}</span>
          </div>
        ))}
      </div>
    </div>
  </motion.div>
);

interface SchoolSelectStepProps {
  selectedTaluk: Block;
  role: UserRole;
  schools: { id: string; name: string; type: string; totalStudents: number; infrastructureScore: number }[];
  isLoading: boolean;
  onBack: () => void;
  onSelect: (schoolId: string, schoolName: string) => void;
}

const SchoolSelectStep = ({ selectedTaluk, role, schools, isLoading, onBack, onSelect }: SchoolSelectStepProps) => (
  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.25 }}>
    <button onClick={onBack} className="mb-4 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
      <ArrowLeft className="h-4 w-4" /> Back to credentials
    </button>
    <div className="flex items-center gap-2 mb-1">
      <Building2 className="h-5 w-5 text-primary" />
      <h2 className="text-xl font-bold text-foreground">Select Your School</h2>
    </div>
    <p className="text-sm text-muted-foreground mb-2">
      Taluk: <span className="font-semibold text-secondary">{selectedTaluk}</span> · Role: <span className="font-semibold text-secondary">{roleLabels[role]}</span>
    </p>
    <p className="text-xs text-muted-foreground mb-5">
      You will only see data for the selected school.
    </p>

    {isLoading ? (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    ) : schools.length === 0 ? (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <Building2 className="h-10 w-10 text-muted-foreground/40 mb-3" />
        <p className="text-sm text-muted-foreground">No schools found in {selectedTaluk} taluk</p>
      </div>
    ) : (
      <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
        {schools.map(school => (
          <button
            key={school.id}
            onClick={() => onSelect(school.id, school.name)}
            className="w-full group flex items-center gap-4 rounded-xl border-2 border-border p-4 text-left transition-all hover:border-primary hover:bg-primary/5 hover:shadow-gov"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <School className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground truncate">{school.name}</p>
              <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                <span>{school.type}</span>
                <span>·</span>
                <span>{school.totalStudents} students</span>
                <span>·</span>
                <span>Infra: {school.infrastructureScore}/10</span>
              </div>
            </div>
          </button>
        ))}
      </div>
    )}
  </motion.div>
);

const StatTile = ({ icon, value, label, accent }: { icon: React.ReactNode; value: string; label: string; accent?: boolean }) => (
  <div className={`rounded-xl border p-3 sm:p-4 shadow-gov ${accent ? 'border-danger/30 bg-danger/5' : 'border-border bg-card'}`}>
    <div className={`mb-1.5 sm:mb-2 flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-lg ${accent ? 'bg-danger/10 text-danger' : 'bg-primary/10 text-primary'}`}>
      {icon}
    </div>
    <p className="text-lg sm:text-xl font-bold text-foreground">{value}</p>
    <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-tight mt-0.5">{label}</p>
  </div>
);

export default Login;

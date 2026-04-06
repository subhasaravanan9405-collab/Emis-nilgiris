import { useState } from 'react';
import { FileUp, ShieldCheck, ArrowRightLeft, MessageSquare, AlertTriangle, CheckCircle2, Download, Eye } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Student } from '@/types/emis';
import { useAuth } from '@/contexts/AuthContext';
import { useSubmitVerification, useVerificationDocsByStudent } from '@/hooks/useVerificationDocs';
import { toast } from 'sonner';

interface VerificationModuleProps {
  student: Student;
}

const VerificationModule = ({ student }: VerificationModuleProps) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<1 | 2 | 3>(1);
  const submitVerification = useSubmitVerification();
  const { data: existingDocs = [] } = useVerificationDocsByStudent(student.id);

  const [medicalFile, setMedicalFile] = useState<File | null>(null);
  const [medicalComments, setMedicalComments] = useState('');
  const [studyingFile, setStudyingFile] = useState<File | null>(null);
  const [studyingComments, setStudyingComments] = useState('');
  const [transferFile, setTransferFile] = useState<File | null>(null);
  const [transferComments, setTransferComments] = useState('');

  const [feedback, setFeedback] = useState('');
  const [feedbackList, setFeedbackList] = useState<{ text: string; date: string; officer: string }[]>([
    { text: 'Initial risk assessment completed. Student shows declining attendance pattern.', date: '2026-02-15', officer: 'S. Lakshmi (BEO)' },
    { text: 'Parent contacted via phone. Informed about scholarship options.', date: '2026-02-20', officer: 'M. Selvakumar (HM)' },
  ]);

  const tabs = [
    { id: 1 as const, label: 'Medical Certificate', icon: <FileUp className="h-4 w-4" /> },
    { id: 2 as const, label: 'Currently Studying Proof', icon: <ShieldCheck className="h-4 w-4" /> },
    { id: 3 as const, label: 'Transfer / College Proof', icon: <ArrowRightLeft className="h-4 w-4" /> },
  ];

  const handleSubmit = async (type: string, file: File | null, comments: string) => {
    if (!file || !user) return;
    try {
      await submitVerification.mutateAsync({
        studentId: student.id,
        verificationType: type,
        file,
        comments,
        submittedBy: user.name,
        submittedSchool: student.schoolName,
        submittedTaluk: student.block,
      });
      toast.success('Verification submitted successfully');
      if (type === 'Medical Certificate') { setMedicalFile(null); setMedicalComments(''); }
      if (type === 'Currently Studying Proof') { setStudyingFile(null); setStudyingComments(''); }
      if (type === 'Transfer / College Proof') { setTransferFile(null); setTransferComments(''); }
    } catch (e: any) {
      toast.error(`Failed: ${e.message}`);
    }
  };

  const handleFeedbackSubmit = () => {
    if (!feedback.trim()) return;
    setFeedbackList(prev => [
      { text: feedback, date: new Date().toISOString().split('T')[0], officer: user?.name || 'Current User' },
      ...prev,
    ]);
    setFeedback('');
  };

  const typeDocs = (type: string) => existingDocs.filter(d => d.verificationType === type);

  const renderUploadSection = (
    type: string,
    file: File | null,
    setFile: (f: File | null) => void,
    comments: string,
    setComments: (c: string) => void,
    description: JSX.Element,
    extraButton?: JSX.Element,
  ) => {
    const docs = typeDocs(type);
    return (
      <div className="space-y-4">
        {description}
        <div>
          <Label className="text-sm">Upload Document (Image / PDF)</Label>
          <Input type="file" accept="image/*,.pdf" onChange={e => setFile(e.target.files?.[0] || null)} className="mt-1" />
          {file && <p className="text-xs text-success mt-1">✓ File selected: {file.name}</p>}
        </div>
        <div>
          <Label className="text-sm">Comments / Remarks</Label>
          <Textarea value={comments} onChange={e => setComments(e.target.value)} placeholder="Enter remarks..." className="mt-1" rows={3} />
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => handleSubmit(type, file, comments)}
            disabled={!file || submitVerification.isPending}
            className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {submitVerification.isPending ? 'Submitting...' : 'Submit'}
          </button>
          {extraButton}
        </div>

        {docs.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Previous Submissions</p>
            {docs.map(d => (
              <div key={d.id} className="flex items-center justify-between rounded-lg border border-border p-3 bg-muted/30">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{d.fileName}</p>
                  <p className="text-xs text-muted-foreground">{d.comments}</p>
                  <p className="text-[10px] text-muted-foreground">Submitted by {d.submittedBy} · {new Date(d.createdAt).toLocaleString()}</p>
                  <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium mt-1 ${
                    d.status === 'Submitted' ? 'bg-primary/10 text-primary' : 'bg-success/10 text-success'
                  }`}>{d.status}</span>
                </div>
                <div className="flex gap-2 shrink-0">
                  {d.fileUrl && (
                    <>
                      <a href={d.fileUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-border p-2 hover:bg-muted transition-colors">
                        <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                      </a>
                      <a href={d.fileUrl} download className="rounded-lg border border-border p-2 hover:bg-muted transition-colors">
                        <Download className="h-3.5 w-3.5 text-muted-foreground" />
                      </a>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
        <h3 className="text-sm font-semibold text-foreground mb-4">Student Verification & Documentation</h3>
        <div className="flex flex-wrap gap-2 mb-5">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-all ${
                activeTab === tab.id ? 'border-primary bg-primary/10 text-primary shadow-sm' : 'border-border bg-background text-muted-foreground hover:bg-muted'
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 1 && renderUploadSection(
          'Medical Certificate', medicalFile, setMedicalFile, medicalComments, setMedicalComments,
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
            <p className="text-sm text-primary">Upload medical certificate or health-related documentation for the student.</p>
          </div>,
        )}

        {activeTab === 2 && renderUploadSection(
          'Currently Studying Proof', studyingFile, setStudyingFile, studyingComments, setStudyingComments,
          <div className="rounded-lg border border-danger/30 bg-danger/5 p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-5 w-5 text-danger shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-danger">Early Childhood Marriage Prevention</p>
                <p className="text-sm text-danger/80 mt-1">Upload proof of continuation (attendance register, recent exam hall ticket, etc.)</p>
                {student.riskFactors.includes('Early Marriage Risk') && (
                  <p className="text-sm font-bold text-danger mt-2">⚠ This student has been flagged as HIGH RISK for early marriage.</p>
                )}
              </div>
            </div>
          </div>,
          student.riskFactors.includes('Early Marriage Risk') ? (
            <button className="rounded-lg border border-danger bg-danger/10 px-5 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger/20">
              🚨 Alert Government Authority
            </button>
          ) : undefined,
        )}

        {activeTab === 3 && renderUploadSection(
          'Transfer / College Proof', transferFile, setTransferFile, transferComments, setTransferComments,
          <div className="rounded-lg border border-warning/30 bg-warning/5 p-4">
            <p className="text-sm text-warning">Upload proof of transfer to another school or enrollment in a college.</p>
          </div>,
        )}
      </div>

      <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
        <div className="flex items-center gap-2 mb-4">
          <MessageSquare className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Follow-up Notes & Feedback</h3>
        </div>
        <div className="flex gap-2 mb-4">
          <Textarea value={feedback} onChange={e => setFeedback(e.target.value)} placeholder="Add follow-up notes..." rows={2} className="flex-1" />
          <button onClick={handleFeedbackSubmit} disabled={!feedback.trim()}
            className="self-end rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >Add</button>
        </div>
        <div className="space-y-3">
          {feedbackList.map((fb, i) => (
            <div key={i} className="rounded-lg border border-border bg-muted/30 p-3">
              <p className="text-sm text-foreground">{fb.text}</p>
              <p className="text-[10px] text-muted-foreground mt-1">{fb.date} · {fb.officer}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VerificationModule;

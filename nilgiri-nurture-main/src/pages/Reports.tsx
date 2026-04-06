import { useState } from 'react';
import { FileText, Download, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { useStudents, useStudentsByBlock, useSchools, useSchoolsByBlock } from '@/hooks/useEmisData';
import { useIsSchoolRole, useIsBeoRole, useBeoTaluk } from '@/hooks/useSchoolAccess';
import { toast } from 'sonner';

function generatePdfContent(title: string, students: any[], schools: any[]): string {
  const total = students.length;
  const high = students.filter(s => s.riskCategory === 'High').length;
  const medium = students.filter(s => s.riskCategory === 'Medium').length;
  const low = students.filter(s => s.riskCategory === 'Low').length;
  const tribal = students.filter(s => s.tribalStatus).length;
  const dropout = students.filter(s => s.dropoutFlag).length;
  const avgAtt = total > 0 ? Math.round(students.reduce((a, s) => a + s.attendancePercentage, 0) / total) : 0;

  const topRisk = [...students].sort((a, b) => b.riskScore - a.riskScore).slice(0, 20);

  let html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title>
<style>
body{font-family:Arial,sans-serif;padding:40px;color:#333;font-size:12px}
h1{color:#1a365d;font-size:18px;border-bottom:2px solid #1a365d;padding-bottom:8px}
h2{color:#2c5282;font-size:14px;margin-top:24px}
table{width:100%;border-collapse:collapse;margin:12px 0}
th,td{border:1px solid #ccc;padding:6px 8px;text-align:left}
th{background:#edf2f7;font-weight:bold}
.stat-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:16px 0}
.stat-card{border:1px solid #e2e8f0;border-radius:8px;padding:12px;text-align:center}
.stat-card .value{font-size:20px;font-weight:bold;color:#1a365d}
.stat-card .label{font-size:10px;color:#718096;text-transform:uppercase}
.high{color:#e53e3e}.medium{color:#dd6b20}.low{color:#38a169}
.footer{margin-top:32px;text-align:center;font-size:10px;color:#a0aec0;border-top:1px solid #e2e8f0;padding-top:12px}
</style></head><body>
<h1>${title}</h1>
<p>Generated: ${new Date().toLocaleString()} | Schools: ${schools.length} | Total Students: ${total}</p>

<div class="stat-grid">
<div class="stat-card"><div class="value">${total}</div><div class="label">Total Students</div></div>
<div class="stat-card"><div class="value high">${high}</div><div class="label">High Risk</div></div>
<div class="stat-card"><div class="value medium">${medium}</div><div class="label">Medium Risk</div></div>
<div class="stat-card"><div class="value low">${low}</div><div class="label">Low Risk</div></div>
</div>

<div class="stat-grid">
<div class="stat-card"><div class="value">${avgAtt}%</div><div class="label">Avg Attendance</div></div>
<div class="stat-card"><div class="value">${tribal}</div><div class="label">Tribal Students</div></div>
<div class="stat-card"><div class="value high">${dropout}</div><div class="label">Dropout Flagged</div></div>
<div class="stat-card"><div class="value">${schools.length}</div><div class="label">Schools</div></div>
</div>

<h2>Risk Distribution</h2>
<table>
<tr><th>Category</th><th>Count</th><th>Percentage</th></tr>
<tr><td class="high">High Risk</td><td>${high}</td><td>${total > 0 ? ((high/total)*100).toFixed(1) : 0}%</td></tr>
<tr><td class="medium">Medium Risk</td><td>${medium}</td><td>${total > 0 ? ((medium/total)*100).toFixed(1) : 0}%</td></tr>
<tr><td class="low">Low Risk</td><td>${low}</td><td>${total > 0 ? ((low/total)*100).toFixed(1) : 0}%</td></tr>
</table>

<h2>Top 20 At-Risk Students</h2>
<table>
<tr><th>#</th><th>Name</th><th>EMIS ID</th><th>School</th><th>Block</th><th>Risk Score</th><th>Category</th><th>Attendance</th><th>Marks</th></tr>
${topRisk.map((s, i) => `<tr><td>${i+1}</td><td>${s.name}</td><td>${s.emisId}</td><td>${s.schoolName}</td><td>${s.block}</td><td>${s.riskScore}%</td><td class="${s.riskCategory.toLowerCase()}">${s.riskCategory}</td><td>${s.attendancePercentage}%</td><td>${s.currentMarksPercentage}%</td></tr>`).join('')}
</table>

<div class="footer">
Government of Tamil Nadu — Department of School Education — Nilgiris District EMIS Portal
</div>
</body></html>`;

  return html;
}

function downloadPdf(title: string, htmlContent: string) {
  const blob = new Blob([htmlContent], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const printWindow = window.open(url, '_blank');
  if (printWindow) {
    printWindow.onload = () => {
      printWindow.print();
    };
  }
  toast.success(`Report "${title}" opened for printing/PDF export`);
}

const districtReports = [
  { title: 'District Dropout Risk Summary', desc: 'Overall risk analysis for all blocks', date: 'March 2026' },
  { title: 'Tribal Student Monitoring Report', desc: 'Focused report on SC/ST student risk indicators', date: 'March 2026' },
  { title: 'Post-10th Transition Report', desc: 'Class 10 continuation & dropout analysis', date: 'February 2026' },
  { title: 'Block-wise Attendance Report', desc: 'Attendance trends by block and school', date: 'February 2026' },
  { title: 'Early Marriage Risk Report', desc: 'Female students flagged for early marriage indicators', date: 'January 2026' },
  { title: 'ML Model Performance Report', desc: 'Model accuracy, precision, recall, and feature analysis', date: 'January 2026' },
];

const Reports = () => {
  const { user } = useAuth();
  const isBeo = useIsBeoRole();
  const taluk = useBeoTaluk();
  const [generating, setGenerating] = useState<string | null>(null);

  const { data: allStudents = [] } = useStudents();
  const { data: talukStudents = [] } = useStudentsByBlock(taluk);
  const { data: allSchools = [] } = useSchools();
  const { data: talukSchools = [] } = useSchoolsByBlock(taluk);

  const students = isBeo ? talukStudents : allStudents;
  const reportSchools = isBeo ? talukSchools : allSchools;

  const reports = isBeo
    ? [{ title: `${taluk} Taluk Dropout Risk Summary`, desc: `Dropout risk analysis for ${taluk} taluk schools`, date: 'March 2026' }]
    : districtReports;

  const handleDownload = (reportTitle: string) => {
    setGenerating(reportTitle);
    setTimeout(() => {
      const html = generatePdfContent(reportTitle, students, reportSchools);
      downloadPdf(reportTitle, html);
      setGenerating(null);
    }, 500);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {isBeo && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm font-semibold text-foreground">Reports for <span className="text-primary">{taluk}</span> Taluk</p>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-5 shadow-gov">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Available Reports</h3>
        </div>
        <div className="space-y-3">
          {reports.map((r, i) => (
            <motion.div key={r.title} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
              className="flex items-center justify-between rounded-lg border border-border p-4 hover:bg-muted/30 transition-colors">
              <div>
                <p className="text-sm font-semibold text-foreground">{r.title}</p>
                <p className="text-xs text-muted-foreground">{r.desc}</p>
                <p className="text-[10px] text-muted-foreground mt-1">{r.date}</p>
              </div>
              <button
                onClick={() => handleDownload(r.title)}
                disabled={generating === r.title}
                className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors disabled:opacity-50"
              >
                {generating === r.title ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />} PDF
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Reports;

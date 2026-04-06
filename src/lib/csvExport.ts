import type { Student } from '@/types/emis';

export function exportStudentsToCSV(students: Student[], filename: string = 'students_export.csv') {
  const headers = [
    'EMIS ID', 'Name', 'Gender', 'Age', 'Class', 'Section', 'School Name', 'Block',
    'Attendance %', 'Marks %', 'Risk Score', 'Risk Category', 'Community',
    'Parent Name', 'Parent Occupation', 'Income Category', 'Distance (km)',
    'Tribal Status', 'Single Parent', 'Dropout Flag', 'Dropout Reason',
    'Continuation Status', 'Mobile', 'Email'
  ];

  const rows = students.map(s => [
    s.emisId, s.name, s.gender, s.age, s.class, s.section, s.schoolName, s.block,
    s.attendancePercentage, s.currentMarksPercentage, s.riskScore, s.riskCategory,
    s.community, s.parentName, s.parentOccupation, s.parentIncomeCategory,
    s.distanceFromSchool, s.tribalStatus ? 'Yes' : 'No',
    s.singleParent ? 'Yes' : 'No', s.dropoutFlag ? 'Yes' : 'No',
    s.dropoutReason || '', s.continuationStatus, s.mobile, s.email
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

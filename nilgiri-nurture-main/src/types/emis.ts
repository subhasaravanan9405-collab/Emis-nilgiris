export type UserRole = 'deo' | 'beo' | 'headmaster' | 'teacher' | 'data_entry';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  block?: string;
  school?: string;
  selectedTaluk?: Block;
}

export type Block = 'Ooty' | 'Coonoor' | 'Gudalur' | 'Pandalur' | 'Kotagiri' | 'Kundah';
export type SchoolType = 'GHSS' | 'GHS' | 'Tribal' | 'Panchayat';
export type RiskCategory = 'Low' | 'Medium' | 'High';
export type Community = 'SC' | 'ST' | 'BC' | 'MBC' | 'OC';
export type ContinuationStatus = 'Continuing' | 'Discontinued' | 'Unknown' | 'Transferred';

export interface School {
  id: string;
  name: string;
  block: Block;
  type: SchoolType;
  totalStudents: number;
  totalTeachers: number;
  transportAvailability: boolean;
  infrastructureScore: number;
}

export interface Student {
  id: string;
  emisId: string;
  name: string;
  gender: 'Male' | 'Female';
  dob: string;
  age: number;
  community: Community;
  tribalStatus: boolean;
  address: string;
  parentName: string;
  mobile: string;
  email: string;
  class: 10 | 11 | 12;
  section: string;
  previousYearResult: 'Pass' | 'Fail';
  currentMarksPercentage: number;
  failedSubjectsCount: number;
  schoolId: string;
  schoolName: string;
  block: Block;
  totalWorkingDays: number;
  presentDays: number;
  attendancePercentage: number;
  parentOccupation: string;
  parentIncomeCategory: 'BPL' | 'LIG' | 'MIG' | 'HIG';
  singleParent: boolean;
  siblings: number;
  distanceFromSchool: number;
  transportFacility: boolean;
  dropoutFlag: boolean;
  dropoutReason?: string;
  continuationStatus: ContinuationStatus;
  continuationProbability: number;
  riskScore: number;
  riskCategory: RiskCategory;
  riskFactors: string[];
}

export interface RiskPrediction {
  studentId: string;
  dropoutProbability: number;
  riskCategory: RiskCategory;
  riskExplanation: string;
  featureImportance: { feature: string; importance: number }[];
  modelAccuracy: number;
  precision: number;
  recall: number;
}

export interface InterventionLog {
  id: string;
  studentId: string;
  date: string;
  type: 'Counseling' | 'Home Visit' | 'Scheme Enrollment' | 'Transport Assistance' | 'Alert';
  notes: string;
  officer: string;
  status: 'Pending' | 'In Progress' | 'Completed';
}

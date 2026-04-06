import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  backendEnabled,
  fetchInterventionsByStudentFromBackend,
  fetchInterventionsFromBackend,
  fetchRiskPredictionsFromBackend,
  fetchSchoolByIdFromBackend,
  fetchSchoolsFromBackend,
  fetchStudentByIdFromBackend,
  fetchStudentsFromBackend,
  fetchStudentsByBlockFromBackend,
  fetchStudentsBySchoolFromBackend,
} from '@/services/backend';
import type { School, Student, InterventionLog, RiskPrediction } from '@/types/emis';

// Map DB row (snake_case) to TS interface (camelCase)
function mapStudent(row: any): Student {
  return {
    id: row.id,
    emisId: row.emis_id,
    name: row.name,
    gender: row.gender,
    dob: row.dob,
    age: row.age,
    community: row.community,
    tribalStatus: row.tribal_status,
    address: row.address,
    parentName: row.parent_name,
    mobile: row.mobile,
    email: row.email,
    class: row.class,
    section: row.section,
    previousYearResult: row.previous_year_result,
    currentMarksPercentage: row.current_marks_percentage,
    failedSubjectsCount: row.failed_subjects_count,
    schoolId: row.school_id,
    schoolName: row.school_name,
    block: row.block,
    totalWorkingDays: row.total_working_days,
    presentDays: row.present_days,
    attendancePercentage: row.attendance_percentage,
    parentOccupation: row.parent_occupation,
    parentIncomeCategory: row.parent_income_category,
    singleParent: row.single_parent,
    siblings: row.siblings,
    distanceFromSchool: row.distance_from_school,
    transportFacility: row.transport_facility,
    dropoutFlag: row.dropout_flag,
    dropoutReason: row.dropout_reason,
    continuationStatus: row.continuation_status,
    continuationProbability: row.continuation_probability,
    riskScore: row.risk_score,
    riskCategory: row.risk_category,
    riskFactors: row.risk_factors || [],
  };
}

function mapSchool(row: any): School {
  return {
    id: row.id,
    name: row.name,
    block: row.block,
    type: row.type,
    totalStudents: row.total_students,
    totalTeachers: row.total_teachers,
    transportAvailability: row.transport_availability,
    infrastructureScore: row.infrastructure_score,
  };
}

function mapIntervention(row: any): InterventionLog {
  return {
    id: row.id,
    studentId: row.student_id,
    date: row.date,
    type: row.type,
    notes: row.notes,
    officer: row.officer,
    status: row.status,
  };
}

async function fetchAllStudents(query: any) {
  const allStudents: any[] = [];
  let from = 0;
  const pageSize = 1000;
  while (true) {
    const { data, error } = await query.range(from, from + pageSize - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    allStudents.push(...data);
    if (data.length < pageSize) break;
    from += pageSize;
  }
  return allStudents;
}

export function useSchools() {
  return useQuery({
    queryKey: ['schools'],
    queryFn: async () => {
      if (backendEnabled()) {
        const data = await fetchSchoolsFromBackend();
        return (data || []).map(mapSchool);
      }
      const { data, error } = await supabase.from('schools').select('*');
      if (error) throw error;
      return (data || []).map(mapSchool);
    },
  });
}

export function useSchoolById(schoolId: string | null) {
  return useQuery({
    queryKey: ['school', schoolId],
    queryFn: async () => {
      if (!schoolId) return null;
      if (backendEnabled()) {
        const data = await fetchSchoolByIdFromBackend(schoolId);
        return data ? mapSchool(data) : null;
      }
      const { data, error } = await supabase.from('schools').select('*').eq('id', schoolId).single();
      if (error) throw error;
      return data ? mapSchool(data) : null;
    },
    enabled: !!schoolId,
  });
}

export function useStudents() {
  return useQuery({
    queryKey: ['students'],
    queryFn: async () => {
      if (backendEnabled()) {
        const data = await fetchStudentsFromBackend();
        return (data || []).map(mapStudent);
      }
      const allStudents = await fetchAllStudents(supabase.from('students').select('*'));
      return allStudents.map(mapStudent);
    },
  });
}

export function useStudentsByBlock(block: string | null) {
  return useQuery({
    queryKey: ['students', 'block', block],
    queryFn: async () => {
      if (!block) return [];
      if (backendEnabled()) {
        const data = await fetchStudentsByBlockFromBackend(block);
        return (data || []).map(mapStudent);
      }
      const allStudents = await fetchAllStudents(supabase.from('students').select('*').eq('block', block));
      return allStudents.map(mapStudent);
    },
    enabled: !!block,
  });
}

export function useStudentsBySchool(schoolId: string | null) {
  return useQuery({
    queryKey: ['students', 'school', schoolId],
    queryFn: async () => {
      if (!schoolId) return [];
      if (backendEnabled()) {
        const data = await fetchStudentsBySchoolFromBackend(schoolId);
        return (data || []).map(mapStudent);
      }
      const allStudents = await fetchAllStudents(supabase.from('students').select('*').eq('school_id', schoolId));
      return allStudents.map(mapStudent);
    },
    enabled: !!schoolId,
  });
}

export function useSchoolsByBlock(block: string | null) {
  return useQuery({
    queryKey: ['schools', 'block', block],
    queryFn: async () => {
      if (!block) return [];
      if (backendEnabled()) {
        const data = await fetchSchoolsFromBackend();
        return (data || []).filter((row) => row.block === block).map(mapSchool);
      }
      const { data, error } = await supabase.from('schools').select('*').eq('block', block);
      if (error) throw error;
      return (data || []).map(mapSchool);
    },
    enabled: !!block,
  });
}

export function useStudent(id: string | undefined) {
  return useQuery({
    queryKey: ['student', id],
    queryFn: async () => {
      if (!id) return null;
      if (backendEnabled()) {
        const data = await fetchStudentByIdFromBackend(id);
        return data ? mapStudent(data) : null;
      }
      const { data, error } = await supabase.from('students').select('*').eq('id', id).single();
      if (error) throw error;
      return data ? mapStudent(data) : null;
    },
    enabled: !!id,
  });
}

export function useInterventions() {
  return useQuery({
    queryKey: ['interventions'],
    queryFn: async () => {
      if (backendEnabled()) {
        const data = await fetchInterventionsFromBackend();
        return (data || []).map(mapIntervention);
      }
      const { data, error } = await supabase.from('interventions').select('*');
      if (error) throw error;
      return (data || []).map(mapIntervention);
    },
  });
}

export function useInterventionsByStudent(studentId: string | undefined) {
  return useQuery({
    queryKey: ['interventions', 'student', studentId],
    queryFn: async () => {
      if (!studentId) return [];
      if (backendEnabled()) {
        const data = await fetchInterventionsByStudentFromBackend(studentId);
        return (data || []).map(mapIntervention);
      }
      const { data, error } = await supabase.from('interventions').select('*').eq('student_id', studentId);
      if (error) throw error;
      return (data || []).map(mapIntervention);
    },
    enabled: !!studentId,
  });
}

export function useRiskPrediction() {
  return useQuery({
    queryKey: ['risk_prediction'],
    queryFn: async () => {
      if (backendEnabled()) {
        const data = await fetchRiskPredictionsFromBackend();
        const row = (data || [])[0];
        if (!row) return null;
        return {
          studentId: row.student_id || '',
          dropoutProbability: Number(row.dropout_probability),
          riskCategory: row.risk_category as 'Low' | 'Medium' | 'High',
          riskExplanation: row.risk_explanation,
          featureImportance: (row.feature_importance as any[]) || [],
          modelAccuracy: Number(row.model_accuracy),
          precision: Number(row.precision_val),
          recall: Number(row.recall),
        } as RiskPrediction;
      }
      const { data, error } = await supabase.from('risk_predictions').select('*').limit(1).single();
      if (error) throw error;
      if (!data) return null;
      return {
        studentId: data.student_id || '',
        dropoutProbability: Number(data.dropout_probability),
        riskCategory: data.risk_category as 'Low' | 'Medium' | 'High',
        riskExplanation: data.risk_explanation,
        featureImportance: (data.feature_importance as any[]) || [],
        modelAccuracy: Number(data.model_accuracy),
        precision: Number(data.precision_val),
        recall: Number(data.recall),
      } as RiskPrediction;
    },
  });
}

export function useSeedDatabase() {
  return async () => {
    const { data, error } = await supabase.functions.invoke('seed-database');
    if (error) throw error;
    return data;
  };
}

export const blockList = ['Ooty', 'Coonoor', 'Gudalur', 'Pandalur', 'Kotagiri', 'Kundah'] as const;

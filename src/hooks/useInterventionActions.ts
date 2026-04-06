import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface InterventionAction {
  id: string;
  studentId: string;
  actionType: string;
  actionBy: string;
  actionRole: string;
  remarks: string | null;
  status: string;
  createdAt: string;
}

function mapAction(row: any): InterventionAction {
  return {
    id: row.id,
    studentId: row.student_id,
    actionType: row.action_type,
    actionBy: row.action_by,
    actionRole: row.action_role,
    remarks: row.remarks,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function useInterventionActionsByStudent(studentId: string | undefined) {
  return useQuery({
    queryKey: ['intervention_actions', studentId],
    queryFn: async () => {
      if (!studentId) return [];
      const { data, error } = await supabase
        .from('intervention_actions')
        .select('*')
        .eq('student_id', studentId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map(mapAction);
    },
    enabled: !!studentId,
  });
}

export function useTakeAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      studentId: string;
      actionBy: string;
      actionRole: string;
      remarks: string;
      studentName?: string;
      schoolName?: string;
      taluk?: string;
    }) => {
      // Insert action
      const { error } = await supabase.from('intervention_actions').insert({
        student_id: params.studentId,
        action_type: 'Take Action',
        action_by: params.actionBy,
        action_role: params.actionRole,
        remarks: params.remarks,
        status: 'Action Initiated',
      });
      if (error) throw error;

      // Update intervention case_status
      await supabase.from('interventions')
        .update({ case_status: 'Action Initiated' })
        .eq('student_id', params.studentId);

      // Notify teacher/headmaster
      await supabase.from('notifications').insert({
        type: 'action_initiated',
        title: 'Action Initiated',
        message: `${params.actionBy} has initiated action for student ${params.studentName || params.studentId}. Remarks: ${params.remarks}`,
        student_id: params.studentId,
        student_name: params.studentName,
        school_name: params.schoolName,
        taluk: params.taluk,
        target_role: 'headmaster',
        target_taluk: null,
        link_url: `/students/${params.studentId}`,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intervention_actions'] });
      queryClient.invalidateQueries({ queryKey: ['interventions'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useCompleteAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      studentId: string;
      actionBy: string;
      actionRole: string;
      remarks: string;
      studentName?: string;
      schoolName?: string;
      taluk?: string;
    }) => {
      const { error } = await supabase.from('intervention_actions').insert({
        student_id: params.studentId,
        action_type: 'Action Completed',
        action_by: params.actionBy,
        action_role: params.actionRole,
        remarks: params.remarks,
        status: 'Action Completed',
      });
      if (error) throw error;

      // Update intervention case_status
      await supabase.from('interventions')
        .update({ case_status: 'Action Completed' })
        .eq('student_id', params.studentId);

      // Notify DEO and BEO
      const notifications = [
        {
          type: 'action_completed',
          title: 'Action Completed',
          message: `${params.actionBy} marked action as completed for student ${params.studentName || params.studentId}. Remarks: ${params.remarks}`,
          student_id: params.studentId,
          student_name: params.studentName,
          school_name: params.schoolName,
          taluk: params.taluk,
          target_role: 'deo',
          link_url: `/students/${params.studentId}`,
        },
        {
          type: 'action_completed',
          title: 'Action Completed',
          message: `${params.actionBy} marked action as completed for student ${params.studentName || params.studentId}. Remarks: ${params.remarks}`,
          student_id: params.studentId,
          student_name: params.studentName,
          school_name: params.schoolName,
          taluk: params.taluk,
          target_role: 'beo',
          target_taluk: params.taluk,
          link_url: `/students/${params.studentId}`,
        },
      ];
      await supabase.from('notifications').insert(notifications);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intervention_actions'] });
      queryClient.invalidateQueries({ queryKey: ['interventions'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

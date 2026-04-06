import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface VerificationDocument {
  id: string;
  studentId: string;
  verificationType: string;
  fileUrl: string | null;
  fileName: string | null;
  comments: string | null;
  submittedBy: string;
  submittedSchool: string | null;
  submittedTaluk: string | null;
  status: string;
  createdAt: string;
}

function mapDoc(row: any): VerificationDocument {
  return {
    id: row.id,
    studentId: row.student_id,
    verificationType: row.verification_type,
    fileUrl: row.file_url,
    fileName: row.file_name,
    comments: row.comments,
    submittedBy: row.submitted_by,
    submittedSchool: row.submitted_school,
    submittedTaluk: row.submitted_taluk,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function useVerificationDocsByStudent(studentId: string | undefined) {
  return useQuery({
    queryKey: ['verification_docs', studentId],
    queryFn: async () => {
      if (!studentId) return [];
      const { data, error } = await supabase
        .from('verification_documents')
        .select('*')
        .eq('student_id', studentId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map(mapDoc);
    },
    enabled: !!studentId,
  });
}

export function useSubmitVerification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      studentId: string;
      verificationType: string;
      file: File;
      comments: string;
      submittedBy: string;
      submittedSchool?: string;
      submittedTaluk?: string;
    }) => {
      // Upload file to storage
      const fileExt = params.file.name.split('.').pop();
      const filePath = `${params.studentId}/${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from('verification-docs')
        .upload(filePath, params.file);
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('verification-docs').getPublicUrl(filePath);

      // Insert document record
      const { error: insertError } = await supabase.from('verification_documents').insert({
        student_id: params.studentId,
        verification_type: params.verificationType,
        file_url: urlData.publicUrl,
        file_name: params.file.name,
        comments: params.comments,
        submitted_by: params.submittedBy,
        submitted_school: params.submittedSchool || null,
        submitted_taluk: params.submittedTaluk || null,
        status: 'Submitted',
      });
      if (insertError) throw insertError;

      // Create notification for DEO and BEO
      const notifications = [
        {
          type: 'verification_submitted',
          title: 'Verification Document Submitted',
          message: `${params.submittedBy} submitted ${params.verificationType} for student ID ${params.studentId}`,
          student_id: params.studentId,
          target_role: 'deo',
          target_taluk: null,
          link_url: `/students/${params.studentId}`,
        },
        {
          type: 'verification_submitted',
          title: 'Verification Document Submitted',
          message: `${params.submittedBy} submitted ${params.verificationType} for student ID ${params.studentId}`,
          student_id: params.studentId,
          target_role: 'beo',
          target_taluk: params.submittedTaluk || null,
          link_url: `/students/${params.studentId}`,
        },
      ];
      await supabase.from('notifications').insert(notifications);

      return urlData.publicUrl;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['verification_docs'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

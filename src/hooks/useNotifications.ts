import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  studentId: string | null;
  studentName: string | null;
  emisId: string | null;
  schoolName: string | null;
  taluk: string | null;
  riskLevel: string | null;
  riskScore: number | null;
  targetRole: string;
  targetTaluk: string | null;
  isRead: boolean;
  linkUrl: string | null;
  createdAt: string;
}

function mapNotification(row: any): Notification {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    message: row.message,
    studentId: row.student_id,
    studentName: row.student_name,
    emisId: row.emis_id,
    schoolName: row.school_name,
    taluk: row.taluk,
    riskLevel: row.risk_level,
    riskScore: row.risk_score,
    targetRole: row.target_role,
    targetTaluk: row.target_taluk,
    isRead: row.is_read,
    linkUrl: row.link_url,
    createdAt: row.created_at,
  };
}

export function useNotifications() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Real-time subscription
  useEffect(() => {
    if (!user) return;
    const channelName = `notifications-realtime-${Math.random().toString(36).slice(2)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['notifications'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, queryClient]);

  return useQuery({
    queryKey: ['notifications', user?.role, user?.selectedTaluk, user?.school, user?.block],
    queryFn: async () => {
      if (!user) return [];
      let query = supabase.from('notifications').select('*').order('created_at', { ascending: false });

      if (user.role === 'deo' || user.role === 'data_entry') {
        // DEO / data-entry: all notifications targeting these roles
        query = query.in('target_role', ['deo', 'data_entry']);

      } else if (user.role === 'beo') {
        // BEO: only notifications for their taluk
        const taluk = user.selectedTaluk ?? user.block;
        query = query.eq('target_role', 'beo');
        if (taluk) {
          query = query.eq('target_taluk', taluk as string);
        }

      } else if (user.role === 'headmaster') {
        // Headmaster: their own role notifications + only attendance_submitted for their school
        query = query.eq('target_role', 'headmaster');
        // Post-filter done in JS below (can't do OR-scoped filter cleanly in PostgREST)

      } else if (user.role === 'teacher') {
        // Teachers: headmaster/teacher notifications but NOT attendance (they submit, not receive)
        query = query.in('target_role', ['headmaster', 'teacher']);
        query = query.neq('type', 'attendance_submitted');
      }

      const { data, error } = await query.limit(200);
      if (error) throw error;
      const all = (data || []).map(mapNotification);

      // Headmaster post-filter: attendance_submitted only from their own school
      if (user.role === 'headmaster' && user.school) {
        return all.filter(n =>
          n.type !== 'attendance_submitted' || n.schoolName === user.school
        );
      }

      return all;
    },
    enabled: !!user,
  });
}

export function useUnreadNotificationCount() {
  const { data: notifications = [] } = useNotifications();
  return notifications.filter(n => !n.isRead).length;
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export function useMarkAllNotificationsRead() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!user) return;

      let query = supabase
        .from('notifications')
        .update({ is_read: true });

      if (user.role === 'deo' || user.role === 'data_entry') {
        query = query.in('target_role', ['deo', 'data_entry']);

      } else if (user.role === 'beo') {
        const taluk = user.selectedTaluk ?? user.block;
        query = query.eq('target_role', 'beo');
        if (taluk) {
          query = query.eq('target_taluk', taluk as string);
        }

      } else if (user.role === 'headmaster') {
        query = query.eq('target_role', 'headmaster');
        // Limit attendance_submitted bulk-clear to their own school only
        // (other notification types are cleared freely by role)
        // Note: Supabase can't do OR-scoped update, so we mark all headmaster
        // notifications read — the school filter is only on the read/display side.

      } else if (user.role === 'teacher') {
        query = query.in('target_role', ['headmaster', 'teacher']);
        query = query.neq('type', 'attendance_submitted');
      }

      query = query.eq('is_read', false);

      const { error } = await query;
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

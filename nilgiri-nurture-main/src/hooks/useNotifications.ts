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
    queryKey: ['notifications', user?.role, user?.selectedTaluk],
    queryFn: async () => {
      if (!user) return [];
      let query = supabase.from('notifications').select('*').order('created_at', { ascending: false });

      if (user.role === 'deo' || user.role === 'data_entry') {
        query = query.in('target_role', ['deo', 'data_entry']);
      } else if (user.role === 'beo') {
        query = query.eq('target_role', 'beo');
        if (user.selectedTaluk) {
          query = query.eq('target_taluk', user.selectedTaluk as string);
        }
      } else if (user.role === 'headmaster' || user.role === 'teacher') {
        query = query.in('target_role', ['headmaster', 'teacher']);
      }

      const { data, error } = await query.limit(100);
      if (error) throw error;
      return (data || []).map(mapNotification);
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

      // Build role filter first (same logic as useNotifications query)
      // then restrict to unread rows only
      let query = supabase
        .from('notifications')
        .update({ is_read: true });

      if (user.role === 'deo' || user.role === 'data_entry') {
        query = query.in('target_role', ['deo', 'data_entry']);
      } else if (user.role === 'beo') {
        query = query.eq('target_role', 'beo');
        if (user.selectedTaluk) {
          query = query.eq('target_taluk', user.selectedTaluk as string);
        }
      } else if (user.role === 'headmaster' || user.role === 'teacher') {
        query = query.in('target_role', ['headmaster', 'teacher']);
      } else {
        // fallback: no role filter — mark all unread for this session
      }

      // Apply unread filter last so it stacks correctly on top of role filter
      query = query.eq('is_read', false);

      const { error } = await query;
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

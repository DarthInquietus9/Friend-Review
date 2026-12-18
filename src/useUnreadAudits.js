import { useEffect, useState, useCallback } from 'react';
import { supabase } from './supabaseClient'; // adjust path if needed

export function useUnreadAudits(currentUserId) {
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnreadCount = useCallback(async () => {
    if (!currentUserId) return;

    const { count, error } = await supabase
      .from('reviews')
      .select('id', { count: 'exact', head: true })
      .eq('subject_id', currentUserId)
      .is('read_at', null);

    if (!error && count !== null) {
      setUnreadCount(count);
    }
  }, [currentUserId]);

  useEffect(() => {
    if (!currentUserId) return;

    fetchUnreadCount();

    const channel = supabase
      .channel(`unread-audits-${currentUserId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'reviews',
          filter: `subject_id=eq.${currentUserId}`,
        },
        () => {
          fetchUnreadCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId, fetchUnreadCount]);

  const markAsRead = async (reviewId) => {
    const { error } = await supabase
      .from('reviews')
      .update({ read_at: new Date().toISOString() })
      .eq('id', reviewId)
      .eq('subject_id', currentUserId)
      .is('read_at', null);

    if (!error) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
  };

  const markAllAsRead = async () => {
    if (!currentUserId || unreadCount === 0) return;

    const { error } = await supabase
      .from('reviews')
      .update({ read_at: new Date().toISOString() })
      .eq('subject_id', currentUserId)
      .is('read_at', null);

    if (!error) {
      setUnreadCount(0);
    }
  };

  return { unreadCount, markAsRead, markAllAsRead, refresh: fetchUnreadCount };
}

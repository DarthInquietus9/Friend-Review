import { useState, useEffect, useRef } from 'react';
import { Bell, CheckCheck, Star, X } from 'lucide-react';
import { supabase } from './supabaseClient'; // adjust path if needed
import { useUnreadAudits } from './useUnreadAudits';

export function AuditBell({ currentUserId, onSelectAudit }) {
  const { unreadCount, markAsRead, markAllAsRead } = useUnreadAudits(currentUserId);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadItems, setUnreadItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load unread audit previews whenever the dropdown opens
  useEffect(() => {
    if (!isOpen || !currentUserId) return;

    const loadUnread = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('reviews')
        .select('id, session_title, reviewer_name, category, overall_stars, tip, created_at')
        .eq('subject_id', currentUserId)
        .is('read_at', null)
        .order('created_at', { ascending: false })
        .limit(15);

      if (!error && data) {
        setUnreadItems(data);
      }
      setLoading(false);
    };

    loadUnread();
  }, [isOpen, currentUserId, unreadCount]);

  const handleItemClick = async (review) => {
    await markAsRead(review.id);
    setUnreadItems((prev) => prev.filter((item) => item.id !== review.id));
    setIsOpen(false);
    onSelectAudit?.(review);
  };

  const handleMarkAll = async () => {
    await markAllAsRead();
    setUnreadItems([]);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Trigger */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative rounded-full p-2 text-zinc-700 hover:bg-zinc-100 active:scale-95 transition"
        aria-label="Unread audits"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white shadow-sm ring-2 ring-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Inbox */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl z-50">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-zinc-900">Unread Audits</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-600">
                  {unreadCount}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {unreadItems.length > 0 && (
                <button
                  onClick={handleMarkAll}
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 transition"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Clear all
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100">
            {loading ? (
              <div className="py-8 text-center text-xs text-zinc-400">
                Loading audits...
              </div>
            ) : unreadItems.length === 0 ? (
              <div className="py-8 px-4 text-center">
                <p className="text-sm font-medium text-zinc-700">All caught up</p>
                <p className="mt-1 text-xs text-zinc-400">
                  No new verdicts waiting for you.
                </p>
              </div>
            ) : (
              unreadItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  className="w-full text-left px-4 py-3 hover:bg-rose-50/50 transition flex items-start gap-3"
                >
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-500" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-zinc-900">
                        {item.session_title}
                      </p>
                      <span className="flex shrink-0 items-center gap-0.5 text-xs font-semibold text-amber-500">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {item.overall_stars}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-500">
                      From <span className="font-medium text-zinc-700">{item.reviewer_name || 'Anonymous'}</span> · {item.category}
                    </p>
                    {item.tip && item.tip !== 'None' && (
                      <span className="mt-1.5 inline-block rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">
                        IOU: {item.tip}
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

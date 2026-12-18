import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Star,
  Car,
  Utensils,
  HeartHandshake,
  PackageCheck,
  Sparkles,
  Plus,
  Trash2,
  ArrowRight,
  CheckCircle2,
  Camera,
  Stamp,
  Receipt,
  Trophy,
  Clock,
  ShieldCheck,
  X,
  RotateCcw,
  Share2,
  Check,
  Cloud,
  CloudOff,
  LogOut,
  UserPlus,
  Users,
  Lock,
  Mail,
  User,
  Flame,
  Gift,
  AlertCircle,
  Bell,
  CheckCheck,
} from 'lucide-react';
import { supabase } from './supabaseClient';
import { Analytics } from "@vercel/analytics/react"

const STORAGE_KEY = 'friend_review_peer_ledger_v2';
const LOCAL_USER_KEY = 'friend_review_local_user_v1';

const CATEGORIES = [
  {
    id: 'chauffeur',
    label: 'Chauffeur Duty',
    shortLabel: 'Chauffeur',
    icon: Car,
    color: 'text-emerald-400',
    badgeBg: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25',
    activeGlow: 'border-emerald-400/70 bg-emerald-500/10 shadow-[0_0_24px_rgba(16,185,129,0.14)]',
    defaultTitle: 'Point-to-Point Transit',
    defaultCriteria: ['Braking Smoothness', 'Aux Cord Judgment', 'Route Navigation'],
  },
  {
    id: 'food',
    label: 'Food & Dining',
    shortLabel: 'Food & Dining',
    icon: Utensils,
    color: 'text-amber-400',
    badgeBg: 'bg-amber-500/12 text-amber-300 border-amber-500/25',
    activeGlow: 'border-amber-400/70 bg-amber-500/10 shadow-[0_0_24px_rgba(251,191,36,0.14)]',
    defaultTitle: 'Culinary Expedition',
    defaultCriteria: ['Spot Selection', 'Bill Split Efficiency', 'Vibe Curation'],
  },
  {
    id: 'support',
    label: 'Moral Support',
    shortLabel: 'Moral Support',
    icon: HeartHandshake,
    color: 'text-sky-400',
    badgeBg: 'bg-sky-500/12 text-sky-300 border-sky-500/25',
    activeGlow: 'border-sky-400/70 bg-sky-500/10 shadow-[0_0_24px_rgba(56,189,248,0.14)]',
    defaultTitle: 'Emergency Vent Session',
    defaultCriteria: ['Active Listening', 'Advice Quality', 'Zero Judgment'],
  },
  {
    id: 'favor',
    label: 'Favor & Logistics',
    shortLabel: 'Favors',
    icon: PackageCheck,
    color: 'text-purple-400',
    badgeBg: 'bg-purple-500/12 text-purple-300 border-purple-500/25',
    activeGlow: 'border-purple-400/70 bg-purple-500/10 shadow-[0_0_24px_rgba(192,132,252,0.14)]',
    defaultTitle: 'Tactical Assistance',
    defaultCriteria: ['Punctuality', 'Execution Speed', 'Attitude Under Pressure'],
  },
  {
    id: 'custom',
    label: 'Custom Audit',
    shortLabel: 'Custom',
    icon: Sparkles,
    color: 'text-rose-400',
    badgeBg: 'bg-rose-500/12 text-rose-300 border-rose-500/25',
    activeGlow: 'border-rose-400/70 bg-rose-500/10 shadow-[0_0_24px_rgba(251,113,133,0.14)]',
    defaultTitle: 'Special Operation',
    defaultCriteria: ['Overall Execution', 'Reliability', 'Entertainment Value'],
  },
];

const STAR_LABELS = {
  1: 'Critical Incident — Should have walked',
  2: 'Suboptimal — Needs immediate performance review',
  3: 'Acceptable — Met bare minimum contract terms',
  4: 'Solid Execution — Minor room for optimization',
  5: 'God-Tier Service — Zero notes, undeniable excellence',
};

const GENERAL_TIPS = [
  'None ($0.00)',
  '1x Coffee',
  '1x Snack Run',
  'Eternal Gratitude',
  'Thoughts & Prayers',
  '1x Unsolicited Life Advice',
];

const CATEGORY_TIPS = {
  chauffeur: [
    'Aux Privileges',
    'Shotgun Pass',
    '1x Tolls (Imaginary)',
    'Brake-Check Immunity',
    'Banished to Back Left',
  ],
  food: [
    'Last Bite Immunity',
    '1x Tap Water (Sparkling)',
    'Menu Veto Power',
    'Split-Bill Amnesty',
    'Dessert Probation',
  ],
  support: [
    '1x Emotional Coupon',
    'Zero-Roast Pass',
    '2AM Voice Note Credit',
    'Therapy-Speak Tax',
    'Hug (Pending Consent)',
  ],
  favor: [
    '1x Debt Forgiveness',
    'Priority Queue Token',
    'Errand Immunity',
    'Late-Reply Grace',
    'Favor Credit (Non-Transferable)',
  ],
  custom: [
    'Chaos Stipend',
    'Plot Armor Grant',
    'Appeals Court Waiver',
    '1x Mystery Tribute',
    'Meme Rights',
  ],
};

const STAMP_OPTIONS = [
  'VERIFIED IN PERSON',
  'WITNESSED & APPROVED',
  'NO DISPUTES FILED',
  'AUDIT CERTIFIED',
];

const NAV_TABS = [
  { id: 'create', label: 'Review Friend', icon: Plus },
  { id: 'kiosk', label: 'Rate', icon: Star },
  { id: 'ledger', label: 'Feed', icon: Receipt },
  { id: 'leaderboard', label: 'Rankings', icon: Trophy },
];

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getInitialKioskSessionFromURL() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  if (params.get('kiosk') !== '1') return null;

  const categoryId = params.get('cat') || 'chauffeur';
  const matchedCat = CATEGORIES.find((c) => c.id === categoryId) || CATEGORIES[0];
  const rawCriteria = params.get('criteria');
  const parsedCriteria = rawCriteria
    ? rawCriteria
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 5)
    : matchedCat.defaultCriteria;

  return {
    title: params.get('title') || matchedCat.defaultTitle,
    subjectName: params.get('subject') || params.get('host') || '',
    subjectId: params.get('subjectId') || null,
    categoryId: matchedCat.id,
    criteria: parsedCriteria.length > 0 ? parsedCriteria : matchedCat.defaultCriteria,
  };
}

function AuditBell({
  supabaseClient,
  currentUserId,
  refreshSignal,
  onMarkReadSuccess,
  onSelectAudit,
}) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadItems, setUnreadItems] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  const fetchUnreadCount = useCallback(async () => {
    if (!supabaseClient || !currentUserId) return;

    const { count, error } = await supabaseClient
      .from('reviews')
      .select('id', { count: 'exact', head: true })
      .eq('subject_id', currentUserId)
      .is('read_at', null);

    if (!error && count !== null) {
      setUnreadCount(count);
    }
  }, [supabaseClient, currentUserId]);

  const loadUnreadItems = useCallback(async () => {
    if (!supabaseClient || !currentUserId) return;
    setLoading(true);

    const { data, error } = await supabaseClient
      .from('reviews')
      .select('id, session_title, host_name, reviewer_name, category, overall_stars, tip, created_at')
      .eq('subject_id', currentUserId)
      .is('read_at', null)
      .order('created_at', { ascending: false })
      .limit(15);

    if (!error && data) {
      setUnreadItems(data);
    }
    setLoading(false);
  }, [supabaseClient, currentUserId]);

  useEffect(() => {
    if (!supabaseClient || !currentUserId) return;

    fetchUnreadCount();

    const channel = supabaseClient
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
          if (isOpen) loadUnreadItems();
        }
      )
      .subscribe();

    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [supabaseClient, currentUserId, refreshSignal, isOpen, fetchUnreadCount, loadUnreadItems]);

  useEffect(() => {
    if (isOpen) loadUnreadItems();
  }, [isOpen, loadUnreadItems]);

  useEffect(() => {
    const onOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  const markAsRead = async (reviewId) => {
    if (!supabaseClient || !currentUserId) return;
    const readAt = new Date().toISOString();

    const { error } = await supabaseClient
      .from('reviews')
      .update({ read_at: readAt })
      .eq('id', reviewId)
      .eq('subject_id', currentUserId)
      .is('read_at', null);

    if (!error) {
      setUnreadItems((prev) => prev.filter((item) => item.id !== reviewId));
      setUnreadCount((prev) => Math.max(0, prev - 1));
      onMarkReadSuccess?.([reviewId], readAt);
    }
  };

  const markAllAsRead = async () => {
    if (!supabaseClient || !currentUserId || unreadCount === 0) return;
    const readAt = new Date().toISOString();
    const idsToMark = unreadItems.map((item) => item.id);

    const { error } = await supabaseClient
      .from('reviews')
      .update({ read_at: readAt })
      .eq('subject_id', currentUserId)
      .is('read_at', null);

    if (!error) {
      setUnreadItems([]);
      setUnreadCount(0);
      onMarkReadSuccess?.(idsToMark, readAt, true);
    }
  };

  if (!supabaseClient || !currentUserId) return null;

  return (
    <div className="relative shrink-0" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Unread audits"
        className="relative p-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 active:scale-95 border border-white/[0.08] text-zinc-300 hover:text-white transition-all cursor-pointer"
      >
        <Bell className="w-3.5 h-3.5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-[9px] font-mono font-extrabold text-white flex items-center justify-center ring-2 ring-[#070908]">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed sm:absolute right-3 sm:right-0 mt-2 w-[calc(100vw-1.5rem)] max-w-xs rounded-2xl border border-white/[0.1] bg-zinc-950/95 backdrop-blur-xl shadow-2xl overflow-hidden z-50">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/[0.07]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">Unread Audits</span>
              {unreadCount > 0 && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
                  {unreadCount}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {unreadItems.length > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="inline-flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300 px-2 py-1 rounded-lg hover:bg-white/[0.05] cursor-pointer"
                >
                  <CheckCheck className="w-3 h-3" />
                  Clear all
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 text-zinc-500 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06]">
            {loading ? (
              <div className="py-7 text-center text-xs font-mono text-zinc-500">
                Checking receipts...
              </div>
            ) : unreadItems.length === 0 ? (
              <div className="py-7 px-4 text-center space-y-1">
                <p className="text-xs font-semibold text-zinc-200">No unread verdicts</p>
                <p className="text-[11px] text-zinc-500">
                  Your squad hasn&apos;t roasted you behind your back yet.
                </p>
              </div>
            ) : (
              unreadItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={async () => {
                    await markAsRead(item.id);
                    setIsOpen(false);
                    onSelectAudit?.(item);
                  }}
                  className="w-full text-left px-3.5 py-3 hover:bg-white/[0.04] transition-colors flex items-start gap-2.5 cursor-pointer"
                >
                  <span className="mt-1.5 w-2 h-2 rounded-full bg-rose-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-white truncate">
                        {item.session_title}
                      </p>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-mono text-amber-300 shrink-0">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {item.overall_stars}.0
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                      by {item.reviewer_name || 'Anonymous'} · {item.category}
                    </p>
                    {item.tip && item.tip !== 'None ($0.00)' && (
                      <span className="inline-block mt-1.5 text-[10px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-md">
                        {item.tip}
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

export default function App() {
  const initialSharedSession = useMemo(() => getInitialKioskSessionFromURL(), []);

  // Auth & Profile state
  const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authDisplayName, setAuthDisplayName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Registered directory of friends
  const [profiles, setProfiles] = useState([]);

  // Navigation: 'create' | 'kiosk' | 'ledger' | 'leaderboard'
  const [activeTab, setActiveTab] = useState(initialSharedSession ? 'kiosk' : 'create');

  // Persisted reviews ledger
  const [reviews, setReviews] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [cloudStatus, setCloudStatus] = useState(supabase ? 'syncing' : 'offline');
  const [bellRefreshSignal, setBellRefreshSignal] = useState(0);

  // Active session configuration (auditing a friend)
  const [sessionConfig, setSessionConfig] = useState(
    initialSharedSession || {
      title: 'Point-to-Point Transit',
      subjectName: '',
      subjectId: null,
      categoryId: 'chauffeur',
      criteria: ['Braking Smoothness', 'Aux Cord Judgment', 'Route Navigation'],
    }
  );
  const [subjectError, setSubjectError] = useState('');
  const [newCriterion, setNewCriterion] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Kiosk rating state
  const [overallStars, setOverallStars] = useState(5);
  const [criteriaScores, setCriteriaScores] = useState({});
  const [comment, setComment] = useState('');
  const [selectedTip, setSelectedTip] = useState(
    CATEGORY_TIPS[initialSharedSession?.categoryId || 'chauffeur']?.[0] || GENERAL_TIPS[1]
  );
  const [customTip, setCustomTip] = useState('');
  const [proofMode, setProofMode] = useState('stamp');
  const [selectedStamp, setSelectedStamp] = useState(STAMP_OPTIONS[0]);
  const [proofPhoto, setProofPhoto] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Ledger filter & receipt modal
  const [ledgerFilter, setLedgerFilter] = useState('all');
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  // 1. Initialize Auth Session
  useEffect(() => {
    if (!supabase) {
      try {
        const savedLocalUser = localStorage.getItem(LOCAL_USER_KEY);
        if (savedLocalUser) setCurrentUser(JSON.parse(savedLocalUser));
      } catch {
        // ignore
      }
      setAuthLoading(false);
      return;
    }

    let active = true;

    async function hydrateUser(sessionUser) {
      if (!sessionUser) {
        if (active) {
          setCurrentUser(null);
          setAuthLoading(false);
        }
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', sessionUser.id)
        .maybeSingle();

      const fallbackName =
        sessionUser.user_metadata?.display_name ||
        sessionUser.email?.split('@')[0] ||
        'Member';

      if (active) {
        setCurrentUser({
          id: sessionUser.id,
          email: sessionUser.email,
          displayName: profile?.display_name || fallbackName,
          handle:
            profile?.handle ||
            `@${fallbackName.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
        });
        setAuthLoading(false);
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      hydrateUser(data?.session?.user ?? null);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      hydrateUser(session?.user ?? null);
    });

    return () => {
      active = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  // 2. Load Cloud Profiles & Reviews
  useEffect(() => {
    let active = true;

    async function loadCloudData() {
      if (!supabase) {
        setCloudStatus('offline');
        return;
      }

      setCloudStatus('syncing');

      const [reviewsRes, profilesRes] = await Promise.all([
        supabase.from('reviews').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').order('display_name', { ascending: true }),
      ]);

      if (!active) return;

      if (!profilesRes.error && profilesRes.data) {
        setProfiles(profilesRes.data);
      }

      if (reviewsRes.error || !reviewsRes.data) {
        setCloudStatus('error');
        return;
      }

      const formatted = reviewsRes.data.map((row) => ({
        id: row.id,
        sessionTitle: row.session_title,
        subjectName: row.host_name,
        subjectId: row.subject_id ?? null,
        reviewerName: row.reviewer_name ?? 'Anonymous',
        reviewerId: row.reviewer_id ?? null,
        category: row.category,
        overallStars: row.overall_stars,
        criteriaScores: row.criteria_scores ?? {},
        comment: row.comment ?? '',
        tip: row.tip ?? 'None ($0.00)',
        proofStamp: row.proof_stamp ?? 'VERIFIED IN PERSON',
        proofPhoto: row.proof_photo ?? null,
        readAt: row.read_at ?? null,
        timestamp: new Date(row.created_at).toLocaleString([], {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
      }));

      setReviews(formatted);
      setCloudStatus('connected');
    }

    loadCloudData();
    return () => {
      active = false;
    };
  }, [currentUser]);

  // 3. Persist localStorage fallback
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
    } catch {
      // ignore
    }
  }, [reviews]);

  useEffect(() => {
    const initialScores = {};
    sessionConfig.criteria.forEach((c) => {
      initialScores[c] = 5;
    });
    setCriteriaScores(initialScores);
  }, [sessionConfig.criteria]);

  // Auth Handlers
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthBusy(true);

    const cleanEmail = authEmail.trim();
    const cleanName = authDisplayName.trim() || cleanEmail.split('@')[0] || 'Friend';

    if (!supabase) {
      const localProfile = {
        id: `local-${Date.now()}`,
        email: cleanEmail || 'local@friendreview.app',
        displayName: cleanName,
        handle: `@${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      };
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(localProfile));
      setCurrentUser(localProfile);
      setAuthBusy(false);
      return;
    }

    try {
      if (authMode === 'register') {
        if (!authDisplayName.trim()) {
          setAuthError('Enter your name so friends know who is reviewing them.');
          setAuthBusy(false);
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: authPassword,
          options: {
            data: { display_name: cleanName },
          },
        });

        if (error) throw error;

        if (data?.user) {
          const baseHandle = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'user';
          const uniqueHandle = `@${baseHandle}${Math.floor(10 + Math.random() * 89)}`;

          await supabase.from('profiles').upsert([
            {
              id: data.user.id,
              display_name: cleanName,
              handle: uniqueHandle,
            },
          ]);

          if (!data.session) {
            setAuthNotice(
              'Account created! Check your email inbox to confirm your address before signing in.'
            );
          }
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: authPassword,
        });
        if (error) throw error;
      }
    } catch (err) {
      setAuthError(err.message || 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(LOCAL_USER_KEY);
    setCurrentUser(null);
  };

  const currentCategory = useMemo(
    () => CATEGORIES.find((c) => c.id === sessionConfig.categoryId) || CATEGORIES[0],
    [sessionConfig.categoryId]
  );

  const activeCategoryTips = useMemo(
    () => CATEGORY_TIPS[sessionConfig.categoryId] || [],
    [sessionConfig.categoryId]
  );

  const peerRoster = useMemo(() => {
    return profiles.filter((p) => p.id !== currentUser?.id);
  }, [profiles, currentUser]);

  const resolveSubjectId = (typedName, explicitSubjectId) => {
    if (explicitSubjectId) return explicitSubjectId;

    const normalized = typedName.trim().toLowerCase();
    if (!normalized) return null;

    const exactMatches = profiles.filter(
      (p) =>
        p.display_name?.trim().toLowerCase() === normalized ||
        p.handle?.replace(/^@/, '').toLowerCase() === normalized
    );

    return exactMatches.length === 1 ? exactMatches[0].id : null;
  };

  const markReviewReadInState = useCallback(
    (reviewIds, readAt, clearAllForUser = false) => {
      const idSet = new Set(reviewIds || []);
      setReviews((prev) =>
        prev.map((rev) => {
          const matchesId = idSet.has(rev.id);
          const matchesUserAll =
            clearAllForUser && currentUser?.id && rev.subjectId === currentUser.id && !rev.readAt;
          if (matchesId || matchesUserAll) {
            return { ...rev, readAt };
          }
          return rev;
        })
      );

      setSelectedReceipt((prev) => {
        if (!prev) return prev;
        if (idSet.has(prev.id) || (clearAllForUser && prev.subjectId === currentUser?.id)) {
          return { ...prev, readAt };
        }
        return prev;
      });
    },
    [currentUser?.id]
  );

  const handleOpenReceipt = async (review) => {
    setSelectedReceipt(review);

    if (
      supabase &&
      currentUser?.id &&
      review.subjectId === currentUser.id &&
      !review.readAt
    ) {
      const readAt = new Date().toISOString();
      const { error } = await supabase
        .from('reviews')
        .update({ read_at: readAt })
        .eq('id', review.id)
        .eq('subject_id', currentUser.id)
        .is('read_at', null);

      if (!error) {
        markReviewReadInState([review.id], readAt);
        setBellRefreshSignal((n) => n + 1);
      }
    }
  };

  // Session Builder Handlers
  const handleSelectCategory = (cat) => {
    const defaultTip = CATEGORY_TIPS[cat.id]?.[0] || GENERAL_TIPS[1];
    setSelectedTip(defaultTip);
    setCustomTip('');
    setSessionConfig((prev) => ({
      ...prev,
      categoryId: cat.id,
      title: cat.defaultTitle,
      criteria: [...cat.defaultCriteria],
    }));
  };

  const handleSelectFriend = (profile) => {
    setSubjectError('');
    setSessionConfig((prev) => ({
      ...prev,
      subjectName: profile.display_name,
      subjectId: profile.id,
    }));
  };

  const handleAddCriterion = (e) => {
    e.preventDefault();
    const trimmed = newCriterion.trim();
    if (!trimmed || sessionConfig.criteria.length >= 5) return;
    if (sessionConfig.criteria.includes(trimmed)) {
      setNewCriterion('');
      return;
    }
    setSessionConfig((prev) => ({
      ...prev,
      criteria: [...prev.criteria, trimmed],
    }));
    setNewCriterion('');
  };

  const handleRemoveCriterion = (target) => {
    if (sessionConfig.criteria.length <= 1) return;
    setSessionConfig((prev) => ({
      ...prev,
      criteria: prev.criteria.filter((c) => c !== target),
    }));
  };

  const launchKiosk = () => {
    if (!sessionConfig.subjectName.trim()) {
      setSubjectError('Pick a friend from the roster or type a name before launching the audit.');
      return;
    }
    setSubjectError('');
    setOverallStars(5);
    const resetScores = {};
    sessionConfig.criteria.forEach((c) => {
      resetScores[c] = 5;
    });
    setCriteriaScores(resetScores);
    setComment('');
    setSelectedTip(CATEGORY_TIPS[sessionConfig.categoryId]?.[0] || GENERAL_TIPS[1]);
    setCustomTip('');
    setProofMode('stamp');
    setSelectedStamp(STAMP_OPTIONS[0]);
    setProofPhoto(null);
    setActiveTab('kiosk');
  };

  const handleCopyShareLink = async () => {
    const targetName = sessionConfig.subjectName.trim() || 'Friend';
    const resolvedId = resolveSubjectId(targetName, sessionConfig.subjectId);
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('kiosk', '1');
    url.searchParams.set('cat', sessionConfig.categoryId);
    url.searchParams.set('title', sessionConfig.title.trim() || currentCategory.defaultTitle);
    url.searchParams.set('subject', targetName);
    if (resolvedId) {
      url.searchParams.set('subjectId', resolvedId);
    }
    url.searchParams.set('criteria', sessionConfig.criteria.join('|'));

    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      window.prompt('Copy this Kiosk Link:', url.toString());
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setProofPhoto(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  // Submit Peer Review
  const handleCompleteReview = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    const receiptId = `FR-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();
    const subjectNameClean = sessionConfig.subjectName.trim() || 'Unnamed Friend';
    const resolvedSubjectId = resolveSubjectId(subjectNameClean, sessionConfig.subjectId);
    const reviewerNameClean = currentUser?.displayName || 'Guest Auditor';
    const finalTip = customTip.trim() || selectedTip || 'None ($0.00)';

    const newReview = {
      id: receiptId,
      sessionTitle: sessionConfig.title.trim() || currentCategory.defaultTitle,
      subjectName: subjectNameClean,
      subjectId: resolvedSubjectId,
      reviewerName: reviewerNameClean,
      reviewerId: currentUser?.id || null,
      category: currentCategory.label,
      overallStars,
      criteriaScores: { ...criteriaScores },
      comment: comment.trim(),
      tip: finalTip,
      proofStamp: proofMode === 'photo' && proofPhoto ? 'PHOTO SNAPSHOT ATTACHED' : selectedStamp,
      proofPhoto: proofMode === 'photo' ? proofPhoto : null,
      readAt: null,
      timestamp: now.toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setReviews((prev) => [newReview, ...prev]);

    if (supabase) {
      const { error } = await supabase.from('reviews').insert([
        {
          id: newReview.id,
          session_title: newReview.sessionTitle,
          host_name: newReview.subjectName,
          subject_id: newReview.subjectId,
          reviewer_id: newReview.reviewerId,
          reviewer_name: newReview.reviewerName,
          category: newReview.category,
          overall_stars: newReview.overallStars,
          criteria_scores: newReview.criteriaScores,
          comment: newReview.comment,
          tip: newReview.tip,
          proof_stamp: newReview.proofStamp,
          proof_photo: newReview.proofPhoto,
          read_at: null,
        },
      ]);

      setCloudStatus(error ? 'error' : 'connected');
      if (!error) {
        setBellRefreshSignal((n) => n + 1);
      }
    }

    if (window.location.search.includes('kiosk=1')) {
      window.history.replaceState({}, '', window.location.pathname);
    }

    setIsSubmitting(false);
    setSelectedReceipt(newReview);
    setActiveTab('ledger');
  };

  // Filtered Audit Log
  const filteredReviews = useMemo(() => {
    if (!currentUser) return reviews;
    if (ledgerFilter === 'about_me') {
      return reviews.filter(
        (r) =>
          r.subjectId === currentUser.id ||
          r.subjectName.toLowerCase() === currentUser.displayName.toLowerCase()
      );
    }
    if (ledgerFilter === 'by_me') {
      return reviews.filter(
        (r) =>
          r.reviewerId === currentUser.id ||
          r.reviewerName.toLowerCase() === currentUser.displayName.toLowerCase()
      );
    }
    return reviews;
  }, [reviews, ledgerFilter, currentUser]);

  // Friend Group Leaderboard
  const leaderboard = useMemo(() => {
    const map = {};

    reviews.forEach((r) => {
      const key = r.subjectId || r.subjectName.trim().toLowerCase();
      if (!map[key]) {
        map[key] = {
          key,
          name: r.subjectName.trim(),
          totalStars: 0,
          count: 0,
          fiveStars: 0,
          categories: {},
        };
      }
      map[key].totalStars += r.overallStars;
      map[key].count += 1;
      if (r.overallStars === 5) map[key].fiveStars += 1;
      map[key].categories[r.category] = (map[key].categories[r.category] || 0) + 1;
    });

    return Object.values(map)
      .map((entry) => {
        const avg = entry.totalStars / entry.count;
        const topCat =
          Object.entries(entry.categories).sort((a, b) => b[1] - a[1])[0]?.[0] || 'General';
        return {
          ...entry,
          avgRating: avg.toFixed(2),
          numericAvg: avg,
          fiveStarRate: Math.round((entry.fiveStars / entry.count) * 100),
          topCategory: topCat,
        };
      })
      .sort((a, b) => b.numericAvg - a.numericAvg || b.count - a.count);
  }, [reviews]);

  // Loading Screen
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#070908] text-zinc-100 flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-xs font-mono tracking-wider text-emerald-400 bg-zinc-900/80 border border-emerald-500/20 px-4 py-2.5 rounded-full">
          <RotateCcw className="w-4 h-4 animate-spin" />
          <span>BOOTING FRIEND PROTOCOL...</span>
        </div>
      </div>
    );
  }

  // Register / Login Gate
  if (!currentUser && !initialSharedSession) {
    return (
      <div className="min-h-screen bg-[#070908] text-zinc-100 flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden selection:bg-emerald-500/30">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="w-full max-w-sm sm:max-w-md space-y-6 relative z-10">
          <div className="text-center space-y-2.5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500/25 to-zinc-900 border border-emerald-500/40 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(16,185,129,0.16)]">
              <ShieldCheck className="w-7 h-7 text-emerald-400" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-[10px] font-mono uppercase tracking-widest text-emerald-400">
              <span>Peer Audit Network</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white">FRIEND REVIEW</h1>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Call out clutch moves, score questionable aux choices, and settle debates with receipts.
            </p>
          </div>

          <div className="bg-zinc-900/65 backdrop-blur-xl border border-white/[0.08] rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="grid grid-cols-2 bg-zinc-950/90 p-1 rounded-2xl border border-white/[0.06]">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                  setAuthNotice('');
                }}
                className={`py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  authMode === 'login'
                    ? 'bg-emerald-500 text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                  setAuthNotice('');
                }}
                className={`py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  authMode === 'register'
                    ? 'bg-emerald-500 text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {authMode === 'register' && (
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                    Your Name / Handle
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={authDisplayName}
                      onChange={(e) => setAuthDisplayName(e.target.value)}
                      placeholder="e.g. Jordan"
                      className="w-full bg-zinc-950/80 border border-white/[0.08] rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-400 transition-colors"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-zinc-950/80 border border-white/[0.08] rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-400 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full bg-zinc-950/80 border border-white/[0.08] rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-400 transition-colors"
                  />
                </div>
              </div>

              {authNotice && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs rounded-xl p-3">
                  {authNotice}
                </div>
              )}

              {authError && (
                <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded-xl p-3 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] disabled:opacity-60 text-zinc-950 font-bold py-3 rounded-2xl flex items-center justify-center gap-2 text-sm transition-all shadow-[0_8px_24px_rgba(52,211,153,0.2)] cursor-pointer"
              >
                {authMode === 'register' ? (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>{authBusy ? 'Creating Profile...' : 'Register & Enter'}</span>
                  </>
                ) : (
                  <>
                    <ArrowRight className="w-4 h-4" />
                    <span>{authBusy ? 'Signing In...' : 'Sign In'}</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070908] text-zinc-100 flex flex-col relative overflow-x-clip selection:bg-emerald-500/30">
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none fixed -top-32 left-1/2 -translate-x-1/2 w-[36rem] h-72 rounded-full bg-emerald-500/[0.07] blur-3xl z-0" />

      {/* Top App Bar */}
      <header className="w-full border-b border-white/[0.07] bg-[#070908]/85 backdrop-blur-xl sticky top-0 z-30">
        <div className="w-full max-w-6xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-950/50 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-extrabold tracking-tight text-white truncate">
                  FRIEND REVIEW
                </h1>
                {currentUser?.handle && (
                  <span className="text-[10px] font-mono text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-full truncate">
                    {currentUser.handle}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-400 truncate">
                {currentUser ? `Signed in as ${currentUser.displayName}` : 'Guest Kiosk Session'}
              </p>
            </div>
          </div>

          {/* Desktop Inline Nav */}
          <nav className="hidden md:flex items-center gap-1 bg-zinc-900/75 p-1 rounded-2xl border border-white/[0.07]">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'text-emerald-400 bg-emerald-500/15 border border-emerald-500/25'
                      : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <AuditBell
              supabaseClient={supabase}
              currentUserId={currentUser?.id}
              refreshSignal={bellRefreshSignal}
              onMarkReadSuccess={markReviewReadInState}
              onSelectAudit={(row) => {
                const matched = reviews.find((r) => r.id === row.id);
                if (matched) {
                  handleOpenReceipt({ ...matched, readAt: matched.readAt || new Date().toISOString() });
                  setActiveTab('ledger');
                }
              }}
            />

            <div
              title={`Cloud status: ${cloudStatus}`}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono border ${
                cloudStatus === 'connected'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : cloudStatus === 'syncing'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              {cloudStatus === 'connected' ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <Cloud className="w-3 h-3" />
                </>
              ) : cloudStatus === 'syncing' ? (
                <RotateCcw className="w-3 h-3 animate-spin" />
              ) : (
                <CloudOff className="w-3 h-3" />
              )}
            </div>

            {currentUser && (
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign Out"
                className="p-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 active:scale-95 border border-white/[0.08] text-zinc-400 hover:text-white transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="w-full max-w-6xl mx-auto flex-1 px-4 md:px-6 pt-5 md:pt-7 pb-28 md:pb-12 relative z-10">
        {/* TAB 1: REVIEW A FRIEND */}
        {activeTab === 'create' && (
          <div className="space-y-6">
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400">
                New Audit Setup
              </span>
              <h2 className="text-xl md:text-2xl font-extrabold tracking-tight text-white">
                Review a Friend
              </h2>
              <p className="text-xs md:text-sm text-zinc-400 leading-relaxed">
                Pick who is on the hot seat, lock in a vibe category, and tune the rubric.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Subject, Title, Category */}
              <div className="lg:col-span-7 space-y-5">
                <div className="bg-zinc-900/55 border border-white/[0.08] rounded-3xl p-4 sm:p-5 space-y-4">
                  <div className="space-y-2.5">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-emerald-400" />
                      Friend Being Reviewed
                    </label>

                    {peerRoster.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {peerRoster.map((friend) => {
                          const selected = sessionConfig.subjectId === friend.id;
                          return (
                            <button
                              key={friend.id}
                              type="button"
                              onClick={() => handleSelectFriend(friend)}
                              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 ${
                                selected
                                  ? 'bg-emerald-400 text-zinc-950 border-emerald-300 font-semibold shadow-[0_0_16px_rgba(52,211,153,0.25)]'
                                  : 'bg-zinc-950/80 border-white/[0.08] text-zinc-300 hover:border-emerald-500/40'
                              }`}
                            >
                              <span
                                className={`w-4 h-4 rounded-full text-[9px] font-mono font-bold flex items-center justify-center ${
                                  selected ? 'bg-zinc-950/20 text-zinc-950' : 'bg-zinc-800 text-zinc-300'
                                }`}
                              >
                                {getInitials(friend.display_name)}
                              </span>
                              <span>{friend.display_name}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <input
                      type="text"
                      value={sessionConfig.subjectName}
                      onChange={(e) => {
                        if (subjectError) setSubjectError('');
                        setSessionConfig({
                          ...sessionConfig,
                          subjectName: e.target.value,
                          subjectId: null,
                        });
                      }}
                      placeholder="Type any friend's name (e.g. Alex, Sam...)"
                      className={`w-full bg-zinc-950/90 border rounded-2xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none transition-colors ${
                        subjectError
                          ? 'border-rose-500/70 focus:border-rose-400'
                          : 'border-white/[0.08] focus:border-emerald-400'
                      }`}
                    />

                    {subjectError && (
                      <p className="text-xs text-rose-400 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{subjectError}</span>
                      </p>
                    )}
                  </div>

                  <div className="border-t border-white/[0.06] pt-3.5 space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 block">
                      Session / Incident Title
                    </label>
                    <input
                      type="text"
                      value={sessionConfig.title}
                      onChange={(e) => setSessionConfig({ ...sessionConfig, title: e.target.value })}
                      placeholder="e.g. Airport Dropoff at 5 AM"
                      className="w-full bg-zinc-950/90 border border-white/[0.08] rounded-2xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-400 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                      Service Category
                    </label>
                    <span className="text-[11px] text-zinc-500">Tap to load rubric &amp; tips</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((cat) => {
                      const Icon = cat.icon;
                      const active = sessionConfig.categoryId === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handleSelectCategory(cat)}
                          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border text-xs font-semibold transition-all active:scale-[0.97] cursor-pointer ${
                            active
                              ? cat.activeGlow
                              : 'bg-zinc-900/45 border-white/[0.07] text-zinc-300 hover:border-white/20 hover:bg-zinc-900/80'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${cat.color}`} />
                          <span>{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: Rubric + Actions */}
              <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
                <div className="space-y-3 bg-zinc-900/45 border border-dashed border-white/[0.12] rounded-3xl p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                      Evaluation Rubric
                    </label>
                    <span className="text-[11px] font-mono text-emerald-400">
                      {sessionConfig.criteria.length} / 5 METRICS
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {sessionConfig.criteria.map((item) => (
                      <div
                        key={item}
                        className="inline-flex items-center gap-2 bg-zinc-950/90 border border-white/[0.08] rounded-full pl-3.5 pr-2.5 py-1.5 text-xs text-zinc-200"
                      >
                        <span>{item}</span>
                        {sessionConfig.criteria.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveCriterion(item)}
                            title={`Remove ${item}`}
                            className="text-zinc-500 hover:text-rose-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {sessionConfig.criteria.length < 5 && (
                    <form onSubmit={handleAddCriterion} className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={newCriterion}
                        onChange={(e) => setNewCriterion(e.target.value)}
                        placeholder="Add metric (e.g. Snack Availability)"
                        className="flex-1 bg-zinc-950/90 border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-400 transition-colors"
                      />
                      <button
                        type="submit"
                        className="bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-zinc-100 px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    </form>
                  )}
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={launchKiosk}
                    className="w-full bg-gradient-to-r from-emerald-400 to-teal-300 hover:brightness-105 active:scale-[0.98] text-zinc-950 font-extrabold py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-[0_10px_28px_rgba(52,211,153,0.22)] cursor-pointer"
                  >
                    <span>Start Friend Evaluation</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="w-full bg-zinc-900/70 hover:bg-zinc-800/90 active:scale-[0.99] border border-white/[0.08] text-zinc-200 font-medium py-3 px-4 rounded-2xl flex items-center justify-center gap-2 text-xs transition-all cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-400 font-semibold">
                          Shareable Audit Link Copied!
                        </span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4 text-zinc-400" />
                        <span>Copy Group Voting Link for This Friend</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: EVALUATION TERMINAL */}
        {activeTab === 'kiosk' && (
          <form
            onSubmit={handleCompleteReview}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Left Column: Header, Stars, Rubric */}
            <div className="lg:col-span-7 space-y-5">
              <div className="relative overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-900/90 to-emerald-950/30 border border-white/[0.09] rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400">
                    PEER PERFORMANCE AUDIT
                  </span>
                  <h2 className="text-lg sm:text-xl font-extrabold text-white mt-0.5 truncate">
                    {sessionConfig.subjectName || 'Unnamed Friend'}
                  </h2>
                  <p className="text-xs text-zinc-400 truncate">
                    {sessionConfig.title} · {currentCategory.label}
                  </p>
                </div>
                <div className={`p-3.5 rounded-2xl border shrink-0 ${currentCategory.badgeBg}`}>
                  <currentCategory.icon className="w-5 h-5" />
                </div>
              </div>

              {!sessionConfig.subjectName.trim() && (
                <div className="space-y-1.5 bg-amber-500/5 border border-amber-500/25 rounded-2xl p-3.5">
                  <label className="text-xs font-mono uppercase tracking-wider text-amber-400 block">
                    Who are you reviewing?
                  </label>
                  <input
                    type="text"
                    required
                    value={sessionConfig.subjectName}
                    onChange={(e) =>
                      setSessionConfig({
                        ...sessionConfig,
                        subjectName: e.target.value,
                        subjectId: null,
                      })
                    }
                    placeholder="Enter friend's name"
                    className="w-full bg-zinc-950 border border-amber-500/35 rounded-xl px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              )}

              {/* Overall Star Rating */}
              <div className="bg-zinc-900/55 border border-white/[0.08] rounded-3xl p-5 sm:p-6 text-center space-y-3">
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                    Overall Verdict on {sessionConfig.subjectName || 'Friend'}
                  </span>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">
                    {overallStars}.0 / 5.0
                  </span>
                </div>

                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setOverallStars(star)}
                      className="p-1.5 transition-transform hover:scale-110 active:scale-90 cursor-pointer"
                    >
                      <Star
                        className={`w-9 h-9 transition-all ${
                          star <= overallStars
                            ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.4)]'
                            : 'text-zinc-700'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <p className="text-xs font-semibold text-amber-300 min-h-[18px]">
                  {STAR_LABELS[overallStars]}
                </p>
              </div>

              {/* Per-Criterion Breakdown */}
              <div className="bg-zinc-900/55 border border-white/[0.08] rounded-3xl p-4 sm:p-5 space-y-3.5">
                <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 block">
                  Itemized Rubric
                </label>
                {sessionConfig.criteria.map((criterion) => {
                  const score = criteriaScores[criterion] || 5;
                  return (
                    <div
                      key={criterion}
                      className="flex items-center justify-between gap-2 py-1.5 border-b last:border-b-0 border-white/[0.05]"
                    >
                      <span className="text-xs sm:text-sm text-zinc-200 font-medium">{criterion}</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              setCriteriaScores((prev) => ({ ...prev, [criterion]: val }))
                            }
                            className={`w-7 h-7 rounded-lg text-xs font-mono font-bold transition-all active:scale-90 cursor-pointer ${
                              val <= score
                                ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/50'
                                : 'bg-zinc-950 text-zinc-600 border border-white/[0.06]'
                            }`}
                          >
                            {val}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Tips, Proof, Remarks, Publish */}
            <div className="lg:col-span-5 space-y-5">
              {/* Expanded Gratuity Selector */}
              <div className="bg-zinc-900/55 border border-white/[0.08] rounded-3xl p-4 sm:p-5 space-y-3.5">
                <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-emerald-400" />
                  Complimentary Tip / Tribute Awarded
                </label>

                {activeCategoryTips.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400/90 block">
                      {currentCategory.shortLabel} Specials
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeCategoryTips.map((tip) => {
                        const active = !customTip.trim() && selectedTip === tip;
                        return (
                          <button
                            key={tip}
                            type="button"
                            onClick={() => {
                              setSelectedTip(tip);
                              setCustomTip('');
                            }}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all active:scale-95 cursor-pointer ${
                              active
                                ? 'bg-emerald-400/20 border-emerald-400/70 text-emerald-200 shadow-[0_0_12px_rgba(52,211,153,0.16)]'
                                : 'bg-zinc-950/70 border-emerald-500/20 text-zinc-300 hover:border-emerald-400/40'
                            }`}
                          >
                            {tip}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                    General Tributes
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {GENERAL_TIPS.map((tip) => {
                      const active = !customTip.trim() && selectedTip === tip;
                      return (
                        <button
                          key={tip}
                          type="button"
                          onClick={() => {
                            setSelectedTip(tip);
                            setCustomTip('');
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all active:scale-95 cursor-pointer ${
                            active
                              ? 'bg-emerald-400/20 border-emerald-400/60 text-emerald-200'
                              : 'bg-zinc-950/50 border-white/[0.07] text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {tip}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-1 border-t border-white/[0.06] space-y-1.5">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                    Or Write a Custom Joke Tip
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={customTip}
                    onChange={(e) => setCustomTip(e.target.value)}
                    placeholder="e.g. 1x Revoked Playlist Rights"
                    className="w-full bg-zinc-950/90 border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-400 transition-colors"
                  />
                </div>
              </div>

              {/* Proof Verification */}
              <div className="bg-zinc-900/55 border border-white/[0.08] rounded-3xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                    Proof of Audit
                  </label>
                  <div className="flex bg-zinc-950 p-0.5 rounded-xl border border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => setProofMode('stamp')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                        proofMode === 'stamp' ? 'bg-zinc-800 text-white' : 'text-zinc-500'
                      }`}
                    >
                      <Stamp className="w-3 h-3" />
                      Stamp
                    </button>
                    <button
                      type="button"
                      onClick={() => setProofMode('photo')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                        proofMode === 'photo' ? 'bg-zinc-800 text-white' : 'text-zinc-500'
                      }`}
                    >
                      <Camera className="w-3 h-3" />
                      Snapshot
                    </button>
                  </div>
                </div>

                {proofMode === 'stamp' ? (
                  <div className="grid grid-cols-2 gap-2">
                    {STAMP_OPTIONS.map((stamp) => (
                      <button
                        key={stamp}
                        type="button"
                        onClick={() => setSelectedStamp(stamp)}
                        className={`p-2.5 rounded-2xl border text-[10px] font-mono font-semibold tracking-wider text-center transition-all active:scale-[0.98] cursor-pointer ${
                          selectedStamp === stamp
                            ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300'
                            : 'bg-zinc-950/80 border-white/[0.06] text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        {stamp}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="flex flex-col items-center justify-center border border-dashed border-zinc-700 hover:border-emerald-400/60 rounded-2xl p-4 bg-zinc-950/80 cursor-pointer transition-colors">
                      <Camera className="w-5 h-5 text-emerald-400 mb-1" />
                      <span className="text-xs font-medium text-zinc-200">
                        {proofPhoto ? 'Replace Snapshot' : 'Tap to Capture / Upload Snapshot'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    {proofPhoto && (
                      <img
                        src={proofPhoto}
                        alt="Verification snapshot"
                        className="w-full h-36 object-cover rounded-2xl border border-white/[0.08]"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Optional Remarks */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 block">
                  Official Remarks (Optional)
                </label>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Document any heroic saves, questionable driving, or clutch moments..."
                  className="w-full bg-zinc-900/70 border border-white/[0.08] rounded-2xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-400 transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-emerald-400 to-teal-300 hover:brightness-105 active:scale-[0.98] disabled:opacity-60 text-zinc-950 font-extrabold py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-[0_10px_28px_rgba(52,211,153,0.22)] cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isSubmitting ? 'Publishing Receipt...' : 'Publish Friend Review'}</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: AUDIT FEED */}
        {activeTab === 'ledger' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400">
                  Live Receipt Stream
                </span>
                <h2 className="text-xl md:text-2xl font-extrabold tracking-tight text-white">
                  Friend Audit Feed
                </h2>
              </div>

              <div className="flex items-center gap-3">
                {currentUser && (
                  <div className="flex gap-1 bg-zinc-900/75 p-1 rounded-2xl border border-white/[0.08]">
                    {[
                      { id: 'all', label: 'All Feed' },
                      { id: 'about_me', label: 'About Me' },
                      { id: 'by_me', label: 'By Me' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setLedgerFilter(tab.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          ledgerFilter === tab.id
                            ? 'bg-zinc-800 text-white shadow-sm'
                            : 'text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}

                <span className="text-xs font-mono text-zinc-400 shrink-0">
                  {filteredReviews.length} {filteredReviews.length === 1 ? 'receipt' : 'receipts'}
                </span>
              </div>
            </div>

            {filteredReviews.length === 0 ? (
              <div className="bg-zinc-900/45 border border-dashed border-white/[0.12] rounded-3xl p-10 text-center space-y-3 max-w-md mx-auto">
                <Receipt className="w-8 h-8 text-zinc-600 mx-auto" />
                <p className="text-sm font-bold text-zinc-200">No Audits Found</p>
                <p className="text-xs text-zinc-500">
                  Be the first to evaluate a friend and publish an indisputable receipt.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('create')}
                  className="inline-flex items-center gap-1.5 bg-emerald-400 hover:bg-emerald-300 text-xs font-bold text-zinc-950 px-4 py-2 rounded-xl transition-all cursor-pointer"
                >
                  Review a Friend
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredReviews.map((rev) => {
                  const isUnreadForCurrentUser =
                    !rev.readAt &&
                    currentUser?.id &&
                    (rev.subjectId === currentUser.id ||
                      rev.subjectName.toLowerCase() === currentUser.displayName.toLowerCase());

                  return (
                    <button
                      key={rev.id}
                      type="button"
                      onClick={() => handleOpenReceipt(rev)}
                      className="w-full text-left bg-zinc-900/60 hover:bg-zinc-900 active:scale-[0.99] border border-white/[0.08] hover:border-emerald-500/35 rounded-3xl p-4 transition-all flex flex-col justify-between gap-3 cursor-pointer"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                              {getInitials(rev.subjectName)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold text-white truncate">
                                  {rev.subjectName}
                                </span>
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.05] text-zinc-300 border border-white/[0.08]">
                                  {rev.category}
                                </span>
                              </div>
                              <p className="text-[11px] text-zinc-400 flex items-center gap-1.5 mt-0.5">
                                <span>by {rev.reviewerName}</span>
                                <span>·</span>
                                <span className="inline-flex items-center gap-0.5 text-zinc-500">
                                  <Clock className="w-3 h-3" />
                                  {rev.timestamp}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 bg-amber-400/10 border border-amber-400/25 px-2.5 py-1 rounded-full shrink-0">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span className="text-xs font-extrabold text-amber-300">
                              {rev.overallStars}.0
                            </span>
                          </div>
                        </div>

                        <div className="pl-11 space-y-2">
                          <h3 className="text-sm font-bold text-zinc-100">{rev.sessionTitle}</h3>

                          {rev.comment && (
                            <p className="text-xs text-zinc-300 italic bg-zinc-950/75 px-3 py-2 rounded-2xl border border-white/[0.06]">
                              &ldquo;{rev.comment}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="pl-11 flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-emerald-400">✓ {rev.proofStamp}</span>
                          {rev.tip && rev.tip !== 'None ($0.00)' && (
                            <span className="text-amber-300/90 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full text-[10px]">
                              {rev.tip}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {isUnreadForCurrentUser && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-300 bg-rose-500/15 border border-rose-500/30 px-1.5 py-0.5 rounded-full">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                              NEW
                            </span>
                          )}
                          <span className="text-zinc-500 underline">#{rev.id}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SQUAD LEADERBOARD */}
        {activeTab === 'leaderboard' && (
          <div className="space-y-5 max-w-4xl">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400">
                Hall of Accountability
              </span>
              <h2 className="text-xl md:text-2xl font-extrabold tracking-tight text-white">
                Squad Leaderboard
              </h2>
              <p className="text-xs md:text-sm text-zinc-400 mt-0.5">
                Friends ranked by verified average rating and audit volume
              </p>
            </div>

            {leaderboard.length === 0 ? (
              <div className="bg-zinc-900/45 border border-dashed border-white/[0.12] rounded-3xl p-8 text-center space-y-2 max-w-md">
                <Trophy className="w-8 h-8 text-zinc-600 mx-auto" />
                <p className="text-sm font-bold text-zinc-200">Rankings Unclaimed</p>
                <p className="text-xs text-zinc-500">
                  Submit a review on any friend to initialize the standings.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {leaderboard.map((person, index) => {
                  const isFirst = index === 0;
                  return (
                    <div
                      key={person.key}
                      className={`p-4 rounded-3xl border flex items-center justify-between gap-3 transition-all ${
                        isFirst
                          ? 'bg-gradient-to-r from-amber-500/15 via-zinc-900/80 to-zinc-900/70 border-amber-400/40 shadow-[0_0_24px_rgba(251,191,36,0.1)]'
                          : 'bg-zinc-900/55 border-white/[0.08]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-2xl font-mono text-xs font-extrabold flex items-center justify-center shrink-0 ${
                            isFirst
                              ? 'bg-amber-400 text-zinc-950'
                              : 'bg-zinc-800/90 text-zinc-300'
                          }`}
                        >
                          #{index + 1}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-extrabold text-white truncate">
                              {person.name}
                            </p>
                            {isFirst && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-mono uppercase bg-amber-400/20 text-amber-300 border border-amber-400/35 px-2 py-0.5 rounded-full shrink-0">
                                <Flame className="w-3 h-3" />
                                Top Tier
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                            {person.count} {person.count === 1 ? 'audit' : 'audits'} ·{' '}
                            {person.fiveStarRate}% 5★ · Top: {person.topCategory}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="flex items-center justify-end gap-1">
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                          <span className="text-base font-extrabold text-white">
                            {person.avgRating}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-500">/ 5.00</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Thermal Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-zinc-100 text-zinc-900 rounded-3xl shadow-2xl overflow-hidden">
            <div className="bg-zinc-900 text-white px-5 py-3.5 flex items-center justify-between">
              <span className="text-xs font-mono tracking-widest uppercase">
                OFFICIAL AUDIT RECEIPT
              </span>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 font-mono text-xs space-y-4">
              <div className="text-center border-b border-dashed border-zinc-300 pb-3">
                <p className="font-bold text-sm tracking-tight">FRIEND REVIEW PROTOCOL</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  ID: #{selectedReceipt.id} · {selectedReceipt.timestamp}
                </p>
              </div>

              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-zinc-500">SUBJECT:</span>
                  <span className="font-bold">{selectedReceipt.subjectName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">REVIEWED BY:</span>
                  <span>{selectedReceipt.reviewerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">SESSION:</span>
                  <span>{selectedReceipt.sessionTitle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">CATEGORY:</span>
                  <span>{selectedReceipt.category}</span>
                </div>
              </div>

              <div className="border-t border-b border-dashed border-zinc-300 py-3 space-y-1.5">
                {Object.entries(selectedReceipt.criteriaScores || {}).map(([key, val]) => (
                  <div key={key} className="flex justify-between text-[11px]">
                    <span className="text-zinc-600">{key}</span>
                    <span className="font-bold">{val}/5 ★</span>
                  </div>
                ))}
                <div className="flex justify-between text-xs font-bold pt-2 border-t border-zinc-200">
                  <span>OVERALL VERDICT</span>
                  <span>{selectedReceipt.overallStars}.0 / 5.0 ★</span>
                </div>
                <div className="flex justify-between text-[11px] text-zinc-600">
                  <span>TRIBUTE / TIP</span>
                  <span>{selectedReceipt.tip}</span>
                </div>
              </div>

              {selectedReceipt.comment && (
                <div className="bg-zinc-200/70 p-2.5 rounded-xl text-[11px] italic text-zinc-700">
                  &ldquo;{selectedReceipt.comment}&rdquo;
                </div>
              )}

              {selectedReceipt.proofPhoto && (
                <img
                  src={selectedReceipt.proofPhoto}
                  alt="Proof"
                  className="w-full h-32 object-cover rounded-xl border border-zinc-300"
                />
              )}

              <div className="border-2 border-emerald-700 text-emerald-800 font-bold text-center py-1.5 rounded-xl tracking-widest text-[11px]">
                ✓ {selectedReceipt.proofStamp}
              </div>

              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-sans font-semibold py-2.5 rounded-2xl text-xs transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#070908]/92 backdrop-blur-xl border-t border-white/[0.08] flex justify-center">
        <div className="w-full max-w-md grid grid-cols-4 py-2 px-2">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all cursor-pointer ${
                  active
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Icon className="w-4 h-4 mb-1" />
                <span className="text-[10px] font-semibold">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

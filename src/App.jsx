import React, { useState, useEffect, useMemo } from 'react';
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
} from 'lucide-react';
import { supabase } from './supabaseClient';

const STORAGE_KEY = 'friend_review_peer_ledger_v2';
const LOCAL_USER_KEY = 'friend_review_local_user_v1';

const CATEGORIES = [
  {
    id: 'chauffeur',
    label: 'Chauffeur Duty',
    icon: Car,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/20',
    defaultTitle: 'Point-to-Point Transit',
    defaultCriteria: ['Braking Smoothness', 'Aux Cord Judgment', 'Route Navigation'],
  },
  {
    id: 'food',
    label: 'Food & Dining',
    icon: Utensils,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10 border-amber-500/20',
    defaultTitle: 'Culinary Expedition',
    defaultCriteria: ['Spot Selection', 'Bill Split Efficiency', 'Vibe Curation'],
  },
  {
    id: 'support',
    label: 'Moral Support',
    icon: HeartHandshake,
    color: 'text-sky-400',
    bg: 'bg-sky-500/10 border-sky-500/20',
    defaultTitle: 'Emergency Vent Session',
    defaultCriteria: ['Active Listening', 'Advice Quality', 'Zero Judgment'],
  },
  {
    id: 'favor',
    label: 'Favor & Logistics',
    icon: PackageCheck,
    color: 'text-purple-400',
    bg: 'bg-purple-500/10 border-purple-500/20',
    defaultTitle: 'Tactical Assistance',
    defaultCriteria: ['Punctuality', 'Execution Speed', 'Attitude Under Pressure'],
  },
  {
    id: 'custom',
    label: 'Custom Audit',
    icon: Sparkles,
    color: 'text-rose-400',
    bg: 'bg-rose-500/10 border-rose-500/20',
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

const TIP_OPTIONS = ['None ($0.00)', '1x Coffee', '1x Snack Run', 'Aux Privileges', 'Eternal Gratitude'];

const STAMP_OPTIONS = [
  'VERIFIED IN PERSON',
  'WITNESSED & APPROVED',
  'NO DISPUTES FILED',
  'AUDIT CERTIFIED',
];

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

export default function App() {
  const initialSharedSession = useMemo(() => getInitialKioskSessionFromURL(), []);

  // Auth & Profile state
  const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [currentUser, setCurrentUser] = useState(null); // { id, email, displayName, handle }
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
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
  const [newCriterion, setNewCriterion] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Kiosk rating state
  const [overallStars, setOverallStars] = useState(5);
  const [criteriaScores, setCriteriaScores] = useState({});
  const [comment, setComment] = useState('');
  const [selectedTip, setSelectedTip] = useState('1x Coffee');
  const [proofMode, setProofMode] = useState('stamp');
  const [selectedStamp, setSelectedStamp] = useState(STAMP_OPTIONS[0]);
  const [proofPhoto, setProofPhoto] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Ledger filter & receipt modal
  const [ledgerFilter, setLedgerFilter] = useState('all'); // 'all' | 'about_me' | 'by_me'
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

    // Offline / unconfigured local login fallback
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

  // Friend directory excluding current user (so you pick friends to audit)
  const peerRoster = useMemo(() => {
    return profiles.filter((p) => p.id !== currentUser?.id);
  }, [profiles, currentUser]);

  // Session Builder Handlers
  const handleSelectCategory = (cat) => {
    setSessionConfig((prev) => ({
      ...prev,
      categoryId: cat.id,
      title: cat.defaultTitle,
      criteria: [...cat.defaultCriteria],
    }));
  };

  const handleSelectFriend = (profile) => {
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
      alert('Enter or select which friend you are reviewing first.');
      return;
    }
    setOverallStars(5);
    const resetScores = {};
    sessionConfig.criteria.forEach((c) => {
      resetScores[c] = 5;
    });
    setCriteriaScores(resetScores);
    setComment('');
    setSelectedTip('1x Coffee');
    setProofMode('stamp');
    setSelectedStamp(STAMP_OPTIONS[0]);
    setProofPhoto(null);
    setActiveTab('kiosk');
  };

  const handleCopyShareLink = async () => {
    const targetName = sessionConfig.subjectName.trim() || 'Friend';
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('kiosk', '1');
    url.searchParams.set('cat', sessionConfig.categoryId);
    url.searchParams.set('title', sessionConfig.title.trim() || currentCategory.defaultTitle);
    url.searchParams.set('subject', targetName);
    if (sessionConfig.subjectId) {
      url.searchParams.set('subjectId', sessionConfig.subjectId);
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
    const reviewerNameClean = currentUser?.displayName || 'Guest Auditor';

    const newReview = {
      id: receiptId,
      sessionTitle: sessionConfig.title.trim() || currentCategory.defaultTitle,
      subjectName: subjectNameClean,
      subjectId: sessionConfig.subjectId || null,
      reviewerName: reviewerNameClean,
      reviewerId: currentUser?.id || null,
      category: currentCategory.label,
      overallStars,
      criteriaScores: { ...criteriaScores },
      comment: comment.trim(),
      tip: selectedTip,
      proofStamp: proofMode === 'photo' && proofPhoto ? 'PHOTO SNAPSHOT ATTACHED' : selectedStamp,
      proofPhoto: proofMode === 'photo' ? proofPhoto : null,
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
        },
      ]);

      setCloudStatus(error ? 'error' : 'connected');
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
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center">
        <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
          <RotateCcw className="w-4 h-4 animate-spin" />
          <span>AUTHENTICATING PROTOCOL...</span>
        </div>
      </div>
    );
  }

  // Register / Login Gate (Bypassed only if opening a direct ?kiosk=1 link)
  if (!currentUser && !initialSharedSession) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center px-4 selection:bg-emerald-500/30">
        <div className="w-full max-w-sm space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">FRIEND REVIEW</h1>
            <p className="text-xs text-zinc-400">
              Sign in to audit your friends, mint verified receipts, and climb the group leaderboard.
            </p>
          </div>

          <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-5 space-y-4">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                  setAuthNotice('');
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  authMode === 'login' ? 'bg-zinc-800 text-white' : 'text-zinc-500'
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
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  authMode === 'register' ? 'bg-zinc-800 text-white' : 'text-zinc-500'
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
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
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
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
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
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {authNotice && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs rounded-xl p-3">
                  {authNotice}
                </div>
              )}

              {authError && (
                <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded-xl p-3">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-zinc-950 font-bold py-3 rounded-xl flex items-center justify-center gap-2 text-sm transition-all cursor-pointer"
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
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center selection:bg-emerald-500/30">
      {/* Top App Bar */}
      <header className="w-full max-w-md border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md sticky top-0 z-30 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">FRIEND REVIEW</h1>
            <p className="text-[10px] font-mono text-zinc-400">
              {currentUser ? `Signed in as ${currentUser.displayName}` : 'Guest Kiosk Session'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-mono border ${
              cloudStatus === 'connected'
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                : cloudStatus === 'syncing'
                ? 'bg-amber-500/10 border-amber-500/25 text-amber-400'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400'
            }`}
          >
            {cloudStatus === 'connected' ? (
              <Cloud className="w-3 h-3" />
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
              className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Main Content Container */}
      <main className="w-full max-w-md flex-1 px-4 pt-5 pb-28">
        {/* TAB 1: REVIEW A FRIEND */}
        {activeTab === 'create' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-white">Review a Friend</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Select who is under evaluation, pick a service category, and score their performance.
              </p>
            </div>

            {/* Friend Target Picker */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  Friend Being Reviewed
                </label>
              </div>

              {peerRoster.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {peerRoster.map((friend) => {
                    const selected = sessionConfig.subjectId === friend.id;
                    return (
                      <button
                        key={friend.id}
                        type="button"
                        onClick={() => handleSelectFriend(friend)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                          selected
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                        }`}
                      >
                        {friend.display_name}
                      </button>
                    );
                  })}
                </div>
              )}

              <input
                type="text"
                value={sessionConfig.subjectName}
                onChange={(e) =>
                  setSessionConfig({
                    ...sessionConfig,
                    subjectName: e.target.value,
                    subjectId: null,
                  })
                }
                placeholder="Type any friend's name (e.g. Alex, Sam...)"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Category Selector */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                Service Category
              </label>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const active = sessionConfig.categoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat)}
                      className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-zinc-900 border-emerald-500/60 ring-1 ring-emerald-500/30'
                          : 'bg-zinc-900/40 border-zinc-800/80 hover:border-zinc-700'
                      }`}
                    >
                      <div className={`p-2 rounded-lg border ${cat.bg}`}>
                        <Icon className={`w-4 h-4 ${cat.color}`} />
                      </div>
                      <span className="text-xs font-medium text-zinc-200">{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Session Title */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                Session / Incident Title
              </label>
              <input
                type="text"
                value={sessionConfig.title}
                onChange={(e) => setSessionConfig({ ...sessionConfig, title: e.target.value })}
                placeholder="e.g. Airport Dropoff at 5 AM"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Custom Evaluation Rubric */}
            <div className="space-y-2.5 bg-zinc-900/50 border border-zinc-800/80 rounded-2xl p-4">
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
                Evaluation Rubric ({sessionConfig.criteria.length}/5)
              </label>

              <div className="space-y-2">
                {sessionConfig.criteria.map((item) => (
                  <div
                    key={item}
                    className="flex items-center justify-between bg-zinc-950 border border-zinc-800/90 rounded-xl px-3 py-2 text-xs text-zinc-200"
                  >
                    <span>{item}</span>
                    {sessionConfig.criteria.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCriterion(item)}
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
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </form>
              )}
            </div>

            {/* Primary Actions */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={launchKiosk}
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/10 cursor-pointer"
              >
                <span>Start Friend Evaluation</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleCopyShareLink}
                className="w-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-medium py-3 px-4 rounded-2xl flex items-center justify-center gap-2 text-xs transition-all cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-400">Shareable Audit Link Copied!</span>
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
        )}

        {/* TAB 2: EVALUATION TERMINAL */}
        {activeTab === 'kiosk' && (
          <form onSubmit={handleCompleteReview} className="space-y-5">
            <div className="bg-gradient-to-br from-zinc-900 to-zinc-900/60 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400">
                  PEER PERFORMANCE AUDIT
                </span>
                <h2 className="text-base font-bold text-white mt-0.5">
                  Evaluating: {sessionConfig.subjectName || 'Unnamed Friend'}
                </h2>
                <p className="text-xs text-zinc-400">
                  {sessionConfig.title} · {currentCategory.label}
                </p>
              </div>
              <div className={`p-3 rounded-xl border ${currentCategory.bg}`}>
                <currentCategory.icon className={`w-5 h-5 ${currentCategory.color}`} />
              </div>
            </div>

            {!sessionConfig.subjectName.trim() && (
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-wider text-amber-400 block">
                  Who are you reviewing?
                </label>
                <input
                  type="text"
                  required
                  value={sessionConfig.subjectName}
                  onChange={(e) =>
                    setSessionConfig({ ...sessionConfig, subjectName: e.target.value })
                  }
                  placeholder="Enter friend's name"
                  className="w-full bg-zinc-900 border border-amber-500/40 rounded-xl px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
                />
              </div>
            )}

            {/* Overall Star Rating */}
            <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-2xl p-5 text-center space-y-3">
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
                Overall Verdict on {sessionConfig.subjectName || 'Friend'}
              </label>
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setOverallStars(star)}
                    className="p-1.5 transition-transform active:scale-90 cursor-pointer"
                  >
                    <Star
                      className={`w-9 h-9 transition-colors ${
                        star <= overallStars
                          ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.35)]'
                          : 'text-zinc-700'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <p className="text-xs font-medium text-amber-300/90 min-h-[18px]">
                {STAR_LABELS[overallStars]}
              </p>
            </div>

            {/* Per-Criterion Breakdown */}
            <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-2xl p-4 space-y-3.5">
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
                Itemized Rubric
              </label>
              {sessionConfig.criteria.map((criterion) => {
                const score = criteriaScores[criterion] || 5;
                return (
                  <div key={criterion} className="flex items-center justify-between gap-2">
                    <span className="text-xs text-zinc-200 font-medium">{criterion}</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() =>
                            setCriteriaScores((prev) => ({ ...prev, [criterion]: val }))
                          }
                          className={`w-7 h-7 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                            val <= score
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-zinc-950 text-zinc-600 border border-zinc-800'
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

            {/* Gratuity Selector */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
                Complimentary Tip / Tribute Awarded
              </label>
              <div className="flex flex-wrap gap-2">
                {TIP_OPTIONS.map((tip) => (
                  <button
                    key={tip}
                    type="button"
                    onClick={() => setSelectedTip(tip)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      selectedTip === tip
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {tip}
                  </button>
                ))}
              </div>
            </div>

            {/* Proof Verification */}
            <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                  Proof of Audit
                </label>
                <div className="flex bg-zinc-950 p-0.5 rounded-lg border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setProofMode('stamp')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                      proofMode === 'stamp' ? 'bg-zinc-800 text-white' : 'text-zinc-500'
                    }`}
                  >
                    <Stamp className="w-3 h-3" />
                    Stamp
                  </button>
                  <button
                    type="button"
                    onClick={() => setProofMode('photo')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer ${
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
                      className={`p-2.5 rounded-xl border text-[10px] font-mono tracking-wider text-center transition-all cursor-pointer ${
                        selectedStamp === stamp
                          ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-300'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-500'
                      }`}
                    >
                      {stamp}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="flex flex-col items-center justify-center border border-dashed border-zinc-700 hover:border-emerald-500/50 rounded-xl p-4 bg-zinc-950 cursor-pointer transition-colors">
                    <Camera className="w-5 h-5 text-zinc-400 mb-1" />
                    <span className="text-xs text-zinc-300">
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
                      className="w-full h-36 object-cover rounded-xl border border-zinc-800"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Optional Remarks */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
                Official Remarks (Optional)
              </label>
              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Document any heroic saves, questionable driving, or clutch moments..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-zinc-950 font-bold py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/15 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Publishing Receipt...' : 'Publish Friend Review'}</span>
            </button>
          </form>
        )}

        {/* TAB 3: AUDIT FEED */}
        {activeTab === 'ledger' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white">Friend Audit Feed</h2>
                <p className="text-xs text-zinc-400">
                  Public receipts across your friend circle ({filteredReviews.length})
                </p>
              </div>
            </div>

            {/* Filter Pills */}
            {currentUser && (
              <div className="flex gap-1.5 bg-zinc-900/70 p-1 rounded-xl border border-zinc-800">
                {[
                  { id: 'all', label: 'All Feed' },
                  { id: 'about_me', label: 'About Me' },
                  { id: 'by_me', label: 'By Me' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLedgerFilter(tab.id)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      ledgerFilter === tab.id ? 'bg-zinc-800 text-white' : 'text-zinc-500'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            {filteredReviews.length === 0 ? (
              <div className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-8 text-center space-y-3">
                <Receipt className="w-8 h-8 text-zinc-600 mx-auto" />
                <p className="text-sm font-medium text-zinc-300">No Audits Found</p>
                <p className="text-xs text-zinc-500">
                  Be the first to evaluate a friend and publish an indisputable receipt.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('create')}
                  className="inline-flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white px-4 py-2 rounded-xl transition-colors cursor-pointer"
                >
                  Review a Friend
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredReviews.map((rev) => (
                  <button
                    key={rev.id}
                    type="button"
                    onClick={() => setSelectedReceipt(rev)}
                    className="w-full text-left bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800/90 rounded-2xl p-4 transition-all space-y-2.5 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                            {rev.subjectName}
                          </span>
                          <span className="text-[11px] text-zinc-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {rev.timestamp}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-white mt-1.5">
                          {rev.sessionTitle}
                        </h3>
                        <p className="text-xs text-zinc-400">
                          {rev.category} · Reviewed by{' '}
                          <span className="text-zinc-200">{rev.reviewerName}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-xl">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="text-xs font-bold text-amber-300">
                          {rev.overallStars}.0
                        </span>
                      </div>
                    </div>

                    {rev.comment && (
                      <p className="text-xs text-zinc-300 italic bg-zinc-950/70 px-3 py-2 rounded-xl border border-zinc-800/60">
                        "{rev.comment}"
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-1 text-[11px] font-mono text-emerald-400">
                      <span>✓ {rev.proofStamp}</span>
                      <span className="text-zinc-500 underline">Receipt #{rev.id}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SQUAD LEADERBOARD */}
        {activeTab === 'leaderboard' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-white">Squad Leaderboard</h2>
              <p className="text-xs text-zinc-400">
                Friends ranked by verified average rating and audit volume
              </p>
            </div>

            {leaderboard.length === 0 ? (
              <div className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-8 text-center space-y-2">
                <Trophy className="w-8 h-8 text-zinc-600 mx-auto" />
                <p className="text-sm font-medium text-zinc-300">Rankings Unclaimed</p>
                <p className="text-xs text-zinc-500">
                  Submit a review on any friend to initialize the standings.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {leaderboard.map((person, index) => {
                  const isFirst = index === 0;
                  return (
                    <div
                      key={person.key}
                      className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                        isFirst
                          ? 'bg-gradient-to-r from-amber-500/10 to-zinc-900/80 border-amber-500/35'
                          : 'bg-zinc-900/60 border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                            isFirst
                              ? 'bg-amber-400 text-zinc-950'
                              : 'bg-zinc-800 text-zinc-300'
                          }`}
                        >
                          #{index + 1}
                        </div>
                        <div className="truncate">
                          <p className="text-sm font-bold text-white truncate">{person.name}</p>
                          <p className="text-[11px] text-zinc-400 truncate">
                            {person.count} {person.count === 1 ? 'audit' : 'audits'} ·{' '}
                            {person.fiveStarRate}% 5★ · Top: {person.topCategory}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="flex items-center justify-end gap-1">
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                          <span className="text-base font-bold text-white">{person.avgRating}</span>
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
          <div className="w-full max-w-sm bg-zinc-100 text-zinc-900 rounded-2xl shadow-2xl overflow-hidden">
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
                <div className="bg-zinc-200/70 p-2.5 rounded-lg text-[11px] italic text-zinc-700">
                  "{selectedReceipt.comment}"
                </div>
              )}

              {selectedReceipt.proofPhoto && (
                <img
                  src={selectedReceipt.proofPhoto}
                  alt="Proof"
                  className="w-full h-32 object-cover rounded-lg border border-zinc-300"
                />
              )}

              <div className="border-2 border-emerald-700 text-emerald-800 font-bold text-center py-1.5 rounded-lg tracking-widest text-[11px]">
                ✓ {selectedReceipt.proofStamp}
              </div>

              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-sans font-semibold py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800/80 flex justify-center">
        <div className="w-full max-w-md grid grid-cols-4 py-2 px-2">
          {[
            { id: 'create', label: 'Review Friend', icon: Plus },
            { id: 'kiosk', label: 'Rate', icon: Star },
            { id: 'ledger', label: 'Feed', icon: Receipt },
            { id: 'leaderboard', label: 'Rankings', icon: Trophy },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors cursor-pointer ${
                  active ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Icon className="w-4 h-4 mb-1" />
                <span className="text-[10px] font-medium">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
import React, { useState, useEffect, useMemo } from 'react';
import {
  Star, Car, Utensils, HeartHandshake, PackageCheck, Sparkles, Plus, Trash2,
  ArrowRight, CheckCircle2, Camera, Stamp, Trophy, X, RotateCcw, Share2, Check,
  Cloud, CloudOff, LogOut, UserPlus, Lock, Mail, User, MessageSquare,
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
  1: 'Rough. Would not repeat.',
  2: 'Below par. Needs work.',
  3: 'Fine. Did the job.',
  4: 'Great. Would book again.',
  5: 'Outstanding. No notes.',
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

const FR_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=DM+Sans:wght@400;500;600;700&display=swap');
.fr{--bg:#16121d;--surface:#211a2c;--raised:#2d243c;--line:#3a3049;--ink:#f4eff9;--mute:#a99dbb;--accent:#ff6b81;--accent-ink:#2b0a11;--gold:#ffc247;
  font-family:'DM Sans',system-ui,sans-serif;background:var(--bg);color:var(--ink);min-height:100vh;display:flex;flex-direction:column;align-items:center}
.fr h1,.fr h2,.fr h3,.fr .display{font-family:'Bricolage Grotesque','DM Sans',sans-serif;letter-spacing:-.02em}
.fr .mute{color:var(--mute)}
.fr-card{background:var(--surface);border:1px solid var(--line);border-radius:20px}
.fr-label{font-size:.8rem;font-weight:600;color:var(--mute);display:block}
.fr-input{width:100%;background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:.7rem .85rem;font-size:.9rem;color:var(--ink)}
.fr-input::placeholder{color:#6d6280}
.fr-input:focus{outline:2px solid var(--accent);outline-offset:1px;border-color:transparent}
.fr-btn{width:100%;display:flex;align-items:center;justify-content:center;gap:.5rem;background:var(--accent);color:var(--accent-ink);font-weight:700;font-size:.95rem;padding:.9rem 1rem;border-radius:14px;cursor:pointer;transition:filter .15s}
.fr-btn:hover{filter:brightness(1.08)} .fr-btn:disabled{opacity:.6;cursor:default}
.fr-ghost{width:100%;display:flex;align-items:center;justify-content:center;gap:.5rem;border:1px solid var(--line);color:var(--ink);font-weight:600;font-size:.875rem;padding:.8rem 1rem;border-radius:14px;cursor:pointer;transition:background .15s}
.fr-ghost:hover{background:var(--surface)}
.fr-chip{border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:999px;padding:.4rem .8rem;font-size:.8rem;font-weight:500;display:inline-flex;align-items:center;gap:.45rem;cursor:pointer;transition:background .15s,border-color .15s}
.fr-chip[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink);font-weight:700}
span.fr-chip{cursor:default}
.fr-seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:3px}
.fr-seg button{padding:.5rem;border-radius:9px;font-size:.8rem;font-weight:600;color:var(--mute);cursor:pointer}
.fr-seg button[aria-pressed=true]{background:var(--raised);color:var(--ink)}
.fr-score{height:38px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--mute);font-weight:700;font-size:.85rem;cursor:pointer;transition:background .12s}
.fr-score[data-on=true]{background:var(--gold);border-color:var(--gold);color:#2b1c00}
.fr-cat{display:flex;align-items:center;gap:.65rem;padding:.75rem;border-radius:14px;border:1px solid var(--line);background:var(--surface);text-align:left;font-size:.82rem;font-weight:600;cursor:pointer}
.fr-cat[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.fr-header{background:rgba(22,18,29,.92);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.fr-logo{width:32px;height:32px;border-radius:10px;background:var(--accent);color:var(--accent-ink);display:grid;place-items:center}
.fr-icon-btn{width:32px;height:32px;border-radius:10px;border:1px solid var(--line);display:grid;place-items:center;color:var(--mute);cursor:pointer}
.fr-icon-btn:hover{color:var(--ink)}
.fr-nav{background:rgba(22,18,29,.95);backdrop-filter:blur(10px);border-top:1px solid var(--line)}
.fr-nav button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:.45rem 0;font-size:.7rem;font-weight:600;color:var(--mute);cursor:pointer}
.fr-nav button[aria-current=page]{color:var(--accent)}
.fr button:focus-visible,.fr a:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.fr-error{background:rgba(255,107,129,.12);border:1px solid rgba(255,107,129,.4);color:#ffb3be;border-radius:12px;padding:.65rem .8rem;font-size:.82rem}
@media (prefers-reduced-motion:reduce){.fr *{transition:none!important;animation:none!important}}
`;

const sentence = (s = '') => (s ? s.charAt(0) + s.slice(1).toLowerCase() : s);

const AVATAR_HUES = [350, 24, 150, 200, 265, 310];

function Avatar({ name, size = 40 }) {
  const n = (name || '?').trim() || '?';
  const hue = AVATAR_HUES[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_HUES.length];
  return (
    <div
      aria-hidden="true"
      className="display rounded-full grid place-items-center font-extrabold shrink-0"
      style={{ width: size, height: size, background: `hsl(${hue} 60% 68%)`, color: '#1a1222', fontSize: size * 0.42 }}
    >
      {n[0].toUpperCase()}
    </div>
  );
}

function Stars({ value, size = 14 }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          style={{ width: size, height: size }}
          className={s <= value ? 'fill-[#ffc247] text-[#ffc247]' : 'text-[#4a3f5e]'}
        />
      ))}
    </span>
  );
}

function Field({ icon: Icon, label, ...rest }) {
  return (
    <label className="block">
      <span className="fr-label">{label}</span>
      <div className="relative mt-1.5">
        <Icon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#a99dbb]" />
        <input className="fr-input pl-9" {...rest} />
      </div>
    </label>
  );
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
  const [formError, setFormError] = useState('');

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
      setFormError('Pick a friend or type a name to continue.');
      return;
    }
    setFormError('');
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

  // Profile summary for the signed-in user
  const myStats = useMemo(() => {
    if (!currentUser) return null;
    const name = currentUser.displayName.toLowerCase();
    const about = reviews.filter(
      (r) => r.subjectId === currentUser.id || r.subjectName.toLowerCase() === name
    );
    const given = reviews.filter(
      (r) => r.reviewerId === currentUser.id || r.reviewerName.toLowerCase() === name
    );
    const avg = about.length ? about.reduce((s, r) => s + r.overallStars, 0) / about.length : null;
    return { received: about.length, given: given.length, avg };
  }, [reviews, currentUser]);

  const nav = [
    { id: 'create', label: 'New', icon: Plus },
    { id: 'kiosk', label: 'Rate', icon: Star },
    { id: 'ledger', label: 'Feed', icon: MessageSquare },
    { id: 'leaderboard', label: 'Rankings', icon: Trophy },
  ];

  // Loading
  if (authLoading) {
    return (
      <div className="fr justify-center">
        <style>{FR_CSS}</style>
        <RotateCcw className="w-5 h-5 animate-spin text-[#ff6b81]" aria-label="Loading" />
      </div>
    );
  }

  // Sign in / register
  if (!currentUser && !initialSharedSession) {
    return (
      <div className="fr justify-center px-5 py-10">
        <style>{FR_CSS}</style>
        <div className="w-full max-w-sm">
          <div className="fr-logo">
            <Star className="w-4 h-4" fill="currentColor" />
          </div>
          <h1 className="text-[2.6rem] font-extrabold leading-[1.02] mt-6">
            Rate the friends you can't live without.
          </h1>
          <p className="mute mt-3 text-[0.95rem] leading-relaxed">
            Review the rides, dinners, favors and vent sessions. Everyone gets a receipt.
          </p>

          <div className="fr-card p-5 mt-7 space-y-4">
            <div className="fr-seg">
              {[
                ['login', 'Sign in'],
                ['register', 'Create account'],
              ].map(([mode, text]) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={authMode === mode}
                  onClick={() => {
                    setAuthMode(mode);
                    setAuthError('');
                    setAuthNotice('');
                  }}
                >
                  {text}
                </button>
              ))}
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {authMode === 'register' && (
                <Field
                  icon={User}
                  label="Your name"
                  type="text"
                  required
                  value={authDisplayName}
                  onChange={(e) => setAuthDisplayName(e.target.value)}
                  placeholder="Jordan"
                />
              )}
              <Field
                icon={Mail}
                label="Email"
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <Field
                icon={Lock}
                label="Password"
                type="password"
                required
                minLength={6}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="At least 6 characters"
              />

              {authNotice && <div className="fr-error" style={{ background: 'rgba(255,194,71,.1)', borderColor: 'rgba(255,194,71,.4)', color: '#ffd98a' }}>{authNotice}</div>}
              {authError && <div className="fr-error">{authError}</div>}

              <button type="submit" disabled={authBusy} className="fr-btn">
                {authMode === 'register' ? <UserPlus className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                <span>
                  {authMode === 'register'
                    ? authBusy ? 'Creating account' : 'Create account'
                    : authBusy ? 'Signing in' : 'Sign in'}
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fr">
      <style>{FR_CSS}</style>

      <header className="fr-header w-full max-w-md sticky top-0 z-30 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="fr-logo">
            <Star className="w-4 h-4" fill="currentColor" />
          </div>
          <span className="display text-lg font-extrabold">Friend Review</span>
        </div>
        <div className="flex items-center gap-2.5">
          <span
            className="fr-icon-btn"
            title={cloudStatus === 'connected' ? 'Synced' : cloudStatus === 'syncing' ? 'Syncing' : 'Saved on this device'}
            style={{ color: cloudStatus === 'connected' ? '#7be0a8' : cloudStatus === 'syncing' ? '#ffc247' : '#a99dbb' }}
          >
            {cloudStatus === 'connected' ? (
              <Cloud className="w-4 h-4" />
            ) : cloudStatus === 'syncing' ? (
              <RotateCcw className="w-4 h-4 animate-spin" />
            ) : (
              <CloudOff className="w-4 h-4" />
            )}
          </span>
          {currentUser && (
            <>
              <Avatar name={currentUser.displayName} size={32} />
              <button type="button" onClick={handleSignOut} aria-label="Sign out" className="fr-icon-btn">
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </header>

      <main className="w-full max-w-md flex-1 px-4 pt-6 pb-28">
        {/* NEW REVIEW */}
        {activeTab === 'create' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-3xl font-extrabold leading-tight">Who are you reviewing?</h2>
              <p className="mute text-sm mt-1.5">Pick a friend, say what they did, then rate it.</p>
            </div>

            <section className="fr-card p-4 space-y-3">
              {peerRoster.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {peerRoster.map((friend) => (
                    <button
                      key={friend.id}
                      type="button"
                      aria-pressed={sessionConfig.subjectId === friend.id}
                      onClick={() => handleSelectFriend(friend)}
                      className="fr-chip"
                    >
                      <Avatar name={friend.display_name} size={20} />
                      {friend.display_name}
                    </button>
                  ))}
                </div>
              )}
              <label className="block">
                <span className="fr-label">{peerRoster.length > 0 ? 'Or type a name' : 'Friend’s name'}</span>
                <input
                  type="text"
                  className="fr-input mt-1.5"
                  value={sessionConfig.subjectName}
                  onChange={(e) =>
                    setSessionConfig({ ...sessionConfig, subjectName: e.target.value, subjectId: null })
                  }
                  placeholder="Alex"
                />
              </label>
              {formError && <div className="fr-error">{formError}</div>}
            </section>

            <section className="space-y-2.5">
              <h3 className="text-lg font-bold">What did they do?</h3>
              <div className="grid grid-cols-2 gap-2.5">
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={sessionConfig.categoryId === cat.id}
                      onClick={() => handleSelectCategory(cat)}
                      className="fr-cat"
                    >
                      <span className={`p-2 rounded-lg border ${cat.bg}`}>
                        <Icon className={`w-4 h-4 ${cat.color}`} />
                      </span>
                      {cat.label}
                    </button>
                  );
                })}
              </div>
              <label className="block pt-1">
                <span className="fr-label">Title</span>
                <input
                  type="text"
                  className="fr-input mt-1.5"
                  value={sessionConfig.title}
                  onChange={(e) => setSessionConfig({ ...sessionConfig, title: e.target.value })}
                  placeholder="Airport drop-off at 5 AM"
                />
              </label>
            </section>

            <section className="fr-card p-4 space-y-3">
              <div className="flex items-baseline justify-between">
                <h3 className="text-lg font-bold">What you’ll score</h3>
                <span className="text-xs mute">{sessionConfig.criteria.length} of 5</span>
              </div>
              <ul className="space-y-2">
                {sessionConfig.criteria.map((item) => (
                  <li
                    key={item}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-sm bg-[#16121d] border border-[#3a3049]"
                  >
                    <span>{item}</span>
                    {sessionConfig.criteria.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCriterion(item)}
                        aria-label={`Remove ${item}`}
                        className="mute hover:text-[#ff6b81] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {sessionConfig.criteria.length < 5 && (
                <form onSubmit={handleAddCriterion} className="flex gap-2">
                  <input
                    type="text"
                    className="fr-input"
                    value={newCriterion}
                    onChange={(e) => setNewCriterion(e.target.value)}
                    placeholder="Add a category, e.g. Snack availability"
                  />
                  <button type="submit" className="fr-chip" style={{ padding: '0 .9rem' }}>
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </form>
              )}
            </section>

            <div className="space-y-2.5">
              <button type="button" onClick={launchKiosk} className="fr-btn">
                <span>Start review</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={handleCopyShareLink} className="fr-ghost">
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 text-[#7be0a8]" />
                    <span className="text-[#7be0a8]">Link copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    <span>Copy link so others can rate this friend</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* RATE */}
        {activeTab === 'kiosk' && (
          <form onSubmit={handleCompleteReview} className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar name={sessionConfig.subjectName || '?'} size={60} />
              <div className="min-w-0">
                <p className="text-sm mute">Your review of</p>
                <h2 className="text-3xl font-extrabold leading-tight truncate">
                  {sessionConfig.subjectName || 'a friend'}
                </h2>
                <span className="fr-chip mt-1.5">
                  <currentCategory.icon className={`w-3.5 h-3.5 ${currentCategory.color}`} />
                  {sessionConfig.title}
                </span>
              </div>
            </div>

            {!sessionConfig.subjectName.trim() && (
              <label className="block">
                <span className="fr-label">Who are you reviewing?</span>
                <input
                  type="text"
                  required
                  className="fr-input mt-1.5"
                  value={sessionConfig.subjectName}
                  onChange={(e) => setSessionConfig({ ...sessionConfig, subjectName: e.target.value })}
                  placeholder="Friend’s name"
                />
              </label>
            )}

            <section className="fr-card p-5 text-center">
              <div className="display font-extrabold leading-none" style={{ fontSize: 76 }}>
                {overallStars}
                <span className="text-2xl mute font-semibold">/5</span>
              </div>
              <div className="flex justify-center gap-1 mt-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setOverallStars(star)}
                    aria-label={`${star} star${star > 1 ? 's' : ''}`}
                    className="p-1 transition-transform active:scale-90 cursor-pointer"
                  >
                    <Star
                      className={`w-10 h-10 ${
                        star <= overallStars ? 'fill-[#ffc247] text-[#ffc247]' : 'text-[#4a3f5e]'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <p className="text-sm font-semibold mt-2 min-h-[20px] text-[#ffc247]">
                {STAR_LABELS[overallStars]}
              </p>
            </section>

            <section className="fr-card p-4 space-y-4">
              <h3 className="text-lg font-bold">The details</h3>
              {sessionConfig.criteria.map((criterion) => {
                const score = criteriaScores[criterion] || 5;
                return (
                  <div key={criterion} className="space-y-1.5">
                    <p className="text-sm font-medium">{criterion}</p>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[1, 2, 3, 4, 5].map((val) => (
                        <button
                          key={val}
                          type="button"
                          data-on={val <= score}
                          aria-label={`${criterion}: ${val} of 5`}
                          onClick={() => setCriteriaScores((prev) => ({ ...prev, [criterion]: val }))}
                          className="fr-score"
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })};
            </section>

            <section className="space-y-2.5">
              <label className="block">
                <span className="text-lg font-bold display block mb-2">Your review</span>
                <textarea
                  rows={3}
                  className="fr-input"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="What happened? Heroic saves, questionable driving, clutch moments."
                />
              </label>
            </section>

            <section className="space-y-2.5">
              <h3 className="text-lg font-bold">Say thanks</h3>
              <div className="flex flex-wrap gap-2">
                {TIP_OPTIONS.map((tip) => (
                  <button
                    key={tip}
                    type="button"
                    aria-pressed={selectedTip === tip}
                    onClick={() => setSelectedTip(tip)}
                    className="fr-chip"
                  >
                    {tip}
                  </button>
                ))}
              </div>
            </section>

            <section className="fr-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">Verify it happened</h3>
                <div className="fr-seg" style={{ width: 170 }}>
                  <button type="button" aria-pressed={proofMode === 'stamp'} onClick={() => setProofMode('stamp')}>
                    Stamp
                  </button>
                  <button type="button" aria-pressed={proofMode === 'photo'} onClick={() => setProofMode('photo')}>
                    Photo
                  </button>
                </div>
              </div>

              {proofMode === 'stamp' ? (
                <div className="grid grid-cols-2 gap-2">
                  {STAMP_OPTIONS.map((stamp) => (
                    <button
                      key={stamp}
                      type="button"
                      aria-pressed={selectedStamp === stamp}
                      onClick={() => setSelectedStamp(stamp)}
                      className="fr-chip justify-center"
                    >
                      {selectedStamp === stamp && <Stamp className="w-3.5 h-3.5" />}
                      {sentence(stamp)}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="flex flex-col items-center justify-center rounded-xl p-5 cursor-pointer border border-dashed border-[#3a3049] bg-[#16121d] hover:border-[#ff6b81] transition-colors">
                    <Camera className="w-5 h-5 mute mb-1" />
                    <span className="text-sm">{proofPhoto ? 'Replace photo' : 'Take or upload a photo'}</span>
                    <input type="file" accept="image/*" capture="environment" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                  {proofPhoto && (
                    <img src={proofPhoto} alt="Verification" className="w-full h-40 object-cover rounded-xl border border-[#3a3049]" />
                  )}
                </div>
              )}
            </section>

            <button type="submit" disabled={isSubmitting} className="fr-btn">
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Publishing' : 'Publish review'}</span>
            </button>
          </form>
        )}

        {/* FEED */}
        {activeTab === 'ledger' && (
          <div className="space-y-5">
            <h2 className="text-3xl font-extrabold leading-tight">Feed</h2>

            {currentUser && myStats && (
              <div className="fr-card p-4 flex items-center gap-3.5">
                <Avatar name={currentUser.displayName} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="display font-bold text-lg truncate">{currentUser.displayName}</p>
                  <p className="text-xs mute truncate">{currentUser.handle}</p>
                  <p className="text-xs mute mt-1">
                    {myStats.received} of you, {myStats.given} written
                  </p>
                </div>
                <div className="text-right">
                  <p className="display text-3xl font-extrabold leading-none">
                    {myStats.avg ? myStats.avg.toFixed(1) : '–'}
                  </p>
                  <p className="text-[11px] mute mt-1">your rating</p>
                </div>
              </div>
            )}

            {currentUser && (
              <div className="fr-seg">
                {[
                  { id: 'all', label: 'Everyone' },
                  { id: 'about_me', label: 'About me' },
                  { id: 'by_me', label: 'By me' },
                ].map((f) => (
                  <button key={f.id} type="button" aria-pressed={ledgerFilter === f.id} onClick={() => setLedgerFilter(f.id)}>
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            {filteredReviews.length === 0 ? (
              <div className="fr-card p-8 text-center space-y-3">
                <MessageSquare className="w-8 h-8 mx-auto text-[#6d6280]" />
                <p className="display text-lg font-bold">No reviews yet</p>
                <p className="text-sm mute">Write the first one and put someone’s reputation on record.</p>
                <button type="button" onClick={() => setActiveTab('create')} className="fr-btn" style={{ width: 'auto', display: 'inline-flex', padding: '.7rem 1.2rem' }}>
                  Write a review
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredReviews.map((rev) => (
                  <button
                    key={rev.id}
                    type="button"
                    onClick={() => setSelectedReceipt(rev)}
                    className="fr-card w-full text-left p-4 space-y-3 cursor-pointer hover:bg-[#261e33] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={rev.reviewerName} size={38} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm truncate">
                          <span className="font-bold">{rev.reviewerName}</span>
                          <span className="mute"> reviewed </span>
                          <span className="font-bold">{rev.subjectName}</span>
                        </p>
                        <p className="text-xs mute">{rev.timestamp}</p>
                      </div>
                      <div className="text-right">
                        <Stars value={rev.overallStars} />
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-bold">{rev.sessionTitle}</h3>
                      <p className="text-xs mute">{rev.category}</p>
                    </div>

                    {rev.comment && (
                      <p className="text-[0.95rem] leading-relaxed border-l-2 border-[#ff6b81] pl-3">{rev.comment}</p>
                    )}

                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-[#7be0a8]">
                        <Check className="w-3.5 h-3.5" />
                        {sentence(rev.proofStamp)}
                      </span>
                      <span className="mute">Receipt {rev.id}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* RANKINGS */}
        {activeTab === 'leaderboard' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-3xl font-extrabold leading-tight">Rankings</h2>
              <p className="mute text-sm mt-1.5">Friends ranked by average rating, ties broken by review count.</p>
            </div>

            {leaderboard.length === 0 ? (
              <div className="fr-card p-8 text-center space-y-2">
                <Trophy className="w-8 h-8 mx-auto text-[#6d6280]" />
                <p className="display text-lg font-bold">Nobody is ranked yet</p>
                <p className="text-sm mute">Review a friend and the standings start here.</p>
              </div>
            ) : (
              <ol className="space-y-2.5">
                {leaderboard.map((person, index) => (
                  <li
                    key={person.key}
                    className="fr-card p-4 flex items-center gap-3.5"
                    style={index === 0 ? { borderColor: '#ffc247', background: '#2a2230' } : undefined}
                  >
                    <span
                      className="display w-7 text-center text-xl font-extrabold"
                      style={{ color: index === 0 ? '#ffc247' : '#a99dbb' }}
                    >
                      {index + 1}
                    </span>
                    <Avatar name={person.name} size={44} />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold truncate flex items-center gap-1.5">
                        {person.name}
                        {index === 0 && <Trophy className="w-4 h-4 text-[#ffc247]" />}
                      </p>
                      <p className="text-xs mute truncate">
                        {person.count} {person.count === 1 ? 'review' : 'reviews'}, {person.fiveStarRate}% five-star
                      </p>
                      <p className="text-xs mute truncate">Best at {person.topCategory}</p>
                    </div>
                    <div className="text-right">
                      <p className="display text-2xl font-extrabold leading-none">{person.avgRating}</p>
                      <Stars value={Math.round(person.numericAvg)} size={11} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </main>

      {/* Receipt */}
      {selectedReceipt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Review receipt"
          onClick={() => setSelectedReceipt(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-stone-100 text-stone-900 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
            <div className="px-5 py-3.5 flex items-center justify-between bg-[#211a2c] text-white">
              <span className="display font-bold">Review receipt</span>
              <button type="button" onClick={() => setSelectedReceipt(null)} aria-label="Close" className="text-[#a99dbb] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 font-mono text-xs space-y-4">
              <div className="text-center border-b border-dashed border-stone-400 pb-3">
                <p className="font-bold text-sm">FRIEND REVIEW</p>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  {selectedReceipt.id}, {selectedReceipt.timestamp}
                </p>
              </div>

              <div className="space-y-1">
                {[
                  ['Subject', selectedReceipt.subjectName],
                  ['Reviewer', selectedReceipt.reviewerName],
                  ['What', selectedReceipt.sessionTitle],
                  ['Category', selectedReceipt.category],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4">
                    <span className="text-stone-500">{k}</span>
                    <span className="font-bold text-right">{v}</span>
                  </div>
                ))}
              </div>

              <div className="border-y border-dashed border-stone-400 py-3 space-y-1.5">
                {Object.entries(selectedReceipt.criteriaScores || {}).map(([key, val]) => (
                  <div key={key} className="flex justify-between">
                    <span className="text-stone-600">{key}</span>
                    <span className="font-bold">{val}/5</span>
                  </div>
                ))}
                <div className="flex justify-between text-sm font-bold pt-2 border-t border-stone-300">
                  <span>Overall</span>
                  <span>{selectedReceipt.overallStars}/5</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Thank-you</span>
                  <span>{selectedReceipt.tip}</span>
                </div>
              </div>

              {selectedReceipt.comment && (
                <p className="bg-stone-200 p-2.5 rounded-lg italic text-stone-700 font-sans text-sm">
                  “{selectedReceipt.comment}”
                </p>
              )}

              {selectedReceipt.proofPhoto && (
                <img src={selectedReceipt.proofPhoto} alt="Verification" className="w-full h-32 object-cover rounded-lg border border-stone-300" />
              )}

              <div className="border-2 border-emerald-700 text-emerald-800 font-bold text-center py-1.5 rounded-lg">
                ✓ {sentence(selectedReceipt.proofStamp)}
              </div>

              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="w-full bg-[#211a2c] hover:bg-[#2d243c] text-white font-sans font-semibold py-2.5 rounded-xl text-sm transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <nav className="fr-nav fixed bottom-0 inset-x-0 z-30 flex justify-center" aria-label="Main">
        <div className="w-full max-w-md grid grid-cols-4 px-2 pb-1">
          {nav.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={activeTab === tab.id ? 'page' : undefined}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon className="w-5 h-5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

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
  BarChart3,
  Award,
  Clock,
  ShieldCheck,
  X,
  RotateCcw,
  Share2,
  Check,
  Cloud,
  CloudOff,
} from 'lucide-react';
import { supabase } from './supabaseClient';

const STORAGE_KEY = 'friend_review_ledger_v1';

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
    hostName: params.get('host') || 'Host',
    categoryId: matchedCat.id,
    criteria: parsedCriteria.length > 0 ? parsedCriteria : matchedCat.defaultCriteria,
  };
}

export default function App() {
  const initialSharedSession = useMemo(() => getInitialKioskSessionFromURL(), []);

  // Navigation: 'create' | 'kiosk' | 'ledger' | 'telemetry'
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

  // Cloud sync status
  const [cloudStatus, setCloudStatus] = useState(supabase ? 'syncing' : 'offline');

  // Active session configuration
  const [sessionConfig, setSessionConfig] = useState(
    initialSharedSession || {
      title: 'Point-to-Point Transit',
      hostName: 'Host',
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
  const [proofMode, setProofMode] = useState('stamp'); // 'stamp' | 'photo'
  const [selectedStamp, setSelectedStamp] = useState(STAMP_OPTIONS[0]);
  const [proofPhoto, setProofPhoto] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Receipt modal
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  // 1. Load reviews from Supabase on initial mount
  useEffect(() => {
    let active = true;

    async function loadCloudReviews() {
      if (!supabase) {
        setCloudStatus('offline');
        return;
      }

      setCloudStatus('syncing');
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error || !data) {
        setCloudStatus('error');
        return;
      }

      const formatted = data.map((row) => ({
        id: row.id,
        sessionTitle: row.session_title,
        hostName: row.host_name,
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

    loadCloudReviews();
    return () => {
      active = false;
    };
  }, []);

  // 2. Keep localStorage synchronized as offline fallback
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
    } catch {
      // Ignore storage quota / private mode issues
    }
  }, [reviews]);

  // Initialize default criteria scores whenever session criteria change
  useEffect(() => {
    const initialScores = {};
    sessionConfig.criteria.forEach((c) => {
      initialScores[c] = 5;
    });
    setCriteriaScores(initialScores);
  }, [sessionConfig.criteria]);

  const currentCategory = useMemo(
    () => CATEGORIES.find((c) => c.id === sessionConfig.categoryId) || CATEGORIES[0],
    [sessionConfig.categoryId]
  );

  // Handlers for Session Builder
  const handleSelectCategory = (cat) => {
    setSessionConfig((prev) => ({
      ...prev,
      categoryId: cat.id,
      title: cat.defaultTitle,
      criteria: [...cat.defaultCriteria],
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
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('kiosk', '1');
    url.searchParams.set('cat', sessionConfig.categoryId);
    url.searchParams.set('title', sessionConfig.title.trim() || currentCategory.defaultTitle);
    url.searchParams.set('host', sessionConfig.hostName.trim() || 'Host');
    url.searchParams.set('criteria', sessionConfig.criteria.join('|'));

    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      window.prompt('Copy this Kiosk Link:', url.toString());
    }
  };

  // Photo upload handler (compresses lightly via canvas to stay small for DB storage)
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

  // Submit Kiosk Review
  const handleCompleteReview = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    const receiptId = `FR-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();
    const newReview = {
      id: receiptId,
      sessionTitle: sessionConfig.title.trim() || currentCategory.defaultTitle,
      hostName: sessionConfig.hostName.trim() || 'Host',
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

    // Optimistically update UI
    setReviews((prev) => [newReview, ...prev]);

    // Sync to Supabase if configured
    if (supabase) {
      const { error } = await supabase.from('reviews').insert([
        {
          id: newReview.id,
          session_title: newReview.sessionTitle,
          host_name: newReview.hostName,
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

    // Clear ?kiosk=1 query param from address bar after submission so reload opens full app
    if (window.location.search.includes('kiosk=1')) {
      window.history.replaceState({}, '', window.location.pathname);
    }

    setIsSubmitting(false);
    setSelectedReceipt(newReview);
    setActiveTab('ledger');
  };

  // Telemetry Analytics
  const telemetry = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      return {
        avgRating: '0.00',
        totalSessions: 0,
        fiveStarRate: 0,
        topCategory: 'None Yet',
      };
    }
    const sum = reviews.reduce((acc, r) => acc + r.overallStars, 0);
    const fiveStars = reviews.filter((r) => r.overallStars === 5).length;

    const catCounts = {};
    reviews.forEach((r) => {
      catCounts[r.category] = (catCounts[r.category] || 0) + 1;
    });
    const topCategory = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None Yet';

    return {
      avgRating: (sum / total).toFixed(2),
      totalSessions: total,
      fiveStarRate: Math.round((fiveStars / total) * 100),
      topCategory,
    };
  }, [reviews]);

  const badges = useMemo(() => {
    const total = reviews.length;
    const avg = parseFloat(telemetry.avgRating);
    const chauffeurCount = reviews.filter((r) => r.category === 'Chauffeur Duty').length;
    const photoCount = reviews.filter((r) => Boolean(r.proofPhoto)).length;

    return [
      {
        title: 'First Audit Logged',
        desc: 'Complete 1 verified session',
        unlocked: total >= 1,
      },
      {
        title: '5-Star Designated Driver',
        desc: 'Log 2+ Chauffeur sessions',
        unlocked: chauffeurCount >= 2,
      },
      {
        title: 'Ironclad Alibi',
        desc: 'Attach photo proof to a receipt',
        unlocked: photoCount >= 1,
      },
      {
        title: 'Elite Reputation',
        desc: 'Maintain 4.8+ avg across 3+ sessions',
        unlocked: total >= 3 && avg >= 4.8,
      },
    ];
  }, [reviews, telemetry.avgRating]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center selection:bg-emerald-500/30">
      {/* Top App Bar */}
      <header className="w-full max-w-md border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md sticky top-0 z-30 px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">FRIEND REVIEW</h1>
            <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              Verifiable Satisfaction Protocol
            </p>
          </div>
        </div>

        {/* Cloud Sync Pill */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono border ${
            cloudStatus === 'connected'
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
              : cloudStatus === 'syncing'
              ? 'bg-amber-500/10 border-amber-500/25 text-amber-400'
              : 'bg-zinc-900 border-zinc-800 text-zinc-400'
          }`}
        >
          {cloudStatus === 'connected' ? (
            <>
              <Cloud className="w-3 h-3" />
              <span>CLOUD SYNC</span>
            </>
          ) : cloudStatus === 'syncing' ? (
            <>
              <RotateCcw className="w-3 h-3 animate-spin" />
              <span>SYNCING</span>
            </>
          ) : (
            <>
              <CloudOff className="w-3 h-3" />
              <span>LOCAL MODE</span>
            </>
          )}
        </div>
      </header>

      {/* Main Content Container */}
      <main className="w-full max-w-md flex-1 px-4 pt-5 pb-28">
        {/* TAB 1: NEW SESSION GENERATOR */}
        {activeTab === 'create' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-white">Configure Audit Session</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Set your service parameters, then hand over the kiosk or send a direct link.
              </p>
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
                      className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all ${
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

            {/* Session Details */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                  Session Title
                </label>
                <input
                  type="text"
                  value={sessionConfig.title}
                  onChange={(e) => setSessionConfig({ ...sessionConfig, title: e.target.value })}
                  placeholder="e.g. Late Night Lift"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                  Host / Provider
                </label>
                <input
                  type="text"
                  value={sessionConfig.hostName}
                  onChange={(e) => setSessionConfig({ ...sessionConfig, hostName: e.target.value })}
                  placeholder="Your Name"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Custom Evaluation Rubric */}
            <div className="space-y-2.5 bg-zinc-900/50 border border-zinc-800/80 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                  Evaluation Rubric ({sessionConfig.criteria.length}/5)
                </label>
              </div>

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
                        className="text-zinc-500 hover:text-rose-400 transition-colors"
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
                    className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1 transition-colors"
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
                <span>Launch Kiosk Mode</span>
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
                    <span className="text-emerald-400">Direct Kiosk Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4 text-zinc-400" />
                    <span>Copy Shareable Kiosk Link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: PASSENGER RATING KIOSK */}
        {activeTab === 'kiosk' && (
          <form onSubmit={handleCompleteReview} className="space-y-5">
            {/* Session Banner */}
            <div className="bg-gradient-to-br from-zinc-900 to-zinc-900/60 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400">
                  OFFICIAL PASSENGER AUDIT
                </span>
                <h2 className="text-base font-bold text-white mt-0.5">{sessionConfig.title}</h2>
                <p className="text-xs text-zinc-400">
                  Provider: <span className="text-zinc-200 font-medium">{sessionConfig.hostName}</span> ·{' '}
                  {currentCategory.label}
                </p>
              </div>
              <div className={`p-3 rounded-xl border ${currentCategory.bg}`}>
                <currentCategory.icon className={`w-5 h-5 ${currentCategory.color}`} />
              </div>
            </div>

            {/* Overall Star Rating */}
            <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-2xl p-5 text-center space-y-3">
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
                Overall Service Rating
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
                Complimentary Tip / Tribute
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

            {/* Mandatory Proof Verification */}
            <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                  Proof of Rating (Anti-Dispute)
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
                placeholder="Any notable highlights, route commentary, or feedback..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-zinc-950 font-bold py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/15 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Minting Digital Receipt...' : 'Sign & Mint Digital Receipt'}</span>
            </button>
          </form>
        )}

        {/* TAB 3: AUDIT LOG / RECEIPTS */}
        {activeTab === 'ledger' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white">Verified Audit Log</h2>
                <p className="text-xs text-zinc-400">
                  Cryptographically indisputable receipts ({reviews.length} total)
                </p>
              </div>
            </div>

            {reviews.length === 0 ? (
              <div className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-8 text-center space-y-3">
                <Receipt className="w-8 h-8 text-zinc-600 mx-auto" />
                <p className="text-sm font-medium text-zinc-300">No Verified Audits Yet</p>
                <p className="text-xs text-zinc-500">
                  Launch a Kiosk Session to collect your first indisputable rating receipt.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('create')}
                  className="inline-flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white px-4 py-2 rounded-xl transition-colors"
                >
                  Create First Session
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <button
                    key={rev.id}
                    type="button"
                    onClick={() => setSelectedReceipt(rev)}
                    className="w-full text-left bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800/90 rounded-2xl p-4 transition-all space-y-2.5 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                            #{rev.id}
                          </span>
                          <span className="text-[11px] text-zinc-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {rev.timestamp}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-white mt-1">{rev.sessionTitle}</h3>
                        <p className="text-xs text-zinc-400">
                          {rev.category} · Host: {rev.hostName}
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
                      <span className="text-zinc-500 underline">View Receipt</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: TELEMETRY DASHBOARD */}
        {activeTab === 'telemetry' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-white">Host Telemetry</h2>
              <p className="text-xs text-zinc-400">Lifetime performance metrics and unlocked titles</p>
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  Lifetime Rating
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-white">{telemetry.avgRating}</span>
                  <span className="text-xs text-amber-400">/ 5.0</span>
                </div>
              </div>

              <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  Verified Audits
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-emerald-400">
                    {telemetry.totalSessions}
                  </span>
                  <span className="text-xs text-zinc-400">logged</span>
                </div>
              </div>

              <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  5-Star Perfection
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-white">{telemetry.fiveStarRate}%</span>
                </div>
              </div>

              <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  Top Specialty
                </span>
                <p className="text-xs font-semibold text-zinc-200 mt-2 truncate">
                  {telemetry.topCategory}
                </p>
              </div>
            </div>

            {/* Milestone Badges */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                Milestone Clearances
              </h3>
              <div className="space-y-2">
                {badges.map((badge) => (
                  <div
                    key={badge.title}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border ${
                      badge.unlocked
                        ? 'bg-emerald-500/10 border-emerald-500/30'
                        : 'bg-zinc-900/30 border-zinc-800/70 opacity-55'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Award
                        className={`w-5 h-5 ${
                          badge.unlocked ? 'text-emerald-400' : 'text-zinc-600'
                        }`}
                      />
                      <div>
                        <p className="text-xs font-semibold text-white">{badge.title}</p>
                        <p className="text-[11px] text-zinc-400">{badge.desc}</p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                        badge.unlocked
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-zinc-800 text-zinc-500'
                      }`}
                    >
                      {badge.unlocked ? 'UNLOCKED' : 'LOCKED'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Thermal Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-zinc-100 text-zinc-900 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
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
                  <span className="text-zinc-500">SESSION:</span>
                  <span className="font-bold">{selectedReceipt.sessionTitle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">CATEGORY:</span>
                  <span>{selectedReceipt.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">HOST:</span>
                  <span>{selectedReceipt.hostName}</span>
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
            { id: 'create', label: 'New Session', icon: Plus },
            { id: 'kiosk', label: 'Kiosk', icon: Star },
            { id: 'ledger', label: 'Audit Log', icon: Receipt },
            { id: 'telemetry', label: 'Telemetry', icon: BarChart3 },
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
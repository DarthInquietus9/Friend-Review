import React, { useState, useEffect, useMemo } from 'react';
import {
  Car,
  Utensils,
  HeartHandshake,
  Package,
  Sparkles,
  Star,
  Camera,
  CheckCircle2,
  Receipt,
  BarChart3,
  PlusCircle,
  Smartphone,
  Award,
  ShieldCheck,
  Clock,
  Coffee,
  ChevronRight,
  X,
  Upload,
  Sliders,
  UserCheck,
  Zap,
  TrendingUp,
  Filter
} from 'lucide-react';

// --- CONSTANTS & DEFAULT DATA ---

const CATEGORIES = [
  { id: 'chauffeur', label: 'Chauffeur Duty', icon: Car, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
  { id: 'food', label: 'Food & Dining', icon: Utensils, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
  { id: 'support', label: 'Moral Support', icon: HeartHandshake, color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/30' },
  { id: 'logistics', label: 'Favor & Logistics', icon: Package, color: 'text-sky-400', bg: 'bg-sky-500/10', border: 'border-sky-500/30' },
  { id: 'custom', label: 'Custom Session', icon: Sparkles, color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30' },
];

const DEFAULT_CRITERIA_POOL = [
  'Aux Cord Judgment',
  'Punctuality',
  'Vibe Maintenance',
  'Navigation Accuracy',
  'Snack Provisioning',
  'Braking Smoothness',
  'Conversation Pacing',
  'Crisis Composure',
];

const STAR_LABELS = {
  1: { title: 'Regrettable Decision', desc: 'Significant operational friction detected.', color: 'text-rose-400' },
  2: { title: 'Room for Improvement', desc: 'Below standard benchmark expectations.', color: 'text-orange-400' },
  3: { title: 'Acceptable Execution', desc: 'Mission accomplished with minor turbulence.', color: 'text-amber-300' },
  4: { title: 'Solid Performance', desc: 'Reliable execution. Would recommend.', color: 'text-emerald-300' },
  5: { title: 'Elite Tier — Zero Notes', desc: 'Flawless delivery. Gold standard hospitality.', color: 'text-emerald-400' },
};

const GRATUITY_OPTIONS = [
  { id: 'moral', label: '$0.00 (Moral Support)', sub: 'Good vibes only' },
  { id: 'coffee', label: '1x Iced Coffee', sub: 'Redeemable next meetup' },
  { id: 'meal', label: '1x Full Meal', sub: 'High-value compensation' },
  { id: 'debt', label: 'Eternal Debt', sub: 'Unconditional future favor' },
];

const VERIFICATION_STAMPS = [
  { id: 'verified', label: 'VERIFIED IN-PERSON', code: 'STAMP-01' },
  { id: 'witnessed', label: 'WITNESSED & APPROVED', code: 'STAMP-02' },
  { id: 'legit', label: '100% LEGITIMATE', code: 'STAMP-03' },
  { id: 'vip', label: 'VIP PASSENGER SIGN-OFF', code: 'STAMP-04' },
];

const SAMPLE_REVIEWS = [
  {
    id: 'FR-8492',
    title: 'Early Morning Airport Drop-off',
    category: 'chauffeur',
    hostName: 'Alex',
    reviewerName: 'Jordan',
    overallRating: 5,
    criteriaScores: {
      'Punctuality': 5,
      'Aux Cord Judgment': 5,
      'Braking Smoothness': 4,
    },
    tip: '1x Iced Coffee',
    note: 'Arrived 4 minutes early with trunk space ready and lo-fi beats queued up. Elite transit.',
    proofType: 'stamp',
    proofValue: 'VERIFIED IN-PERSON',
    timestamp: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'FR-7104',
    title: 'Late Night Taco Run',
    category: 'food',
    hostName: 'Alex',
    reviewerName: 'Sam',
    overallRating: 5,
    criteriaScores: {
      'Navigation Accuracy': 5,
      'Snack Provisioning': 5,
      'Vibe Maintenance': 5,
    },
    tip: '1x Full Meal',
    note: 'Remembered extra hot sauce without being asked. Lifetime contract renewed.',
    proofType: 'stamp',
    proofValue: '100% LEGITIMATE',
    timestamp: new Date(Date.now() - 86400000 * 7).toISOString(),
  },
  {
    id: 'FR-6239',
    title: 'Furniture Assembly Assistance',
    category: 'logistics',
    hostName: 'Alex',
    reviewerName: 'Taylor',
    overallRating: 4,
    criteriaScores: {
      'Crisis Composure': 4,
      'Punctuality': 5,
      'Vibe Maintenance': 4,
    },
    tip: '$0.00 (Moral Support)',
    note: 'Only 2 leftover screws at the end, structurally sound so far.',
    proofType: 'stamp',
    proofValue: 'WITNESSED & APPROVED',
    timestamp: new Date(Date.now() - 86400000 * 14).toISOString(),
  },
];

// --- HELPER FUNCTIONS ---

const generateVerificationId = () => {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `FR-${num}`;
};

const formatTimestamp = (isoString) => {
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Just now';
  }
};

// --- MAIN COMPONENT ---

export default function App() {
  // Navigation State: 'setup' | 'kiosk' | 'audit' | 'telemetry'
  const [activeTab, setActiveTab] = useState('setup');

  // Persisted Reviews State
  const [reviews, setReviews] = useState(() => {
    try {
      const saved = localStorage.getItem('friend_review_audit_log_v1');
      return saved ? JSON.parse(saved) : SAMPLE_REVIEWS;
    } catch {
      return SAMPLE_REVIEWS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('friend_review_audit_log_v1', JSON.stringify(reviews));
    } catch (e) {
      console.error('Failed to persist reviews:', e);
    }
  }, [reviews]);

  // Host Setup / Active Session Configuration
  const [sessionConfig, setSessionConfig] = useState({
    title: 'Downtown Coffee & Errand Run',
    category: 'chauffeur',
    hostName: 'Host',
    selectedCriteria: ['Aux Cord Judgment', 'Punctuality', 'Vibe Maintenance'],
  });

  const [customCriterionInput, setCustomCriterionInput] = useState('');

  // Kiosk Rating Form State
  const [kioskRating, setKioskRating] = useState(5);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [reviewerName, setReviewerName] = useState('');
  const [criteriaScores, setCriteriaScores] = useState({});
  const [selectedTip, setSelectedTip] = useState(GRATUITY_OPTIONS[1].label);
  const [reviewNote, setReviewNote] = useState('');
  const [proofMode, setProofMode] = useState('stamp'); // 'stamp' | 'photo'
  const [selectedStamp, setSelectedStamp] = useState(VERIFICATION_STAMPS[0].label);
  const [uploadedPhoto, setUploadedPhoto] = useState(null);
  const [formError, setFormError] = useState('');

  // Modal State for Inspecting Official Digital Receipt
  const [activeReceipt, setActiveReceipt] = useState(null);

  // Filter State for Audit Log
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Initialize criteria scores whenever sessionConfig changes
  useEffect(() => {
    const initialScores = {};
    sessionConfig.selectedCriteria.forEach((c) => {
      initialScores[c] = 5;
    });
    setCriteriaScores(initialScores);
  }, [sessionConfig.selectedCriteria]);

  // --- HANDLERS ---

  const toggleCriterion = (criterion) => {
    setSessionConfig((prev) => {
      const exists = prev.selectedCriteria.includes(criterion);
      if (exists) {
        if (prev.selectedCriteria.length <= 1) return prev; // Keep at least 1
        return {
          ...prev,
          selectedCriteria: prev.selectedCriteria.filter((item) => item !== criterion),
        };
      } else {
        if (prev.selectedCriteria.length >= 5) return prev; // Max 5 criteria for clean UI
        return {
          ...prev,
          selectedCriteria: [...prev.selectedCriteria, criterion],
        };
      }
    });
  };

  const handleAddCustomCriterion = (e) => {
    e.preventDefault();
    const trimmed = customCriterionInput.trim();
    if (!trimmed) return;
    if (!sessionConfig.selectedCriteria.includes(trimmed) && sessionConfig.selectedCriteria.length < 5) {
      setSessionConfig((prev) => ({
        ...prev,
        selectedCriteria: [...prev.selectedCriteria, trimmed],
      }));
    }
    setCustomCriterionInput('');
  };

  const handleLaunchKiosk = () => {
    if (!sessionConfig.title.trim()) {
      setSessionConfig((prev) => ({ ...prev, title: 'General Hangout Session' }));
    }
    setFormError('');
    setKioskRating(5);
    setHoveredStar(0);
    setReviewNote('');
    setUploadedPhoto(null);
    setActiveTab('kiosk');
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedPhoto(reader.result);
      setProofMode('photo');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitReview = () => {
    if (proofMode === 'photo' && !uploadedPhoto) {
      setFormError('Please upload a proof photo or switch to a Verification Stamp.');
      return;
    }

    const newReceipt = {
      id: generateVerificationId(),
      title: sessionConfig.title.trim() || 'Untitled Session',
      category: sessionConfig.category,
      hostName: sessionConfig.hostName.trim() || 'Host',
      reviewerName: reviewerName.trim() || 'Verified Friend',
      overallRating: kioskRating,
      criteriaScores: { ...criteriaScores },
      tip: selectedTip,
      note: reviewNote.trim() || 'No additional remarks logged.',
      proofType: proofMode,
      proofValue: proofMode === 'photo' ? uploadedPhoto : selectedStamp,
      timestamp: new Date().toISOString(),
    };

    setReviews((prev) => [newReceipt, ...prev]);
    setActiveReceipt(newReceipt);
    setActiveTab('audit');
  };

  // --- COMPUTED TELEMETRY ---

  const telemetry = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      return {
        avgRating: '0.00',
        totalSessions: 0,
        fiveStarCount: 0,
        topCategory: 'None',
        badges: [],
      };
    }

    const sum = reviews.reduce((acc, r) => acc + r.overallRating, 0);
    const avg = (sum / total).toFixed(2);
    const fiveStars = reviews.filter((r) => r.overallRating === 5).length;

    // Top Category calculation
    const catCounts = {};
    reviews.forEach((r) => {
      catCounts[r.category] = (catCounts[r.category] || 0) + 1;
    });
    const topCatId = Object.keys(catCounts).reduce((a, b) => (catCounts[a] > catCounts[b] ? a : b));
    const topCatObj = CATEGORIES.find((c) => c.id === topCatId);

    const chauffeurCount = reviews.filter((r) => r.category === 'chauffeur' && r.overallRating === 5).length;
    const photoProofCount = reviews.filter((r) => r.proofType === 'photo').length;

    const badges = [
      {
        id: 'driver',
        title: '5-Star Designated Driver',
        desc: 'Earn a 5-star rating in Chauffeur Duty',
        unlocked: chauffeurCount >= 1,
        progress: `${Math.min(chauffeurCount, 1)}/1`,
        icon: Car,
      },
      {
        id: 'collector',
        title: 'Receipt Collector',
        desc: 'Log at least 3 verified friend audits',
        unlocked: total >= 3,
        progress: `${Math.min(total, 3)}/3`,
        icon: Receipt,
      },
      {
        id: 'elite',
        title: 'Certified Vibe Curator',
        desc: 'Maintain a 4.5+ lifetime rating across sessions',
        unlocked: parseFloat(avg) >= 4.5 && total >= 2,
        progress: `${avg} ★`,
        icon: Sparkles,
      },
      {
        id: 'forensic',
        title: 'Forensic Auditor',
        desc: 'Attach photographic proof to a review',
        unlocked: photoProofCount >= 1,
        progress: `${Math.min(photoProofCount, 1)}/1`,
        icon: Camera,
      },
    ];

    return {
      avgRating: avg,
      totalSessions: total,
      fiveStarCount: fiveStars,
      topCategory: topCatObj ? topCatObj.label : 'General',
      badges,
    };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (categoryFilter === 'all') return reviews;
    return reviews.filter((r) => r.category === categoryFilter);
  }, [reviews, categoryFilter]);

  const activeCategoryObj = CATEGORIES.find((c) => c.id === sessionConfig.category) || CATEGORIES[0];
  const displayStar = hoveredStar || kioskRating;
  const starFeedback = STAR_LABELS[displayStar] || STAR_LABELS[5];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex justify-center selection:bg-emerald-500/30 selection:text-emerald-200 font-sans">
      {/* Mobile-First App Container */}
      <div className="w-full max-w-md bg-slate-900/90 border-x border-slate-800/80 min-h-screen flex flex-col relative shadow-2xl">
        
        {/* Top App Bar */}
        <header className="sticky top-0 z-30 bg-slate-950/85 backdrop-blur-md border-b border-slate-800/80 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-inner">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white leading-none">
                Friend Review
              </h1>
              <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                PEER TELEMETRY v2.4
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-slate-900 border border-slate-700/80 text-amber-400">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {telemetry.avgRating}
            </span>
          </div>
        </header>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 overflow-y-auto px-5 py-6 pb-28 space-y-6">
          
          {/* =========================================================
              SCREEN 1: NEW SESSION GENERATOR (HOST SETUP)
             ========================================================= */}
          {activeTab === 'setup' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="space-y-1">
                <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                  Step 01 // Host Configuration
                </span>
                <h2 className="text-2xl font-bold tracking-tight text-white">
                  Configure Session
                </h2>
                <p className="text-sm text-slate-400">
                  Define the hangout parameters before handing the device over for an official audit.
                </p>
              </div>

              {/* Session Title & Host Name */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">
                    Session / Activity Title
                  </label>
                  <input
                    type="text"
                    value={sessionConfig.title}
                    onChange={(e) => setSessionConfig({ ...sessionConfig, title: e.target.value })}
                    placeholder="e.g., Airport Drop-off, Taco Run..."
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">
                    Host Display Name
                  </label>
                  <input
                    type="text"
                    value={sessionConfig.hostName}
                    onChange={(e) => setSessionConfig({ ...sessionConfig, hostName: e.target.value })}
                    placeholder="Your name or alias"
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              {/* Category Selector */}
              <div className="space-y-2.5">
                <label className="block text-xs font-mono uppercase text-slate-400">
                  Service Category
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const isSelected = sessionConfig.category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSessionConfig({ ...sessionConfig, category: cat.id })}
                        className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all ${
                          isSelected
                            ? `${cat.bg} ${cat.border} text-white shadow-sm`
                            : 'bg-slate-950/50 border-slate-800/80 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${isSelected ? cat.color : 'text-slate-500'}`} />
                        <span className="text-xs font-medium truncate">{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Evaluation Rubric Criteria */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono uppercase text-slate-400 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                    Audit Rubric ({sessionConfig.selectedCriteria.length}/5)
                  </label>
                  <span className="text-[11px] text-slate-500">Tap to toggle</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...DEFAULT_CRITERIA_POOL, ...sessionConfig.selectedCriteria])).map(
                    (criterion) => {
                      const active = sessionConfig.selectedCriteria.includes(criterion);
                      return (
                        <button
                          key={criterion}
                          type="button"
                          onClick={() => toggleCriterion(criterion)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                            active
                              ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {criterion}
                        </button>
                      );
                    }
                  )}
                </div>

                {/* Add Custom Criterion */}
                <form onSubmit={handleAddCustomCriterion} className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={customCriterionInput}
                    onChange={(e) => setCustomCriterionInput(e.target.value)}
                    placeholder="Add custom metric..."
                    maxLength={28}
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={!customCriterionInput.trim() || sessionConfig.selectedCriteria.length >= 5}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium text-slate-200 transition"
                  >
                    Add
                  </button>
                </form>
              </div>

              {/* Primary CTA: Launch Kiosk */}
              <button
                type="button"
                onClick={handleLaunchKiosk}
                className="w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
              >
                <Smartphone className="w-4 h-4" />
                Launch Passenger Kiosk Mode
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* =========================================================
              SCREEN 2: KIOSK RATING SCREEN (PASSENGER VIEW)
             ========================================================= */}
          {activeTab === 'kiosk' && (
            <div className="space-y-6 animate-fadeIn">
              {/* Kiosk Header Card */}
              <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-700/80 rounded-2xl p-5 shadow-xl relative overflow-hidden">
                <div className="flex items-center justify-between mb-3">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${activeCategoryObj.bg} ${activeCategoryObj.border} ${activeCategoryObj.color}`}>
                    <activeCategoryObj.icon className="w-3.5 h-3.5" />
                    {activeCategoryObj.label}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    LIVE SESSION
                  </span>
                </div>

                <h2 className="text-xl font-bold text-white leading-snug">
                  {sessionConfig.title}
                </h2>
                <p className="text-xs text-slate-400 mt-1 font-mono">
                  HOST: <span className="text-slate-200">{sessionConfig.hostName || 'Host'}</span> •{' '}
                  {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </p>
              </div>

              {/* Overall Star Rating Interactive Box */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 text-center space-y-3">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  Rate Overall Experience
                </span>

                <div className="flex items-center justify-center gap-2 py-1">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= displayStar;
                    return (
                      <button
                        key={star}
                        type="button"
                        onMouseEnter={() => setHoveredStar(star)}
                        onMouseLeave={() => setHoveredStar(0)}
                        onClick={() => setKioskRating(star)}
                        className="p-1.5 transition-transform hover:scale-110 active:scale-95 focus:outline-none"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`w-9 h-9 transition-colors ${
                            filled
                              ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.4)]'
                              : 'text-slate-700 hover:text-slate-500'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="min-h-[42px] flex flex-col justify-center">
                  <p className={`text-sm font-bold ${starFeedback.color}`}>
                    {starFeedback.title}
                  </p>
                  <p className="text-xs text-slate-400">
                    {starFeedback.desc}
                  </p>
                </div>
              </div>

              {/* Rubric Sub-Metrics */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3.5">
                <h3 className="text-xs font-mono uppercase text-slate-400">
                  Performance Breakdown
                </h3>
                <div className="space-y-3">
                  {sessionConfig.selectedCriteria.map((criterion) => {
                    const val = criteriaScores[criterion] || 5;
                    return (
                      <div key={criterion} className="flex items-center justify-between gap-3">
                        <span className="text-xs font-medium text-slate-200 truncate">
                          {criterion}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {[1, 2, 3, 4, 5].map((num) => (
                            <button
                              key={num}
                              type="button"
                              onClick={() =>
                                setCriteriaScores((prev) => ({ ...prev, [criterion]: num }))
                              }
                              className={`w-7 h-7 rounded-lg text-xs font-mono font-bold border transition ${
                                num <= val
                                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                  : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'
                              }`}
                            >
                              {num}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Gratuity / Tip Selector */}
              <div className="space-y-2.5">
                <label className="block text-xs font-mono uppercase text-slate-400">
                  Select Complimentary Gratuity
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {GRATUITY_OPTIONS.map((opt) => {
                    const active = selectedTip === opt.label;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedTip(opt.label)}
                        className={`p-3 rounded-xl border text-left transition ${
                          active
                            ? 'bg-amber-500/15 border-amber-500/50 text-amber-200'
                            : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <div className="text-xs font-bold">{opt.label}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">{opt.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mandatory Proof of Review & Sign-Off */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase text-emerald-400 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5" />
                    Mandatory Proof of Audit
                  </span>
                  <div className="flex rounded-lg bg-slate-900 p-0.5 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setProofMode('stamp')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
                        proofMode === 'stamp'
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Digital Stamp
                    </button>
                    <button
                      type="button"
                      onClick={() => setProofMode('photo')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
                        proofMode === 'photo'
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Photo Receipt
                    </button>
                  </div>
                </div>

                {proofMode === 'stamp' ? (
                  <div className="grid grid-cols-2 gap-2">
                    {VERIFICATION_STAMPS.map((stamp) => {
                      const active = selectedStamp === stamp.label;
                      return (
                        <button
                          key={stamp.id}
                          type="button"
                          onClick={() => setSelectedStamp(stamp.label)}
                          className={`p-2.5 rounded-xl border font-mono text-left transition ${
                            active
                              ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300'
                              : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <div className="text-[10px] opacity-60">{stamp.code}</div>
                          <div className="text-[11px] font-bold tracking-tight mt-0.5">
                            {stamp.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {uploadedPhoto ? (
                      <div className="relative rounded-xl overflow-hidden border border-slate-700 h-36">
                        <img
                          src={uploadedPhoto}
                          alt="Audit Proof"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setUploadedPhoto(null)}
                          className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-950/80 text-white hover:bg-rose-500 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center h-28 border-2 border-dashed border-slate-700 hover:border-emerald-500/60 rounded-xl cursor-pointer bg-slate-900/50 transition">
                        <Upload className="w-5 h-5 text-slate-400 mb-1.5" />
                        <span className="text-xs font-medium text-slate-300">
                          Tap to upload snapshot proof
                        </span>
                        <span className="text-[10px] text-slate-500 mt-0.5">
                          PNG, JPG or Selfie Verification
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                )}

                {/* Reviewer Name & Note */}
                <div className="space-y-2.5 pt-1">
                  <input
                    type="text"
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="Reviewer Name / Initials (Optional)"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  <textarea
                    rows={2}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Leave an official remark for the permanent record..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-none"
                  />
                </div>
              </div>

              {formError && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3.5 py-2.5">
                  {formError}
                </p>
              )}

              {/* Submit Official Review */}
              <button
                type="button"
                onClick={handleSubmitReview}
                className="w-full py-4 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition active:scale-[0.99]"
              >
                <CheckCircle2 className="w-4 h-4" />
                Submit & Generate Official Receipt
              </button>
            </div>
          )}

          {/* =========================================================
              SCREEN 3: AUDIT LOG & OFFICIAL RECEIPTS
             ========================================================= */}
          {activeTab === 'audit' && (
            <div className="space-y-5 animate-fadeIn">
              <div className="flex items-end justify-between">
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                    Immutable Ledger
                  </span>
                  <h2 className="text-2xl font-bold tracking-tight text-white">
                    Audit Log
                  </h2>
                </div>
                <span className="text-xs font-mono text-slate-400">
                  {filteredReviews.length} RECORD{filteredReviews.length === 1 ? '' : 'S'}
                </span>
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 border transition ${
                    categoryFilter === 'all'
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  All Audits
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 border transition ${
                      categoryFilter === cat.id
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Receipt Cards List */}
              <div className="space-y-3">
                {filteredReviews.map((rev) => {
                  const catObj = CATEGORIES.find((c) => c.id === rev.category) || CATEGORIES[0];
                  const Icon = catObj.icon;
                  return (
                    <div
                      key={rev.id}
                      onClick={() => setActiveReceipt(rev)}
                      className="group bg-slate-950/80 hover:bg-slate-950 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-4 cursor-pointer transition-all space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-9 h-9 rounded-xl ${catObj.bg} border ${catObj.border} flex items-center justify-center ${catObj.color} shrink-0`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-white group-hover:text-emerald-300 transition">
                              {rev.title}
                            </h3>
                            <p className="text-[11px] font-mono text-slate-400">
                              #{rev.id} • By {rev.reviewerName}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 px-2 py-1 rounded-lg">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span className="text-xs font-mono font-bold text-white">
                            {rev.overallRating}.0
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 line-clamp-2 italic">
                        "{rev.note}"
                      </p>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-400">
                        <span className="text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          {rev.proofType === 'photo' ? 'PHOTO PROOF' : rev.proofValue}
                        </span>
                        <span>View Receipt →</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* =========================================================
              SCREEN 4: TELEMETRY & ACHIEVEMENT BADGES
             ========================================================= */}
          {activeTab === 'telemetry' && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                  Lifetime Analytics
                </span>
                <h2 className="text-2xl font-bold tracking-tight text-white">
                  Host Telemetry
                </h2>
              </div>

              {/* Hero KPI Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-mono uppercase">Lifetime Score</span>
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  </div>
                  <div className="text-3xl font-black font-mono text-white">
                    {telemetry.avgRating}
                  </div>
                  <div className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    Top 1% Hospitality
                  </div>
                </div>

                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-mono uppercase">Verified Audits</span>
                    <Receipt className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-3xl font-black font-mono text-white">
                    {telemetry.totalSessions}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {telemetry.fiveStarCount} Five-Star Ratings
                  </div>
                </div>
              </div>

              {/* Top Category Highlight */}
              <div className="bg-gradient-to-r from-emerald-500/10 via-slate-950 to-slate-950 border border-emerald-500/30 rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-mono uppercase text-emerald-400">
                    Primary Specialty
                  </span>
                  <h3 className="text-base font-bold text-white mt-0.5">
                    {telemetry.topCategory}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Highest frequency of peer-verified sessions
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Zap className="w-5 h-5" />
                </div>
              </div>

              {/* Achievement Badges */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono uppercase text-slate-400 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-400" />
                    Milestones & Certifications
                  </h3>
                  <span className="text-xs font-mono text-slate-500">
                    {telemetry.badges.filter((b) => b.unlocked).length}/{telemetry.badges.length} UNLOCKED
                  </span>
                </div>

                <div className="space-y-2.5">
                  {telemetry.badges.map((badge) => {
                    const BadgeIcon = badge.icon;
                    return (
                      <div
                        key={badge.id}
                        className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition ${
                          badge.unlocked
                            ? 'bg-slate-950 border-amber-500/40'
                            : 'bg-slate-950/40 border-slate-800/70 opacity-60'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              badge.unlocked
                                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                                : 'bg-slate-900 text-slate-600 border border-slate-800'
                            }`}
                          >
                            <BadgeIcon className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-white">
                              {badge.title}
                            </h4>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {badge.desc}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold shrink-0 ${
                            badge.unlocked
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-slate-900 text-slate-500 border border-slate-800'
                          }`}
                        >
                          {badge.unlocked ? 'UNLOCKED' : badge.progress}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </main>

        {/* =========================================================
            OFFICIAL DIGITAL RECEIPT MODAL (THERMAL PAPER STYLE)
           ========================================================= */}
        {activeReceipt && (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
            <div className="w-full max-w-sm bg-slate-100 text-slate-900 rounded-2xl shadow-2xl overflow-hidden font-mono relative">
              {/* Top Close Bar */}
              <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold tracking-wider uppercase">
                    Official Audit Receipt
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveReceipt(null)}
                  className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Thermal Receipt Body */}
              <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
                <div className="text-center border-b-2 border-dashed border-slate-300 pb-4">
                  <div className="text-xs text-slate-500">VERIFICATION ID</div>
                  <div className="text-xl font-black tracking-widest text-slate-900 mt-0.5">
                    #{activeReceipt.id}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {formatTimestamp(activeReceipt.timestamp)}
                  </div>
                </div>

                {/* Session Meta */}
                <div className="space-y-1.5 text-xs border-b-2 border-dashed border-slate-300 pb-4">
                  <div className="flex justify-between">
                    <span className="text-slate-500">SESSION:</span>
                    <span className="font-bold text-right max-w-[180px] truncate">
                      {activeReceipt.title}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">HOST:</span>
                    <span className="font-bold">{activeReceipt.hostName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">AUDITOR:</span>
                    <span className="font-bold">{activeReceipt.reviewerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">GRATUITY:</span>
                    <span className="font-bold text-emerald-700">{activeReceipt.tip}</span>
                  </div>
                </div>

                {/* Itemized Rubric Breakdown */}
                <div className="space-y-1.5 text-xs border-b-2 border-dashed border-slate-300 pb-4">
                  <div className="text-[11px] font-bold text-slate-500 uppercase mb-2">
                    Metric Breakdown
                  </div>
                  {Object.entries(activeReceipt.criteriaScores || {}).map(([key, score]) => (
                    <div key={key} className="flex justify-between items-center">
                      <span className="text-slate-700">{key}</span>
                      <span className="font-bold">{score}/5 ★</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-2 mt-2 border-t border-slate-300 text-sm font-black">
                    <span>OVERALL SCORE</span>
                    <span>{activeReceipt.overallRating}.0 / 5.0 ★</span>
                  </div>
                </div>

                {/* Reviewer Remarks */}
                <div className="text-xs space-y-1">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">
                    Auditor Remarks
                  </div>
                  <p className="bg-slate-200/80 p-2.5 rounded-lg text-slate-800 italic font-sans">
                    "{activeReceipt.note}"
                  </p>
                </div>

                {/* Cryptographic / Visual Proof Stamp */}
                <div className="pt-1">
                  {activeReceipt.proofType === 'photo' ? (
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-slate-500 uppercase">
                        Attached Photographic Proof
                      </div>
                      <img
                        src={activeReceipt.proofValue}
                        alt="Attached Proof"
                        className="w-full h-32 object-cover rounded-lg border border-slate-300"
                      />
                    </div>
                  ) : (
                    <div className="border-2 border-emerald-700 text-emerald-800 rounded-xl py-2 px-3 text-center font-black tracking-widest text-xs uppercase bg-emerald-500/10">
                      ✓ {activeReceipt.proofValue}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveReceipt(null)}
                  className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-sans font-bold text-xs transition"
                >
                  Done & Close Receipt
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            BOTTOM MOBILE NAVIGATION BAR
           ========================================================= */}
        <nav className="fixed bottom-0 w-full max-w-md bg-slate-950/95 backdrop-blur-md border-t border-slate-800/90 px-2 py-2 flex items-center justify-around z-30">
          {[
            { id: 'setup', label: 'New Session', icon: PlusCircle },
            { id: 'kiosk', label: 'Kiosk Mode', icon: Smartphone },
            { id: 'audit', label: 'Audit Log', icon: Receipt },
            { id: 'telemetry', label: 'Telemetry', icon: BarChart3 },
          ].map((nav) => {
            const Icon = nav.icon;
            const active = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveTab(nav.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-all ${
                  active
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                <span className="text-[10px] font-medium mt-1">{nav.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
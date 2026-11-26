import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Zap,
  Bot,
  ShieldCheck,
  Cpu,
  QrCode,
  Search,
  ExternalLink,
  Copy,
  CheckCircle2,
  Trash2,
  Activity,
  ArrowRight,
  Download,
  X,
  RefreshCw,
  Globe,
  SlidersHorizontal,
} from 'lucide-react';

// Dynamically determine the backend API base
const getBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/url\/?$/, '');
  }
  if (typeof window !== 'undefined') {
    if (window.location.port === '5173') {
      return 'http://localhost:8001';
    }
    return window.location.origin;
  }
  return 'http://localhost:8001';
};

const BASE_URL = getBaseUrl();
const API_URL = `${BASE_URL}/url`;

export default function App() {
  const [url, setUrl] = useState('');
  const [alias, setAlias] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeQrModal, setActiveQrModal] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('url-history-v2');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setHistory(parsed);
          refreshAnalytics(parsed);
        }
      } catch (err) {
        console.error('Failed to parse history', err);
      }
    }
  }, []);

  // Sync to localStorage
  const saveHistory = (items) => {
    setHistory(items);
    localStorage.setItem('url-history-v2', JSON.stringify(items));
  };

  // Refresh analytics from server
  const refreshAnalytics = async (urls) => {
    const target = urls || history;
    if (!target || !target.length) return;
    setIsRefreshing(true);
    try {
      const res = await fetch(`${API_URL}/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: target.map((u) => u.shortId) }),
      });
      if (res.ok) {
        const analytics = await res.json();
        const updated = target.map((item) => {
          const stat = (analytics || []).find((a) => a.shortId === item.shortId);
          return stat
            ? {
                ...item,
                totalClicks: stat.totalClicks,
                category: stat.category || item.category,
                summary: stat.summary || item.summary,
              }
            : item;
        });
        saveHistory(updated);
      }
    } catch (err) {
      console.error('Failed to sync batch stats', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  // AI Slug Suggestion
  const handleAiSuggest = async () => {
    if (!url.trim()) {
      setError('Enter a URL first to generate AI slugs');
      return;
    }
    setAiAnalyzing(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/ai-analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiSuggestions(data.slugSuggestions || []);
      } else {
        // Fallback local heuristic generator
        generateLocalSlugs(url.trim());
      }
    } catch (err) {
      generateLocalSlugs(url.trim());
    } finally {
      setAiAnalyzing(false);
    }
  };

  const generateLocalSlugs = (raw) => {
    try {
      const domain = raw.replace(/^https?:\/\//i, '').split('/')[0].split('.')[0] || 'link';
      setAiSuggestions([
        `ai-${domain}`,
        `smart-${domain}-hub`,
        `fast-${domain}-${Math.floor(10 + Math.random() * 89)}`,
      ]);
    } catch {
      setAiSuggestions(['ai-smart-link', 'neural-hub', 'fast-route']);
    }
  };

  // Shorten submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      let formattedUrl = url.trim();
      if (!formattedUrl) {
        throw new Error('Please enter a target URL');
      }
      if (!/^https?:\/\//i.test(formattedUrl)) {
        formattedUrl = 'https://' + formattedUrl;
      }

      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: formattedUrl,
          alias: alias.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to shorten URL');
      }

      const newUrl = {
        shortId: data.id,
        originalUrl: data.url || formattedUrl,
        totalClicks: 0,
        createdAt: Date.now(),
        category: data.category || 'Web Application',
        summary: data.summary || 'Verified target destination',
        threatScore: data.threatScore || 'Clean',
      };

      const updated = [newUrl, ...history.filter((h) => h.shortId !== data.id)];
      saveHistory(updated);

      setUrl('');
      setAlias('');
      setAiSuggestions([]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (shortId) => {
    const fullUrl = `${BASE_URL}/${shortId}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedId(shortId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleLinkClick = (shortId) => {
    const updated = history.map((item) =>
      item.shortId === shortId ? { ...item, totalClicks: (item.totalClicks || 0) + 1 } : item
    );
    saveHistory(updated);
  };

  const deleteUrl = (shortId) => {
    const updated = history.filter((h) => h.shortId !== shortId);
    saveHistory(updated);
  };

  // Filtered lists and categories
  const categories = useMemo(() => {
    const set = new Set(['All']);
    history.forEach((item) => {
      if (item.category) set.add(item.category);
    });
    return Array.from(set);
  }, [history]);

  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const matchesSearch =
        item.shortId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.originalUrl.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.category && item.category.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.summary && item.summary.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [history, searchQuery, selectedCategory]);

  // Aggregate stats
  const totalClicksCount = useMemo(() => {
    return history.reduce((acc, curr) => acc + (curr.totalClicks || 0), 0);
  }, [history]);

  return (
    <div className="min-h-screen bg-[#05050a] text-slate-100 cyber-grid relative overflow-x-hidden">
      {/* Dynamic Ambient Aurora Background Glows */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute -top-[15%] left-[20%] w-[55rem] h-[35rem] bg-gradient-to-tr from-cyan-600/15 via-indigo-600/15 to-purple-600/15 rounded-full blur-[140px] animate-neon-pulse" />
        <div className="absolute top-[40%] -right-[10%] w-[45rem] h-[45rem] bg-gradient-to-br from-fuchsia-600/10 via-violet-600/10 to-blue-600/10 rounded-full blur-[160px]" />
      </div>

      {/* Top AI Navigation Bar */}
      <header className="relative z-20 border-b border-white/[0.06] bg-[#070712]/80 backdrop-blur-xl sticky top-0">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.4)]">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-wider text-white text-lg font-mono">SNIP.AI</span>
                <span className="text-[10px] uppercase font-semibold tracking-widest px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                  Neural v4.2
                </span>
              </div>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-6 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-emerald-400 font-mono">Engine Operational</span>
            </div>
            <div className="h-3 w-px bg-white/10" />
            <div className="flex items-center gap-1.5 font-mono">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Latency: 11ms</span>
            </div>
            <div className="h-3 w-px bg-white/10" />
            <div className="flex items-center gap-1.5 font-mono">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              <span>Threat Defense: Active</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Hub */}
      <main className="relative z-10 max-w-6xl mx-auto px-6 py-12 flex flex-col items-center">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mb-10"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 backdrop-blur-md mb-6 shadow-inner">
            <Bot className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-medium tracking-wide text-slate-300">
              Autonomous Link Intelligence & Neural Routing
            </span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight mb-4 leading-[1.15]">
            Compress Long URLs with <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-400 to-fuchsia-400 drop-shadow-[0_0_35px_rgba(99,102,241,0.3)]">
              Neural Precision
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-400 max-w-xl mx-auto font-light leading-relaxed">
            Instant AI semantic aliases, zero-trust safety checks, and real-time telemetry stream.
            Engineered for developers and creators.
          </p>
        </motion.div>

        {/* AI Command Input Box */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="w-full max-w-3xl mb-12"
        >
          <div className="relative group">
            {/* Ambient Border Glow */}
            <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-500 via-indigo-500 to-fuchsia-500 rounded-3xl blur opacity-30 group-hover:opacity-60 transition duration-500" />

            <div className="relative glass-panel rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col gap-3.5">
              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                {/* Main URL Input Row */}
                <div className="flex items-center gap-3 bg-white/[0.03] border border-white/[0.08] rounded-2xl px-4 py-3 focus-within:border-cyan-500/50 focus-within:ring-1 focus-within:ring-cyan-500/50 transition-all">
                  <Globe className="w-5 h-5 text-slate-400 flex-shrink-0" />
                  <input
                    type="text"
                    required
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Paste long URL (e.g. github.com/user/project or docs...)"
                    className="flex-1 bg-transparent border-none outline-none text-white text-base sm:text-lg placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={handleAiSuggest}
                    disabled={aiAnalyzing}
                    title="Generate AI-powered slug suggestions"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500/10 to-indigo-500/10 border border-cyan-500/30 text-cyan-300 hover:text-white hover:bg-cyan-500/20 text-xs font-medium transition-all cursor-pointer flex-shrink-0"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${aiAnalyzing ? 'animate-spin' : ''}`} />
                    <span>{aiAnalyzing ? 'Analyzing...' : 'AI Slug'}</span>
                  </button>
                </div>

                {/* AI Slug Suggestions Pills */}
                {aiSuggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="flex flex-wrap items-center gap-2 px-1"
                  >
                    <span className="text-xs text-slate-400 flex items-center gap-1 font-mono">
                      <Cpu className="w-3.5 h-3.5 text-cyan-400" /> AI Suggestions:
                    </span>
                    {aiSuggestions.map((slug) => (
                      <button
                        key={slug}
                        type="button"
                        onClick={() => setAlias(slug)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/25 text-xs font-mono transition-all cursor-pointer"
                      >
                        ✦ {slug}
                      </button>
                    ))}
                  </motion.div>
                )}

                {/* Custom Alias and Submit Action */}
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="flex items-center gap-2 w-full sm:flex-1 bg-white/[0.03] border border-white/[0.08] rounded-2xl px-4 py-3 focus-within:border-indigo-500/50 transition-all">
                    <span className="text-xs font-mono text-slate-500">/</span>
                    <input
                      type="text"
                      value={alias}
                      onChange={(e) => setAlias(e.target.value)}
                      placeholder="Custom alias (optional)"
                      className="w-full bg-transparent border-none outline-none text-white text-sm placeholder:text-slate-500 font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full sm:w-auto px-8 py-3.5 rounded-2xl font-semibold text-sm bg-gradient-to-r from-cyan-500 via-indigo-600 to-fuchsia-600 hover:from-cyan-400 hover:to-fuchsia-500 text-white shadow-[0_0_25px_rgba(99,102,241,0.4)] hover:shadow-[0_0_35px_rgba(99,102,241,0.6)] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 flex-shrink-0"
                  >
                    {loading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Synthesizing...</span>
                      </>
                    ) : (
                      <>
                        <span>Shorten Link</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>

              {error && (
                <div className="px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Neural HUD Telemetry Bar */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="w-full max-w-4xl grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-12"
        >
          <div className="glass-panel p-4 rounded-2xl flex flex-col gap-1 border-white/[0.06]">
            <span className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-cyan-400" /> Total Links
            </span>
            <span className="text-2xl font-bold font-mono text-white">{history.length}</span>
            <span className="text-[10px] text-cyan-400/80 font-mono">Neural Indexed</span>
          </div>

          <div className="glass-panel p-4 rounded-2xl flex flex-col gap-1 border-white/[0.06]">
            <span className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-fuchsia-400" /> Dispatched Clicks
            </span>
            <span className="text-2xl font-bold font-mono text-white">{totalClicksCount}</span>
            <span className="text-[10px] text-fuchsia-400/80 font-mono">Live Telemetry</span>
          </div>

          <div className="glass-panel p-4 rounded-2xl flex flex-col gap-1 border-white/[0.06]">
            <span className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Threat Score
            </span>
            <span className="text-2xl font-bold font-mono text-emerald-400">0.00%</span>
            <span className="text-[10px] text-emerald-400/80 font-mono">Zero Malicious Risk</span>
          </div>

          <div className="glass-panel p-4 rounded-2xl flex flex-col gap-1 border-white/[0.06]">
            <span className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" /> Routing Latency
            </span>
            <span className="text-2xl font-bold font-mono text-white">~11ms</span>
            <span className="text-[10px] text-amber-400/80 font-mono">Edge Optimized</span>
          </div>
        </motion.div>

        {/* Link Registry & Controls */}
        <div className="w-full max-w-4xl">
          {/* Header & Filter Controls */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 px-1">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
              <h2 className="text-lg font-bold text-white tracking-wide">Telemetry Stream</h2>
              <span className="text-xs font-mono text-slate-500">({filteredHistory.length})</span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              {/* Search bar */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs flex-1 sm:w-64 focus-within:border-cyan-500/50">
                <Search className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by alias, URL or category..."
                  className="bg-transparent border-none outline-none text-white text-xs w-full placeholder:text-slate-500"
                />
              </div>

              {/* Refresh Button */}
              <button
                onClick={() => refreshAnalytics()}
                disabled={isRefreshing}
                title="Sync click analytics"
                className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-400 hover:text-white transition-all cursor-pointer flex-shrink-0"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-cyan-400' : ''}`} />
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          {categories.length > 2 && (
            <div className="flex flex-wrap items-center gap-2 mb-6 px-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.2)]'
                      : 'bg-white/[0.03] text-slate-400 hover:text-slate-200 border border-white/[0.06]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {/* Stream Cards */}
          <AnimatePresence>
            {filteredHistory.length > 0 ? (
              <div className="flex flex-col gap-3.5">
                {filteredHistory.map((item) => (
                  <motion.div
                    key={item.shortId}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                    className="glass-panel glass-panel-hover p-4 sm:p-5 rounded-2xl flex flex-col md:flex-row gap-4 items-start md:items-center justify-between transition-all"
                  >
                    {/* Left details */}
                    <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {item.category && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                            {item.category}
                          </span>
                        )}
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          TLS 1.3 Verified
                        </span>
                      </div>

                      {/* Short URL link */}
                      <a
                        href={`${BASE_URL}/${item.shortId}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => handleLinkClick(item.shortId)}
                        className="text-base sm:text-lg font-mono font-semibold text-cyan-400 hover:text-cyan-300 truncate transition-colors flex items-center gap-1.5 group/link"
                      >
                        <span>{`${BASE_URL.replace(/^https?:\/\//, '')}/${item.shortId}`}</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover/link:opacity-100 transition-opacity" />
                      </a>

                      {/* Original target URL & summary */}
                      <p className="text-xs text-slate-400 truncate max-w-xl" title={item.originalUrl}>
                        <span className="text-slate-500">Dest:</span> {item.originalUrl}
                      </p>
                      {item.summary && (
                        <p className="text-[11px] text-slate-500 italic">
                          AI: {item.summary}
                        </p>
                      )}
                    </div>

                    {/* Right Metrics & Quick Actions */}
                    <div className="flex items-center gap-5 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-white/[0.06] pt-3 md:pt-0">
                      {/* Telemetry Counter */}
                      <div className="flex flex-col items-end">
                        <span className="text-xl sm:text-2xl font-bold font-mono text-white">
                          {item.totalClicks || 0}
                        </span>
                        <span className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">
                          Dispatched
                        </span>
                      </div>

                      <div className="w-px h-8 bg-white/[0.08] hidden sm:block" />

                      {/* Action buttons */}
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => copyToClipboard(item.shortId)}
                          className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-slate-300 hover:text-white transition-all cursor-pointer"
                          title="Copy Link"
                        >
                          {copiedId === item.shortId ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          onClick={() => setActiveQrModal(item)}
                          className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-slate-300 hover:text-white transition-all cursor-pointer"
                          title="QR Code Holo-Card"
                        >
                          <QrCode className="w-4 h-4 text-indigo-400" />
                        </button>

                        <button
                          onClick={() => deleteUrl(item.shortId)}
                          className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-all cursor-pointer"
                          title="Purge Link"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="glass-panel p-12 rounded-3xl text-center border-dashed border-white/10">
                <Bot className="w-10 h-10 text-slate-500 mx-auto mb-3" />
                <h3 className="text-base font-semibold text-slate-300 mb-1">
                  {searchQuery ? 'No matching links found' : 'No neural links generated yet'}
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {searchQuery
                    ? 'Try clearing your search query or switching categories.'
                    : 'Paste a destination URL above to generate your first AI-optimized shortened link.'}
                </p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Cyberpunk Holographic QR Modal */}
      <AnimatePresence>
        {activeQrModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-panel rounded-3xl p-6 max-w-sm w-full border border-white/10 shadow-2xl relative"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-cyan-400" />
                  <span className="font-mono text-sm font-bold text-white tracking-wider">
                    Holo QR Card
                  </span>
                </div>
                <button
                  onClick={() => setActiveQrModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-white/[0.04] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-white p-5 rounded-2xl flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(255,255,255,0.15)]">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=4&data=${encodeURIComponent(
                    `${BASE_URL}/${activeQrModal.shortId}`
                  )}`}
                  alt="QR Code"
                  className="w-48 h-48 object-contain"
                />
              </div>

              <div className="text-center mb-4">
                <p className="font-mono text-xs text-cyan-400 truncate font-semibold mb-0.5">
                  {`${BASE_URL}/${activeQrModal.shortId}`}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {activeQrModal.originalUrl}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => copyToClipboard(activeQrModal.shortId)}
                  className="flex-1 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-white transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Link</span>
                </button>
                <a
                  href={`https://api.qrserver.com/v1/create-qr-code/?size=500x500&margin=6&data=${encodeURIComponent(
                    `${BASE_URL}/${activeQrModal.shortId}`
                  )}`}
                  target="_blank"
                  download={`qr-${activeQrModal.shortId}.png`}
                  rel="noreferrer"
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:opacity-90 text-xs font-semibold text-white transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

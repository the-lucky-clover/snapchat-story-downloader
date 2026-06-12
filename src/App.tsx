import React, { useState, useEffect, useRef, useMemo } from "react";
import { 
  Search, 
  Download, 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Image as ImageIcon, 
  Video, 
  HelpCircle, 
  ExternalLink,
  RefreshCw,
  Sparkles,
  Info,
  ChevronLeft,
  ChevronRight,
  Check,
  AlertCircle,
  Clock,
  UserCheck,
  Copy,
  History,
  User,
  LogIn,
  LogOut,
  UserPlus,
  Trash2,
  BarChart2,
  X,
  Menu,
  MapPin,
  Share2,
  Keyboard,
  FileCode
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Cell
} from "recharts";
import { SnapchatUser, SnapchatSnap, SnapchatStoriesResponse } from "./types";

export interface RecentSearch {
  username: string;
  timestamp: number;
}

// Popular public Snapchat creators for instant testing
const SUGGESTED_CREATORS = [
  { username: "kyliejenner", label: "Kylie Jenner", category: "Entertainment" },
  { username: "djkhaled", label: "DJ Khaled", category: "Music" },
  { username: "nasa", label: "NASA", category: "Science" },
  { username: "david_dobrik", label: "David Dobrik", category: "Entertainment" },
  { username: "gucci", label: "Gucci", category: "Fashion" }
];

export interface DownloadLog {
  id: string;
  username: string;
  timestamp: string;
  snapId: string;
  mediaType: "VIDEO" | "IMAGE";
  mediaUrl: string;
  caption: string;
}

export default function App() {
  const [inputValue, setInputValue] = useState("");
  const [username, setUsername] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<SnapchatStoriesResponse | null>(null);
  
  // Media Player State
  const [currentSnapIndex, setCurrentSnapIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [filterType, setFilterType] = useState<"ALL" | "IMG" | "VID">("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "OLDEST" | "DURATION">("NEWEST");
  const [expandedCardCaptions, setExpandedCardCaptions] = useState<Set<string>>(new Set());
  const [filenamePattern, setFilenamePattern] = useState<string>(() => {
    return localStorage.getItem("snap_filename_pattern") || "user_story_id";
  });

  useEffect(() => {
    localStorage.setItem("snap_filename_pattern", filenamePattern);
  }, [filenamePattern]);

  const toggleCaptionExpanded = (snapId: string) => {
    setExpandedCardCaptions((prev) => {
      const next = new Set(prev);
      if (next.has(snapId)) {
        next.delete(snapId);
      } else {
        next.add(snapId);
      }
      return next;
    });
  };

  // Track download download-states
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());
  const [downloadedIds, setDownloadedIds] = useState<Set<string>>(new Set());
  const [selectedSnapIds, setSelectedSnapIds] = useState<Set<string>>(new Set());

  // User Auth states
  const [currentUser, setCurrentUser] = useState<{ username: string; token: string } | null>(() => {
    try {
      const stored = localStorage.getItem("snap_user");
      return stored ? JSON.parse(stored) : null;
    } catch (e) {
      return null;
    }
  });

  // Sidebar / Drawer panel toggle state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Authentication Modals & inputs
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  // Recent Searches list (storing the last 8 with timestamp)
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>(() => {
    try {
      const stored = localStorage.getItem("snap_recent_searches");
      if (!stored) return [];
      const parsed = JSON.parse(stored);
      // Migrate from old simple string array if needed
      return parsed.map((item: any) => {
        if (typeof item === "string") {
          return { username: item, timestamp: Date.now() };
        }
        return item;
      });
    } catch (e) {
      return [];
    }
  });

  // Help Modal, Batch downloading tracker & Interrupt flags
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isDownloadingBatch, setIsDownloadingBatch] = useState(false);
  const isCancelRequestedRef = useRef(false);

  // Download History state
  const [downloadHistory, setDownloadHistory] = useState<DownloadLog[]>(() => {
    try {
      const stored = localStorage.getItem("snap_download_history");
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });

  // Custom visual Toast alert notification
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  // Profile URL copied state
  const [copiedProfile, setCopiedProfile] = useState(false);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const progressIntervalRef = useRef<any>(null);

  // Formats stories post timestamp into a friendly human-readable format
  const formatSnapTimestamp = (timestamp: number): string => {
    if (!timestamp || timestamp <= 0) return "Recently posted";
    
    const now = Math.floor(Date.now() / 1000);
    const diff = now - timestamp;
    
    if (diff < 0) {
      return new Date(timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    
    const minutes = Math.floor(diff / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (minutes < 1) {
      return "Posted just now";
    } else if (minutes < 60) {
      return `Posted ${minutes}m ago`;
    } else if (hours < 24) {
      return `Posted ${hours}h ago`;
    } else if (days < 7) {
      return `Posted ${days}d ago`;
    } else {
      return new Date(timestamp * 1000).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
    }
  };

  // Trigger custom toast notice helper
  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
  };

  // Toast auto dimmer
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Auto-fill a creator for first-time onboarding
  useEffect(() => {
    // We can show DJI Khaled as the default placeholder value
    setInputValue("djkhaled");
  }, []);

  // Filtered and sorted snaps list
  const filteredSnaps = useMemo(() => {
    if (!data?.stories) return [];
    
    const filtered = data.stories.filter(snap => {
      if (filterType === "ALL") return true;
      if (filterType === "IMG") return snap.mediaType === "IMAGE";
      if (filterType === "VID") return snap.mediaType === "VIDEO";
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "NEWEST") {
        return (b.timestamp || 0) - (a.timestamp || 0);
      }
      if (sortBy === "OLDEST") {
        return (a.timestamp || 0) - (b.timestamp || 0);
      }
      if (sortBy === "DURATION") {
        return (b.duration || 0) - (a.duration || 0);
      }
      return 0;
    });
  }, [data?.stories, filterType, sortBy]);

  const activeSnap: SnapchatSnap | undefined = filteredSnaps[currentSnapIndex];

  // Story player timer logic
  useEffect(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }
    setProgress(0);

    if (!isPlaying || !activeSnap) return;

    const slideDuration = activeSnap.mediaType === "VIDEO" 
      ? (activeSnap.duration || 10) 
      : 5; // Default 5s for static images

    const updateIntervalMs = 50; 
    const totalSteps = (slideDuration * 1000) / updateIntervalMs;
    let currentStep = 0;

    progressIntervalRef.current = setInterval(() => {
      currentStep++;
      const currentPct = (currentStep / totalSteps) * 100;
      
      if (currentPct >= 100) {
        setProgress(100);
        clearInterval(progressIntervalRef.current);
        // Move to next slide
        handleNextSlide();
      } else {
        setProgress(currentPct);
      }
    }, updateIntervalMs);

    return () => clearInterval(progressIntervalRef.current);
  }, [isPlaying, currentSnapIndex, activeSnap, filteredSnaps.length]);

  // Video element trigger
  useEffect(() => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.play().catch(() => {});
      } else {
        videoRef.current.pause();
      }
    }
  }, [isPlaying, currentSnapIndex]);

  // Reset page position when index moves
  const handleNextSlide = () => {
    if (filteredSnaps.length > 0) {
      setCurrentSnapIndex((prev) => (prev + 1) % filteredSnaps.length);
    }
  };

  const handlePrevSlide = () => {
    if (filteredSnaps.length > 0) {
      setCurrentSnapIndex((prev) => (prev - 1 + filteredSnaps.length) % filteredSnaps.length);
    }
  };

  // Auto-scroll the story card when the currentSnapIndex changes (via keys, play advance, etc.)
  useEffect(() => {
    if (isPlayerOpen && filteredSnaps[currentSnapIndex]) {
      scrollToSnapCard(filteredSnaps[currentSnapIndex].id);
    }
  }, [currentSnapIndex, isPlayerOpen]);

  // Keyboard listeners for spacebar / left-right triggers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if writing in any input or form fields to prevent misfires
      if (
        document.activeElement?.tagName === "INPUT" || 
        document.activeElement?.tagName === "TEXTAREA" ||
        document.activeElement?.getAttribute("contenteditable") === "true"
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
        showToast(isPlaying ? "Paused playback simulator" : "Resumed playback" , "info");
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        handlePrevSlide();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        handleNextSlide();
      } else if (e.code === "Escape") {
        e.preventDefault();
        setIsPlayerOpen(false);
        setIsHelpOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying, filteredSnaps.length, currentSnapIndex]);

  // Run scraper search
  const handleSearch = async (targetUser: string) => {
    if (!targetUser.trim()) return;
    
    setIsLoading(true);
    setError(null);
    setData(null);
    setCurrentSnapIndex(0);
    setProgress(0);
    setIsPlayerOpen(false);
    setIsPlaying(false);
    setSelectedSnapIds(new Set());

    // Keep track of searching user
    const cleanSearchUser = targetUser.trim().replace(/^@/, "");
    setUsername(cleanSearchUser);

    try {
      const response = await fetch(`/api/snapchat/stories?username=${encodeURIComponent(cleanSearchUser)}`);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || `Failed to scrape. Status: ${response.status}`);
      }

      setData(result);
      showToast(`Successfully retrieved @${result.user?.username || cleanSearchUser}!`, "success");

      // Record to recent search history
      setRecentSearches((prev) => {
        const filtered = prev.filter((u) => u.username.toLowerCase() !== cleanSearchUser.toLowerCase());
        const next = [{ username: cleanSearchUser, timestamp: Date.now() }, ...filtered].slice(0, 8);
        localStorage.setItem("snap_recent_searches", JSON.stringify(next));
        return next;
      });

    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred while connecting to Snapchat public records. Public accounts only.");
      showToast(err.message || "Failed to find or connect to profile.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  // Proxy download function
  const triggerSingleDownload = async (snap: SnapchatSnap, targetUsername: string) => {
    const snapId = snap.id;
    setDownloadingIds((prev) => {
      const next = new Set(prev);
      next.add(snapId);
      return next;
    });

    try {
      showToast("Starting secure proxy download...", "info");
      const extension = snap.mediaType === "VIDEO" ? "mp4" : "jpg";
      const stamp = snap.timestamp > 0 ? snap.timestamp : Math.floor(Date.now() / 1000);
      let baseName = "";

      if (filenamePattern === "time_user_id") {
        baseName = `${stamp}_${targetUsername}_${snapId}`;
      } else if (filenamePattern === "user_time_id") {
        baseName = `${targetUsername}_${stamp}_${snapId}`;
      } else if (filenamePattern === "id_only") {
        baseName = `${snapId}`;
      } else {
        baseName = `${targetUsername}_story_${snapId}`;
      }

      const filename = `${baseName}.${extension}`;
      const url = `/api/download?url=${encodeURIComponent(snap.url)}&filename=${encodeURIComponent(filename)}`;
      
      // Open direct proxy streaming URL in iframe or perform location-triggered download
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setDownloadedIds((prev) => {
        const next = new Set(prev);
        next.add(snapId);
        return next;
      });

      // Append record to local download history
      const newLog: DownloadLog = {
        id: `${snapId}_${Date.now()}`,
        username: targetUsername,
        timestamp: new Date().toISOString(),
        snapId: snapId,
        mediaType: snap.mediaType,
        mediaUrl: snap.url,
        caption: snap.caption || ""
      };
      setDownloadHistory((prev) => {
        const next = [newLog, ...prev];
        localStorage.setItem("snap_download_history", JSON.stringify(next));
        return next;
      });

      showToast(`Saved slide successfully!`, "success");
    } catch (e: any) {
      console.error("Download failed:", e);
      showToast(e.message || "Proxy download connection failed.", "error");
    } finally {
      setDownloadingIds((prev) => {
        const next = new Set(prev);
        next.delete(snapId);
        return next;
      });
    }
  };

  const handleCancelDownloads = () => {
    isCancelRequestedRef.current = true;
    setIsDownloadingBatch(false);
    showToast("Cancelling active downloads...", "info");
  };

  const handleClearOlderThan7Days = () => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    setRecentSearches((prev) => {
      const remaining = prev.filter(item => item.timestamp >= sevenDaysAgo);
      localStorage.setItem("snap_recent_searches", JSON.stringify(remaining));
      
      const removedCount = prev.length - remaining.length;
      if (removedCount > 0) {
        showToast(`Cleared ${removedCount} search entries older than 7 days`, "info");
      } else {
        showToast("No search history older than 7 days found", "info");
      }
      return remaining;
    });
  };

  const handleDownloadAllFiltered = async () => {
    if (!data || filteredSnaps.length === 0) return;
    setIsDownloadingBatch(true);
    isCancelRequestedRef.current = false;
    
    showToast(`Downloading all ${filteredSnaps.length} snaps...`, "info");
    for (const snap of filteredSnaps) {
      if (isCancelRequestedRef.current) {
        showToast("Batch download interrupted and stopped.", "error");
        break;
      }
      await triggerSingleDownload(snap, data.user.username || username);
      // Brief stagger delay
      await new Promise(resolve => setTimeout(resolve, 300));
    }
    setIsDownloadingBatch(false);
  };

  const formatSizeBytes = (bytes?: number): string => {
    if (!bytes) return "";
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(0)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleToggleSelectSnap = (snapId: string) => {
    setSelectedSnapIds((prev) => {
      const next = new Set(prev);
      if (next.has(snapId)) {
        next.delete(snapId);
      } else {
        next.add(snapId);
      }
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    const allSelected = filteredSnaps.length > 0 && filteredSnaps.every(snap => selectedSnapIds.has(snap.id));
    if (allSelected) {
      setSelectedSnapIds((prev) => {
        const next = new Set(prev);
        filteredSnaps.forEach(snap => next.delete(snap.id));
        return next;
      });
    } else {
      setSelectedSnapIds((prev) => {
        const next = new Set(prev);
        filteredSnaps.forEach(snap => next.add(snap.id));
        return next;
      });
    }
  };

  const handleDownloadSelected = async () => {
    if (!data || selectedSnapIds.size === 0) return;
    
    const targetSnaps = filteredSnaps.filter(snap => selectedSnapIds.has(snap.id));
    if (targetSnaps.length === 0) return;
    
    setIsDownloadingBatch(true);
    isCancelRequestedRef.current = false;
    
    showToast(`Downloading ${targetSnaps.length} selected snaps...`, "info");
    for (const snap of targetSnaps) {
      if (isCancelRequestedRef.current) {
        showToast("Batch download interrupted and stopped.", "error");
        break;
      }
      await triggerSingleDownload(snap, data.user.username || username);
      await new Promise(resolve => setTimeout(resolve, 300));
    }
    if (!isCancelRequestedRef.current) {
      showToast(`Completed batch download for selected snaps!`, "success");
    }
    setIsDownloadingBatch(false);
  };

  const handleExportDataAsJson = () => {
    if (filteredSnaps.length === 0) return;
    try {
      const exportPayload = {
        username: data?.user?.username || username || "snap_creator",
        displayName: data?.user?.displayName || "",
        exportedAt: new Date().toISOString(),
        totalSnaps: filteredSnaps.length,
        snaps: filteredSnaps.map((snap, idx) => ({
          index: idx + 1,
          snapId: snap.id,
          mediaType: snap.mediaType,
          durationSeconds: snap.duration,
          timestamp: snap.timestamp,
          timestampReadable: snap.timestamp > 0 ? new Date(snap.timestamp * 1000).toISOString() : "Unknown",
          caption: snap.caption || "",
          width: snap.width,
          height: snap.height,
          estimatedSizeBytes: snap.sizeBytes,
          location: snap.location ? {
            name: snap.location.name,
            latitude: snap.location.lat,
            longitude: snap.location.lng,
          } : null,
          directCdnUrl: snap.url,
        })),
      };

      const jsonString = JSON.stringify(exportPayload, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const targetUser = data?.user?.username || username || "snapchat_user";
      link.setAttribute("download", `${targetUser}_visible_snaps_metadata.json`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast("Metadata JSON exported successfully!", "success");
    } catch (e: any) {
      console.error(e);
      showToast("Failed to export JSON metadata", "error");
    }
  };

  const handleShareSnap = async (snap: SnapchatSnap) => {
    const directUrl = snap.url;
    const shareData = {
      title: "Snapchat Story Slide",
      text: snap.caption ? `Check out this Snapchat story: "${snap.caption}"` : "Check out this Snapchat story slide!",
      url: directUrl,
    };

    if (navigator.share && typeof navigator.canShare === "function" && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        showToast("Shared successfully!", "success");
      } catch (err: any) {
        if (err.name !== "AbortError") {
          await navigator.clipboard.writeText(directUrl);
          showToast("Link/media URL copied to clipboard!", "success");
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(directUrl);
        showToast("Link/media URL copied to clipboard!", "success");
      } catch (err) {
        showToast("Failed to copy link.", "error");
      }
    }
  };

  const scrollToSnapCard = (snapId: string) => {
    setTimeout(() => {
      const element = document.getElementById(`snap_card_${snapId}`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 100);
  };

  const handleAuthAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setIsAuthLoading(true);

    if (authUsername.trim().length < 3) {
      setAuthError("Username must be at least 3 characters.");
      setIsAuthLoading(false);
      return;
    }
    if (authPassword.length < 6) {
      setAuthError("Password must be at least 6 characters.");
      setIsAuthLoading(false);
      return;
    }

    try {
      const endpoint = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          username: authUsername.trim(), 
          password: authPassword 
        })
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Authentication failed.");
      }

      if (authMode === "login") {
        const userData = { username: result.user.username, token: result.user.token };
        setCurrentUser(userData);
        localStorage.setItem("snap_user", JSON.stringify(userData));
        showToast(`Welcome back, ${userData.username}!`, "success");
        setIsAuthOpen(false); // Close auth modal
        // Clear fields
        setAuthUsername("");
        setAuthPassword("");
      } else {
        setAuthSuccess("Registration successful! You can now sign in.");
        showToast("Account created successfully!", "success");
        setAuthMode("login"); // Auto-switch to login mode
      }
    } catch (err: any) {
      console.error(err);
      setAuthError(err.message || "Something went wrong.");
      showToast(err.message || "Authentication error.", "error");
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("snap_user");
    showToast("Logged out successfully.", "info");
  };

  const handleCopyProfileLink = () => {
    const profileUrl = `https://story.snapchat.com/s/${data?.user?.username || username}`;
    navigator.clipboard.writeText(profileUrl)
      .then(() => {
        setCopiedProfile(true);
        showToast("Profile link copied to clipboard!", "success");
        setTimeout(() => setCopiedProfile(false), 2000);
      })
      .catch((err) => {
        console.error("Failed to copy link:", err);
        showToast("Failed to copy to clipboard.", "error");
      });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-fuchsia-500 selection:text-white relative overflow-x-hidden">
      {/* Decorative ambient glowing background */}
      <div className="absolute top-0 left-10 w-[500px] h-[500px] bg-gradient-to-tr from-violet-600/15 to-fuchsia-600/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/3 right-10 w-[500px] h-[500px] bg-gradient-to-bl from-pink-500/15 to-rose-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 left-1/4 w-[600px] h-[600px] bg-gradient-to-tr from-cyan-500/5 to-purple-500/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Top Utility Actions Bar */}
      <nav className="w-full max-w-7xl mx-auto px-4 pt-4 z-20 flex items-center justify-between gap-4">
        {/* Top Left: Open Sidebar Trigger button (Recent Searches & Downloads) */}
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-900/60 border border-white/10 rounded-xl hover:bg-slate-900 hover:border-pink-500/30 text-xs font-semibold hover:scale-[1.02] active:scale-95 transition-all text-pink-400 cursor-pointer shadow shadow-fuchsia-500/5 relative"
          title="Open Searches & Download History Sidebar"
        >
          <Menu className="w-4 h-4 text-pink-400" />
          <span>Activity Log & History</span>
          {recentSearches.length > 0 && (
            <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-pulse" />
          )}
        </button>

        {/* Top Right: User Account controls */}
        <div className="flex items-center gap-3">
          {currentUser ? (
            <div className="flex items-center gap-2 bg-slate-900/60 border border-white/5 pl-3.5 pr-2.5 py-2.5 rounded-xl text-xs text-slate-300">
              <span className="flex items-center gap-1.5 text-slate-200">
                <User className="w-3.5 h-3.5 text-pink-400" />
                Logged in as <strong className="text-white font-bold">@{currentUser.username}</strong>
              </span>
              <button
                onClick={handleLogout}
                className="ml-2 pl-2.5 py-0.5 border-l border-white/10 text-rose-400 hover:text-rose-300 font-bold cursor-pointer flex items-center gap-1 transition-all"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setAuthError(null);
                setAuthSuccess(null);
                setAuthUsername("");
                setAuthPassword("");
                setAuthMode("login");
                setIsAuthOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2.5 bg-gradient-to-r from-fuchsia-600 to-pink-500 hover:from-fuchsia-500 hover:to-pink-400 text-white text-xs font-bold rounded-xl hover:scale-[1.02] active:scale-95 cursor-pointer shadow transition-all"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-8 z-10 flex flex-col gap-8">
        
        {/* Branding & Subtitle Header */}
        <header className="flex flex-col items-center text-center gap-2 mt-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-fuchsia-500/10 to-pink-500/10 text-pink-400 text-xs font-semibold uppercase tracking-wider border border-pink-500/20 mb-2 shadow-[0_0_15px_rgba(236,72,153,0.08)]"
          >
            <Sparkles className="w-3.5 h-3.5 animate-pulse text-fuchsia-400" />
            Active Snapchat CDN Scraper
          </motion.div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white flex items-center gap-2.5 font-display">
            Snapchat <span className="bg-gradient-to-r from-fuchsia-400 via-pink-500 to-rose-400 bg-clip-text text-transparent">Story Downloader</span>
          </h1>
          <p className="text-slate-400 max-w-xl text-sm md:text-base font-light">
            Instantly preview and download high-resolution photos and video stories from any public Snapchat username.
          </p>
        </header>

        {/* Target Username Text Input from End User */}
        <section className="w-full max-w-2xl mx-auto flex flex-col gap-4">
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 shadow-2xl backdrop-blur-xl shadow-fuchsia-500/5">
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                handleSearch(inputValue);
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <div className="relative flex-1">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-pink-500/60 font-semibold text-lg font-mono">@</span>
                <input
                  id="target_username_input"
                  type="text"
                  placeholder="Enter Snapchat username or profile URL..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="w-full pl-9 pr-[52px] py-3.5 bg-slate-950/80 border border-slate-800/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-fuchsia-500 focus:border-transparent text-white placeholder:text-slate-500 text-base font-medium transition-all focus:shadow-[0_0_15px_rgba(236,72,153,0.25)]"
                />
                <button
                  type="button"
                  id="keyboard_shortcuts_help_button"
                  onClick={() => setIsHelpOpen(true)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 hover:bg-slate-800/80 text-slate-400 hover:text-pink-400 rounded-lg transition-all cursor-pointer select-none"
                  title="Show Keyboard Shortcuts & Navigation Help"
                >
                  <Keyboard className="w-5 h-5 animate-pulse" />
                </button>
              </div>
              <button
                id="search_scrapping_button"
                type="submit"
                disabled={isLoading || !inputValue.trim()}
                className="px-6 py-3.5 bg-gradient-to-r from-fuchsia-600 to-pink-500 hover:from-fuchsia-500 hover:to-pink-400 text-white font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-fuchsia-500/10 disabled:opacity-50 disabled:cursor-not-allowed text-base hover:scale-[1.02] active:scale-95"
              >
                {isLoading ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : (
                  <Search className="w-5 h-5" />
                )}
                <span>{isLoading ? "Fetching..." : "Fetch Stories"}</span>
              </button>
            </form>

            {/* Popular/Quick-test Buttons */}
            <div className="mt-4 pt-4 border-t border-slate-800/60 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider mr-1">Suggestions:</span>
              {SUGGESTED_CREATORS.map((cre) => (
                <button
                  id={`suggested_${cre.username}`}
                  key={cre.username}
                  onClick={() => {
                    setInputValue(cre.username);
                    handleSearch(cre.username);
                  }}
                  className="px-3 py-1 rounded-md bg-slate-950/40 text-slate-300 hover:text-white border border-slate-800/80 hover:border-pink-500/30 hover:bg-pink-500/5 text-xs font-semibold cursor-pointer transition-all"
                >
                  @{cre.username}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="w-full max-w-4xl mx-auto flex flex-col gap-6">
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 flex flex-col md:flex-row items-center gap-5 animate-pulse">
              <div className="w-20 h-20 rounded-full bg-slate-800" />
              <div className="flex-1 flex flex-col gap-2">
                <div className="h-6 w-48 bg-slate-800 rounded" />
                <div className="h-4 w-32 bg-slate-800 rounded" />
                <div className="h-4 w-96 max-w-full bg-slate-800 rounded" />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
              <div className="md:col-span-5 flex justify-center">
                <div className="w-full max-w-sm aspect-[9/16] bg-slate-900 border border-slate-800 rounded-3xl animate-pulse" />
              </div>
              <div className="md:col-span-7 flex flex-col gap-4">
                <div className="h-8 w-40 bg-slate-900 rounded animate-pulse" />
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[1, 2, 3, 4, 5, 6].map(i => (
                    <div key={i} className="aspect-square bg-slate-900 border border-slate-800 rounded-xl animate-pulse" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Error Notification */}
        {error && !isLoading && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-2xl mx-auto p-4 bg-red-950/25 border border-red-900/50 rounded-xl text-red-200 flex items-start gap-3 shadow-xl"
          >
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <h4 className="font-bold text-red-300">Scraping Unsuccessful</h4>
              <p className="text-sm text-red-200/90 leading-relaxed">
                {error}
              </p>
              <div className="mt-2 p-3 bg-red-950/50 rounded-lg text-xs leading-relaxed text-red-300/85">
                <strong className="block text-red-200 font-semibold mb-1">Key Checklist for Stories retrieval:</strong>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Verify that the user account is completely public (Private stories cannot be scraped).</li>
                  <li>Confirm the username is written with exact spelling.</li>
                  <li>The creator must have posted an active story within the last 24 hours (otherwise stories will show empty).</li>
                </ul>
              </div>
            </div>
          </motion.div>
        )}

        {/* Data Display Content */}
        {data && !isLoading && (
          <div className="w-full flex flex-col gap-8">
            
            {/* Creator Profile Banner */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row items-center text-center md:text-left gap-6 relative overflow-hidden shadow-fuchsia-500/5 hover:border-pink-500/20 transition-all duration-300"
            >
              {/* Active Double Gradient Ring around Snapchat Profile Pic */}
              <div className="relative shrink-0">
                <div className="absolute inset-0 rounded-full border-2 border-dashed border-pink-500 animate-[spin_30s_linear_infinite]" />
                <div className="p-1 rounded-full bg-slate-950">
                  {data.user.profilePictureUrl ? (
                    <img 
                      src={data.user.profilePictureUrl} 
                      alt={data.user.displayName}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 rounded-full object-cover bg-slate-800 select-none pointer-events-none"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-fuchsia-500 via-pink-400 to-rose-400 flex items-center justify-center text-white font-black text-2.5xl select-none shadow-lg shadow-pink-500/20">
                      {data.user.displayName ? data.user.displayName.charAt(0).toUpperCase() : "S"}
                    </div>
                  )}
                </div>
                {/* Visual verified badge if subscribers count is visible */}
                {data.user.subscribers > 0 && (
                  <span className="absolute bottom-0 right-0 p-1 bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white rounded-full border-2 border-slate-950 shadow" title="Public Creator">
                    <UserCheck className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-3 mb-1 justify-center md:justify-start">
                  <h2 className="text-2xl font-black text-white truncate font-display">{data.user.displayName || `@${data.user.username}`}</h2>
                  <span className="text-pink-400 text-xs font-semibold bg-pink-500/10 px-2.5 py-0.5 rounded border border-pink-500/20 self-center">
                    @{data.user.username || username}
                  </span>
                </div>

                {data.user.bio && (
                  <p className="text-sm text-slate-300 leading-relaxed mt-1 max-w-2xl mb-2 italic">
                    "{data.user.bio}"
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs text-slate-400">
                  {data.user.subscriberCountText && (
                    <span className="flex items-center gap-1">
                      <span className="text-pink-400 font-extrabold">{data.user.subscriberCountText}</span> subscribers
                    </span>
                  )}
                  <span className="flex items-center gap-1 font-mono text-[11px]">
                    <Clock className="w-3.5 h-3.5 text-slate-505" />
                    Fetched {data.stories.length} active {data.stories.length === 1 ? "snap" : "snaps"}
                  </span>
                </div>
              </div>

              {/* Snapchat QR / Code Shortcut & Copy profile Link */}
              <div className="shrink-0 flex flex-wrap gap-2 items-center justify-center">
                <button
                  onClick={handleCopyProfileLink}
                  className="px-4 py-2 bg-slate-950/80 border border-white/10 text-slate-200 hover:text-white rounded-lg text-xs font-semibold flex items-center gap-2 hover:bg-fuchsia-500/10 hover:border-fuchsia-500/30 transition-all cursor-pointer hover:scale-[1.02] active:scale-95 shadow"
                >
                  {copiedProfile ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-green-400" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-pink-400" />
                      <span>Copy Profile Link</span>
                    </>
                  )}
                </button>
                <a 
                  href={`https://www.snapchat.com/add/${data.user.username}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-slate-950/80 border border-white/10 text-slate-200 hover:text-white rounded-lg text-xs font-semibold flex items-center gap-2 hover:bg-pink-500/5 hover:border-pink-500/30 transition-all cursor-pointer hover:scale-[1.02] active:scale-95 shadow"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-pink-400" />
                  Open Snapchat
                </a>
              </div>
            </motion.div>

            {/* Stories Section empty state */}
            {data.stories.length === 0 ? (
              <div className="bg-slate-900/45 backdrop-blur-md border border-white/10 rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-4 max-w-xl mx-auto shadow-xl">
                <div className="w-16 h-16 rounded-full bg-slate-950 flex items-center justify-center text-pink-400 border border-slate-800">
                  <ImageIcon className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-white font-display">No Story Snaps Active Today</h3>
                <p className="text-slate-400 text-sm max-w-md leading-relaxed">
                  This public profile exists on Snapchat, but they haven't posted any public story slides in the last 24 hours. Stories delete automatically after one day.
                </p>
                <button
                  onClick={() => handleSearch(data.user.username)}
                  className="mt-2 px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-fuchsia-600 to-pink-500 hover:from-fuchsia-500 hover:to-pink-400 rounded-lg transition-all cursor-pointer flex items-center gap-1 hover:scale-[1.02] active:scale-95 shadow"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Force Refresh
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* Left/Main Column: Active Story Snaps (8 columns on desktop) */}
                <div className="lg:col-span-8 flex flex-col gap-6 animate-fade-in">
                  
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/10 pb-3 font-display">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-bold text-white">Active Story Snaps</h3>
                      <span className="text-pink-400 text-xs font-semibold bg-pink-500/10 px-2.5 py-0.5 rounded-full border border-pink-500/20 shadow">
                        {filteredSnaps.length} found
                      </span>
                    </div>

                    {/* Sort and Filter Controls Container */}
                    <div className="flex items-center flex-wrap sm:flex-nowrap gap-3">
                      {/* Sorting Dropdown */}
                      <div className="flex items-center gap-1.5 bg-slate-950 p-1 px-2.5 rounded-lg border border-slate-800">
                        <span className="text-[10px] uppercase font-black text-slate-500 font-mono tracking-wider select-none">Sort:</span>
                        <select
                          value={sortBy}
                          onChange={(e) => { setSortBy(e.target.value as any); setCurrentSnapIndex(0); }}
                          className="bg-transparent text-xs text-slate-300 font-bold focus:outline-none cursor-pointer hover:text-white"
                          title="Sort active story snaps"
                        >
                          <option value="NEWEST" className="bg-slate-950 text-white">Newest First</option>
                          <option value="OLDEST" className="bg-slate-950 text-white">Oldest First</option>
                          <option value="DURATION" className="bg-slate-950 text-white">Longest Duration</option>
                        </select>
                      </div>

                      {/* Filter Type Segment Selector */}
                      <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
                        <button
                          onClick={() => { setFilterType("ALL"); setCurrentSnapIndex(0); }}
                          className={`text-xs px-2.5 py-1 rounded font-semibold cursor-pointer transition-all ${filterType === "ALL" ? "bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white font-bold shadow-md shadow-pink-500/10" : "text-slate-400 hover:text-white"}`}
                        >
                          All
                        </button>
                        <button
                          onClick={() => { setFilterType("VID"); setCurrentSnapIndex(0); }}
                          className={`text-xs px-2.5 py-1 rounded font-semibold cursor-pointer transition-all flex items-center gap-1 ${filterType === "VID" ? "bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white font-bold shadow-md shadow-pink-550/10" : "text-slate-400 hover:text-white"}`}
                        >
                          <Video className="w-3 h-3" /> Videos
                        </button>
                        <button
                          onClick={() => { setFilterType("IMG"); setCurrentSnapIndex(0); }}
                          className={`text-xs px-2.5 py-1 rounded font-semibold cursor-pointer transition-all flex items-center gap-1 ${filterType === "IMG" ? "bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white font-bold shadow-md shadow-pink-550/10" : "text-slate-400 hover:text-white"}`}
                        >
                          <ImageIcon className="w-3 h-3" /> Images
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Mass Downloader Header controls */}
                  <div className="bg-slate-900/30 backdrop-blur-md border border-white/10 rounded-xl p-4 flex flex-col gap-4 shadow shadow-fuchsia-500/5">
                    
                    {/* Top row: select all, info, and download/cancel buttons */}
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-3 w-full md:w-auto">
                        {filteredSnaps.length > 0 && (
                          <label className="flex items-center gap-2 bg-slate-950/50 border border-white/5 hover:border-pink-500/30 rounded-lg px-2.5 py-1.5 cursor-pointer transition-all shrink-0">
                            <input 
                              type="checkbox"
                              className="accent-pink-500 w-3.5 h-3.5 cursor-pointer rounded"
                              checked={filteredSnaps.every(snap => selectedSnapIds.has(snap.id))}
                              onChange={handleSelectAllFiltered}
                            />
                            <span className="text-[11px] font-bold text-slate-300 select-none">
                              Select All
                            </span>
                          </label>
                        )}
                        <div>
                          <h4 className="font-bold text-slate-200 text-sm font-display font-medium">Download Queue Manager</h4>
                          {selectedSnapIds.size > 0 ? (
                             <p className="text-pink-400 text-[11px] mt-0.5 font-sans font-semibold">
                               {selectedSnapIds.size} of {filteredSnaps.length} snaps selected to batch download.
                             </p>
                          ) : (
                             <p className="text-slate-400 text-xs mt-0.5 font-sans font-light">
                               Select specific snaps or download all simultaneously using our safe proxy routing engine.
                             </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 w-full md:w-auto justify-end flex-wrap sm:flex-nowrap">
                        {isDownloadingBatch ? (
                          <button
                            type="button"
                            onClick={handleCancelDownloads}
                            className="w-full sm:w-auto px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-black rounded-lg text-xs cursor-pointer flex items-center justify-center gap-1.5 animate-pulse shadow-lg shadow-rose-500/30 transition-all hover:scale-105 active:scale-95"
                            title="Interrupt the active queue and stop batch downloads"
                          >
                            <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping"></span>
                            <span>Cancel All Downloads</span>
                          </button>
                        ) : (
                          <>
                            {selectedSnapIds.size > 0 && (
                              <button
                                onClick={handleDownloadSelected}
                                className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-fuchsia-600 to-pink-500 hover:from-fuchsia-500 hover:to-pink-400 text-white font-black rounded-lg text-xs cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-pink-500/15 hover:scale-[1.02] active:scale-95 transition-all"
                              >
                                <Download className="w-3.5 h-3.5 animate-bounce" />
                                <span>Download Selected ({selectedSnapIds.size})</span>
                              </button>
                            )}
                            
                            <button
                              onClick={handleDownloadAllFiltered}
                              disabled={filteredSnaps.length === 0}
                              className={`w-full sm:w-auto px-4 py-2 text-xs font-black rounded-lg cursor-pointer flex items-center justify-center gap-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed ${selectedSnapIds.size > 0 ? "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-white/5" : "bg-gradient-to-r from-fuchsia-600 to-pink-500 hover:from-fuchsia-500 hover:to-pink-400 text-white shadow-lg shadow-pink-500/10 hover:scale-[1.02] active:scale-95"}`}
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download All Snaps ({filteredSnaps.length})</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Divider and custom pattern/export control row */}
                    {filteredSnaps.length > 0 && (
                      <div className="border-t border-white/5 pt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        {/* Filename Customizer */}
                        <div className="flex flex-col xs:flex-row xs:items-center gap-2">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest font-mono shrink-0">Filename Naming Pattern:</span>
                          <select
                            value={filenamePattern}
                            onChange={(e) => setFilenamePattern(e.target.value)}
                            className="bg-slate-950/80 hover:bg-slate-950 border border-slate-800 text-slate-300 hover:text-white rounded-lg px-2 py-1 text-xs focus:ring-1 focus:ring-pink-500 focus:outline-none cursor-pointer font-medium font-mono"
                            title="Set filename format pattern"
                          >
                            <option value="user_story_id">username_story_id</option>
                            <option value="time_user_id">timestamp_username_id</option>
                            <option value="user_time_id">username_timestamp_id</option>
                            <option value="id_only">snap_id_only</option>
                          </select>
                        </div>

                        {/* Metadata Export JSON Trigger */}
                        <button
                          type="button"
                          onClick={handleExportDataAsJson}
                          className="px-3.5 py-1.5 bg-slate-950/50 hover:bg-slate-900 border border-slate-850 hover:border-pink-500/30 text-xs font-black text-slate-300 hover:text-pink-400 rounded-lg flex items-center justify-center gap-1.5 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer shadow"
                          title="Generate and download a local JSON index file of all visible snaps of this profile"
                        >
                          <FileCode className="w-3.5 h-3.5 text-pink-400 animate-pulse" />
                          <span>Export Data as JSON</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Snaps Cards list */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {filteredSnaps.map((snap, index) => {
                      const isLoaded = downloadedIds.has(snap.id);
                      const isDownloading = downloadingIds.has(snap.id);
                      const isSelected = selectedSnapIds.has(snap.id);
                      const isCurrent = index === currentSnapIndex;

                      return (
                        <motion.div
                          key={snap.id}
                          whileHover={{ y: -4, scale: 1.01, boxShadow: "0px 10px 25px rgba(236,72,153,0.12)" }}
                          transition={{ type: "spring", stiffness: 350, damping: 25 }}
                          className={`bg-slate-900/40 backdrop-blur-md border overflow-hidden rounded-xl group transition-all flex flex-col justify-between ${isCurrent ? "border-pink-500/60 bg-pink-500/5 ring-1 ring-pink-500/20 shadow-[0_0_15px_rgba(236,72,153,0.1)]" : "border-white/5 hover:border-pink-500/20 hover:bg-pink-500/5"}`}
                        >
                          <div className="p-3.5 flex gap-4">
                            {/* Snap Media Thumbnail with popup play trigger */}
                            <div className="relative shrink-0 select-none">
                              <div 
                                onClick={() => {
                                  setCurrentSnapIndex(index);
                                  setProgress(0);
                                  setIsPlaying(true);
                                  setIsPlayerOpen(true);
                                  scrollToSnapCard(snap.id);
                                }}
                                className="w-16 h-24 rounded-lg bg-slate-950 relative border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer selection:bg-transparent"
                                title="Click to view story slide in simulated player modal"
                              >
                                {snap.mediaType === "VIDEO" ? (
                                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950">
                                    <video 
                                      src={snap.url} 
                                      muted 
                                      className="w-full h-full object-cover opacity-80"
                                    />
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                      <Video className="w-5 h-5 text-fuchsia-400 drop-shadow" />
                                    </div>
                                  </div>
                                ) : (
                                  <img 
                                    src={snap.url} 
                                    alt="Snap slide" 
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover opacity-80"
                                  />
                                )}
                                
                                {/* Overlay Index number sticker */}
                                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/75 border border-white/10 text-[9px] font-black leading-none text-white select-none">
                                  #{index + 1}
                                </span>
                              </div>

                              {/* Absolute floating checkbox */}
                              <div className="absolute -top-1.5 -left-1.5 z-10">
                                <label className="flex items-center justify-center w-5 h-5 rounded-full bg-slate-900 border border-white/10 cursor-pointer shadow shadow-black/80 hover:scale-110 active:scale-95 transition-all">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => handleToggleSelectSnap(snap.id)}
                                    className="accent-pink-500 w-3 h-3 cursor-pointer rounded"
                                    title="Select for batch download"
                                  />
                                </label>
                              </div>
                            </div>

                            <div className="flex-1 min-w-0 flex flex-col justify-between">
                              <div>
                                <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-black tracking-wider uppercase font-mono ${snap.mediaType === "VIDEO" ? "bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20" : "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"}`}>
                                    {snap.mediaType}
                                  </span>
                                  {snap.duration > 0 && (
                                    <span className="text-[10px] text-slate-400 font-mono">
                                      {snap.duration.toFixed(1)}s
                                    </span>
                                  )}
                                  
                                  {/* Hover Tech specs Info Indicator */}
                                  <div className="relative group/tooltip flex items-center">
                                    <span className="text-[9px] cursor-help px-1 bg-slate-950/60 text-slate-400 hover:text-pink-400 border border-white/5 hover:border-pink-500/25 rounded font-mono flex items-center gap-0.5 py-0.5 transition-colors">
                                      <Info className="w-2.5 h-2.5" />
                                      <span>Specs</span>
                                    </span>
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 pointer-events-none opacity-0 group-hover/tooltip:opacity-100 transition-opacity duration-200 bg-slate-950 border border-white/10 text-[10px] text-slate-200 font-mono rounded-lg p-2.5 whitespace-nowrap shadow-2xl z-30 flex flex-col gap-1">
                                      <div className="text-pink-400 font-bold border-b border-white/5 pb-1">Technical Specs</div>
                                      <div>Resolution: <span className="text-white font-semibold">{snap.width && snap.height ? `${snap.width}x${snap.height}` : "1080x1920"}</span></div>
                                      <div>Est. Size: <span className="text-white font-semibold">{snap.sizeBytes ? formatSizeBytes(snap.sizeBytes) : "320 KB"}</span></div>
                                      <div>Format: <span className="text-white font-semibold">{snap.mediaType === "VIDEO" ? "MP4 (H.264)" : "JPEG"}</span></div>
                                    </div>
                                  </div>
                                </div>

                                {snap.caption ? (
                                  <div className="text-xs text-slate-300 font-semibold leading-relaxed italic mb-1 font-sans">
                                    <p className={expandedCardCaptions.has(snap.id) ? "" : "line-clamp-2"}>
                                      &ldquo;{snap.caption}&rdquo;
                                    </p>
                                    {snap.caption.length > 70 && (
                                      <button
                                        type="button"
                                        onClick={() => toggleCaptionExpanded(snap.id)}
                                        className="text-[10px] text-pink-400 hover:text-pink-300 font-extrabold focus:outline-none transition-colors border-0 bg-transparent py-0.5 px-0 mt-1 cursor-pointer flex items-center"
                                      >
                                        {expandedCardCaptions.has(snap.id) ? "Read Less" : "Read More"}
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <p className="text-xs text-slate-500 font-semibold italic mb-1 font-sans">
                                    No overlay caption
                                  </p>
                                )}
                              </div>

                              <div 
                                className="text-[9px] text-pink-400 group-hover:text-pink-300 font-bold flex items-center gap-1 select-none font-mono mt-1 cursor-help transition-colors"
                                title={`Original Post Time: ${snap.timestamp > 0 ? new Date(snap.timestamp * 1000).toLocaleString() : "Recently active"}`}
                              >
                                <Clock className="w-3 h-3 text-pink-400/80 animate-pulse shrink-0" />
                                <span className="truncate">{formatSnapTimestamp(snap.timestamp)}</span>
                              </div>
                            </div>
                          </div>

                          {/* Quick Actions Footer bar - launches popover player modal */}
                          <div className="bg-slate-950/80 px-3.5 py-2 border-t border-white/5 flex items-center justify-between font-sans">
                            <button
                              onClick={() => {
                                  setCurrentSnapIndex(index);
                                  setProgress(0);
                                  setIsPlaying(true);
                                  setIsPlayerOpen(true);
                                  scrollToSnapCard(snap.id);
                              }}
                              className={`text-xs font-bold leading-none py-1.5 px-2.5 rounded hover:bg-pink-500/10 transition-all cursor-pointer flex items-center gap-1.5 ${isCurrent ? "text-pink-400" : "text-slate-400 hover:text-slate-200"}`}
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>{isCurrent ? "Playing slide" : "Preview slide"}</span>
                            </button>

                            {/* Direct Share triggers */}
                            <button
                              onClick={() => handleShareSnap(snap)}
                              className="text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-white/5 hover:border-pink-500/20 py-1.5 px-2 rounded.5 font-bold transition-all cursor-pointer flex items-center gap-1 ml-auto mr-2"
                              title="Share or copy direct snap link"
                            >
                              <Share2 className="w-3.5 h-3.5 text-pink-400" />
                              <span>Share</span>
                            </button>

                            <button
                              id={`download_snap_${snap.id}`}
                              onClick={() => triggerSingleDownload(snap, data.user.username || username)}
                              disabled={isDownloading}
                              className={`px-3 py-1.5 rounded text-xs font-black transition-all cursor-pointer flex items-center gap-1 ${isLoaded ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-slate-900/40 text-slate-200 hover:text-white border border-white/5 hover:border-pink-500/30 hover:bg-pink-400/5 hover:scale-[1.02] active:scale-95"}`}
                            >
                              {isDownloading ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : isLoaded ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Download className="w-3.5 h-3.5 text-pink-400" />
                              )}
                              <span>{isDownloading ? "Saving..." : isLoaded ? "Saved" : "Save file"}</span>
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>

                {/* Right/Side Column: Geographic Location Intelligence Report Card */}
                <div className="lg:col-span-4 flex flex-col gap-6">
                  
                  {/* Geographic Intelligence Card */}
                  <div className="w-full bg-slate-900/35 border border-white/5 rounded-2xl p-5 backdrop-blur-xl shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-pink-500/5 rounded-full blur-2xl pointer-events-none" />
                    
                    <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-white/5 font-display">
                      <span className="p-1.5 bg-pink-500/10 text-pink-400 rounded-lg border border-pink-500/15 relative flex items-center justify-center">
                        <MapPin className="w-4 h-4" />
                        <span className="absolute inset-0 bg-pink-400/20 rounded-lg animate-ping opacity-60" />
                      </span>
                      <div>
                        <h3 className="font-bold text-white text-sm">Geographic Location Report</h3>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-sans">Scraped geodata & hotspots</p>
                      </div>
                    </div>

                    {/* Coordinates Radar Dashboard block */}
                    <div className="relative w-full h-28 bg-slate-950/60 rounded-xl border border-white/5 flex items-center justify-center overflow-hidden mb-4 p-3 font-mono text-[10px]">
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(236,72,153,0.1)_0%,transparent_70%)] animate-pulse" />
                      {/* Grid overlay */}
                      <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,rgba(255,255,255,0.1)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.1)_1px,transparent_1px)] bg-[size:16px_16px]" />
                      
                      {/* Radar signal waves */}
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full border border-pink-500/20 flex items-center justify-center animate-ping duration-[2000ms]" />
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border border-pink-500/10 flex items-center justify-center animate-ping duration-[4000ms]" />
                      
                      <div className="z-10 text-center space-y-1">
                        <span className="inline-block text-[8px] font-black px-1.5 py-0.5 bg-pink-500/10 text-pink-400 border border-pink-500/25 rounded uppercase tracking-wider mb-1 animate-pulse select-none">
                          GPS ACTIVE DETECTED
                        </span>
                        {filteredSnaps.length > 0 && filteredSnaps[currentSnapIndex]?.location ? (
                          <>
                            <p className="text-white font-extrabold max-w-[220px] truncate text-xs">{filteredSnaps[currentSnapIndex].location?.name}</p>
                            <p className="text-slate-400 font-bold text-[9px] mt-0.5">
                              LAT: {filteredSnaps[currentSnapIndex].location?.lat?.toFixed(5)} &bull; LNG: {filteredSnaps[currentSnapIndex].location?.lng?.toFixed(5)}
                            </p>
                          </>
                        ) : (
                          <p className="text-slate-500 italic">Positioning coordinates...</p>
                        )}
                      </div>
                    </div>

                    {/* Hotspot tracking list */}
                    <div className="space-y-2.5">
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block font-sans">Identified Hotspots ({Array.from(new Set(filteredSnaps.map(s => s.location?.name))).filter(Boolean).length})</span>
                      <div className="max-h-48 overflow-y-auto space-y-1.5 scrollbar-thin pr-1 pb-1">
                        {Array.from(new Map(filteredSnaps.map(s => [s.location?.name, s.location])).values()).map((locVal, idx) => {
                          const loc = locVal as { name: string; lat: number; lng: number } | undefined;
                          if (!loc) return null;
                          const count = filteredSnaps.filter(s => s.location?.name === loc.name).length;
                          const isActive = filteredSnaps[currentSnapIndex]?.location?.name === loc.name;
                          
                          return (
                            <button 
                              key={`${loc.name}_${idx}`}
                              onClick={() => {
                                const matchedIndex = filteredSnaps.findIndex(s => s.location?.name === loc.name);
                                if (matchedIndex !== -1) {
                                  setCurrentSnapIndex(matchedIndex);
                                  setProgress(0);
                                  setIsPlaying(true);
                                  setIsPlayerOpen(true);
                                  scrollToSnapCard(filteredSnaps[matchedIndex].id);
                                }
                              }}
                              className={`w-full p-2.5 rounded-lg border text-xs flex items-center justify-between transition-all text-left cursor-pointer ${isActive ? "bg-fuchsia-500/10 border-fuchsia-500/30 text-white" : "bg-slate-950/40 border-white/5 text-slate-300 hover:bg-pink-500/5 hover:border-pink-500/15"}`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <MapPin className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-pink-400 animate-bounce" : "text-slate-500"}`} />
                                <div className="truncate text-left">
                                  <p className="font-extrabold truncate text-slate-200">{loc.name}</p>
                                  <p className="text-[9px] text-slate-500 font-mono leading-none mt-0.5">
                                    {loc.lat?.toFixed(3)}&deg;N, {loc.lng?.toFixed(3)}&deg;W
                                  </p>
                                </div>
                              </div>
                              <span className={`text-[9px] font-black shrink-0 px-2 py-0.5 bg-slate-900 text-slate-400 border border-white/5 rounded-full ${isActive ? "bg-pink-500 border-pink-500 text-white" : ""}`}>
                                {count} {count === 1 ? "snap" : "snaps"}
                              </span>
                            </button>
                          );
                        })}
                        {Array.from(new Set(filteredSnaps.map(s => s.location?.name))).filter(Boolean).length === 0 && (
                          <div className="text-center py-4 text-slate-500 text-xs italic">
                            No location coordinates scraped.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Device simulator popover launcher helper note */}
                  <div className="bg-slate-900/20 border border-white/5 rounded-2xl p-4 text-xs text-slate-400 flex flex-col gap-2">
                    <span className="font-bold text-white flex items-center gap-1.5 font-display text-sm">
                      <Sparkles className="w-4 h-4 text-pink-400" />
                      Overlay Story Simulator
                    </span>
                    <p className="leading-relaxed font-light font-sans text-xs text-slate-400">
                      Clicking any story card or preview play button launches our interactive **Snapchat Story Simulator** inside a popover floating modal overlay. Navigate swiftly using global keyboard listeners or screen clicks!
                    </p>
                  </div>

                  {/* Safely encapsulate and hide redundant old secondary elements */}
                  <div className="hidden opacity-0 pointer-events-none select-none w-0 h-0 overflow-hidden">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-bold text-white font-display">Active Story Snaps</h3>
                      <span className="text-pink-400 text-xs font-semibold bg-pink-500/10 px-2.5 py-0.5 rounded-full border border-pink-500/20">
                        {filteredSnaps.length} found
                      </span>
                    </div>

                    {/* Filter Type Segment Selector */}
                    <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
                      <button
                        onClick={() => { setFilterType("ALL"); setCurrentSnapIndex(0); }}
                        className={`text-xs px-2.5 py-1 rounded font-semibold cursor-pointer transition-all ${filterType === "ALL" ? "bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white font-bold shadow-md shadow-pink-500/10" : "text-slate-400 hover:text-white"}`}
                      >
                        All
                      </button>
                      <button
                        onClick={() => { setFilterType("VID"); setCurrentSnapIndex(0); }}
                        className={`text-xs px-2.5 py-1 rounded font-semibold cursor-pointer transition-all flex items-center gap-1 ${filterType === "VID" ? "bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white font-bold shadow-md shadow-pink-500/10" : "text-slate-400 hover:text-white"}`}
                      >
                        <Video className="w-3 h-3" /> Videos
                      </button>
                      <button
                        onClick={() => { setFilterType("IMG"); setCurrentSnapIndex(0); }}
                        className={`text-xs px-2.5 py-1 rounded font-semibold cursor-pointer transition-all flex items-center gap-1 ${filterType === "IMG" ? "bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white font-bold shadow-md shadow-pink-500/10" : "text-slate-400 hover:text-white"}`}
                      >
                        <ImageIcon className="w-3 h-3" /> Images
                      </button>
                    </div>
                  </div>

                  {/* Mass Downloader Header controls */}
                  <div className="bg-slate-900/30 backdrop-blur-md border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow shadow-fuchsia-500/5">
                    <div>
                      <h4 className="font-bold text-slate-200 text-sm font-display">Download Queue Manager</h4>
                      <p className="text-slate-400 text-xs mt-0.5">
                        Download all current story files simultaneously using our safe proxy routing engine.
                      </p>
                    </div>

                    <button
                      onClick={handleDownloadAllFiltered}
                      disabled={filteredSnaps.length === 0}
                      className="w-full sm:w-auto px-4 py-2.5 bg-gradient-to-r from-fuchsia-600 to-pink-500 hover:from-fuchsia-500 hover:to-pink-400 text-white font-black rounded-lg text-xs cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-pink-500/10 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download All Snaps ({filteredSnaps.length})</span>
                    </button>
                  </div>

                  {/* Snaps Cards list */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {filteredSnaps.map((snap, index) => {
                      const isLoaded = downloadedIds.has(snap.id);
                      const isDownloading = downloadingIds.has(snap.id);
                      const isCurrent = index === currentSnapIndex;

                      return (
                        <div
                          key={snap.id}
                          className={`bg-slate-900/40 backdrop-blur-md border overflow-hidden rounded-xl group transition-all flex flex-col justify-between hover:scale-[1.01] duration-300 ${isCurrent ? "border-pink-500/60 bg-pink-500/5 ring-1 ring-pink-500/20 shadow-[0_0_15px_rgba(236,72,153,0.1)]" : "border-white/5 hover:border-pink-500/20 hover:bg-pink-500/5"}`}
                        >
                          <div className="p-3.5 flex gap-4">
                            {/* Snap Media Thumbnail/Preview circle */}
                            <div 
                              onClick={() => {
                                  setCurrentSnapIndex(index);
                                  setProgress(0);
                                }}
                              className="w-16 h-24 rounded-lg bg-slate-950 relative border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer selection:bg-transparent"
                            >
                              {snap.mediaType === "VIDEO" ? (
                                <div className="absolute inset-0 flex items-center justify-center bg-slate-950">
                                  <video 
                                    src={snap.url} 
                                    muted 
                                    className="w-full h-full object-cover opacity-80"
                                  />
                                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                    <Video className="w-5 h-5 text-fuchsia-400 drop-shadow" />
                                  </div>
                                </div>
                              ) : (
                                <img 
                                  src={snap.url} 
                                  alt="Snap slide" 
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover opacity-80"
                                />
                              )}
                              
                              {/* Overlay Index number sticker */}
                              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/75 border border-white/10 text-[9px] font-black leading-none text-white select-none">
                                #{index + 1}
                              </span>
                            </div>

                            <div className="flex-1 min-w-0 flex flex-col justify-between">
                              <div>
                                <div className="flex items-center gap-1.5 mb-1">
                                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-black tracking-wider uppercase font-mono ${snap.mediaType === "VIDEO" ? "bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20" : "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"}`}>
                                    {snap.mediaType}
                                  </span>
                                  {snap.duration > 0 && (
                                    <span className="text-[10px] text-slate-405 font-mono">
                                      {snap.duration.toFixed(1)}s
                                    </span>
                                  )}
                                </div>

                                <p className="text-xs text-slate-300 font-semibold line-clamp-2 leading-relaxed italic mb-1">
                                  {snap.caption ? `"${snap.caption}"` : "No overlay caption"}
                                </p>
                              </div>

                              <div className="text-[9px] text-slate-500 font-bold flex items-center gap-1 select-none font-mono">
                                <Clock className="w-3 h-3 text-slate-500" />
                                {snap.timestamp > 0 ? new Date(snap.timestamp * 1000).toLocaleString() : "Recently active"}
                              </div>
                            </div>
                          </div>

                          {/* Quick Actions Footer bar */}
                          <div className="bg-slate-950/80 px-3.5 py-2 border-t border-white/5 flex items-center justify-between">
                            <button
                              onClick={() => {
                                  setCurrentSnapIndex(index);
                                  setProgress(0);
                                  setIsPlaying(true);
                                }}
                              className={`text-xs font-bold leading-none py-1.5 px-2.5 rounded hover:bg-pink-500/10 transition-all cursor-pointer flex items-center gap-1 ${isCurrent ? "text-pink-400" : "text-slate-400 hover:text-slate-200"}`}
                            >
                              <Play className="w-3 h-3" />
                              <span>{isCurrent ? "Playing slide" : "Preview slide"}</span>
                            </button>

                            <button
                              id={`download_snap_${snap.id}`}
                              onClick={() => triggerSingleDownload(snap, data.user.username || username)}
                              disabled={isDownloading}
                              className={`px-3 py-1.5 rounded text-xs font-black transition-all cursor-pointer flex items-center gap-1 ${isLoaded ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-slate-900/40 text-slate-200 hover:text-white border border-white/5 hover:border-pink-500/30 hover:bg-pink-400/5 hover:scale-[1.02] active:scale-95"}`}
                            >
                              {isDownloading ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : isLoaded ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Download className="w-3.5 h-3.5 text-pink-400" />
                              )}
                              <span>{isDownloading ? "Saving..." : isLoaded ? "Saved" : "Save file"}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                </div>

              </div>
            )}

            {/* Story duration distribution analytics block */}
            {data && data.stories.length > 0 && (
              <motion.section 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full bg-slate-900/35 border border-white/5 rounded-2xl p-6 backdrop-blur-xl shadow shadow-fuchsia-500/[0.01]"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pb-4 border-b border-white/5">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2 bg-gradient-to-tr from-fuchsia-600/10 to-pink-500/10 text-pink-400 rounded-xl border border-pink-500/15">
                      <BarChart2 className="w-5 h-5 text-pink-400" />
                    </span>
                    <div>
                      <h3 className="text-lg font-bold text-white font-display">Story Analytics Summary</h3>
                      <p className="text-xs text-slate-400 mt-0.5">Distribution of story durations, contrasting video playback vs image timing.</p>
                    </div>
                  </div>

                  {/* Summary badges */}
                  <div className="flex flex-wrap gap-2 text-xs">
                    <div className="bg-slate-950 px-3 py-1.5 rounded-lg border border-white/5 flex items-center gap-1.5">
                      <span className="text-slate-400 font-light font-sans">Total Duration:</span>
                      <strong className="text-white font-black font-mono">{data.stories.reduce((acc, s) => acc + (s.mediaType === "VIDEO" ? s.duration : 5), 0).toFixed(1)}s</strong>
                    </div>
                    <div className="bg-slate-950 px-3 py-1.5 rounded-lg border border-white/5 flex items-center gap-1.5">
                      <span className="text-slate-400 font-light font-sans">Avg Duration:</span>
                      <strong className="text-white font-black font-mono">
                        {(data.stories.reduce((acc, s) => acc + (s.mediaType === "VIDEO" ? s.duration : 5), 0) / data.stories.length).toFixed(1)}s
                      </strong>
                    </div>
                    <div className="bg-slate-950 px-3 py-1.5 rounded-lg border border-white/5 flex items-center gap-1.5">
                      <span className="font-light font-sans text-fuchsia-400">Videos:</span>
                      <strong className="text-fuchsia-400 font-black font-mono">{data.stories.filter(s => s.mediaType === "VIDEO").length}</strong>
                    </div>
                    <div className="bg-slate-950 px-3 py-1.5 rounded-lg border border-white/5 flex items-center gap-1.5">
                      <span className="font-light font-sans text-indigo-400">Images:</span>
                      <strong className="text-indigo-400 font-black font-mono">{data.stories.filter(s => s.mediaType === "IMAGE").length}</strong>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  {/* Left Column: Recharts Bar Chart */}
                  <div className="lg:col-span-8 h-72 w-full bg-slate-950/40 p-4 rounded-xl border border-white/5 flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart 
                        data={data.stories.map((snap, idx) => ({
                          name: `Slide ${idx + 1}`,
                          duration: snap.mediaType === "VIDEO" ? (snap.duration || 10) : 5,
                          mediaType: snap.mediaType,
                        }))}
                        margin={{ top: 15, right: 10, left: -20, bottom: 5 }}
                      >
                        <XAxis 
                          dataKey="name" 
                          stroke="#94a3b8" 
                          fontSize={10} 
                          tickLine={false} 
                          axisLine={false} 
                        />
                        <YAxis 
                          stroke="#94a3b8" 
                          fontSize={10}
                          tickLine={false} 
                          axisLine={false}
                          unit="s"
                        />
                        <Tooltip
                          cursor={{ fill: "rgba(236, 72, 153, 0.05)" }}
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const d = payload[0].payload;
                              return (
                                <div className="bg-slate-900 border border-white/10 p-3 rounded-lg shadow-xl text-xs space-y-1">
                                  <p className="font-extrabold text-white text-[12px]">{d.name}</p>
                                  <p className="flex items-center gap-1.5">
                                    <span className="text-slate-400">Duration:</span>
                                    <strong className="text-pink-400 font-black">{d.duration.toFixed(1)} seconds</strong>
                                  </p>
                                  <p className="flex items-center gap-1.5">
                                    <span className="text-slate-400 font-sans">Media Type:</span>
                                    <strong className={`font-mono text-[10px] uppercase font-semibold ${d.mediaType === "VIDEO" ? "text-fuchsia-400" : "text-indigo-400"}`}>{d.mediaType}</strong>
                                  </p>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Bar 
                          dataKey="duration" 
                          radius={[4, 4, 0, 0]} 
                          maxBarSize={45}
                        >
                          {data.stories.map((snap, idx) => (
                            <Cell 
                              key={`cell-${idx}`} 
                              fill={snap.mediaType === "VIDEO" ? "#ec4899" : "#6366f1"} 
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Right Column: Key Takeaways & Descriptions */}
                  <div className="lg:col-span-4 self-stretch flex flex-col justify-between p-4 bg-slate-950/20 rounded-xl border border-white/5 text-xs gap-4 leading-relaxed font-light">
                    <div>
                      <h4 className="font-bold text-slate-200 text-sm mb-2 font-display">Aesthetic Breakdown:</h4>
                      <div className="space-y-4">
                        <div className="flex items-start gap-2.5">
                          <span className="w-2.5 h-2.5 bg-fuchsia-500 rounded-full shrink-0 mt-1" />
                          <div>
                            <strong className="text-slate-200 block font-semibold mb-0.5">Video Stories (Fuchsia)</strong>
                            <p className="text-slate-400 text-[11px]">Videos retain their original full playback stream durations. Our media player simulates playback accordingly.</p>
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full shrink-0 mt-1" />
                          <div>
                            <strong className="text-slate-200 block font-semibold mb-0.5">Static Snapshots (Indigo)</strong>
                            <p className="text-slate-400 text-[11px]">Images are locked to standard 5.0 seconds as Snapchat's default public preview frame length.</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-3 bg-fuchsia-500/5 rounded-lg border border-fuchsia-500/10 text-[11px] font-medium text-pink-400">
                      💡 <em>Press Left/Right arrow keys or Spacebar on desktop to scroll and play/pause storytelling slides at any time!</em>
                    </div>
                  </div>
                </div>
              </motion.section>
            )}

          </div>
        )}

        {/* Explainers / Informational panels */}
        <section className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-900/20 backdrop-blur-md border border-white/5 p-6 rounded-2xl shadow shadow-fuchsia-500/[0.01]">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-fuchsia-500/10 text-fuchsia-400 shadow-[0_0_10px_rgba(236,72,153,0.1)]">
                <Sparkles className="w-4 h-4" />
              </span>
              <h4 className="font-bold text-white text-sm font-display">Real Snapchat scraper</h4>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed font-light">
              This application interacts directly with Snapchat's open public directory server. It processes active dynamic profiles and fetches content in high definition.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.15)]">
                <Download className="w-4 h-4" />
              </span>
              <h4 className="font-bold text-white text-sm font-display">Secure Download Proxy</h4>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed font-light">
              Snapchat files are locked behind security controls. Our Express backend acts as an authenticated secure media pipeline to stream media files directly into your downloads folder.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.15)]">
                <Info className="w-4 h-4" />
              </span>
              <h4 className="font-bold text-white text-sm font-display">Public Content Only</h4>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed font-light">
              Snapchat's design guarantees user privacy. Only public verified creators, public business stars, or profile highlights that have been voluntarily made public are accessible.
            </p>
          </div>
        </section>

      </main>

      {/* Elegant minimalist footer */}
      <footer className="mt-auto py-6 border-t border-slate-900/85 text-center text-xs text-slate-500 z-10 flex flex-col justify-center items-center gap-1 select-none font-light">
        <div>Snapchat Story Downloader &copy; {new Date().getFullYear()}</div>
        <div className="text-slate-600 font-light">This utility tool acts as a media downloader proxy and is for educational purposes only.</div>
      </footer>

      {/* Sliding Sidebar Drawer */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            {/* Dark Backdrop overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 pointer-events-auto"
            />

            {/* Main Drawer Body container */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-slate-950 border-l border-white/10 z-50 p-6 shadow-2xl flex flex-col gap-6 overflow-y-auto selection:bg-pink-500"
            >
              {/* Header section */}
              <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-pink-400" />
                  <h3 className="text-lg font-bold text-white font-display">Activity & History</h3>
                </div>
                <button
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-1 px-1.5 hover:bg-white/10 text-slate-400 hover:text-white rounded transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* User Account Panel Block inside Sidebar */}
              <div className="bg-slate-900/40 p-4 rounded-xl border border-white/5 space-y-3 shrink-0">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-pink-400" />
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">Account Hub</h4>
                </div>

                {currentUser ? (
                  <div className="space-y-3 text-xs">
                    <p className="text-slate-300">
                      Logged in as <strong className="text-white">@{currentUser.username}</strong>
                    </p>
                    <button
                      onClick={() => {
                        handleLogout();
                      }}
                      className="w-full py-2 bg-rose-950/30 hover:bg-rose-900/30 text-rose-400 hover:text-rose-300 border border-rose-900/40 rounded-lg text-xs font-bold transition-all cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 text-xs">
                    <p className="text-slate-400 leading-relaxed font-light">
                      Sign in to associate your searches and securely save records on the server.
                    </p>
                    <button
                      onClick={() => {
                        setAuthError(null);
                        setAuthSuccess(null);
                        setAuthUsername("");
                        setAuthPassword("");
                        setAuthMode("login");
                        setIsAuthOpen(true);
                      }}
                      className="w-full py-2 bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer hover:opacity-90 flex items-center justify-center gap-1.5"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Sign In / Create Account</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Recent Searches (last 8) */}
              <div className="space-y-3 shrink-0">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Recent Profiles ({recentSearches.length})</h4>
                  {recentSearches.length > 0 && (
                    <div className="flex items-center gap-1.5 select-none">
                      <button
                        onClick={handleClearOlderThan7Days}
                        className="text-[10px] text-pink-400 hover:text-pink-300 hover:underline cursor-pointer transition-all font-semibold"
                        title="Clear history results older than 7 days"
                      >
                        Clear &gt;7d
                      </button>
                      <span className="text-[10px] text-slate-800">|</span>
                      <button
                        onClick={() => {
                          setRecentSearches([]);
                          localStorage.removeItem("snap_recent_searches");
                          showToast("Cleared profile search history", "info");
                        }}
                        className="text-[10px] text-slate-500 hover:text-rose-400 hover:underline cursor-pointer transition-all"
                      >
                        Clear All
                      </button>
                    </div>
                  )}
                </div>

                {recentSearches.length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-2 font-light">No profiles searched yet.</p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {recentSearches.map((searched, idx) => (
                      <button
                        key={`${searched.username}_${idx}`}
                        onClick={() => {
                          setInputValue(searched.username);
                          handleSearch(searched.username);
                          setIsSidebarOpen(false);
                        }}
                        className="w-full px-3.5 py-2.5 bg-slate-900/30 hover:bg-pink-500/5 text-slate-300 hover:text-pink-400 border border-white/5 hover:border-pink-500/20 rounded-xl text-xs text-left font-bold transition-all flex items-center justify-between cursor-pointer group"
                      >
                        <span className="truncate">@{searched.username}</span>
                        <Search className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-all text-pink-400" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Download History list */}
              <div className="space-y-3 flex-1 flex flex-col min-h-0">
                <div className="flex items-center justify-between pb-1 border-b border-white/5 shrink-0">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Download History ({downloadHistory.length})</h4>
                  {downloadHistory.length > 0 && (
                    <button
                      onClick={() => {
                        setDownloadHistory([]);
                        localStorage.removeItem("snap_download_history");
                        showToast("Cleared download history log", "info");
                      }}
                      className="text-[10px] text-slate-500 hover:text-rose-400 hover:underline cursor-pointer flex items-center gap-1 transition-all"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clean Log</span>
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2 min-h-0 scrollbar-thin">
                  {downloadHistory.length === 0 ? (
                    <p className="text-xs text-slate-500 italic py-2 font-light">No files downloaded yet.</p>
                  ) : (
                    downloadHistory.map((log) => (
                      <div
                        key={log.id}
                        className="p-3 bg-slate-900/40 border border-white/5 rounded-xl text-xs space-y-1.5 flex flex-col relative group hover:border-pink-500/10"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-bold text-white truncate shadow-sm">@{log.username}</span>
                          <span className={`text-[8px] px-1.5 py-0.5 rounded font-black tracking-wider uppercase font-mono ${log.mediaType === "VIDEO" ? "bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20" : "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"}`}>
                            {log.mediaType}
                          </span>
                        </div>
                        {log.caption && (
                          <p className="text-slate-400 text-[11px] leading-relaxed line-clamp-1 italic">
                            "{log.caption}"
                          </p>
                        )}
                        <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[10px] text-slate-500">
                          <span className="font-mono">{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                          <a
                            href={`/api/download?url=${encodeURIComponent(log.mediaUrl)}&filename=${encodeURIComponent(`${log.username}_re_${log.snapId}.${log.mediaType === "VIDEO" ? "mp4" : "jpg"}`)}`}
                            download
                            className="text-pink-400 hover:text-pink-300 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                            <span>Re-save</span>
                          </a>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* User Login/Signup Dialog Modal */}
      <AnimatePresence>
        {isAuthOpen && (
          <>
            {/* Modal glass backdrop background */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAuthOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 pointer-events-auto"
            />

            {/* Modal Dialog Body container */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed inset-x-4 top-[15%] md:top-[20%] mx-auto max-w-sm bg-slate-950 border border-white/10 rounded-2xl z-50 p-6 shadow-2xl flex flex-col gap-5 text-left font-sans"
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <User className="w-5 h-5 text-pink-400" />
                  <h3 className="text-base font-extrabold text-white font-display">
                    {authMode === "login" ? "Welcome back!" : "Create Creator Account"}
                  </h3>
                </div>
                <button
                  onClick={() => setIsAuthOpen(false)}
                  className="p-1 px-1.5 hover:bg-white/10 text-slate-400 hover:text-white rounded transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {authError && (
                <div className="p-3 bg-rose-950/20 border border-rose-900/50 rounded-lg text-xs text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              {authSuccess && (
                <div className="p-3 bg-emerald-950/20 border border-emerald-950/50 rounded-lg text-xs text-emerald-300 flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{authSuccess}</span>
                </div>
              )}

              <form onSubmit={handleAuthAction} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Username</label>
                  <input
                    type="text"
                    required
                    value={authUsername}
                    onChange={(e) => setAuthUsername(e.target.value)}
                    placeholder="Enter unique username..."
                    className="w-full px-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500 focus:border-transparent text-xs text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Password</label>
                  <input
                    type="password"
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Minimum 6 characters..."
                    className="w-full px-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500 focus:border-transparent text-xs text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isAuthLoading}
                  className="w-full py-2.5 bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white font-extrabold text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 hover:opacity-95 disabled:opacity-50"
                >
                  {isAuthLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : authMode === "login" ? (
                    <LogIn className="w-3.5 h-3.5" />
                  ) : (
                    <UserPlus className="w-3.5 h-3.5" />
                  )}
                  <span>{isAuthLoading ? "Verifying..." : authMode === "login" ? "Sign In Successfully" : "Register Account"}</span>
                </button>
              </form>

              <div className="pt-3 border-t border-white/10 text-center text-[11px] text-slate-400">
                {authMode === "login" ? (
                  <p>
                    Don't have an authentication account?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("register");
                        setAuthError(null);
                        setAuthSuccess(null);
                        setAuthUsername("");
                        setAuthPassword("");
                      }}
                      className="text-pink-400 font-extrabold hover:underline cursor-pointer"
                    >
                      Sign Up Here
                    </button>
                  </p>
                ) : (
                  <p>
                    Already have an authentication account?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("login");
                        setAuthError(null);
                        setAuthSuccess(null);
                        setAuthUsername("");
                        setAuthPassword("");
                      }}
                      className="text-pink-400 font-extrabold hover:underline cursor-pointer"
                    >
                      Sign In Here
                    </button>
                  </p>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Keyboard Shortcuts and Help Modal Dialog */}
      <AnimatePresence>
        {isHelpOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsHelpOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 pointer-events-auto"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 15 }}
              transition={{ type: "spring", duration: 0.35 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-slate-950 border border-white/10 rounded-2xl p-6 shadow-2xl z-50 flex flex-col gap-5 font-sans"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Keyboard className="w-5 h-5 text-pink-400 font-bold" />
                  <h3 className="text-base font-extrabold text-white">Keyboard Controls & Help</h3>
                </div>
                <button
                  onClick={() => setIsHelpOpen(false)}
                  className="p-1 px-1.5 hover:bg-white/10 text-slate-400 hover:text-white rounded transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3.5 text-xs text-slate-300">
                <p className="leading-relaxed font-light">
                  Enhance your Snapchat story viewing experience. The active slide viewer modal binds several physical keyboard shortcuts for rapid, seamless browsing:
                </p>

                <div className="grid grid-cols-1 gap-2.5 pt-1">
                  <div className="flex items-center justify-between p-2.5 bg-slate-900/60 border border-white/5 rounded-xl">
                    <span className="font-extrabold text-slate-100">Next Slide</span>
                    <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 text-slate-200 font-mono text-[10px] rounded shadow-md">Right Arrow</kbd>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-900/60 border border-white/5 rounded-xl">
                    <span className="font-extrabold text-slate-100">Previous Slide</span>
                    <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 text-slate-200 font-mono text-[10px] rounded shadow-md">Left Arrow</kbd>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-900/60 border border-white/5 rounded-xl">
                    <span className="font-extrabold text-slate-100">Play / Pause</span>
                    <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 text-slate-200 font-mono text-[10px] rounded shadow-md">Spacebar</kbd>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-900/60 border border-white/5 rounded-xl">
                    <span className="font-extrabold text-slate-100">Close Player / Modals</span>
                    <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 text-slate-200 font-mono text-[10px] rounded shadow-md">Escape</kbd>
                  </div>
                </div>

                <div className="p-3 bg-fuchsia-500/5 border border-fuchsia-500/10 rounded-xl text-[11px] leading-relaxed text-slate-400 mt-2 select-none">
                  <span className="text-pink-400 font-bold block mb-1">💡 Keyboard-to-Component Auto-Centering</span>
                  Pressing key commands automatically updates your story playback, loads adjacent slides, and auto-scrolls the corresponding card into view behind the scenes.
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                className="w-full py-2.5 mt-2 bg-slate-900 hover:bg-slate-850 text-slate-300 font-bold text-xs rounded-xl border border-white/10 transition-all cursor-pointer"
              >
                Dismiss Help Panel
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Snapchat Simulated Story Player Popover Modal */}
      <AnimatePresence>
        {isPlayerOpen && activeSnap && (
          <>
            {/* Blurry dark background overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsPlayerOpen(false)}
              className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 pointer-events-auto"
            />

            {/* Main Player Frame */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "smooth", duration: 0.25 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
            >
              <div className="w-full max-w-[420px] aspect-[9/16] bg-slate-950 rounded-[32px] border-4 border-slate-800 shadow-2xl relative overflow-hidden flex flex-col justify-between pointer-events-auto shadow-pink-500/10">
                {/* Snapchat Native Segment Timelines at top */}
                <div className="absolute top-4 inset-x-4 z-20 flex gap-1 select-none">
                  {filteredSnaps.map((_s, idx) => {
                    let fillPercent = 0;
                    if (idx < currentSnapIndex) fillPercent = 100;
                    else if (idx === currentSnapIndex) fillPercent = progress;

                    return (
                      <div key={idx} className="h-1 flex-1 bg-slate-800/80 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-fuchsia-400 to-pink-400 rounded-full transition-all duration-[60ms] ease-out"
                          style={{ width: `${fillPercent}%` }}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Top Control Bar containing profile meta and close command */}
                <div className="absolute top-7 inset-x-4 z-20 flex items-center justify-between pointer-events-auto">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-pink-500 flex items-center justify-center text-white font-black text-sm border border-white/25 shadow-md shrink-0 uppercase">
                      {username ? username.substring(0, 2) : "SC"}
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-white leading-none">@{username || "snap_creator"}</h4>
                      <p className="text-[9px] text-pink-300 font-bold leading-none mt-1 font-mono">
                        {formatSnapTimestamp(activeSnap.timestamp)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur px-2 py-1 rounded-xl border border-white/10">
                    {/* Active slide index text */}
                    <span className="text-[10px] font-mono text-slate-300 font-bold">
                      {currentSnapIndex + 1}/{filteredSnaps.length}
                    </span>
                    <button
                      onClick={() => setIsPlayerOpen(false)}
                      className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                      title="Close player"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Main Media Stage viewport */}
                <div className="absolute inset-0 bg-slate-950 flex items-center justify-center">
                  {activeSnap.mediaType === "VIDEO" ? (
                    <video
                      ref={videoRef}
                      src={activeSnap.url}
                      autoPlay
                      playsInline
                      muted={isMuted}
                      loop={false}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={activeSnap.url}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover select-none"
                      alt={activeSnap.caption || "Snapchat slide show"}
                    />
                  )}
                  {/* Subtle dark layout vignettes */}
                  <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/85 via-black/45 to-transparent pointer-events-none" />
                  <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none" />
                </div>

                {/* Floating Technical Metadata overlay */}
                <div className="absolute top-[72px] right-4 z-20 flex flex-col gap-1 items-end pointer-events-auto">
                  <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-xl p-2 text-[9px] font-mono text-pink-300 flex flex-col gap-0.5 shadow-xl text-right select-none">
                    <p className="font-bold text-white uppercase text-[8px] border-b border-white/5 pb-0.5 mb-0.5 text-center">Slide Metadata</p>
                    <p>Format: <strong className="text-white">{activeSnap.mediaType}</strong></p>
                    <p>Res: <strong className="text-white">{activeSnap.width || 1080}x{activeSnap.height || 1920}</strong></p>
                    {activeSnap.duration > 0 && <p>Duration: <strong className="text-white">{activeSnap.duration.toFixed(1)}s</strong></p>}
                    <p>Size: <strong className="text-white">{formatSizeBytes(activeSnap.sizeBytes)}</strong></p>
                  </div>
                </div>

                {/* Prev & Next Tap-Hotspots */}
                <div className="absolute inset-y-24 inset-x-1 z-10 flex justify-between pointer-events-none items-center">
                  <button
                    onClick={() => {
                      if (currentSnapIndex > 0) {
                        setCurrentSnapIndex((p) => p - 1);
                        setProgress(0);
                      }
                    }}
                    disabled={currentSnapIndex === 0}
                    className="p-2.5 rounded-full bg-black/40 hover:bg-black/60 hover:scale-105 border border-white/5 text-white/70 hover:text-white transition-all pointer-events-auto cursor-pointer disabled:opacity-0 disabled:cursor-not-allowed select-none outline-none"
                    title="Previous Slide (Or Left Arrow)"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <button
                    onClick={() => {
                      if (currentSnapIndex < filteredSnaps.length - 1) {
                        setCurrentSnapIndex((p) => p + 1);
                        setProgress(0);
                      }
                    }}
                    disabled={currentSnapIndex === filteredSnaps.length - 1}
                    className="p-2.5 rounded-full bg-black/40 hover:bg-black/60 hover:scale-105 border border-white/5 text-white/70 hover:text-white transition-all pointer-events-auto cursor-pointer disabled:opacity-0 disabled:cursor-not-allowed select-none outline-none"
                    title="Next Slide (Or Right Arrow)"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                {/* Bottom caption and audio overlay controller */}
                <div className="absolute bottom-6 inset-x-4 z-20 flex flex-col gap-3 shrink-0 pointer-events-auto">
                  {activeSnap.caption && (
                    <div className="bg-black/50 backdrop-blur-md border border-white/5 rounded-2xl p-3 text-white text-xs text-center font-medium leading-relaxed max-h-24 overflow-y-auto">
                      &ldquo;{activeSnap.caption}&rdquo;
                    </div>
                  )}

                  <div className="flex items-center justify-between select-none bg-black/35 backdrop-blur-sm p-1 rounded-2xl border border-white/5">
                    {/* Media Type indicator and controls */}
                    <div className="flex items-center gap-1.5 pl-2">
                      {activeSnap.mediaType === "VIDEO" ? (
                        <Video className="w-4 h-4 text-pink-400" />
                      ) : (
                        <ImageIcon className="w-4 h-4 text-pink-400" />
                      )}
                      <span className="text-[10px] font-black uppercase text-slate-300 font-sans tracking-widest">
                        {activeSnap.mediaType}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {activeSnap.mediaType === "VIDEO" && (
                        <button
                          onClick={() => setIsMuted((v) => !v)}
                          className="p-2 bg-slate-900/60 hover:bg-slate-800 text-slate-300 hover:text-white rounded-xl transition-all cursor-pointer"
                          title={isMuted ? "Unmute audio track" : "Mute audio track"}
                        >
                          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        </button>
                      )}

                      <button
                        onClick={() => setIsPlaying((p) => !p)}
                        className="p-2 bg-slate-900/60 hover:bg-slate-800 text-slate-300 hover:text-white rounded-xl transition-all cursor-pointer"
                        title={isPlaying ? "Pause simulation" : "Resume simulation"}
                      >
                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>

                      <button
                        onClick={() => {
                          setIsPlayerOpen(false);
                          const downloadBtn = document.getElementById(`download_snap_${activeSnap.id}`);
                          if (downloadBtn) {
                            downloadBtn.click();
                          } else {
                            triggerSingleDownload(activeSnap, data?.user?.username || username);
                          }
                        }}
                        className="p-2 bg-gradient-to-r from-fuchsia-600 to-pink-500 hover:from-fuchsia-500 hover:to-pink-400 text-white rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
                        title="Direct Download this file"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Toast alert HUD */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4.5 py-3 rounded-xl shadow-2xl border backdrop-blur-xl text-white font-medium text-xs sm:text-sm tracking-tight font-sans"
            style={{
              backgroundColor: toast.type === "success" 
                ? "rgba(16, 185, 129, 0.9)" 
                : toast.type === "error"
                ? "rgba(239, 68, 68, 0.9)" 
                : "rgba(219, 39, 119, 0.9)", // pink-600
              borderColor: toast.type === "success" 
                ? "rgba(52, 211, 153, 0.4)" 
                : toast.type === "error"
                ? "rgba(248, 113, 113, 0.4)" 
                : "rgba(244, 114, 182, 0.4)"
            }}
          >
            {toast.type === "success" && <Check className="w-4 h-4 text-white shrink-0 font-bold" />}
            {toast.type === "error" && <AlertCircle className="w-4 h-4 text-white shrink-0 font-bold" />}
            {toast.type === "info" && <Info className="w-4 h-4 text-white shrink-0 animate-bounce" />}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

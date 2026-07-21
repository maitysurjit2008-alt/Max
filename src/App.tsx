import React, { useState, useEffect, useRef, useCallback } from "react";
import { Mic, MicOff, Loader2, Volume2, VolumeX, Keyboard, Send, Trash2, HelpCircle, Palette, Download, Instagram, Share2, MessageSquare, BatteryFull, BatteryMedium, BatteryLow, Zap } from "lucide-react";
import { getTuhinaResponse, getTuhinaAudio, resetTuhinaSession } from "./services/geminiService";
import { isSupabaseConfigured, fetchSupabaseHistory, insertSupabaseMessage, clearSupabaseHistory } from "./services/supabaseService";
import { processCommand } from "./services/commandService";
import { LiveSessionManager } from "./services/liveService";
import Visualizer, { VisualizerThemeId, VISUALIZER_THEMES } from "./components/Visualizer";
import PermissionModal from "./components/PermissionModal";
import HelpModal from "./components/HelpModal";
import InstallGuideModal from "./components/InstallGuideModal";
import { playPCM } from "./utils/audioUtils";
import { motion, AnimatePresence } from "motion/react";

type AppState = "idle" | "listening" | "processing" | "speaking";

interface ChatMessage {
  id: string;
  sender: "user" | "tuhina";
  text: string;
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

const BACKGROUND_GRADIENTS: Record<VisualizerThemeId, { bg: string; topGrad: string; bottomGrad: string }> = {
  glacier: {
    bg: "bg-[#030d17]",
    topGrad: "bg-sky-950/40",
    bottomGrad: "bg-teal-950/30"
  },
  monsoon: {
    bg: "bg-[#01140e]",
    topGrad: "bg-emerald-950/40",
    bottomGrad: "bg-teal-950/30"
  },
  neon: {
    bg: "bg-[#14020c]",
    topGrad: "bg-pink-950/35",
    bottomGrad: "bg-orange-950/20"
  },
  royal: {
    bg: "bg-[#120a01]",
    topGrad: "bg-amber-950/35",
    bottomGrad: "bg-red-950/20"
  }
};

const AVATAR_GRADIENTS: Record<VisualizerThemeId, string> = {
  glacier: "from-sky-400 to-teal-400 shadow-[0_0_15px_rgba(56,189,248,0.4)]",
  monsoon: "from-emerald-400 to-teal-400 shadow-[0_0_15px_rgba(52,211,153,0.4)]",
  neon: "from-pink-500 to-orange-400 shadow-[0_0_15px_rgba(236,72,153,0.4)]",
  royal: "from-amber-400 to-red-500 shadow-[0_0_15px_rgba(245,158,11,0.4)]"
};

const BUTTON_COLORS: Record<VisualizerThemeId, string> = {
  glacier: "bg-sky-500 hover:bg-sky-600 disabled:hover:bg-sky-500",
  monsoon: "bg-emerald-500 hover:bg-emerald-600 disabled:hover:bg-emerald-500",
  neon: "bg-pink-500 hover:bg-pink-600 disabled:hover:bg-pink-500",
  royal: "bg-amber-500 hover:bg-amber-600 disabled:hover:bg-amber-500"
};

export default function App() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem("tuhina_chat_history");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse chat history", e);
      }
    }
    return [];
  });
  const messagesRef = useRef(messages);

  useEffect(() => {
    messagesRef.current = messages;
    localStorage.setItem("tuhina_chat_history", JSON.stringify(messages));
  }, [messages]);

  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (liveSessionRef.current) {
      liveSessionRef.current.isMuted = isMuted;
    }
  }, [isMuted]);

  const [showTextInput, setShowTextInput] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [themeId, setThemeId] = useState<VisualizerThemeId>(() => {
    const saved = localStorage.getItem("tuhina_theme");
    return (saved as VisualizerThemeId) || "glacier";
  });
  const [showThemeDropdown, setShowThemeDropdown] = useState(false);
  const [showTranscript, setShowTranscript] = useState(true);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [isCharging, setIsCharging] = useState<boolean>(false);

  useEffect(() => {
    let batteryObj: any = null;

    const updateBatteryInfo = (b: any) => {
      setBatteryLevel(Math.round(b.level * 100));
      setIsCharging(b.charging);
    };

    if ('getBattery' in navigator) {
      (navigator as any).getBattery().then((b: any) => {
        batteryObj = b;
        updateBatteryInfo(b);
        b.addEventListener('levelchange', () => updateBatteryInfo(b));
        b.addEventListener('chargingchange', () => updateBatteryInfo(b));
      }).catch((err: any) => {
        console.warn('Battery API error or unallowed context:', err);
      });
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("tuhina_theme", themeId);
  }, [themeId]);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  // Screen Wake Lock to keep the app active and listening without screen sleep
  const wakeLockRef = useRef<any>(null);

  useEffect(() => {
    async function requestWakeLock() {
      if ("wakeLock" in navigator) {
        try {
          wakeLockRef.current = await (navigator as any).wakeLock.request("screen");
          console.log("Screen Wake Lock activated successfully! 📱");
        } catch (err) {
          console.warn("Screen Wake Lock request failed:", err);
        }
      }
    }

    function releaseWakeLock() {
      if (wakeLockRef.current) {
        wakeLockRef.current.release()
          .then(() => {
            wakeLockRef.current = null;
            console.log("Screen Wake Lock released.");
          })
          .catch((err: any) => console.error("Error releasing wake lock:", err));
      }
    }

    if (isSessionActive) {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }

    return () => {
      releaseWakeLock();
    };
  }, [isSessionActive]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`User response to the install prompt: ${outcome}`);
      setDeferredPrompt(null);
    } else {
      setShowInstallGuide(true);
    }
  };

  const [toast, setToast] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  const handleAndroidAutomation = useCallback((text: string) => {
    try {
      const jsonMatch = text.match(/\{[\s\S]*?"action"\s*:\s*"[^"]*"[\s\S]*?\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0].trim());
        console.log("Detected Android Automation Command:", parsed);
        
        let actionLabel = "";
        let url = "";

        if (parsed.action === "open_app") {
          if (parsed.package === "com.google.android.youtube") {
            actionLabel = "Opening YouTube";
            url = "https://www.youtube.com";
          } else if (parsed.package === "com.spotify.music") {
            actionLabel = "Opening Spotify";
            url = "https://open.spotify.com";
          } else if (parsed.package === "com.whatsapp") {
            actionLabel = "Opening WhatsApp";
            url = "https://web.whatsapp.com";
          } else if (parsed.package === "com.instagram.android") {
            actionLabel = "Opening Instagram";
            url = "https://www.instagram.com";
          } else if (parsed.package === "com.facebook.katana") {
            actionLabel = "Opening Facebook";
            url = "https://www.facebook.com";
          } else if (parsed.package === "com.android.chrome" || parsed.package === "com.google.android.apps.messaging") {
            actionLabel = "Opening Web Browser";
            url = "https://www.google.com";
          } else {
            actionLabel = `Opening App (${parsed.package})`;
          }
        } else if (parsed.action === "click") {
          actionLabel = `Clicking on "${parsed.text}"`;
        } else if (parsed.action === "type") {
          actionLabel = `Typing: "${parsed.text}"`;
        } else if (parsed.action === "scroll") {
          actionLabel = `Scrolling ${parsed.direction}`;
        } else if (parsed.action === "back") {
          actionLabel = "Going Back";
        }

        if (actionLabel) {
          triggerToast(`🤖 Android Action: ${actionLabel}`);
        }

        if (url) {
          setTimeout(() => {
            window.open(url, "_blank");
          }, 1500);
        }
      }
    } catch (err) {
      console.warn("Could not parse JSON action block from response:", err);
    }
  }, []);

  useEffect(() => {
    if (isSupabaseConfigured()) {
      fetchSupabaseHistory().then((history) => {
        if (history && history.length > 0) {
          const formatted = history.map((msg, i) => ({
            id: `supabase-${i}-${Date.now()}`,
            sender: msg.sender,
            text: msg.text,
          }));
          setMessages(formatted);
          triggerToast("Supabase থেকে চ্যাট হিস্ট্রি লোড হয়েছে! ⚡");
        } else {
          triggerToast("Supabase এর সাথে সংযুক্ত! 🔗");
        }
      }).catch((err) => {
        console.error("Supabase load error:", err);
        triggerToast("Supabase লোড করতে সমস্যা হয়েছে।");
      });
    }
  }, []);

  const handleShareClick = () => {
    const shareUrl = window.location.origin;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        triggerToast("App Link copied to clipboard! 🔗");
      }).catch((err) => {
        console.error("Failed to copy link:", err);
        triggerToast("Failed to copy link.");
      });
    } else {
      triggerToast("Sharing is not supported on this browser.");
    }
  };

  const liveSessionRef = useRef<LiveSessionManager | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, appState]);

  const handleTextCommand = useCallback(async (finalTranscript: string) => {
    if (!finalTranscript.trim()) {
      setAppState("idle");
      return;
    }

    setMessages((prev) => [...prev, { id: Date.now().toString(), sender: "user", text: finalTranscript }]);
    if (isSupabaseConfigured()) {
      insertSupabaseMessage("user", finalTranscript);
    }
    
    // If live session is active, send text through it
    if (isSessionActive && liveSessionRef.current) {
      liveSessionRef.current.sendText(finalTranscript);
      return;
    }

    setAppState("processing");

    // 1. Check for browser commands
    const commandResult = processCommand(finalTranscript);

    let responseText = "";

    if (commandResult.isBrowserAction) {
      responseText = commandResult.action;
      setMessages((prev) => [...prev, { id: Date.now().toString() + "-z", sender: "tuhina", text: responseText }]);
      if (isSupabaseConfigured()) {
        insertSupabaseMessage("tuhina", responseText);
      }
      
      if (!isMuted) {
        setAppState("speaking");
        const audioBase64 = await getTuhinaAudio(responseText);
        if (audioBase64) {
          await playPCM(audioBase64);
        }
      }

      setAppState("idle");

      setTimeout(() => {
        if (commandResult.url) {
          window.open(commandResult.url, "_blank");
        }
      }, 1500);
    } else {
      // 2. General Chit-Chat via Gemini
      responseText = await getTuhinaResponse(finalTranscript, messagesRef.current);
      setMessages((prev) => [...prev, { id: Date.now().toString() + "-z", sender: "tuhina", text: responseText }]);
      if (isSupabaseConfigured()) {
        insertSupabaseMessage("tuhina", responseText);
      }
      
      handleAndroidAutomation(responseText);
      
      if (!isMuted) {
        setAppState("speaking");
        const audioBase64 = await getTuhinaAudio(responseText);
        if (audioBase64) {
          await playPCM(audioBase64);
        }
      }
      setAppState("idle");
    }
  }, [isMuted, isSessionActive]);

  useEffect(() => {
    return () => {
      if (liveSessionRef.current) {
        liveSessionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = async () => {
    if (isSessionActive) {
      setIsSessionActive(false);
      if (liveSessionRef.current) {
        liveSessionRef.current.stop();
        liveSessionRef.current = null;
      }
      setAppState("idle");
      resetTuhinaSession();
    } else {
      try {
        setIsSessionActive(true);
        resetTuhinaSession();
        
        const session = new LiveSessionManager();
        session.isMuted = isMuted;
        liveSessionRef.current = session;
        
        session.onStateChange = (state) => {
          setAppState(state);
        };
        
        session.onMessage = (sender, text) => {
          setMessages((prev) => [...prev, { id: Date.now().toString() + "-" + sender, sender, text }]);
          if (isSupabaseConfigured()) {
            insertSupabaseMessage(sender, text);
          }
          if (sender === "tuhina") {
            handleAndroidAutomation(text);
          }
        };
        
        session.onCommand = (url) => {
          setTimeout(() => {
            window.open(url, "_blank");
          }, 1000);
        };

        await session.start();
      } catch (e) {
        console.error("Failed to start session", e);
        setShowPermissionModal(true);
        setIsSessionActive(false);
        setAppState("idle");
      }
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    
    handleTextCommand(textInput);
    setTextInput("");
    setShowTextInput(false);
  };

  return (
    <div className={`h-[100dvh] w-screen ${BACKGROUND_GRADIENTS[themeId].bg} text-white flex flex-col items-center justify-between font-sans relative overflow-hidden m-0 p-0 transition-colors duration-1000`}>
      {showPermissionModal && (
        <PermissionModal 
          onClose={() => setShowPermissionModal(false)} 
        />
      )}

      <AnimatePresence>
        {showHelpModal && (
          <HelpModal onClose={() => setShowHelpModal(false)} />
        )}
        {showInstallGuide && (
          <InstallGuideModal onClose={() => setShowInstallGuide(false)} />
        )}
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-[#071321] border border-sky-500/30 text-sky-400 px-4 py-2.5 rounded-full text-xs font-mono font-medium shadow-[0_0_20px_rgba(56,189,248,0.2)] flex items-center gap-2 backdrop-blur-md pointer-events-none"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse shrink-0" />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cinematic Background Gradients */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
        <div className={`absolute top-[-20%] left-[-10%] w-[50%] h-[50%] ${BACKGROUND_GRADIENTS[themeId].topGrad} blur-[120px] rounded-full transition-colors duration-1000`} />
        <div className={`absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] ${BACKGROUND_GRADIENTS[themeId].bottomGrad} blur-[120px] rounded-full transition-colors duration-1000`} />
      </div>

      {/* Header */}
      <header className="absolute top-0 left-0 w-full flex justify-between items-center z-20 shrink-0 px-6 py-4 md:px-12 md:py-6">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-full bg-gradient-to-tr ${AVATAR_GRADIENTS[themeId]} flex items-center justify-center font-bold text-sm text-slate-900 transition-all duration-1000`}>
            M
          </div>
          <div className="flex flex-col">
            <h1 className="text-xl font-serif font-medium tracking-wide opacity-90">MAX</h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <div className={`w-1.5 h-1.5 rounded-full ${isSupabaseConfigured() ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)] animate-pulse' : 'bg-slate-500'} shrink-0`} />
              <span className="text-[9px] uppercase font-mono font-bold tracking-widest text-white/50">
                {isSupabaseConfigured() ? 'Supabase Memory Active' : 'Local Memory'}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {batteryLevel !== null && (
            <div 
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/80 text-[11px] font-mono font-medium shadow-sm"
              title={`Device Battery: ${batteryLevel}% ${isCharging ? '(Charging)' : ''}`}
              id="battery-indicator"
            >
              {isCharging ? (
                <Zap size={13} className="text-amber-400 animate-pulse" />
              ) : batteryLevel <= 20 ? (
                <BatteryLow size={14} className="text-rose-400" />
              ) : batteryLevel <= 60 ? (
                <BatteryMedium size={14} className="text-yellow-400" />
              ) : (
                <BatteryFull size={14} className="text-emerald-400" />
              )}
              <span>{batteryLevel}%</span>
            </div>
          )}
          {messages.length > 0 && (
            <button
              onClick={() => {
                if (confirm("Are you sure you want to clear the chat history?")) {
                  setMessages([]);
                  resetTuhinaSession();
                  if (isSupabaseConfigured()) {
                    clearSupabaseHistory().then((success) => {
                      if (success) {
                        triggerToast("Supabase থেকে চ্যাট হিস্ট্রি মুছে ফেলা হয়েছে! 🗑️");
                      }
                    });
                  }
                }
              }}
              className="p-2 rounded-full bg-white/5 hover:bg-red-500/20 hover:text-red-400 transition-colors border border-white/10"
              title="Clear Chat History"
            >
              <Trash2 size={18} className="opacity-70" />
            </button>
          )}
          <button
            onClick={handleInstallClick}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white hover:text-sky-400 transition-colors border border-white/10 flex items-center justify-center gap-1.5 px-3 group"
            title="Install App"
            id="install-btn"
          >
            <Download size={16} className="opacity-80 group-hover:translate-y-0.5 transition-transform" />
            <span className="text-[10px] uppercase font-mono font-semibold tracking-wider hidden sm:inline">Install</span>
          </button>
          <button
            onClick={handleShareClick}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white hover:text-sky-400 transition-colors border border-white/10 flex items-center justify-center gap-1.5 px-3 group"
            title="Share App"
            id="share-btn"
          >
            <Share2 size={16} className="opacity-80 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] uppercase font-mono font-semibold tracking-wider hidden sm:inline">Share</span>
          </button>
          <a
            href="https://www.instagram.com/surajit_maity44975?igsh=NW0wNTNlNDF4cGc4"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-full bg-white/5 hover:bg-gradient-to-tr hover:from-purple-600 hover:to-pink-500 text-white transition-all border border-white/10 flex items-center justify-center gap-1.5 px-3 group shadow-[0_0_10px_rgba(168,85,247,0.15)] hover:shadow-[0_0_15px_rgba(236,72,153,0.35)]"
            title="Follow Surajit Maity on Instagram (@surajit_maity44975)"
            id="instagram-profile-btn"
          >
            <Instagram size={16} className="opacity-80 group-hover:scale-110 transition-transform text-pink-400 group-hover:text-white" />
            <span className="text-[10px] uppercase font-mono font-semibold tracking-wider hidden sm:inline">Profile</span>
          </a>
          <a
            href="https://www.instagram.com/reel/DXbi5__CMul/?igsh=Z2dyZ3p0NXQ5Y2ox"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-full bg-white/5 hover:bg-gradient-to-tr hover:from-pink-500 hover:to-purple-500 text-white transition-all border border-white/10 flex items-center justify-center gap-1.5 px-3 group shadow-[0_0_10px_rgba(236,72,153,0.1)] hover:shadow-[0_0_15px_rgba(236,72,153,0.3)]"
            title="Watch Tuhina on Instagram Reel"
            id="instagram-reel-btn"
          >
            <Instagram size={16} className="opacity-80 group-hover:scale-110 transition-transform text-pink-400 group-hover:text-white" />
            <span className="text-[10px] uppercase font-mono font-semibold tracking-wider hidden sm:inline">Reel</span>
          </a>
          <button
            onClick={() => setShowTranscript(!showTranscript)}
            className={`p-2 rounded-full border transition-all flex items-center justify-center gap-1.5 px-3 group ${
              showTranscript 
                ? "bg-sky-500/10 border-sky-500/30 text-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.1)]" 
                : "bg-white/5 border-white/10 text-white/70 hover:text-white hover:bg-white/10"
            }`}
            title="Toggle Subtitles / Transcript"
            id="transcript-toggle-btn"
          >
            <MessageSquare size={16} className={`opacity-80 group-hover:scale-110 transition-transform ${showTranscript ? "animate-pulse" : ""}`} />
            <span className="text-[10px] uppercase font-mono font-semibold tracking-wider hidden sm:inline">Subtitles</span>
          </button>
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors border border-white/10"
            title={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted ? (
              <VolumeX size={18} className="opacity-70" />
            ) : (
              <Volume2 size={18} className="opacity-70" />
            )}
          </button>
          <button
            onClick={() => setShowHelpModal(true)}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors border border-white/10 flex items-center justify-center"
            title="Commands & Help"
            id="help-btn"
          >
            <HelpCircle size={18} className="opacity-70" />
          </button>

          {/* Theme Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowThemeDropdown(!showThemeDropdown)}
              className={`p-2 rounded-full transition-colors border border-white/10 flex items-center justify-center ${
                showThemeDropdown ? "bg-white/15 text-white" : "bg-white/5 hover:bg-white/10 text-white/70 hover:text-white"
              }`}
              title="Change Theme"
              id="theme-btn"
            >
              <Palette size={18} className="opacity-70" />
            </button>
            <AnimatePresence>
              {showThemeDropdown && (
                <>
                  {/* Backdrop to close on clicking outside */}
                  <div className="fixed inset-0 z-40 pointer-events-auto" onClick={() => setShowThemeDropdown(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 mt-2 w-48 bg-[#071321]/95 border border-white/15 rounded-xl p-2 shadow-2xl z-50 backdrop-blur-md pointer-events-auto"
                    id="theme-dropdown-menu"
                  >
                    <div className="text-[9px] text-white/40 px-2.5 py-1.5 uppercase tracking-widest font-mono font-semibold border-b border-white/5 mb-1">
                      Visualizer Theme
                    </div>
                    {Object.values(VISUALIZER_THEMES).map((theme) => {
                      const isActive = themeId === theme.id;
                      return (
                        <button
                          key={theme.id}
                          onClick={() => {
                            setThemeId(theme.id as VisualizerThemeId);
                            setShowThemeDropdown(false);
                          }}
                          className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 transition-colors ${
                            isActive
                              ? "bg-white/10 text-sky-400"
                              : "hover:bg-white/5 text-white/70 hover:text-white"
                          }`}
                        >
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 bg-gradient-to-tr ${
                            theme.id === "glacier" ? "from-sky-400 to-teal-400" :
                            theme.id === "monsoon" ? "from-emerald-400 to-teal-400" :
                            theme.id === "neon" ? "from-pink-500 to-orange-400" :
                            "from-amber-400 to-red-500"
                          }`} />
                          <span className="truncate">{theme.name}</span>
                        </button>
                      );
                    })}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Main Content - Visualizer & Chat */}
      <main className="absolute inset-0 flex flex-row items-center justify-between w-full h-full z-10 overflow-hidden pt-20 pb-24 px-4 md:px-12 pointer-events-none">
        
        {/* Left Column: Tuhina Status */}
        <div className="flex w-[30%] lg:w-[25%] h-full flex-col justify-center gap-4 z-10">
          <div className="h-6">
            <AnimatePresence>
              {appState === "processing" && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex items-center gap-2 text-cyan-300/80 text-sm md:text-base italic font-serif"
                >
                  <Loader2 size={16} className="animate-spin" />
                  Replying...
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Center Visualizer (Fixed Full Screen Background) */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
          <Visualizer state={appState} themeId={themeId} />
        </div>

        {/* Right Column: User Status */}
        <div className="flex w-[30%] lg:w-[25%] h-full flex-col justify-center gap-4 z-10">
          <div className="h-6 flex justify-end">
            <AnimatePresence>
              {appState === "listening" && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex items-center gap-2 text-blue-300/80 text-sm md:text-base italic"
                >
                  <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                  Listening...
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

      </main>

      {/* Dynamic Subtitle / Live Transcription overlay */}
      <AnimatePresence>
        {showTranscript && messages.length > 0 && (
          <div className="absolute bottom-24 left-1/2 -translate-x-1/2 w-full max-w-xl px-4 z-20 pointer-events-auto flex flex-col items-center gap-2">
            {(() => {
              const lastMsg = [...messages].reverse().find(m => m.sender === "tuhina" || m.sender === "max");
              if (!lastMsg) return null;
              
              // Check if there is an automation command
              const jsonMatch = lastMsg.text.match(/\{[\s\S]*?"action"\s*:\s*"[^"]*"[\s\S]*?\}/);
              let commandData: any = null;
              let plainText = lastMsg.text;
              if (jsonMatch) {
                try {
                  commandData = JSON.parse(jsonMatch[0].trim());
                  plainText = lastMsg.text.replace(jsonMatch[0], "").trim();
                } catch (e) {
                  console.error(e);
                }
              }

              return (
                <motion.div
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 20, scale: 0.95 }}
                  className="w-full bg-slate-950/80 border border-white/10 rounded-2xl p-4 backdrop-blur-md shadow-[0_0_30px_rgba(0,0,0,0.5)] flex flex-col gap-2 max-h-48 overflow-y-auto scrollbar-hide pointer-events-auto"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-mono font-bold tracking-widest text-sky-400">
                      MAX Live Subtitles
                    </span>
                    {commandData && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 text-[9px] uppercase font-mono font-bold tracking-wider animate-pulse border border-amber-500/20">
                        ⚡ Android Action
                      </span>
                    )}
                  </div>
                  
                  <p className="text-sm font-sans text-white/90 leading-relaxed font-medium">
                    {plainText || "Executing command..."}
                  </p>

                  {commandData && (
                    <div className="mt-1.5 p-2 rounded bg-black/40 border border-white/5 font-mono text-[10px] text-emerald-400 select-all overflow-x-auto whitespace-pre-wrap">
                      <code>{JSON.stringify(commandData, null, 2)}</code>
                    </div>
                  )}
                </motion.div>
              );
            })()}
          </div>
        )}
      </AnimatePresence>

      {/* Controls */}
      <footer className="absolute bottom-0 left-0 w-full flex flex-col items-center justify-center pb-6 md:pb-8 z-20 shrink-0 gap-4">
        <AnimatePresence>
          {showTextInput && (
            <motion.form 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              onSubmit={handleTextSubmit}
              className="w-full max-w-md flex items-center gap-2 bg-white/5 border border-white/10 rounded-full p-1 pl-4 backdrop-blur-md shadow-2xl"
            >
              <input 
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Type a message to Tuhina..."
                className="flex-1 bg-transparent border-none outline-none text-white placeholder:text-white/30 text-sm"
                autoFocus
              />
              <button 
                type="submit"
                disabled={!textInput.trim()}
                className={`p-2 rounded-full transition-colors disabled:opacity-50 ${BUTTON_COLORS[themeId]}`}
              >
                <Send size={16} />
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        <div className="flex items-center gap-4">
          <button
            onClick={toggleListening}
            className={`
              group relative flex items-center gap-3 px-8 py-4 rounded-full font-medium tracking-wide transition-all duration-300 shadow-2xl
              ${
                isSessionActive
                  ? "bg-red-500/20 text-red-400 border border-red-500/50 hover:bg-red-500/30"
                  : "bg-white/10 text-white border border-white/20 hover:bg-white/20 hover:scale-105"
              }
            `}
          >
            {isSessionActive ? (
              <>
                <MicOff size={20} />
                <span>End Session</span>
              </>
            ) : (
              <>
                <Mic size={20} className="group-hover:animate-bounce" />
                <span>Start Session</span>
              </>
            )}
          </button>
          
          {!isSessionActive && (
            <button
              onClick={() => setShowTextInput(!showTextInput)}
              className="p-4 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors shadow-2xl"
              title="Type instead"
            >
              <Keyboard size={20} className="opacity-70" />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}

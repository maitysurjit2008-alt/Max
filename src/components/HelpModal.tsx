import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { X, Globe, Youtube, Music, MessageSquare, Sparkles, AlertCircle, Shield, ShieldCheck, ShieldAlert, Bell, Mic, Lock, Smartphone, Instagram } from "lucide-react";

interface HelpModalProps {
  onClose: () => void;
}

export default function HelpModal({ onClose }: HelpModalProps) {
  // Prevent click propagation from overlay to backdrop
  const handleContentClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const [micState, setMicState] = useState<string>("checking");
  const [notificationState, setNotificationState] = useState<string>("checking");
  const [wakeLockState, setWakeLockState] = useState<string>("checking");

  const checkPermissions = async () => {
    // Check Microphone
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const result = await navigator.permissions.query({ name: 'microphone' as any });
        setMicState(result.state);
        result.onchange = () => {
          setMicState(result.state);
        };
      } else {
        // Fallback checks
        const stream = await navigator.mediaDevices.enumerateDevices();
        const hasMic = stream.some(device => device.kind === 'audioinput');
        setMicState(hasMic ? "prompt" : "denied");
      }
    } catch (e) {
      setMicState("prompt");
    }

    // Check Notifications
    if ('Notification' in window) {
      setNotificationState(Notification.permission);
    } else {
      setNotificationState("unsupported");
    }

    // Check Wake Lock
    if ('wakeLock' in navigator) {
      setWakeLockState("supported");
    } else {
      setWakeLockState("unsupported");
    }
  };

  useEffect(() => {
    checkPermissions();
  }, []);

  const requestMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      setMicState("granted");
    } catch (err) {
      setMicState("denied");
      alert("Microphone permission denied. Please allow microphone access in your browser settings to talk with Tuhina.");
    }
  };

  const requestNotification = async () => {
    if (!('Notification' in window)) return;
    try {
      const permission = await Notification.requestPermission();
      setNotificationState(permission);
    } catch (err) {
      console.error(err);
    }
  };

  const commandGroups = [
    {
      title: "Voice Actions (System Commands)",
      description: "Direct actions Tuhina can perform on your screen:",
      items: [
        {
          icon: <Globe size={16} className="text-sky-400" />,
          command: 'Open [website]',
          example: '"Open google" or "Open wikipedia.org"',
          notes: "Automatically opens the URL in a new tab.",
        },
        {
          icon: <Youtube size={16} className="text-red-400" />,
          command: 'Play [video/song] on YouTube',
          example: '"Play Naatu Naatu on youtube"',
          notes: "Searches and plays your requested track.",
        },
        {
          icon: <Music size={16} className="text-emerald-400" />,
          command: 'Search [artist/song] on Spotify',
          example: '"Search Sid Sriram on spotify"',
          notes: "Quickly pulls up the search results on Spotify.",
        },
        {
          icon: <MessageSquare size={16} className="text-green-400" />,
          command: 'Send a WhatsApp message to [number] saying [message]',
          example: '"Send a whatsapp message to +919876543210 saying Hello"',
          notes: "Opens WhatsApp Web pre-filled with the contact & message.",
        },
      ],
    },
    {
      title: "Chit-Chat & Roasts (Gemini Powered)",
      description: "MAX is witty, sarcastic, and dramatic. Try saying:",
      items: [
        {
          icon: <Sparkles size={16} className="text-violet-400" />,
          command: '"Roast me"',
          example: "Prepare for a high-quality verbal takedown.",
        },
        {
          icon: <Sparkles size={16} className="text-indigo-400" />,
          command: '"Tell me a mature joke"',
          example: "Witty and extremely funny Indian humor.",
        },
        {
          icon: <Sparkles size={16} className="text-pink-400" />,
          command: '"Who is Surajit Maity?"',
          example: "Ask her about her creator!",
        },
        {
          icon: <Sparkles size={16} className="text-amber-400" />,
          command: '"Why are you so dramatic?"',
          example: "Get ready for a classic sassy sigh or rant.",
        },
      ],
    },
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto"
      id="help-modal-backdrop"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", duration: 0.4 }}
        onClick={handleContentClick}
        className="relative w-full max-w-lg bg-[#071321]/90 border border-white/10 rounded-2xl shadow-2xl overflow-hidden p-6 md:p-8"
        id="help-modal-content"
      >
        {/* Glow effect */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-1 bg-gradient-to-r from-transparent via-sky-400 to-transparent blur-xs opacity-70" />

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors border border-white/5"
          aria-label="Close help"
          id="close-help-btn"
        >
          <X size={18} />
        </button>

        {/* Modal Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-sky-400 mb-1">
            <Sparkles size={18} className="animate-pulse" />
            <span className="text-xs uppercase tracking-widest font-mono font-medium">Assistant Guide</span>
          </div>
          <h2 className="text-2xl font-serif font-semibold text-white tracking-wide">
            Talking to MAX
          </h2>
          <p className="text-white/60 text-xs mt-1 leading-relaxed">
            MAX is your intelligent, witty, and dramatic AI voice & Android assistant. Speak naturally or type commands using the guide below.
          </p>
        </div>

        {/* Modal Body */}
        <div className="space-y-6 max-h-[60vh] overflow-y-auto scrollbar-hide pr-1">
          
          {/* Device & App Permissions Section */}
          <div className="p-4 rounded-xl bg-sky-950/25 border border-sky-500/20 space-y-3 shadow-[0_0_15px_rgba(56,189,248,0.05)]">
            <div className="flex items-center gap-2 border-b border-sky-500/10 pb-2">
              <Shield size={16} className="text-sky-400 animate-pulse" />
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-sky-400">
                Device Permissions (ডিভাইস পারমিশন)
              </h3>
            </div>
            
            <div className="space-y-2.5">
              {/* Microphone Permission Row */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Mic size={14} className="text-white/60" />
                  <span className="text-white/80">Microphone (মাইক্রোফোন)</span>
                </div>
                <div className="flex items-center gap-2">
                  {micState === "granted" ? (
                    <span className="flex items-center gap-1 text-emerald-400 font-medium">
                      <ShieldCheck size={14} /> Allowed
                    </span>
                  ) : micState === "denied" ? (
                    <span className="flex items-center gap-1 text-rose-400 font-medium">
                      <ShieldAlert size={14} /> Blocked
                    </span>
                  ) : (
                    <button 
                      onClick={requestMic}
                      className="px-2.5 py-1 bg-sky-500 text-slate-950 rounded-lg text-[10px] font-bold hover:bg-sky-400 active:scale-95 transition-all"
                    >
                      Allow Access
                    </button>
                  )}
                </div>
              </div>

              {/* Notification Permission Row */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Bell size={14} className="text-white/60" />
                  <span className="text-white/80">Notifications (নোটিফিকেশন)</span>
                </div>
                <div className="flex items-center gap-2">
                  {notificationState === "granted" ? (
                    <span className="flex items-center gap-1 text-emerald-400 font-medium">
                      <ShieldCheck size={14} /> Active
                    </span>
                  ) : notificationState === "denied" ? (
                    <span className="flex items-center gap-1 text-rose-400 font-medium">
                      <ShieldAlert size={14} /> Blocked
                    </span>
                  ) : notificationState === "unsupported" ? (
                    <span className="text-white/40">Unsupported</span>
                  ) : (
                    <button 
                      onClick={requestNotification}
                      className="px-2.5 py-1 bg-sky-500 text-slate-950 rounded-lg text-[10px] font-bold hover:bg-sky-400 active:scale-95 transition-all"
                    >
                      Enable Alerts
                    </button>
                  )}
                </div>
              </div>

              {/* Screen Wake Lock Row */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Smartphone size={14} className="text-white/60" />
                  <span className="text-white/80">Wake Lock (স্ক্রিন লক প্রতিরোধ)</span>
                </div>
                <div>
                  {wakeLockState === "supported" ? (
                    <span className="text-emerald-400 font-medium flex items-center gap-1">
                      <ShieldCheck size={14} /> Active on Session
                    </span>
                  ) : (
                    <span className="text-white/40">Not supported</span>
                  )}
                </div>
              </div>
            </div>
            
            <p className="text-[10px] text-white/50 leading-relaxed pt-1.5 border-t border-white/5">
              💡 <strong>কীভাবে পারমিশন দেবেন?</strong> মাইক্রোফোন পারমিশন অন থাকলে MAX আপনার কথা শুনে তাত্ক্ষণিক জবাব দিতে পারে। স্ক্রিন লক না হওয়ার জন্য ওয়েক লক অটোমেটিক সেশন চলাকালীন সচল থাকে।
            </p>
          </div>

          {commandGroups.map((group, gIdx) => (
            <div key={gIdx} className="space-y-3">
              <div className="border-b border-white/10 pb-1">
                <h3 className="text-sm font-semibold tracking-wide text-white/90">
                  {group.title}
                </h3>
                <p className="text-[11px] text-white/40 mt-0.5">
                  {group.description}
                </p>
              </div>

              <div className="space-y-2.5">
                {group.items.map((item, iIdx) => (
                  <div
                    key={iIdx}
                    className="p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] hover:border-white/10 transition-all group"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="p-1.5 rounded-lg bg-white/5 group-hover:scale-105 transition-transform shrink-0 mt-0.5">
                        {item.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-mono font-medium text-white/90 group-hover:text-sky-300 transition-colors">
                          {item.command}
                        </p>
                        <p className="text-xs text-sky-400/80 italic mt-0.5">
                          {item.example}
                        </p>
                        {"notes" in item && (
                          <p className="text-[10px] text-white/40 mt-1">
                            {item.notes}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Creator & Social Links */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-purple-950/30 to-pink-950/30 border border-pink-500/20 text-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <Instagram size={15} className="text-pink-400" />
                Creator: Surajit Maity (@surajit_maity44975)
              </span>
            </div>
            <p className="text-[11px] text-white/70 leading-relaxed">
              Connect with Surajit Maity on Instagram or check out Tuhina's viral video reel!
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href="https://www.instagram.com/surajit_maity44975?igsh=NW0wNTNlNDF4cGc4"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-pink-500 text-white font-medium text-[11px] flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition-all shadow-sm"
              >
                <Instagram size={13} /> Follow @surajit_maity44975
              </a>
              <a
                href="https://www.instagram.com/reel/DXbi5__CMul/?igsh=Z2dyZ3p0NXQ5Y2ox"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white/10 text-white font-medium text-[11px] flex items-center gap-1.5 hover:bg-white/20 active:scale-95 transition-all border border-white/10"
              >
                🎬 Watch Viral Reel
              </a>
            </div>
          </div>

          {/* Quick Tip Section */}
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-sky-950/20 border border-sky-500/20 text-sky-300/90 text-xs leading-relaxed">
            <AlertCircle size={16} className="shrink-0 mt-0.5 text-sky-400" />
            <div>
              <span className="font-semibold text-white">Pro Tip: </span>
              Tap <strong className="text-white">Start Session</strong> for a fully interactive, real-time voice call where she listens and replies back instantly. Turn off mute to hear her voice!
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

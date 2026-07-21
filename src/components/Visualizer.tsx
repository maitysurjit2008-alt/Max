import { motion } from "motion/react";

export type VisualizerState = "idle" | "listening" | "processing" | "speaking";

export const VISUALIZER_THEMES = {
  glacier: {
    id: "glacier",
    name: "Tuhina Glacier",
    colors: {
      listening: { color: "rgba(147, 197, 253, 1)", glow: "shadow-blue-400/60", border: "border-blue-300" }, // Frosty Sky Blue
      processing: { color: "rgba(165, 243, 252, 1)", glow: "shadow-cyan-300/80", border: "border-cyan-200" }, // Glistening Dew Cyan
      speaking: { color: "rgba(255, 255, 255, 1)", glow: "shadow-white/80", border: "border-white" }, // Snowy White
      idle: { color: "rgba(204, 251, 241, 0.8)", glow: "shadow-teal-300/40", border: "border-teal-300/50" } // Ethereal Icy Teal/Mist
    },
    animation: {
      speedMultiplier: 1.0,
      alternateDirections: true,
      pulseStyle: "smooth" as const
    }
  },
  monsoon: {
    id: "monsoon",
    name: "Bengal Monsoon",
    colors: {
      listening: { color: "rgba(52, 211, 153, 1)", glow: "shadow-emerald-400/60", border: "border-emerald-300" }, // Rain Forest Emerald
      processing: { color: "rgba(45, 212, 191, 1)", glow: "shadow-teal-400/80", border: "border-teal-300" }, // Wet Moss Teal
      speaking: { color: "rgba(163, 230, 53, 1)", glow: "shadow-lime-400/80", border: "border-lime-400" }, // Fresh Leaves Lime
      idle: { color: "rgba(16, 185, 129, 0.7)", glow: "shadow-emerald-500/40", border: "border-emerald-500/50" } // Deep Jungle Green
    },
    animation: {
      speedMultiplier: 0.7, // Slower, more organic movement
      alternateDirections: false, // All spinning clockwise like a calm vortex
      pulseStyle: "ambient" as const
    }
  },
  neon: {
    id: "neon",
    name: "Sunset Neon",
    colors: {
      listening: { color: "rgba(236, 72, 153, 1)", glow: "shadow-pink-500/70", border: "border-pink-400" }, // Electric Fuchsia
      processing: { color: "rgba(139, 92, 246, 1)", glow: "shadow-violet-500/80", border: "border-violet-400" }, // Laser Violet
      speaking: { color: "rgba(249, 115, 22, 1)", glow: "shadow-orange-500/80", border: "border-orange-400" }, // Lava Orange
      idle: { color: "rgba(219, 39, 119, 0.7)", glow: "shadow-pink-600/50", border: "border-pink-500/50" } // Retro Dark Magenta
    },
    animation: {
      speedMultiplier: 1.6, // Rapid, energetic movement
      alternateDirections: true, // Opposing spins
      pulseStyle: "intense" as const
    }
  },
  royal: {
    id: "royal",
    name: "Vedic Gold",
    colors: {
      listening: { color: "rgba(245, 158, 11, 1)", glow: "shadow-amber-500/60", border: "border-amber-400" }, // Saffron Amber
      processing: { color: "rgba(234, 179, 8, 1)", glow: "shadow-yellow-500/80", border: "border-yellow-400" }, // Royal Gold
      speaking: { color: "rgba(239, 68, 68, 1)", glow: "shadow-red-500/80", border: "border-red-400" }, // Fiery Crimson
      idle: { color: "rgba(251, 191, 36, 0.7)", glow: "shadow-amber-400/40", border: "border-amber-500/50" } // Glowing Sand Bronze
    },
    animation: {
      speedMultiplier: 0.5, // Slow, meditative, royal tempo
      alternateDirections: true,
      pulseStyle: "heartbeat" as const
    }
  }
} as const;

export type VisualizerThemeId = keyof typeof VISUALIZER_THEMES;

interface VisualizerProps {
  state: VisualizerState;
  themeId: VisualizerThemeId;
}

export default function Visualizer({ state, themeId }: VisualizerProps) {
  const config = VISUALIZER_THEMES[themeId] || VISUALIZER_THEMES.glacier;
  const mult = config.animation.speedMultiplier;

  const getRingAnimation = (index: number, reverse: boolean = false) => {
    const baseSpeed = state === "listening" ? 3 : state === "processing" ? 1.5 : state === "speaking" ? 2 : 15;
    const finalDuration = (baseSpeed + index * 2) / mult;

    const isClockwise = config.animation.alternateDirections ? !reverse : true;

    return {
      rotate: isClockwise ? [0, 360] : [360, 0],
      transition: { duration: finalDuration, repeat: Infinity, ease: "linear" }
    };
  };

  const getPulseAnimation = () => {
    const pulseStyle = config.animation.pulseStyle;

    if (state === "speaking") {
      switch (pulseStyle) {
        case "intense":
          return {
            scale: [1, 1.12, 0.95, 1.08, 1],
            opacity: [0.7, 1, 0.6, 1, 0.7],
            transition: { duration: 0.35, repeat: Infinity, ease: "easeInOut" }
          };
        case "heartbeat":
          return {
            scale: [1, 1.08, 1.02, 1.12, 1],
            opacity: [0.8, 1, 0.9, 1, 0.8],
            transition: { duration: 0.6, repeat: Infinity, ease: "linear" }
          };
        case "ambient":
          return {
            scale: [1, 1.04, 0.98, 1.02, 1],
            opacity: [0.8, 0.95, 0.8, 0.95, 0.8],
            transition: { duration: 0.8, repeat: Infinity, ease: "easeInOut" }
          };
        case "smooth":
        default:
          return {
            scale: [1, 1.05, 0.98, 1.02, 1],
            opacity: [0.8, 1, 0.8, 1, 0.8],
            transition: { duration: 0.5, repeat: Infinity, ease: "easeInOut" }
          };
      }
    }

    if (state === "listening") {
      switch (pulseStyle) {
        case "intense":
          return {
            scale: [1, 1.06, 0.97, 1.06, 1],
            opacity: [0.6, 1, 0.6, 1, 0.6],
            transition: { duration: 0.6, repeat: Infinity, ease: "easeInOut" }
          };
        case "heartbeat":
          return {
            scale: [1, 1.05, 1, 1.05, 1],
            opacity: [0.7, 1, 0.7, 1, 0.7],
            transition: { duration: 0.8, repeat: Infinity, ease: "easeInOut" }
          };
        case "ambient":
          return {
            scale: [1, 1.02, 1],
            opacity: [0.6, 0.85, 0.6],
            transition: { duration: 1.5, repeat: Infinity, ease: "easeInOut" }
          };
        case "smooth":
        default:
          return {
            scale: [1, 1.02, 1],
            opacity: [0.7, 1, 0.7],
            transition: { duration: 1, repeat: Infinity, ease: "easeInOut" }
          };
      }
    }

    if (state === "processing") {
      switch (pulseStyle) {
        case "intense":
          return {
            scale: [0.95, 1.05, 0.95],
            opacity: [0.5, 1.0, 0.5],
            transition: { duration: 0.4, repeat: Infinity, ease: "linear" }
          };
        case "heartbeat":
          return {
            scale: [0.97, 1.03, 0.97],
            opacity: [0.6, 0.9, 0.6],
            transition: { duration: 0.6, repeat: Infinity, ease: "linear" }
          };
        case "ambient":
          return {
            scale: [0.99, 1.01, 0.99],
            opacity: [0.7, 0.8, 0.7],
            transition: { duration: 1.2, repeat: Infinity, ease: "easeInOut" }
          };
        case "smooth":
        default:
          return {
            scale: [0.98, 1.02, 0.98],
            opacity: [0.6, 0.9, 0.6],
            transition: { duration: 0.8, repeat: Infinity, ease: "linear" }
          };
      }
    }

    // Default (Idle state)
    switch (pulseStyle) {
      case "intense":
        return {
          scale: [1, 1.02, 1],
          opacity: [0.5, 0.7, 0.5],
          transition: { duration: 2, repeat: Infinity, ease: "easeInOut" }
        };
      case "heartbeat":
        return {
          scale: [1, 1.03, 1],
          opacity: [0.3, 0.6, 0.3],
          transition: { duration: 3, repeat: Infinity, ease: "easeInOut" }
        };
      case "ambient":
        return {
          scale: [1, 1.01, 1],
          opacity: [0.4, 0.5, 0.4],
          transition: { duration: 5, repeat: Infinity, ease: "easeInOut" }
        };
      case "smooth":
      default:
        return {
          scale: [1, 1.01, 1],
          opacity: [0.4, 0.6, 0.4],
          transition: { duration: 4, repeat: Infinity, ease: "easeInOut" }
        };
    }
  };

  const themeColors = config.colors[state] || config.colors.idle;

  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none">
      {/* Ambient Glow */}
      <motion.div
        animate={getPulseAnimation()}
        className={`absolute w-[60%] h-[60%] rounded-full blur-[80px] ${themeColors.glow}`}
        style={{ backgroundColor: themeColors.color, opacity: 0.15 }}
      />

      {/* Ring 1: Massive Outer Dashed */}
      <motion.div
        animate={getRingAnimation(4, false)}
        className={`absolute w-[100%] h-[100%] rounded-full border-[1px] border-dashed ${themeColors.border} opacity-20`}
      />

      {/* Ring 2: Segmented Thick Ring */}
      <motion.div
        animate={getRingAnimation(3, true)}
        className={`absolute w-[85%] h-[85%] rounded-full border-[2px] border-dotted ${themeColors.border} opacity-30`}
      />

      {/* Ring 3: Scanner Ring (Solid with gaps) */}
      <motion.div
        animate={getRingAnimation(2, false)}
        className={`absolute w-[70%] h-[70%] rounded-full border-[1px] ${themeColors.border} border-t-transparent border-b-transparent opacity-40`}
      />

      {/* Ring 4: Inner Dashed */}
      <motion.div
        animate={getRingAnimation(1, true)}
        className={`absolute w-[55%] h-[55%] rounded-full border-[2px] border-dashed ${themeColors.border} opacity-50`}
      />
      
      {/* Ring 5: Core HUD Ring */}
      <motion.div
        animate={getRingAnimation(0, false)}
        className={`absolute w-[40%] h-[40%] rounded-full border-[4px] border-dotted ${themeColors.border} opacity-70`}
      />

      {/* Core Circle */}
      <motion.div
        animate={getPulseAnimation()}
        className={`absolute w-[25%] h-[25%] rounded-full border-[1px] ${themeColors.border} bg-black/40 backdrop-blur-md flex items-center justify-center shadow-[inset_0_0_30px_rgba(0,0,0,0.5)]`}
        style={{ boxShadow: `0 0 40px ${themeColors.color}, inset 0 0 30px ${themeColors.color}` }}
      >
        {/* Center Text */}
        <div 
          className="font-bold tracking-[0.3em] text-xl md:text-3xl lg:text-4xl text-white font-serif"
          style={{ textShadow: `0 0 15px ${themeColors.color}, 0 0 30px ${themeColors.color}` }}
        >
          TUHINA
        </div>
      </motion.div>
    </div>
  );
}

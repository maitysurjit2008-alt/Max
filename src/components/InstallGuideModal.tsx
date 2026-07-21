import React from "react";
import { motion } from "motion/react";
import { X, Smartphone, ArrowUpFromLine, PlusSquare, Monitor } from "lucide-react";

interface InstallGuideModalProps {
  onClose: () => void;
}

export default function InstallGuideModal({ onClose }: InstallGuideModalProps) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
      id="install-modal-backdrop"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", duration: 0.4 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-[#071321]/95 border border-white/10 rounded-2xl shadow-2xl p-6 md:p-8"
        id="install-modal-content"
      >
        {/* Glow effect */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-1 bg-gradient-to-r from-transparent via-sky-400 to-transparent blur-xs opacity-70" />

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors border border-white/5"
          aria-label="Close install guide"
          id="close-install-btn"
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div className="mb-6 text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-sky-500/15 border border-sky-500/20 flex items-center justify-center text-sky-400 mb-3">
            <Smartphone size={24} />
          </div>
          <h2 className="text-xl font-serif font-semibold text-white tracking-wide">
            হোম স্ক্রিনে রাখুন (Add to Home Screen)
          </h2>
          <p className="text-white/60 text-xs mt-1.5 leading-relaxed">
            Tuhina-কে আপনার মোবাইলের হোম স্ক্রিন বা ডেক্সটপে অ্যাপ হিসেবে ইনস্টল করার জন্য নিচের নিয়মগুলো অনুসরণ করুন:
          </p>
        </div>

        {/* Instructions */}
        <div className="space-y-4">
          {/* iOS / Safari */}
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
            <div className="flex items-center gap-2 text-sky-300 font-medium text-xs font-mono uppercase tracking-wider">
              <Smartphone size={14} className="text-sky-400" />
              iPhone / iOS (Safari ব্রাউজার)
            </div>
            <ol className="text-xs text-white/70 space-y-1.5 list-decimal pl-4 leading-relaxed">
              <li>সাফারি ব্রাউজারে নিচের <strong className="text-white">Share (শেয়ার)</strong> বাটনে <span className="inline-flex items-center align-middle bg-white/10 p-0.5 rounded"><ArrowUpFromLine size={12} /></span> ট্যাপ করুন।</li>
              <li>একটু নিচে স্ক্রোল করে <strong className="text-white">"Add to Home Screen" (হোম স্ক্রিনে যোগ করুন)</strong> <span className="inline-flex items-center align-middle bg-white/10 p-0.5 rounded"><PlusSquare size={12} /></span> অপশনটি বেছে নিন।</li>
              <li>উপরে ডানদিকের <strong className="text-white">Add</strong> বাটনে ক্লিক করে কনফার্ম করুন।</li>
            </ol>
          </div>

          {/* Android / Chrome */}
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
            <div className="flex items-center gap-2 text-emerald-300 font-medium text-xs font-mono uppercase tracking-wider">
              <Smartphone size={14} className="text-emerald-400" />
              Android / Chrome (অন্যান্য ব্রাউজার)
            </div>
            <ol className="text-xs text-white/70 space-y-1.5 list-decimal pl-4 leading-relaxed">
              <li>ব্রাউজারের ডানদিকের <strong className="text-white">তিনটি ডট (Menu)</strong> বাটনে ট্যাপ করুন।</li>
              <li>সেখান থেকে <strong className="text-white">"Install app" (অ্যাপ ইনস্টল করুন)</strong> অথবা <strong className="text-white">"Add to Home screen"</strong> সিলেক্ট করুন।</li>
              <li>ইনস্টলেশন সম্পন্ন হওয়ার পর অ্যাপের আইকনটি আপনার হোম স্ক্রিনে চলে আসবে!</li>
            </ol>
          </div>

          {/* Desktop */}
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
            <div className="flex items-center gap-2 text-violet-300 font-medium text-xs font-mono uppercase tracking-wider">
              <Monitor size={14} className="text-violet-400" />
              Desktop (Chrome / Edge)
            </div>
            <p className="text-xs text-white/70 leading-relaxed pl-1">
              ইউআরএল বারের ডানপাশে থাকা <strong className="text-white">ইনস্টল আইকনটি</strong> ক্লিক করে খুব সহজেই আপনার ডেক্সটপে এই সহকারীকে ইনস্টল করে নিতে পারেন।
            </p>
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-6 text-center">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 font-medium text-xs text-white transition-all shadow-[0_0_15px_rgba(56,189,248,0.3)]"
          >
            বুঝেছি (Got It)
          </button>
        </div>
      </motion.div>
    </div>
  );
}

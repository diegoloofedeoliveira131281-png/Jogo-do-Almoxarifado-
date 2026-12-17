import { useEffect, useState } from 'react';

interface SplashIntroProps {
  onComplete: () => void;
}

export function SplashIntro({ onComplete }: SplashIntroProps) {
  const [phase, setPhase] = useState<'scan' | 'brand' | 'fade'>('scan');

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase('brand'), 900);
    const t2 = window.setTimeout(() => setPhase('fade'), 2900);
    const t3 = window.setTimeout(() => onComplete(), 3450);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070a0f] transition-opacity duration-500 ${
        phase === 'fade' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle architectural blueprint grid */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(16,185,129,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,185,129,0.22) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Laser scan beam */}
      <div className="absolute inset-x-0 h-28 bg-gradient-to-b from-transparent via-emerald-500/20 to-transparent animate-nextech-scan pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center px-6 text-center animate-nextech-reveal">
        {/* Geometric NexTechnologic Emblem */}
        <div className="mb-6 flex items-center justify-center w-20 h-20 rounded-xl border border-emerald-500/40 bg-slate-900/90 shadow-2xl">
          <svg viewBox="0 0 64 64" className="w-12 h-12 text-emerald-400" fill="none">
            <path
              d="M12 48V16L32 32L52 16V48"
              stroke="currentColor"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M12 16H52M12 48H52"
              stroke="#f59e0b"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeOpacity="0.8"
            />
          </svg>
        </div>

        <p className="text-xs font-medium tracking-[0.32em] text-amber-400 uppercase mb-2">
          Apresenta
        </p>

        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-wider text-white">
          Nex<span className="text-emerald-400">Technologic</span>
        </h1>

        <div
          className={`mt-5 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent transition-all duration-700 ${
            phase === 'brand' || phase === 'fade' ? 'w-64 opacity-100' : 'w-12 opacity-40'
          }`}
        />

        <p className="mt-4 text-sm text-slate-400 max-w-md">
          Engine Industrial 3D · Estúdio de Experiências Interativas
        </p>
      </div>

      <button
        type="button"
        onClick={onComplete}
        className="absolute bottom-8 right-8 px-4 py-2 text-xs font-semibold tracking-wider text-slate-300 border border-slate-700 rounded-lg bg-slate-900/80 hover:bg-slate-800 hover:text-white transition-colors"
      >
        Pular abertura
      </button>
    </div>
  );
}

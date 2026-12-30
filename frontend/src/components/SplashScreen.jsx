import React, { useState, useEffect, useMemo } from 'react';
import StegoVaultLogo from './StegoVaultLogo';

/**
 * SplashScreen Component
 *
 * Cinematic Security Boot Sequence (~5.5s total) with Prominent Binary Data & Brand Anchor:
 * - 0.0s - 0.7s: Dark forest green environment boots; ambient glow & cyber grid appear;
 *                Binary data fragments (101101, 110010, 010101, 001011) gradually become visible.
 * - 0.7s - 1.5s: Lock materializes from digital particles; binary particles drift toward the lock.
 * - 1.5s - 2.2s: Horizontal security scan line sweeps across lock; binary characters remain active and readable.
 * - 2.2s - 2.9s: Key generates from particles in the side/bottom area.
 * - 2.9s - 3.45s: Key approaches the lock, aligns with keyhole, and physically enters keyway.
 * - 3.45s - 3.7s: Key enters keyhole; blade enters and clips into lock.
 * - 3.7s - 4.0s: Key rotates 70° inside lock (mechanical tumbler engagement).
 * - 4.0s - 4.25s: Lock unlocks! Shackle pops open (-24°); vault pulse ring ripples. Subtle 250ms pause around unlock.
 * - 4.25s - 4.55s: Encrypted data particles release and disperse outward with golden glow.
 * - 4.55s - 4.65s: Key docks in permanent brand position; data fragments collapse.
 * - 4.65s - 5.35s: STEGOVAULT wordmark in full spotlight with gold sweep; held for ~750ms readable hold!
 * - 5.35s - 5.55s: Soft radial fade out into application Dashboard.
 *
 * Respects prefers-reduced-motion: clean fade from locked to unlocked logo & branding.
 */
export default function SplashScreen({ onFinish }) {
  // Motion preference detection
  const [reducedMotion, setReducedMotion] = useState(false);

  // Animation timeline state:
  const [phase, setPhase] = useState('init');
  const [brandRevealed, setBrandRevealed] = useState(true);
  const [showScanLine, setShowScanLine] = useState(false);
  const [brandScanActive, setBrandScanActive] = useState(false);
  const [brandUnlockGlow, setBrandUnlockGlow] = useState(false);
  const [brandStrengthened, setBrandStrengthened] = useState(false);
  const [vaultPulse, setVaultPulse] = useState(false);
  const [dataReleased, setDataReleased] = useState(false);
  const [dataCollapsed, setDataCollapsed] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);

  useEffect(() => {
    window.__stegoSplashPhase = phase;
  }, [phase]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);

    const handleMotionChange = (e) => setReducedMotion(e.matches);
    mediaQuery.addEventListener?.('change', handleMotionChange);

    // Reduced motion configuration: skip complex motion, show brand & locked logo, fade to unlocked logo, exit after ~2s
    if (mediaQuery.matches) {
      setBrandRevealed(true);
      setPhase('locked');
      const t1 = setTimeout(() => {
        setPhase('branding');
        setBrandStrengthened(true);
      }, 700);
      const t2 = setTimeout(() => setPhase('fade-out'), 1800);
      const t3 = setTimeout(() => onFinish?.(), 2100);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        mediaQuery.removeEventListener?.('change', handleMotionChange);
      };
    }

    // Extended Cinematic Security Boot Sequence (~5.5s total)
    // 0.00s: Dark forest green system boot & binary streams begin
    setPhase('init');

    // 0.15s: STEGOVAULT wordmark fades in as the visual anchor
    const tBrand = setTimeout(() => setBrandRevealed(true), 150);

    // 0.70s: Lock materializes from particles
    const t1 = setTimeout(() => setPhase('lock-materialize'), 700);

    // 1.50s: Security scan line sweeps across lock and STEGOVAULT
    const tScanLine = setTimeout(() => setShowScanLine(true), 1500);
    const tScanLineEnd = setTimeout(() => setShowScanLine(false), 2300);
    const t2 = setTimeout(() => {
      setPhase('security-scan');
      setBrandScanActive(true);
    }, 1500);
    const tScanBrandEnd = setTimeout(() => setBrandScanActive(false), 2200);

    // 2.20s: Key generates from particles in side/bottom area
    const t3 = setTimeout(() => setPhase('key-generate'), 2200);

    // 2.90s: Key approaches lock with trail particles
    const t4 = setTimeout(() => setPhase('key-approach'), 2900);

    // 3.25s: Keyhole detection & illumination
    const t5 = setTimeout(() => setPhase('keyhole-scan'), 3250);

    // 3.45s: Key enters keyhole
    const t6 = setTimeout(() => setPhase('key-insert'), 3450);

    // 3.70s: Key rotates inside lock
    const t7 = setTimeout(() => setPhase('key-rotate'), 3700);

    // 4.00s: Lock unlocks! Shackle opens (-24deg) with vault pulse ring
    const t8 = setTimeout(() => {
      setPhase('lock-open');
      setVaultPulse(true);
      setBrandUnlockGlow(true);
      setTimeout(() => setVaultPulse(false), 600);
      setTimeout(() => setBrandUnlockGlow(false), 500);
    }, 4000);

    // 4.25s: Subtle 250ms unlocking pause completes, encrypted data fragments release outward
    const t9 = setTimeout(() => {
      setDataReleased(true);
      setPhase('data-release');
    }, 4250);

    // 4.55s: Key docks in permanent brand position; data fragments collapse
    const t10 = setTimeout(() => {
      setDataCollapsed(true);
      setPhase('key-exit');
      setBrandStrengthened(true);
    }, 4550);

    // 4.65s: STEGOVAULT branding in full spotlight with gold sweep
    const t11 = setTimeout(() => {
      setPhase('branding');
      setIsFlashing(true);
      setTimeout(() => setIsFlashing(false), 120);
    }, 4650);

    // 4.90s: "ACCESS GRANTED" status badge appears
    const t12 = setTimeout(() => setPhase('access'), 4900);

    // 5.15s: Final branding hold (~800ms readable duration!)
    const t13 = setTimeout(() => setPhase('final-hold'), 5150);

    // 5.35s: Soft radial fade out starts
    const t14 = setTimeout(() => setPhase('fade-out'), 5350);

    // 5.55s: Transition into application Dashboard
    const t15 = setTimeout(() => onFinish?.(), 5550);

    return () => {
      clearTimeout(tBrand);
      clearTimeout(tScanLine);
      clearTimeout(tScanLineEnd);
      clearTimeout(tScanBrandEnd);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
      clearTimeout(t6);
      clearTimeout(t7);
      clearTimeout(t8);
      clearTimeout(t9);
      clearTimeout(t10);
      clearTimeout(t11);
      clearTimeout(t12);
      clearTimeout(t13);
      clearTimeout(t14);
      clearTimeout(t15);
      mediaQuery.removeEventListener?.('change', handleMotionChange);
    };
  }, [onFinish]);

  // Map splash phase to StegoVaultLogo state
  const logoState = useMemo(() => {
    if (reducedMotion) {
      return phase === 'branding' || phase === 'fade-out' ? 'unlocked' : 'locked';
    }
    if (phase === 'init' || phase === 'lock-materialize') return 'materializing';
    if (phase === 'security-scan') return 'scanning';
    if (phase === 'key-generate') return 'key-generating';
    if (phase === 'key-approach') return 'approaching';
    if (phase === 'keyhole-scan') return 'keyhole-scanning';
    if (phase === 'key-insert') return 'inserting';
    if (phase === 'key-rotate') return 'turning';
    if (phase === 'lock-open' || phase === 'data-release') return 'unlocked-turning';
    if (phase === 'key-exit') return 'withdrawing';
    return 'unlocked'; // branding, access, final-hold, fade-out
  }, [phase, reducedMotion]);

  // 1. Digital Pixel-Shaped Floating Sparkles
  const pixelParticles = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => {
      const angle = (i / 28) * 2 * Math.PI;
      const startDist = 160 + (i % 5) * 24;
      const endDist = 36 + (i % 4) * 16;
      return {
        id: i,
        startX: Math.cos(angle) * startDist,
        startY: Math.sin(angle) * startDist * 0.72,
        endX: Math.cos(angle) * endDist,
        endY: Math.sin(angle) * endDist * 0.72,
        color: i % 3 === 0 ? '#D4A83F' : i % 3 === 1 ? '#F5F3E8' : '#526B32',
        size: i % 2 === 0 ? 3 : 2,
        delay: (i * 0.05).toFixed(2),
        duration: 1.8 + (i % 3) * 0.35,
      };
    });
  }, []);

  // 2. Clear, Readable Binary & Digital Security Fragments (0.0s - 3.2s)
  const binaryStreams = useMemo(() => [
    // Outer floating binary sequences
    { id: 'b1', text: '101101', x: -130, y: -75, toX: -85, toY: -45, delay: 0.05, dur: 2.8, color: '#D4A83F' },
    { id: 'b2', text: '110010', x: 105, y: -85, toX: 70, toY: -50, delay: 0.20, dur: 2.9, color: '#F5F3E8' },
    { id: 'b3', text: '010101', x: -140, y: 35, toX: -90, toY: 20, delay: 0.15, dur: 3.0, color: '#D7D8C9' },
    { id: 'b4', text: '111001', x: 120, y: 40, toX: 75, toY: 25, delay: 0.30, dur: 2.8, color: '#D4A83F' },
    { id: 'b5', text: '001011', x: -75, y: -120, toX: -45, toY: -85, delay: 0.25, dur: 2.9, color: '#F5F3E8' },
    { id: 'b6', text: '100110', x: 70, y: -115, toX: 40, toY: -80, delay: 0.40, dur: 2.8, color: '#D7D8C9' },
    { id: 'b7', text: '011011', x: -100, y: 105, toX: -60, toY: 70, delay: 0.32, dur: 2.7, color: '#D4A83F' },
    { id: 'b8', text: '110100', x: 95, y: 100, toX: 55, toY: 65, delay: 0.45, dur: 2.9, color: '#F5F3E8' },

    // Inward converging fragments toward lock/keyhole
    { id: 'b9', text: '101', x: -155, y: -10, toX: -40, toY: 5, delay: 0.50, dur: 2.6, color: '#D4A83F' },
    { id: 'b10', text: '010', x: 145, y: -5, toX: 40, toY: 5, delay: 0.55, dur: 2.6, color: '#D7D8C9' },
    { id: 'b11', text: '0x7F', x: -85, y: -45, toX: -55, toY: -30, delay: 0.65, dur: 2.5, color: '#E0B84F' },
    { id: 'b12', text: 'AES', x: 85, y: -45, toX: 55, toY: -30, delay: 0.70, dur: 2.5, color: '#F5F3E8' },
    { id: 'b13', text: 'LSB', x: -80, y: 55, toX: -50, toY: 35, delay: 0.75, dur: 2.5, color: '#D7D8C9' },
    { id: 'b14', text: 'GCM', x: 80, y: 60, toX: 50, toY: 40, delay: 0.80, dur: 2.4, color: '#D4A83F' },

    // Key-generating particles in lower right quadrant
    { id: 'b15', text: '110', x: 175, y: 155, toX: 135, toY: 130, delay: 1.5, dur: 2.0, color: '#D4A83F' },
    { id: 'b16', text: '001', x: 195, y: 175, toX: 145, toY: 140, delay: 1.6, dur: 1.9, color: '#F5F3E8' },
    { id: 'b17', text: 'KEY', x: 160, y: 185, toX: 130, toY: 150, delay: 1.7, dur: 1.8, color: '#E0B84F' },
  ], []);

  // 3. Encrypted Data Fragments released on unlock (Disperse & Orbit)
  const releasedFragments = useMemo(() => [
    { text: '101101', angle: -60, dist: 115, color: '#D4A83F' },
    { text: 'AES-GCM', angle: -20, dist: 125, color: '#F5F3E8' },
    { text: '0x9F4C', angle: 25, dist: 120, color: '#E0B84F' },
    { text: '110010', angle: 65, dist: 110, color: '#D7D8C9' },
    { text: 'LSB-3', angle: 125, dist: 115, color: '#D4A83F' },
    { text: '001011', angle: 165, dist: 120, color: '#F5F3E8' },
    { text: 'CIPHER', angle: -140, dist: 110, color: '#E0B84F' },
    { text: '010101', angle: -105, dist: 105, color: '#D7D8C9' },
  ].map((item, idx) => {
    const rad = (item.angle * Math.PI) / 180;
    return {
      id: idx,
      text: item.text,
      color: item.color,
      x: Math.cos(rad) * item.dist,
      y: Math.sin(rad) * item.dist,
    };
  }), []);

  const isFadingOut = phase === 'fade-out';

  // Dynamic status badge text aligned with the cinematic sequence
  let statusBadge = null;
  if (!reducedMotion) {
    if (phase === 'init' || phase === 'lock-materialize') {
      statusBadge = { text: 'INITIALIZING VAULT BUFFER', color: 'border-[#D4A83F]/30 text-[#D7D8C9]' };
    } else if (phase === 'security-scan') {
      statusBadge = { text: 'VERIFYING LOCK INTEGRITY...', color: 'border-[#D4A83F]/60 text-[#F5F3E8]' };
    } else if (phase === 'key-generate') {
      statusBadge = { text: 'GENERATING KEYTOKEN...', color: 'border-[#D4A83F]/70 text-[#F5F3E8]' };
    } else if (phase === 'key-approach') {
      statusBadge = { text: 'KEY APPROACHING KEYHOLE', color: 'border-[#D4A83F]/60 text-[#D7D8C9]' };
    } else if (phase === 'keyhole-scan') {
      statusBadge = { text: 'KEY DETECTED • ACCESS VERIFIED', color: 'border-[#D4A83F] text-[#D4A83F] shadow-[0_0_12px_rgba(212,168,63,0.3)]' };
    } else if (phase === 'key-insert') {
      statusBadge = { text: 'INSERTING KEY', color: 'border-[#D4A83F] text-[#F5F3E8]' };
    } else if (phase === 'key-rotate') {
      statusBadge = { text: 'ENGAGING TUMBLERS', color: 'border-[#D4A83F] text-[#D4A83F]' };
    } else if (phase === 'lock-open') {
      statusBadge = { text: 'VAULT UNLOCKED', color: 'border-[#D4A83F] text-[#D4A83F] shadow-[0_0_16px_rgba(212,168,63,0.4)]' };
    } else if (phase === 'data-release') {
      statusBadge = { text: 'DECRYPTING DATA PAYLOAD', color: 'border-[#3D5228] text-[#D7D8C9]' };
    } else if (phase === 'key-exit' || phase === 'branding') {
      statusBadge = {
        text: 'SECURE CHANNEL ESTABLISHED',
        color: 'border-[#D4A83F] text-[#D4A83F] shadow-[0_0_14px_rgba(212,168,63,0.35)]',
      };
    } else if (phase === 'access' || phase === 'final-hold') {
      statusBadge = {
        text: 'ACCESS GRANTED',
        color: 'border-[#D4A83F] text-[#FAF8F2] bg-[#1D321D] shadow-[0_0_18px_rgba(212,168,63,0.5)]',
      };
    }
  }

  return (
    <div
      role="status"
      aria-label="StegoVault initializing"
      onClick={onFinish}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#142315] text-[#F5F3E8] overflow-hidden transition-opacity duration-300 ease-out cursor-pointer ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Skip Boot button */}
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onFinish?.(); }}
        className="absolute top-4 right-4 z-50 px-3 py-1 rounded-full text-[11px] font-mono text-[#D7D8C9] hover:text-[#F5F3E8] bg-[#192B19]/80 hover:bg-[#192B19] border border-[#D4A83F]/30 transition cursor-pointer shadow-md"
      >
        Skip Boot &rarr;
      </button>

      <style>{`
        @keyframes scanSweep {
          0% { top: 12%; opacity: 0; }
          20% { opacity: 0.85; }
          80% { opacity: 0.85; }
          100% { top: 88%; opacity: 0; }
        }
        @keyframes vaultPulseRing {
          0% { width: 40px; height: 40px; opacity: 0.95; transform: translate(-50%, -50%) scale(0.6); }
          100% { width: 300px; height: 300px; opacity: 0; transform: translate(-50%, -50%) scale(1.1); }
        }
        @keyframes dataFragmentBurst {
          0% { transform: translate(0, 0) scale(0.4); opacity: 0.95; }
          60% { opacity: 0.9; }
          100% { transform: translate(var(--target-x), var(--target-y)) scale(1); opacity: 0.8; }
        }
        @keyframes dataCollapseInward {
          0% { transform: translate(var(--target-x), var(--target-y)) scale(1); opacity: 0.8; }
          100% { transform: translate(0px, 95px) scale(0.2); opacity: 0; }
        }
        @keyframes pixelParticleDriftIn {
          0% { transform: translate(var(--start-x), var(--start-y)); opacity: 0; }
          25% { opacity: 0.85; }
          80% { opacity: 0.85; }
          100% { transform: translate(var(--end-x), var(--end-y)); opacity: 0.15; }
        }
        @keyframes binaryStreamDrift {
          0% {
            opacity: 0;
            transform: translate(var(--bs-x), var(--bs-y)) scale(0.85);
          }
          15% {
            opacity: 0.95;
          }
          80% {
            opacity: 0.9;
          }
          100% {
            opacity: 0.2;
            transform: translate(var(--bs-tox), var(--bs-toy)) scale(0.95);
          }
        }
        @keyframes goldShimmerSweep {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>

      {/* 1. Scene 1: Dark Forest Green Environment with Breathing Ambient Light */}
      <div
        className="absolute inset-0 pointer-events-none overflow-hidden"
        style={{
          background: 'radial-gradient(ellipse 70% 60% at 50% 45%, #1D321D 0%, #142315 55%, #102010 100%)',
        }}
      />

      {/* 2. Cybernetic Micro-Grid Background */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(212, 168, 63, 0.08) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(61, 82, 40, 0.15) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
        }}
      />

      {/* 3. Deep Dark Green & Gold Ambient Backlights */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[36rem] h-[36rem] bg-[#192B19]/70 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[24rem] h-[24rem] bg-[#1D321D]/50 rounded-full blur-2xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[14rem] h-[14rem] bg-[#D4A83F]/[0.08] rounded-full blur-xl" />
      </div>

      {/* 4. Subtle Waveguide Guides */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-20">
        <div
          className="absolute left-[20%] top-0 bottom-0 w-[1px] bg-gradient-to-b from-transparent via-[#D4A83F]/40 to-transparent animate-pulse"
          style={{ animationDuration: '3.2s' }}
        />
        <div
          className="absolute right-[20%] top-0 bottom-0 w-[1px] bg-gradient-to-b from-transparent via-[#3D5228]/40 to-transparent animate-pulse"
          style={{ animationDuration: '3.8s', animationDelay: '0.6s' }}
        />
      </div>

      {/* 5. Horizontal Security Scan Line (Sweeps across lock and STEGOVAULT wordmark) */}
      {showScanLine && !reducedMotion && (
        <div
          className="absolute left-0 right-0 pointer-events-none z-0"
          style={{
            height: '2px',
            background:
              'linear-gradient(90deg, transparent 5%, rgba(212,168,63,0.18) 25%, rgba(245,243,232,0.7) 50%, rgba(212,168,63,0.18) 75%, transparent 95%)',
            boxShadow: '0 0 16px rgba(212, 168, 63, 0.45)',
            animation: 'scanSweep 0.8s cubic-bezier(0.4, 0, 0.2, 1) forwards',
          }}
        />
      )}

      {/* 6. Central Visual Core: VISUAL ANCHOR (Lock + Key above STEGOVAULT) */}
      <div className="relative z-10 flex flex-col items-center text-center px-4 max-w-sm sm:max-w-md w-full">
        {/* Lock + Key Logo Container */}
        <div className="relative flex items-center justify-center my-1 sm:my-2 w-full">
          {/* Digital Pixel-Shaped Sparkles Drifting Inward */}
          {!reducedMotion && (phase === 'init' || phase === 'lock-materialize' || phase === 'security-scan') && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              {pixelParticles.map((p) => (
                <span
                  key={p.id}
                  className="absolute rounded-[1px]"
                  style={{
                    '--start-x': `${p.startX}px`,
                    '--start-y': `${p.startY}px`,
                    '--end-x': `${p.endX}px`,
                    '--end-y': `${p.endY}px`,
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    backgroundColor: p.color,
                    boxShadow: `0 0 4px ${p.color}`,
                    animation: `pixelParticleDriftIn ${p.duration}s cubic-bezier(0.2, 0.8, 0.4, 1) ${p.delay}s forwards`,
                  }}
                />
              ))}
            </div>
          )}

          {/* VISIBLE BINARY & DIGITAL PARTICLES (0.0s - 3.2s) */}
          {!reducedMotion && (phase === 'init' || phase === 'lock-materialize' || phase === 'security-scan' || phase === 'key-generate') && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              {binaryStreams.map((b) => (
                <span
                  key={b.id}
                  className="absolute font-mono text-[9px] sm:text-[10px] font-bold tracking-wider select-none"
                  style={{
                    '--bs-x': `${b.x}px`,
                    '--bs-y': `${b.y}px`,
                    '--bs-tox': `${b.toX}px`,
                    '--bs-toy': `${b.toY}px`,
                    color: b.color,
                    textShadow: `0 0 6px ${b.color}88`,
                    animation: `binaryStreamDrift ${b.dur}s ease-in-out ${b.delay}s forwards`,
                  }}
                >
                  {b.text}
                </span>
              ))}
            </div>
          )}

          {/* Vault Pulse Ring on Unlock */}
          {vaultPulse && !reducedMotion && (
            <div
              className="absolute top-1/2 left-1/2 rounded-full border border-[#D4A83F]/80 pointer-events-none"
              style={{
                boxShadow: '0 0 25px rgba(212, 168, 63, 0.55)',
                animation: 'vaultPulseRing 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
              }}
            />
          )}

          {/* Encrypted Data Fragments (Release & Orbit on Unlock) */}
          {dataReleased && !reducedMotion && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              {releasedFragments.map((f) => (
                <span
                  key={f.id}
                  className="absolute font-mono text-[9px] sm:text-[10px] font-bold select-none tracking-wider"
                  style={{
                    '--target-x': `${f.x}px`,
                    '--target-y': `${f.y}px`,
                    color: f.color,
                    textShadow: `0 0 8px ${f.color}`,
                    animation: dataCollapsed
                      ? 'dataCollapseInward 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards'
                      : 'dataFragmentBurst 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                  }}
                >
                  {f.text}
                </span>
              ))}
            </div>
          )}

          {/* StegoVault Logo Animated Lock + Key (Single Source of Truth) */}
          <div
            className="flex items-center justify-center transition-all duration-500 ease-out motion-reduce:transition-none motion-reduce:transform-none opacity-100 scale-100"
          >
            <StegoVaultLogo
              state={logoState}
              isFlashing={isFlashing}
              reducedMotion={reducedMotion}
              className="w-32 h-32 sm:w-40 sm:h-40 md:w-44 md:h-44 drop-shadow-[0_0_30px_rgba(212,168,63,0.3)]"
            />
          </div>
        </div>

        {/* Dynamic Status Badge (Positioned directly below lock) */}
        <div
          className="h-7 flex items-center justify-center transition-all duration-300 my-1"
          style={{ minHeight: '28px' }}
        >
          {statusBadge && (
            <div
              className={`inline-flex items-center space-x-2 px-3 py-0.5 rounded-full bg-[#192B19]/90 border backdrop-blur-sm shadow-[0_0_12px_rgba(212,168,63,0.2)] animate-pulse ${statusBadge.color}`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4A83F] shadow-[0_0_8px_currentColor]" />
              <span className="font-mono text-[9px] sm:text-[10px] font-semibold tracking-[0.22em] uppercase">
                {statusBadge.text}
              </span>
            </div>
          )}
        </div>

        {/* CORE REQUIREMENT: STEGOVAULT BRAND ANCHOR */}
        <div
          className={`space-y-1 transition-all duration-400 ease-out motion-reduce:transition-none motion-reduce:transform-none ${
            brandRevealed ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
          style={{
            filter: brandUnlockGlow
              ? 'drop-shadow(0 0 20px rgba(212, 168, 63, 0.85))'
              : brandScanActive
              ? 'drop-shadow(0 0 14px rgba(212, 168, 63, 0.65))'
              : brandStrengthened
              ? 'drop-shadow(0 2px 14px rgba(212, 168, 63, 0.45))'
              : 'drop-shadow(0 2px 8px rgba(0, 0, 0, 0.35))',
            transition: 'filter 350ms ease, opacity 400ms ease, transform 400ms ease',
          }}
        >
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight font-sans flex items-center justify-center">
            <span className="text-[#F5F3E8] drop-shadow-[0_2px_10px_rgba(245,243,232,0.2)]">
              STEGO{' '}
            </span>
            <span
              className="ml-2 text-transparent bg-clip-text"
              style={{
                backgroundImage: brandStrengthened
                  ? 'linear-gradient(135deg, #E0B84F 0%, #FAF8F2 25%, #D4A83F 50%, #B98B2F 75%, #E0B84F 100%)'
                  : 'linear-gradient(135deg, #E0B84F 0%, #D4A83F 50%, #B98B2F 100%)',
                backgroundSize: brandStrengthened ? '200% auto' : '100% auto',
                animation: brandStrengthened ? 'goldShimmerSweep 1.2s ease-out forwards' : 'none',
              }}
            >
              VAULT
            </span>
          </h1>
          <p className="text-[10px] sm:text-xs font-mono font-medium tracking-[0.25em] text-[#D7D8C9]/90 uppercase">
            AUTHENTICATED CRYPTOGRAPHIC VAULT
          </p>
        </div>

        {/* Subtle Loading Shimmer Dots */}
        <div
          className={`mt-4 flex items-center justify-center space-x-1.5 transition-opacity duration-300 ${
            brandRevealed ? 'opacity-80' : 'opacity-0'
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#D4A83F] animate-pulse" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#F5F3E8] animate-pulse [animation-delay:180ms]" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#D7D8C9] animate-pulse [animation-delay:360ms]" />
        </div>
      </div>

      {/* 7. Soft Radial Transition Lens Flare into Dashboard */}
      <div
        className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-150 ease-out ${
          isFlashing && !reducedMotion ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ transitionDuration: isFlashing ? '70ms' : '180ms' }}
      >
        <div
          className="w-72 h-72 sm:w-96 sm:h-96 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(212, 168, 63, 0.4) 0%, rgba(61, 82, 40, 0.25) 35%, rgba(25, 43, 25, 0.1) 60%, transparent 75%)',
            filter: 'blur(20px)',
          }}
        />
      </div>
    </div>
  );
}

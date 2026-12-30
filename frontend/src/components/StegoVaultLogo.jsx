import React from 'react';

/**
 * StegoVaultLogo Component
 *
 * Official StegoVault Brand Logo & Realistic Physical Unlocking Animation:
 * - Geometric cybernetic vault lock with precision chamfered plates
 * - Distinctive cryptographic key with hexagonal bow, waveguide channel & cipher bittings
 * - Dynamic states mapped to the 4.5s cinematic master timeline:
 *     'materializing'   -> 0.0s–0.8s: Lock outline gathers from particles with golden edge highlight
 *     'scanning'        -> 0.8s–1.3s: Lock chassis security scanning beam sweeps; outer reticle spins
 *     'key-generating'  -> 1.3s–1.7s: Key outline forms from gathered particles at origin
 *     'locked'          -> Lock closed, keyhole clearly visible, key off-screen
 *     'approaching'     -> 1.7s–2.1s: Key glides from side/bottom area, tip aligns at keyhole (100, 133)
 *     'keyhole-scanning'-> 2.1s–2.3s: Key poised at keyhole, keyhole illuminates with golden scanning ring
 *     'inserting'       -> 2.3s–2.6s: Key slides INTO the keyhole; blade enters and partially disappears into lock
 *     'inserted'        -> Brief pause while key is seated inside the keyhole
 *     'turning'         -> 2.6s–2.9s: Key physically rotates 70° inside lock, pivoting precisely at keyhole
 *     'unlocked-turning'-> 2.9s–3.4s: Mechanical shackle release (-24deg) + radiant cyan/gold unlock pulse
 *     'withdrawing'     -> 3.4s–3.7s: Key turns back & gently pulls back OUT of keyhole into full view
 *     'unlocked'        -> 3.7s+: Permanent unified Lock + Key brand mark (docked beside lock at 162, 126)
 * - Scalable vector graphics (SVG) with warm white/ivory core & subtle dark olive green (#526342) border
 */
export default function StegoVaultLogo({
  state = 'unlocked',
  isFlashing = false,
  showGlow = true,
  reducedMotion = false,
  className = '',
  style = {},
}) {
  // If reduced motion is requested, switch cleanly between locked and unlocked
  const currentState = reducedMotion
    ? (state === 'locked' || state === 'materializing' ? 'locked' : 'unlocked')
    : state;

  // Mechanical shackle state:
  // Locked closed (0deg) during materializing, scanning, locked, approach, keyhole-scan, insert, and turn
  // Pops open (-24deg) upon authentication in unlocked-turning, withdrawing, and unlocked
  const isShackleOpen =
    currentState === 'unlocked-turning' ||
    currentState === 'withdrawing' ||
    currentState === 'unlocked';

  // Lock chassis opacity & highlight:
  const isMaterializing = currentState === 'materializing';
  const isScanning = currentState === 'scanning';
  const lockOpacity = isMaterializing ? 0.85 : 1;

  // Transform, opacity, clipping, and transitions for the Cryptographic Key:
  // Local origin (0, 0) is situated on the key shaft directly at the keyhole collar.
  // Bow is at y in [-42, -10]. Shaft extends to y = 38 (tip).
  let keyTransform = 'translate(162px, 126px) rotate(32deg)';
  let keyOpacity = 1;
  let isBladeClipped = false;
  let transitionStyle = 'transform 450ms cubic-bezier(0.25, 1, 0.5, 1), opacity 350ms ease';

  if (currentState === 'materializing' || currentState === 'scanning' || currentState === 'locked') {
    // 1. Initial lock phase: key is off-screen / invisible
    keyTransform = 'translate(195px, 185px) rotate(45deg)';
    keyOpacity = 0;
    isBladeClipped = false;
    transitionStyle = 'transform 400ms ease, opacity 300ms ease';
  } else if (currentState === 'key-generating') {
    // 2. Key generates from particles: forms at starting position with golden shimmer
    keyTransform = 'translate(195px, 185px) rotate(45deg)';
    keyOpacity = 0.95;
    isBladeClipped = false;
    transitionStyle = 'opacity 500ms ease-in, transform 500ms ease-out';
  } else if (currentState === 'approaching') {
    // 3. Key approaches lock: glides smoothly from side/bottom area toward keyhole (100, 133)
    keyTransform = 'translate(138px, 133px) rotate(90deg)';
    keyOpacity = 1;
    isBladeClipped = false;
    transitionStyle = 'transform 550ms cubic-bezier(0.25, 1, 0.35, 1), opacity 300ms ease';
  } else if (currentState === 'keyhole-scanning') {
    // 4. Key arrives at keyhole: tip touches entrance at (100, 133), keyhole illuminates
    keyTransform = 'translate(138px, 133px) rotate(90deg)';
    keyOpacity = 1;
    isBladeClipped = false;
    transitionStyle = 'none';
  } else if (currentState === 'inserting') {
    // 5. Key enters keyhole: blade pushes into the keyhole and partially disappears into lock
    keyTransform = 'translate(100px, 133px) rotate(90deg)';
    keyOpacity = 1;
    isBladeClipped = true;
    transitionStyle = 'transform 360ms cubic-bezier(0.4, 0, 0.2, 1), clip-path 360ms cubic-bezier(0.4, 0, 0.2, 1)';
  } else if (currentState === 'inserted') {
    // 6. Brief pause while fully seated in lock
    keyTransform = 'translate(100px, 133px) rotate(90deg)';
    keyOpacity = 1;
    isBladeClipped = true;
    transitionStyle = 'none';
  } else if (currentState === 'turning' || currentState === 'unlocking') {
    // 7. Key rotates 70° inside lock; pivot is strictly at keyhole (100, 133)
    keyTransform = 'translate(100px, 133px) rotate(20deg)';
    keyOpacity = 1;
    isBladeClipped = true;
    transitionStyle = 'transform 340ms cubic-bezier(0.34, 1.25, 0.64, 1)';
  } else if (currentState === 'unlocked-turning') {
    // 8. Lock opens: shackle releases, key remains turned
    keyTransform = 'translate(100px, 133px) rotate(20deg)';
    keyOpacity = 1;
    isBladeClipped = true;
    transitionStyle = 'none';
  } else if (currentState === 'withdrawing') {
    // 9. Key removal: key turns back and gently pulls back OUT of keyhole, blade re-emerging
    keyTransform = 'translate(138px, 133px) rotate(90deg)';
    keyOpacity = 1;
    isBladeClipped = false;
    transitionStyle = 'transform 320ms cubic-bezier(0.25, 1, 0.5, 1), clip-path 260ms ease-out';
  } else {
    // 10. 'unlocked' (default permanent StegoVault brand mark composition)
    keyTransform = 'translate(162px, 126px) rotate(32deg)';
    keyOpacity = 1;
    isBladeClipped = false;
    transitionStyle = 'transform 500ms cubic-bezier(0.25, 1, 0.5, 1), opacity 350ms ease';
  }

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{
        aspectRatio: '160 / 164',
        ...style,
      }}
      aria-label="StegoVault Cryptographic Lock and Key"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="38 22 160 164"
        fill="none"
        className="w-full h-full object-contain pointer-events-none"
        style={{ overflow: 'visible' }}
      >
        <defs>
          <style>{`
            @keyframes lockScanBeam {
              0% { transform: translateY(-15px); opacity: 0.2; }
              50% { opacity: 0.85; }
              100% { transform: translateY(70px); opacity: 0.2; }
            }
            @keyframes keyTrailPulse {
              0% { opacity: 0.8; transform: scale(1); }
              100% { opacity: 0; transform: scale(0.3); }
            }
          `}</style>

          {/* Clean Warm White / Ivory Shackle Gradient */}
          <linearGradient id="svgShackleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="30%" stopColor="#FAF8F2" />
            <stop offset="70%" stopColor="#EDE9DC" />
            <stop offset="100%" stopColor="#DDD7C7" />
          </linearGradient>

          {/* Clean Warm White / Ivory Vault Armor Plate Gradient */}
          <linearGradient id="svgBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#FAF8F2" />
            <stop offset="100%" stopColor="#EFECE1" />
          </linearGradient>

          {/* Soft Cream / Ivory Inner Plate Gradient */}
          <linearGradient id="svgInnerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FAF8F2" />
            <stop offset="100%" stopColor="#EDE9DC" />
          </linearGradient>

          {/* Subtle Dark Olive Green Border Gradient (~#526342) */}
          <linearGradient id="svgBodyBorder" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#627550" />
            <stop offset="50%" stopColor="#526342" />
            <stop offset="100%" stopColor="#435136" />
          </linearGradient>

          {/* Clean Warm White / Ivory Key Titanium Gradient */}
          <linearGradient id="svgKeyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="35%" stopColor="#FAF8F2" />
            <stop offset="75%" stopColor="#EDE9DC" />
            <stop offset="100%" stopColor="#DDD7C7" />
          </linearGradient>

          {/* Golden Highlight Gradient for Materialization */}
          <linearGradient id="svgGoldHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E0B84F" />
            <stop offset="50%" stopColor="#D4A83F" />
            <stop offset="100%" stopColor="#B98B2F" />
          </linearGradient>

          {/* Core Glow Filter */}
          <filter id="svgGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          <filter id="svgGoldGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          <filter id="svgSubtleGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="7" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          {/* Key Blade Clipping Mask for Keyhole Insertion */}
          <clipPath id="svgKeyBladeClip">
            <rect
              x="-30"
              y="-60"
              width="60"
              height={isBladeClipped ? 64 : 110}
              style={{
                transition: reducedMotion ? 'none' : 'height 320ms cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            />
          </clipPath>
        </defs>

        {/* 1. Ambient Core Backlight Glow */}
        {showGlow && (
          <>
            <circle
              cx="100"
              cy="133"
              r="48"
              fill="#3D5228"
              opacity={isFlashing ? 0.35 : currentState === 'unlocked-turning' ? 0.32 : isMaterializing ? 0.25 : 0.15}
              filter="url(#svgSubtleGlow)"
              style={{ transition: 'opacity 300ms ease' }}
            />
            <circle
              cx="100"
              cy="133"
              r="22"
              fill={isMaterializing || isScanning ? '#D4A83F' : '#FAF8F2'}
              opacity={isFlashing ? 0.6 : currentState === 'unlocked-turning' ? 0.5 : isMaterializing ? 0.35 : 0.22}
              filter="url(#svgGlow)"
              style={{ transition: 'opacity 300ms ease, fill 300ms ease' }}
            />
          </>
        )}

        {/* 2. THE LOCK SHACKLE */}
        <g
          style={{
            transformOrigin: '74px 90px',
            transform: isShackleOpen ? 'rotate(-24deg)' : 'rotate(0deg)',
            opacity: lockOpacity,
            transition: reducedMotion
              ? 'none'
              : 'transform 340ms cubic-bezier(0.22, 1.15, 0.36, 1), opacity 300ms ease',
            willChange: 'transform',
          }}
        >
          {/* Subtle Dark Olive Green Shackle Border (#526342) */}
          <path
            d="M 74,90 V 58 C 74,38 126,38 126,58 V 74"
            stroke={isMaterializing ? '#D4A83F' : '#526342'}
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ transition: 'stroke 300ms ease' }}
          />
          {/* Clean Warm White/Ivory Shackle Core */}
          <path
            d="M 74,90 V 58 C 74,38 126,38 126,58 V 74"
            stroke="url(#svgShackleGrad)"
            strokeWidth="11.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Shackle Locking Notch Highlight */}
          <circle cx="126" cy="74" r="3" fill="#FFFFFF" opacity="0.95" />
        </g>

        {/* 3. LOCK CHASSIS (Vault Armor Body) */}
        <g style={{ opacity: lockOpacity, transition: 'opacity 300ms ease' }}>
          {/* Outer Beveled Chamfer Plate */}
          <polygon
            points="60,94 72,82 128,82 140,94 140,166 128,178 72,178 60,166"
            fill="url(#svgBodyGrad)"
            stroke={isMaterializing ? '#D4A83F' : '#526342'}
            strokeWidth="1.5"
            strokeLinejoin="round"
            style={{ transition: 'stroke 300ms ease' }}
          />

          {/* Inner Plate with Inset Cyber Rim */}
          <polygon
            points="67,98 76,89 124,89 133,98 133,162 124,171 76,171 67,162"
            fill="url(#svgInnerGrad)"
            stroke={isMaterializing ? '#D4A83F' : '#526342'}
            strokeWidth="1.2"
            strokeOpacity="0.65"
            style={{ transition: 'stroke 300ms ease' }}
          />

          {/* Cryptographic Circuit Traces & Micro-Vias */}
          <path
            d="M 72,112 L 84,112 L 90,118"
            stroke="#526342"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.75"
          />
          <circle cx="72" cy="112" r="1.8" fill="#526342" />

          <path
            d="M 128,112 L 116,112 L 110,118"
            stroke="#526342"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.75"
          />
          <circle cx="128" cy="112" r="1.8" fill="#526342" />

          <path
            d="M 72,154 L 84,154 L 92,146"
            stroke="#526342"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.75"
          />
          <circle cx="72" cy="154" r="1.8" fill="#526342" />

          <path
            d="M 128,154 L 116,154 L 108,146"
            stroke="#526342"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.75"
          />
          <circle cx="128" cy="154" r="1.8" fill="#526342" />
        </g>

        {/* Security Scan Effect across Lock Chassis */}
        {isScanning && !reducedMotion && (
          <g className="pointer-events-none">
            {/* Subtle Vertical Scanning Line across Chassis */}
            <g style={{ animation: 'lockScanBeam 0.7s ease-in-out infinite alternate' }}>
              <line
                x1="62"
                y1="100"
                x2="138"
                y2="100"
                stroke="#D4A83F"
                strokeWidth="1.5"
                opacity="0.85"
                filter="url(#svgGoldGlow)"
              />
            </g>
            {/* Minimal Outer Security Ellipse */}
            <ellipse
              cx="100"
              cy="133"
              rx="46"
              ry="42"
              fill="none"
              stroke="#D4A83F"
              strokeWidth="1"
              strokeDasharray="4 6"
              opacity="0.6"
              className="animate-spin"
              style={{ animationDuration: '6s' }}
            />
          </g>
        )}

        {/* 4. KEYWAY CORE (Cyber Aperture) */}
        <circle
          cx="100"
          cy="133"
          r="18"
          fill="#EDE9DC"
          stroke="#526342"
          strokeWidth="1.4"
        />
        <circle
          cx="100"
          cy="133"
          r="14"
          fill="#FAF8F2"
          stroke="#526342"
          strokeWidth="0.8"
          strokeOpacity="0.7"
        />

        {/* Precision Cardinal Aperture Ticks */}
        <line x1="100" y1="116" x2="100" y2="118" stroke="#526342" strokeWidth="1.4" />
        <line x1="100" y1="148" x2="100" y2="150" stroke="#526342" strokeWidth="1.4" />
        <line x1="83" y1="133" x2="85" y2="133" stroke="#526342" strokeWidth="1.4" />
        <line x1="115" y1="133" x2="117" y2="133" stroke="#526342" strokeWidth="1.4" />

        {/* Keyhole Slot (High-contrast dark interior, clearly visible before key enters) */}
        <circle cx="100" cy="129" r="4.5" fill="#102010" stroke="#526342" strokeWidth="1" />
        <path
          d="M 97.5,130 L 96.5,140 L 103.5,140 L 102.5,130 Z"
          fill="#102010"
          stroke="#526342"
          strokeWidth="1"
        />
        <line x1="100" y1="127" x2="100" y2="138" stroke="#FAF8F2" strokeWidth="1" opacity="0.9" />

        {/* Keyhole Illumination & Scan Reticle (Active when key approaches entrance) */}
        {currentState === 'keyhole-scanning' && !reducedMotion && (
          <g className="pointer-events-none">
            <circle
              cx="100"
              cy="133"
              r="12"
              fill="none"
              stroke="#D4A83F"
              strokeWidth="1.5"
              strokeDasharray="4 3"
              opacity="0.9"
              className="animate-spin"
              style={{ animationDuration: '2.5s' }}
            />
            <circle
              cx="100"
              cy="133"
              r="6"
              fill="#D4A83F"
              opacity="0.35"
              filter="url(#svgGoldGlow)"
            />
          </g>
        )}

        {/* Keyhole Unlock Pulse & Mechanical Micro-Burst */}
        {currentState === 'unlocked-turning' && !reducedMotion && (
          <g className="pointer-events-none">
            <circle
              cx="100"
              cy="133"
              r="16"
              fill="none"
              stroke="#D4A83F"
              strokeWidth="1.5"
              opacity="0.85"
              className="animate-ping"
              style={{ animationDuration: '600ms' }}
            />
            <circle
              cx="100"
              cy="133"
              r="8"
              fill="#FAF8F2"
              opacity="0.85"
              filter="url(#svgGlow)"
            />
            {/* Cardinal micro-burst sparkles */}
            <line x1="100" y1="113" x2="100" y2="107" stroke="#D4A83F" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="100" y1="153" x2="100" y2="159" stroke="#D4A83F" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="80" y1="133" x2="74" y2="133" stroke="#D4A83F" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="120" y1="133" x2="126" y2="133" stroke="#D4A83F" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )}

        {/* 5. THE CRYPTOGRAPHIC KEY */}
        <g
          style={{
            transformOrigin: '0px 0px',
            transform: keyTransform,
            opacity: keyOpacity,
            clipPath: isBladeClipped ? 'inset(0% 0% 44% 0%)' : 'inset(0% 0% 0% 0%)',
            transition: reducedMotion
              ? 'none'
              : `${transitionStyle}, clip-path 320ms cubic-bezier(0.4, 0, 0.2, 1)`,
            willChange: 'transform, opacity, clip-path',
          }}
          clipPath="url(#svgKeyBladeClip)"
        >
          {/* Key Bow (Hexagonal Digital Head) */}
          <polygon
            points="0,-42 13,-34 13,-18 0,-10 -13,-18 -13,-34"
            fill="url(#svgBodyGrad)"
            stroke={currentState === 'key-generating' ? '#D4A83F' : '#526342'}
            strokeWidth="1.5"
            strokeLinejoin="round"
            style={{ transition: 'stroke 300ms ease' }}
          />
          {/* Inner Bow Cutout */}
          <polygon
            points="0,-36 8,-31 8,-21 0,-16 -8,-21 -8,-31"
            fill="#EDE9DC"
            stroke="#526342"
            strokeWidth="1"
            strokeOpacity="0.8"
          />
          <circle cx="0" cy="-26" r="2.5" fill="#526342" opacity="0.9" />

          {/* Key Shaft / Blade */}
          <rect
            x="-3.5"
            y="-10"
            width="7"
            height="48"
            rx="1.5"
            fill="url(#svgKeyGrad)"
            stroke={currentState === 'key-generating' ? '#D4A83F' : '#526342'}
            strokeWidth="0.9"
            style={{ transition: 'stroke 300ms ease' }}
          />
          {/* Waveguide Spine Groove */}
          <line x1="0" y1="-8" x2="0" y2="34" stroke="#526342" strokeWidth="0.8" opacity="0.6" />

          {/* Cryptographic Cipher Bits (Teeth) */}
          <path
            d="M 3.5,12 H 10 V 16 H 3.5 Z
               M 3.5,20 H 13 V 24 H 3.5 Z
               M 3.5,28 H 8.5 V 32 H 3.5 Z"
            fill="url(#svgKeyGrad)"
            stroke="#526342"
            strokeWidth="0.8"
          />
          <circle cx="7" cy="14" r="0.8" fill="#526342" />
          <circle cx="9" cy="22" r="0.8" fill="#526342" />
          <circle cx="6" cy="30" r="0.8" fill="#526342" />
        </g>

        {/* Subtle Golden Particle Trail behind Key during Approach */}
        {currentState === 'approaching' && !reducedMotion && (
          <g className="pointer-events-none">
            <circle cx="155" cy="148" r="1.5" fill="#D4A83F" opacity="0.75" style={{ animation: 'keyTrailPulse 400ms ease-out forwards' }} />
            <circle cx="168" cy="160" r="1.2" fill="#F5F3E8" opacity="0.65" style={{ animation: 'keyTrailPulse 450ms ease-out forwards' }} />
            <circle cx="180" cy="172" r="1.0" fill="#D4A83F" opacity="0.55" style={{ animation: 'keyTrailPulse 500ms ease-out forwards' }} />
          </g>
        )}

        {/* Specular Highlights */}
        <circle cx="66" cy="88" r="1.5" fill="#FFFFFF" opacity="0.9" />
        <circle cx="134" cy="88" r="1.5" fill="#FFFFFF" opacity="0.9" />
      </svg>
    </div>
  );
}

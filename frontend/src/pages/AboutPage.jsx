import React from 'react';
import { 
  Shield, 
  Lock, 
  Unlock, 
  Binary, 
  Key, 
  Cpu, 
  Layers, 
  FileCheck2, 
  AlertTriangle, 
  Sparkles, 
  UploadCloud, 
  ArrowRight, 
  CheckCircle2, 
  Terminal, 
  EyeOff, 
  Zap, 
  Gauge, 
  ShieldCheck, 
  HardDrive,
  RefreshCw,
  Search,
  BookOpen
} from 'lucide-react';

export default function AboutPage({ setActivePage }) {
  const steps = [
    {
      num: '01',
      title: 'Upload Image',
      desc: 'Select any lossless PNG or BMP carrier image to act as the secret cover medium.',
      icon: UploadCloud,
      color: 'from-cyan-500 to-blue-500',
    },
    {
      num: '02',
      title: 'Encrypt Message',
      desc: 'The secret plaintext is transformed into authenticated ciphertext using Scrypt & AES-256-GCM.',
      icon: Lock,
      color: 'from-blue-500 to-teal-500',
    },
    {
      num: '03',
      title: 'Embed Payload',
      desc: 'Ciphertext bits are embedded sequentially into the least-significant bits of RGB color channels.',
      icon: Binary,
      color: 'from-teal-500 to-emerald-500',
    },
    {
      num: '04',
      title: 'Extract & Decrypt',
      desc: 'The recipient extracts the bitstream and decrypts the authenticated payload using the passphrase.',
      icon: Unlock,
      color: 'from-emerald-500 to-cyan-500',
    },
  ];

  const securityArch = [
    {
      title: 'AES-256-GCM',
      subtitle: 'Authenticated Symmetric Cipher',
      desc: 'Authenticated encryption protects both the confidentiality and integrity of the secret payload. A 128-bit GMAC tag ensures that any modification to the carrier bits or ciphertext is detected immediately.',
      icon: Lock,
      badge: '256-Bit AEAD',
      tagColor: 'text-cyan-400 border-cyan-800 bg-cyan-950/60',
    },
    {
      title: 'Scrypt KDF',
      subtitle: 'Memory-Hard Key Derivation',
      desc: 'Transforms the user’s passphrase into a 256-bit cryptographic key using a 16-byte random salt and memory-hardness parameters (N=16384, r=8, p=1). Drastically hinders GPU/ASIC brute-force dictionary attacks.',
      icon: Key,
      badge: 'OWASP / RFC 7914',
      tagColor: 'text-emerald-400 border-emerald-800 bg-emerald-950/60',
    },
    {
      title: 'LSB Steganography',
      subtitle: 'Spatial-Domain Information Hiding',
      desc: 'Encrypted payload data is embedded into the selected least-significant bits of RGB channels (3 bits per pixel). In RGBA PNGs, the alpha channel is untouched to prevent visual transparency degradation.',
      icon: Binary,
      badge: '3 Bits / Pixel',
      tagColor: 'text-teal-400 border-teal-800 bg-teal-950/60',
    },
    {
      title: 'Privacy-Focused Processing',
      subtitle: 'Zero-Persistence In-Memory Buffers',
      desc: 'StegoVault avoids persistent storage of secret messages, passphrases, and uploaded carrier images. All transformations occur strictly in volatile RAM memory (io.BytesIO) and are discarded after response.',
      icon: Cpu,
      badge: 'Zero Storage',
      tagColor: 'text-indigo-400 border-indigo-800 bg-indigo-950/60',
    },
  ];

  const techStack = [
    {
      category: 'Frontend',
      technologies: ['React 19', 'Vite', 'Tailwind CSS v4'],
      icon: Layers,
      highlight: 'Reactive UI & Clean Cyber Theme',
    },
    {
      category: 'Backend',
      technologies: ['Python 3.14', 'FastAPI', 'Uvicorn ASGI'],
      icon: Terminal,
      highlight: 'Asynchronous High-Throughput REST API',
    },
    {
      category: 'Security',
      technologies: ['AES-256-GCM', 'Scrypt KDF', 'Cryptography Lib'],
      icon: Shield,
      highlight: 'Authenticated Encryption & KDF',
    },
    {
      category: 'Image Processing',
      technologies: ['Pillow (PIL)', 'LSB Steganography', 'In-Memory Buffers'],
      icon: Binary,
      highlight: 'Lossless PNG/BMP Manipulation',
    },
    {
      category: 'Testing & Verification',
      technologies: ['Pytest', 'FastAPI TestClient', 'HTTPX'],
      icon: FileCheck2,
      highlight: '54 Automated Unit & Security Tests',
    },
  ];

  const features = [
    { title: 'Hide secret messages inside PNG images', desc: 'Securely embeds arbitrary UTF-8 text into pixel color planes.' },
    { title: 'AES-256-GCM encryption', desc: 'Guarantees confidentiality and cryptographic tamper detection.' },
    { title: 'Password-based key derivation', desc: 'Utilizes Scrypt with cryptographically random 16-byte salt.' },
    { title: 'Extract and decrypt hidden messages', desc: 'Authenticates and decrypts messages with one-click copy.' },
    { title: 'Payload capacity checking', desc: 'Strictly verifies image dimensions before allocating embedding bits.' },
    { title: 'Image analysis & detection', desc: 'Detects presence of StegoVault carrier headers and structure.' },
    { title: 'MSE and PSNR analysis', desc: 'Measures Mean Squared Error & Peak Signal-to-Noise Ratio fidelity.' },
    { title: 'Input validation', desc: 'Blocks empty fields, oversized payloads, and invalid characters.' },
    { title: 'Security-focused error handling', desc: 'Suppresses Python stack traces and internal filesystem paths.' },
    { title: 'Responsive interface', desc: 'Crafted for mobile, tablet, and desktop cybersecurity workflows.' },
  ];

  const limitations = [
    'The current implementation primarily targets PNG and BMP lossless images (lossy formats like JPEG destroy LSB data).',
    'LSB steganography can be detectable through advanced statistical steganalysis (such as Sample Pair Analysis under high payload density).',
    'Image modification, cropping, or lossy compression during web transit can damage or destroy the hidden payload bits.',
    'The security of password-protected payloads depends partly on user password strength and entropy.',
    'The project is intended as a cybersecurity/academic application rather than a replacement for specialized high-security military-grade systems.',
  ];

  const futureScope = [
    'Support for additional file payloads (PDFs, binary documents, audio)',
    'Advanced steganalysis detection algorithms (Chi-Square & Sample Pair Analysis curves)',
    'More image formats where technically appropriate (lossless WebP, TIFF)',
    'Optional user authentication and access controls',
    'Optional client-side encrypted local history storage',
    'More advanced image-quality metrics (SSIM - Structural Similarity Index)',
    'Deployment hardening & containerized sandboxing',
    'Formal security auditing and automated fuzz testing',
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-16 py-4">
      {/* 1. HERO SECTION */}
      <section className="relative rounded-3xl bg-gradient-to-b from-slate-900/90 via-slate-900/60 to-slate-950/80 border border-slate-800 p-8 sm:p-12 overflow-hidden shadow-2xl backdrop-blur-md">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4 text-left">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-cyan-950/70 border border-cyan-800/50 text-xs font-mono text-cyan-400">
              <Shield className="w-3.5 h-3.5" />
              <span>Cybersecurity Research & Academic Framework</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-100">
              About{' '}
              <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 bg-clip-text text-transparent">
                StegoVault
              </span>
            </h1>

            <p className="text-base sm:text-lg font-medium text-slate-300 leading-relaxed">
              Secure image steganography powered by encryption and privacy-focused processing.
            </p>

            <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
              StegoVault is a cybersecurity application that combines cryptography and image steganography to protect sensitive information. A secret message is encrypted before being embedded inside an image using Least Significant Bit (LSB) steganography.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              {setActivePage && (
                <>
                  <button
                    onClick={() => setActivePage('encode')}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition cursor-pointer flex items-center space-x-2"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Try Encoding</span>
                  </button>
                  <button
                    onClick={() => setActivePage('docs')}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer flex items-center space-x-2"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                    <span>View Documentation</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Steganography / Cyber Visual */}
          <div className="lg:col-span-4 flex justify-center">
            <div className="relative w-64 h-64 rounded-2xl bg-slate-950/90 border border-slate-800 p-4 flex flex-col justify-between shadow-inner">
              <div className="flex items-center justify-between text-xs font-mono text-slate-500 border-b border-slate-800/80 pb-2">
                <span className="flex items-center space-x-1.5 text-cyan-400">
                  <Terminal className="w-3.5 h-3.5" />
                  <span>STEGO_PIPELINE</span>
                </span>
                <span className="text-emerald-400">STATUS: ACTIVE</span>
              </div>

              <div className="my-auto space-y-3 font-mono text-[11px]">
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">Plaintext</span>
                  <span className="text-cyan-300">"Classified"</span>
                </div>
                <div className="flex justify-center text-slate-600">
                  <ArrowRight className="w-4 h-4 rotate-90 text-cyan-500/60" />
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">AES-256-GCM</span>
                  <span className="text-emerald-400 font-bold">128-bit MAC</span>
                </div>
                <div className="flex justify-center text-slate-600">
                  <ArrowRight className="w-4 h-4 rotate-90 text-emerald-500/60" />
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">Carrier LSB</span>
                  <span className="text-teal-300">RGB Channels</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span>Lossless PNG</span>
                <span className="text-cyan-400">PSNR &gt; 70 dB</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. WHAT IS STEGOVAULT? */}
      <section className="space-y-6">
        <div className="text-left space-y-1">
          <h2 className="text-2xl font-bold text-slate-100 flex items-center space-x-2">
            <ShieldCheck className="w-6 h-6 text-cyan-400" />
            <span>What is StegoVault?</span>
          </h2>
          <p className="text-sm text-slate-400">
            A defense-in-depth framework synthesizing information secrecy with transmission covertness.
          </p>
        </div>

        <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-6">
          <blockquote className="p-4 rounded-2xl bg-cyan-950/30 border-l-4 border-cyan-400 text-sm sm:text-base text-cyan-200 font-medium leading-relaxed">
            "Cryptography protects the content of the secret message, while steganography hides the encrypted payload inside an image."
          </blockquote>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
              <div className="flex items-center space-x-3 text-cyan-400">
                <div className="p-2.5 rounded-xl bg-cyan-950/80 border border-cyan-800/60">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-100">1. Cryptography (Content Protection)</h3>
                  <span className="text-xs font-mono text-cyan-400">Scrypt KDF + AES-256-GCM</span>
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Standard steganography tools embed plaintext ASCII directly into image bits. If an analyst extracts the bitplanes, the message is instantly exposed. StegoVault mandates authenticated encryption beforehand, so any extracted stream is high-entropy, indistinguishable from random noise, and unreadable without the passphrase.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
              <div className="flex items-center space-x-3 text-emerald-400">
                <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800/60">
                  <EyeOff className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-100">2. Steganography (Presence Concealment)</h3>
                  <span className="text-xs font-mono text-emerald-400">Least Significant Bit (LSB)</span>
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Transmitting raw encrypted files across monitored communication channels invites immediate suspicion and deep-packet inspection (DPI). Steganography conceals the encrypted payload within an innocent digital graphic (such as a profile picture or diagram), hiding the very fact that a secret communication is occurring.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS (4-STEP WORKFLOW) */}
      <section className="space-y-6">
        <div className="text-left space-y-1">
          <h2 className="text-2xl font-bold text-slate-100 flex items-center space-x-2">
            <Zap className="w-6 h-6 text-teal-400" />
            <span>How It Works</span>
          </h2>
          <p className="text-sm text-slate-400">
            The complete 4-step pipeline from plaintext message to imperceptible digital carrier.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="relative p-6 rounded-3xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between space-y-4 group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-cyan-400">
                    {step.num}
                  </span>
                  <div className={`p-2.5 rounded-xl bg-gradient-to-tr ${step.color} text-slate-950 shadow-md`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>

                <div className="space-y-1.5 text-left">
                  <h3 className="text-sm font-bold text-slate-100">{step.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{step.desc}</p>
                </div>

                {idx < steps.length - 1 && (
                  <div className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 z-20 text-slate-600 group-hover:text-cyan-400 transition-colors">
                    <ArrowRight className="w-5 h-5" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. SECURITY ARCHITECTURE */}
      <section className="space-y-6">
        <div className="text-left space-y-1">
          <h2 className="text-2xl font-bold text-slate-100 flex items-center space-x-2">
            <Shield className="w-6 h-6 text-cyan-400" />
            <span>Security Architecture</span>
          </h2>
          <p className="text-sm text-slate-400">
            Four pillars of cryptographic assurance and privacy protection.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {securityArch.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 hover:border-slate-700/80 transition space-y-3 text-left"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-cyan-400">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-100">{item.title}</h3>
                      <p className="text-xs text-slate-400 font-mono">{item.subtitle}</p>
                    </div>
                  </div>

                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${item.tagColor}`}>
                    {item.badge}
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed pt-1">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. TECHNOLOGY STACK */}
      <section className="space-y-6">
        <div className="text-left space-y-1">
          <h2 className="text-2xl font-bold text-slate-100 flex items-center space-x-2">
            <Layers className="w-6 h-6 text-emerald-400" />
            <span>Technology Stack</span>
          </h2>
          <p className="text-sm text-slate-400">
            Modern, lightweight, and auditable stack designed without external cloud dependencies.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {techStack.map((tech) => {
            const Icon = tech.icon;
            return (
              <div
                key={tech.category}
                className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3 text-left"
              >
                <div className="flex items-center space-x-2.5 text-cyan-400">
                  <Icon className="w-4 h-4" />
                  <span className="text-xs font-mono font-bold tracking-wider uppercase text-slate-300">
                    {tech.category}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {tech.technologies.map((t) => (
                    <span
                      key={t}
                      className="px-2.5 py-1 rounded-lg text-xs font-mono bg-slate-950 border border-slate-800 text-slate-200 font-semibold"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <p className="text-[11px] text-slate-400 font-sans border-t border-slate-800/80 pt-2">
                  {tech.highlight}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. PROJECT FEATURES */}
      <section className="space-y-6">
        <div className="text-left space-y-1">
          <h2 className="text-2xl font-bold text-slate-100 flex items-center space-x-2">
            <CheckCircle2 className="w-6 h-6 text-teal-400" />
            <span>Project Features</span>
          </h2>
          <p className="text-sm text-slate-400">
            Key capabilities implemented and validated across StegoVault.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
          {features.map((feat, i) => (
            <div
              key={i}
              className="p-4 rounded-2xl bg-slate-900/50 border border-slate-800/80 flex items-start space-x-3"
            >
              <div className="p-1 rounded-md bg-cyan-950/80 text-cyan-400 mt-0.5 border border-cyan-800/40">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-slate-200">{feat.title}</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">{feat.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. LIMITATIONS & FUTURE SCOPE */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
        {/* Limitations */}
        <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/60 border border-amber-900/40 space-y-4">
          <div className="flex items-center space-x-2.5 text-amber-400">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="text-base font-bold text-slate-100">Engineering & Theoretical Limitations</h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            In compliance with academic rigor, StegoVault openly acknowledges the boundaries of spatial-domain LSB steganography:
          </p>
          <ul className="space-y-2 text-xs text-slate-300">
            {limitations.map((lim, idx) => (
              <li key={idx} className="flex items-start space-x-2">
                <span className="text-amber-400 font-bold">•</span>
                <span className="leading-relaxed">{lim}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Future Scope */}
        <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/60 border border-teal-900/40 space-y-4">
          <div className="flex items-center space-x-2.5 text-teal-400">
            <Sparkles className="w-5 h-5" />
            <h3 className="text-base font-bold text-slate-100">Future Scope & Enhancements</h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Planned future enhancements for production hardening and advanced steganalysis:
          </p>
          <ul className="space-y-2 text-xs text-slate-300">
            {futureScope.map((scope, idx) => (
              <li key={idx} className="flex items-start space-x-2">
                <span className="text-teal-400 font-bold">•</span>
                <span className="leading-relaxed">{scope}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 8. FOOTER BANNER */}
      <section className="p-8 rounded-3xl bg-gradient-to-r from-cyan-950/40 via-slate-900 to-emerald-950/40 border border-slate-800 text-center space-y-4">
        <h3 className="text-lg font-extrabold tracking-wide text-slate-100 font-mono">
          StegoVault — Secure. Hidden. Protected.
        </h3>
        <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
          Built as a cybersecurity project demonstrating the combination of cryptography and steganography.
        </p>
        {setActivePage && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => setActivePage('docs')}
              className="px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-semibold flex items-center space-x-2 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Read Full Documentation</span>
            </button>
            <button
              onClick={() => setActivePage('encode')}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center space-x-2 transition cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Try Hide Data</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

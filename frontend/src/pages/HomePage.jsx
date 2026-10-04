import React from 'react';
import { 
  Shield, 
  Lock, 
  Unlock, 
  Search, 
  Key, 
  EyeOff, 
  Binary, 
  Zap, 
  Server, 
  CheckCircle2, 
  ArrowRight 
} from 'lucide-react';

export default function HomePage({ setActivePage, healthStatus }) {
  return (
    <div className="space-y-16 py-4">
      {/* Hero Section */}
      <section className="text-center max-w-4xl mx-auto space-y-6 pt-4 sm:pt-8">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-slate-800 text-xs font-mono text-cyan-400 shadow-inner">
          <Binary className="w-3.5 h-3.5 text-cyan-400" />
          <span>Production-Grade Academic Cybersecurity Framework</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
          Secure Image{' '}
          <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 bg-clip-text text-transparent">
            Steganography
          </span>
          <br />
          & Cryptographic Vault
        </h1>

        <p className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-2xl mx-auto">
          StegoVault combines <strong className="text-slate-200">AES-256-GCM Authenticated Encryption</strong> and <strong className="text-slate-200">Scrypt Key Derivation</strong> with pixel-level <strong className="text-slate-200">LSB Embedding</strong> to provide untraceable, tamper-proof covert data storage in lossless PNG images.
        </p>

        {/* Core Actions */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={() => setActivePage('encode')}
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl font-semibold bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/35 transition-all duration-200 flex items-center justify-center space-x-2.5 cursor-pointer"
          >
            <Lock className="w-5 h-5" />
            <span>Hide Data (Encode)</span>
          </button>

          <button
            onClick={() => setActivePage('decode')}
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl font-semibold bg-slate-900 hover:bg-slate-800 text-slate-100 border border-slate-700 hover:border-emerald-500/60 shadow-lg transition-all duration-200 flex items-center justify-center space-x-2.5 cursor-pointer"
          >
            <Unlock className="w-5 h-5 text-emerald-400" />
            <span>Extract Data (Decode)</span>
          </button>

          <button
            onClick={() => setActivePage('analyze')}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl font-semibold bg-slate-950 hover:bg-slate-900 text-slate-300 border border-slate-800 hover:border-cyan-500/50 transition-all duration-200 flex items-center justify-center space-x-2 cursor-pointer"
          >
            <Search className="w-4 h-4 text-cyan-400" />
            <span>Analyze Image</span>
          </button>
        </div>
      </section>

      {/* Security Architecture Pipeline Overview */}
      <section className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-6 sm:p-8 backdrop-blur-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-100 flex items-center space-x-2">
              <Shield className="w-5 h-5 text-cyan-400" />
              <span>Cryptographic & Steganographic Pipeline</span>
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Defense-in-depth dual layer protection
            </p>
          </div>
          <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2.5 py-1 rounded-full self-start sm:self-auto">
            Zero-Persistence In-Memory
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-mono">
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-2 relative">
            <div className="flex items-center justify-between text-cyan-400 font-semibold">
              <span className="flex items-center space-x-1.5">
                <Key className="w-4 h-4" />
                <span>1. Scrypt KDF</span>
              </span>
              <span className="text-[10px] text-slate-500">256-bit</span>
            </div>
            <p className="text-slate-400 font-sans text-[11px] leading-relaxed">
              Derives 32-byte AES key from password using 16-byte random salt and $N=16384$ memory hardness.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-teal-400 font-semibold">
              <span className="flex items-center space-x-1.5">
                <Lock className="w-4 h-4" />
                <span>2. AES-256-GCM</span>
              </span>
              <span className="text-[10px] text-slate-500">AEAD</span>
            </div>
            <p className="text-slate-400 font-sans text-[11px] leading-relaxed">
              Authenticated encryption with 12-byte random nonce and 16-byte tamper-proof authentication tag.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-emerald-400 font-semibold">
              <span className="flex items-center space-x-1.5">
                <EyeOff className="w-4 h-4" />
                <span>3. LSB Encoding</span>
              </span>
              <span className="text-[10px] text-slate-500">3 bits/px</span>
            </div>
            <p className="text-slate-400 font-sans text-[11px] leading-relaxed">
              Embeds binary ciphertext into RGB color channel least significant bits with zero visual degradation.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-amber-400 font-semibold">
              <span className="flex items-center space-x-1.5">
                <Server className="w-4 h-4" />
                <span>4. Carrier Export</span>
              </span>
              <span className="text-[10px] text-slate-500">PNG Lossless</span>
            </div>
            <p className="text-slate-400 font-sans text-[11px] leading-relaxed">
              Generates download-ready PNG carrier image. Alpha channel is preserved to protect transparency.
            </p>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-3xl bg-slate-900/40 border border-slate-800/80 space-y-3">
          <div className="h-10 w-10 rounded-xl bg-cyan-950 border border-cyan-800/50 flex items-center justify-center text-cyan-400">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-100">Never Plaintext</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Unlike basic steganography tools, StegoVault refuses unencrypted embeddings. All payloads are encrypted with AES-256-GCM before touching the carrier pixels.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-slate-900/40 border border-slate-800/80 space-y-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-950 border border-emerald-800/50 flex items-center justify-center text-emerald-400">
            <Zap className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-100">Tamper Detection</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            GCM authenticated encryption guarantees integrity. If an image is cropped, compressed, or tampered with, decoding fails safely rather than returning garbage data.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-slate-900/40 border border-slate-800/80 space-y-3">
          <div className="h-10 w-10 rounded-xl bg-teal-950 border border-teal-800/50 flex items-center justify-center text-teal-400">
            <Server className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-100">Air-Gapped & Private</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Zero cloud databases, zero external AI APIs, and zero file persistence. All steganographic computations execute in volatile RAM and are discarded immediately.
          </p>
        </div>
      </section>
    </div>
  );
}

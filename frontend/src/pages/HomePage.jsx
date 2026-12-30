import React from 'react';
import { 
  Lock, 
  Key, 
  BookOpen, 
  ShieldCheck, 
  Binary, 
  Cpu, 
  History, 
  Server,
  ArrowRight,
  UserCheck
} from 'lucide-react';
import StegoVaultLogo from '../components/StegoVaultLogo';

export default function HomePage({ setActivePage, healthStatus }) {
  return (
    <div className="space-y-8 sm:space-y-10 py-2 w-full min-w-0">
      {/* 1. Hero / Branding Section */}
      <section className="relative overflow-hidden rounded-3xl border border-[#3D5228] bg-gradient-to-b from-[#1D321D] via-[#142315] to-[#102010] px-4 py-12 sm:px-8 sm:py-16 md:py-20 text-center flex flex-col items-center justify-center shadow-[0_20px_50px_rgba(0,0,0,0.45)] w-full min-w-0">
        {/* Subtle Ambient Forest Lighting */}
        <div 
          className="absolute inset-0 pointer-events-none opacity-40"
          style={{
            background: 'radial-gradient(ellipse 70% 60% at 50% 45%, rgba(212, 168, 63, 0.08) 0%, rgba(61, 82, 40, 0.30) 55%, transparent 80%)'
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-3xl mx-auto space-y-4 px-2 w-full min-w-0 flex flex-col items-center">
          {/* StegoVault Brand Logo (Single Source of Truth) */}
          <div className="mb-1">
            <StegoVaultLogo
              className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 drop-shadow-[0_0_24px_rgba(212,168,63,0.35)]"
            />
          </div>

          <h1 className="text-3xl min-[400px]:text-4xl sm:text-6xl md:text-7xl font-black font-sans tracking-tight leading-none">
            <span className="text-[#F5F3E8] drop-shadow-[0_2px_14px_rgba(245,243,232,0.18)]">
              STEGO
            </span>{' '}
            <span className="bg-gradient-to-r from-[#E0B84F] via-[#D4A83F] to-[#B98B2F] bg-clip-text text-transparent drop-shadow-[0_2px_16px_rgba(212,168,63,0.30)]">
              VAULT
            </span>
          </h1>

          <p className="text-xs sm:text-base md:text-xl font-medium tracking-wide sm:tracking-widest text-[#D7D8C9] font-sans">
            Authenticated Cryptographic Image Vault
          </p>

          <p className="text-xs sm:text-sm text-[#A8AD9B] max-w-xl leading-relaxed">
            StegoVault protects confidential data by encrypting payloads with AES-256-GCM before embedding them within lossless PNG carrier images via least-significant-bit steganography.
          </p>

          {/* Direct Quick Action Buttons */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => setActivePage('encode')}
              className="px-5 py-2.5 rounded-xl text-xs font-bold btn-gold transition cursor-pointer flex items-center space-x-2 shadow-lg shadow-black/20"
            >
              <Lock className="w-4 h-4" />
              <span>Hide Secret Data</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setActivePage('decode')}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold btn-glass text-[#F5F3E8] hover:text-[#D4A83F] transition cursor-pointer flex items-center space-x-2"
            >
              <Key className="w-4 h-4 text-[#D4A83F]" />
              <span>Extract Data</span>
            </button>
            <button
              onClick={() => setActivePage('docs')}
              className="px-4 py-2.5 rounded-xl text-xs font-medium text-[#D7D8C9] hover:text-[#F5F3E8] bg-[#162716] border border-[#3D5228] hover:border-[#D4A83F]/50 transition cursor-pointer flex items-center space-x-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#A8AD9B]" />
              <span>Documentation</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Compact "ABOUT STEGOVAULT" Section */}
      <section className="glass-card rounded-3xl p-6 sm:p-8 space-y-6 text-left border border-[#3D5228] w-full min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#3D5228]/50 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-[#162716] border border-[#3D5228] text-[10px] font-mono text-[#D4A83F] font-bold uppercase tracking-wider">
              <StegoVaultLogo className="w-3.5 h-3.5 shrink-0" />
              <span>About StegoVault</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-[#F5F3E8] tracking-tight">
              Cryptographic Steganography Architecture
            </h2>
          </div>
          <span className="text-[10px] sm:text-xs font-mono text-[#D7D8C9] bg-[#162716] border border-[#3D5228] px-3 py-1 rounded-full self-start sm:self-auto font-medium">
            Authentication Required • Zero Persistence
          </span>
        </div>

        {/* Core Description */}
        <p className="text-xs sm:text-sm text-[#D7D8C9] leading-relaxed max-w-4xl">
          StegoVault is an authenticated image steganography platform that encrypts sensitive information before hiding it inside a carrier image. Unlike basic steganography utilities that embed raw text directly into pixels, StegoVault enforces a defense-in-depth model: all payloads are authenticated, Scrypt-derived, and AES-256-GCM encrypted in memory before lossless LSB pixel allocation.
        </p>

        {/* Technology Highlights Grid */}
        <div className="space-y-3">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#A8AD9B]">
            Technology Highlights
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-mono">
            {/* Highlight 1: AES-256-GCM */}
            <div className="p-4 rounded-2xl bg-[#162716] border border-[#3D5228] space-y-2 hover:border-[#D4A83F]/60 transition-colors">
              <div className="flex items-center justify-between text-[#F5F3E8] font-semibold">
                <span className="flex items-center space-x-2">
                  <Lock className="w-4 h-4 text-[#D4A83F]" />
                  <span>AES-256-GCM</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#101F12] text-[#D4A83F] border border-[#3D5228] font-bold">
                  AEAD
                </span>
              </div>
              <p className="text-[#D7D8C9] font-sans text-[11px] leading-relaxed">
                Authenticated encryption with 12-byte random nonce and 16-byte authentication tag ensuring confidential tamper detection.
              </p>
            </div>

            {/* Highlight 2: Scrypt KDF */}
            <div className="p-4 rounded-2xl bg-[#162716] border border-[#3D5228] space-y-2 hover:border-[#D4A83F]/60 transition-colors">
              <div className="flex items-center justify-between text-[#F5F3E8] font-semibold">
                <span className="flex items-center space-x-2">
                  <Key className="w-4 h-4 text-[#D4A83F]" />
                  <span>Scrypt KDF</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#101F12] text-[#D7D8C9] border border-[#3D5228] font-bold">
                  256-bit
                </span>
              </div>
              <p className="text-[#D7D8C9] font-sans text-[11px] leading-relaxed">
                Derives 32-byte encryption key from passphrase using 16-byte cryptographically random salt and memory-hard iteration count.
              </p>
            </div>

            {/* Highlight 3: LSB Steganography */}
            <div className="p-4 rounded-2xl bg-[#162716] border border-[#3D5228] space-y-2 hover:border-[#D4A83F]/60 transition-colors">
              <div className="flex items-center justify-between text-[#F5F3E8] font-semibold">
                <span className="flex items-center space-x-2">
                  <Binary className="w-4 h-4 text-[#D4A83F]" />
                  <span>LSB Steganography</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#101F12] text-[#D4A83F] border border-[#3D5228] font-bold">
                  3 bits/px
                </span>
              </div>
              <p className="text-[#D7D8C9] font-sans text-[11px] leading-relaxed">
                Embeds binary ciphertext into RGB color plane least significant bits with zero visible alteration to the carrier image.
              </p>
            </div>

            {/* Highlight 4: Authentication */}
            <div className="p-4 rounded-2xl bg-[#162716] border border-[#3D5228] space-y-2 hover:border-[#D4A83F]/60 transition-colors">
              <div className="flex items-center justify-between text-[#F5F3E8] font-semibold">
                <span className="flex items-center space-x-2">
                  <UserCheck className="w-4 h-4 text-[#D4A83F]" />
                  <span>Authentication</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#101F12] text-[#3E9B6B] border border-[#3D5228] font-bold">
                  Argon2id
                </span>
              </div>
              <p className="text-[#D7D8C9] font-sans text-[11px] leading-relaxed">
                Enforces user identity verification, password complexity checking, and HttpOnly session cookie authorization.
              </p>
            </div>

            {/* Highlight 5: Audit Logging */}
            <div className="p-4 rounded-2xl bg-[#162716] border border-[#3D5228] space-y-2 hover:border-[#D4A83F]/60 transition-colors">
              <div className="flex items-center justify-between text-[#F5F3E8] font-semibold">
                <span className="flex items-center space-x-2">
                  <History className="w-4 h-4 text-[#D4A83F]" />
                  <span>Audit Logging</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#101F12] text-[#D4A83F] border border-[#3D5228] font-bold">
                  Audited
                </span>
              </div>
              <p className="text-[#D7D8C9] font-sans text-[11px] leading-relaxed">
                Records timestamp, user ID, operation type, IP address, and status in an immutable chronological security audit trail.
              </p>
            </div>

            {/* Highlight 6: Secure Image Processing */}
            <div className="p-4 rounded-2xl bg-[#162716] border border-[#3D5228] space-y-2 hover:border-[#D4A83F]/60 transition-colors">
              <div className="flex items-center justify-between text-[#F5F3E8] font-semibold">
                <span className="flex items-center space-x-2">
                  <Server className="w-4 h-4 text-[#D4A83F]" />
                  <span>Zero-Persistence</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#101F12] text-[#D7D8C9] border border-[#3D5228] font-bold">
                  In-Memory
                </span>
              </div>
              <p className="text-[#D7D8C9] font-sans text-[11px] leading-relaxed">
                All image processing executes strictly in volatile RAM memory buffers without writing unencrypted cover images to disk.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

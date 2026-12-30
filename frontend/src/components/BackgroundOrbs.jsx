import React from 'react';

/**
 * BackgroundOrbs Component
 * 
 * Provides an atmospheric Deep Dark Forest Green canvas with extremely subtle
 * ambient radial gradients: deep green (#123F39), soft ivory aura (#F4F2E8), and muted green (#49655F).
 * Positioned behind all content with pointer-events-none.
 * Respects prefers-reduced-motion via CSS.
 */
export default function BackgroundOrbs() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      {/* Base Subtle Radial Lighting */}
      <div 
        className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-15%,rgba(29,50,29,0.50),transparent_70%)]" 
      />
      <div 
        className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_85%_95%,rgba(212,168,63,0.06),transparent_70%)]" 
      />

      {/* Floating Extremely Subtle Ambient Gradients */}
      {/* Ambient 1: Elevated Forest Green aura - Top Left */}
      <div 
        className="absolute -top-32 -left-32 w-[38rem] h-[38rem] rounded-full bg-[#1D321D]/40 blur-[130px] animate-ambient-1" 
      />

      {/* Ambient 2: Subtle Gold warmth - Middle Right */}
      <div 
        className="absolute top-1/4 -right-24 w-[32rem] h-[32rem] rounded-full bg-[#D4A83F]/[0.05] blur-[140px] animate-ambient-2" 
      />

      {/* Ambient 3: Deep Forest Green well - Bottom Left */}
      <div 
        className="absolute bottom-5 left-1/4 w-[34rem] h-[34rem] rounded-full bg-[#192B19]/70 blur-[120px] animate-ambient-1" 
      />

      {/* Ambient 4: Elevated Forest Green aura - Center Top */}
      <div 
        className="absolute top-10 right-1/3 w-[28rem] h-[28rem] rounded-full bg-[#1D321D]/25 blur-[110px] animate-ambient-2" 
      />

      {/* Ultra-subtle Technical Grid Texture Overlay */}
      <div 
        className="absolute inset-0 bg-[linear-gradient(to_right,rgba(212,168,63,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(212,168,63,0.03)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,#000_60%,transparent_100%)] opacity-60" 
      />
    </div>
  );
}

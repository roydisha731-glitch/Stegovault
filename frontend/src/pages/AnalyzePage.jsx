import React, { useState } from 'react';
import { 
  Search, 
  Activity, 
  CheckCircle2, 
  XCircle, 
  HardDrive, 
  Layers, 
  Maximize2, 
  Binary, 
  AlertCircle,
  Loader2,
  FileCode,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  GitCompare,
  Gauge,
  HelpCircle,
  Info,
  BarChart3,
  Fingerprint
} from 'lucide-react';
import ImageDropzone from '../components/ImageDropzone';
import { apiService } from '../services/api';

const HistogramChart = ({ data, color, label }) => {
  if (!data || data.length === 0) return null;
  const maxVal = Math.max(...data, 1);
  return (
    <div className="flex flex-col space-y-1 w-full">
      <div className="text-[10px] font-mono font-bold uppercase" style={{ color }}>{label}</div>
      <svg className="w-full h-24" preserveAspectRatio="none" viewBox="0 0 256 100">
        {data.map((val, idx) => (
          <rect
            key={idx}
            x={idx}
            y={100 - (val / maxVal * 100)}
            width="1"
            height={(val / maxVal * 100)}
            fill={color}
            className="opacity-80 hover:opacity-100 transition-opacity"
          >
            <title>Value: {idx}, Count: {val}</title>
          </rect>
        ))}
      </svg>
    </div>
  );
};

export default function AnalyzePage() {
  const [imageFile, setImageFile] = useState(null);
  const [originalFile, setOriginalFile] = useState(null);
  const [compareMode, setCompareMode] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);

  const handleAnalyze = async (e) => {
    if (e) e.preventDefault();
    if (!imageFile) {
      setError('Please select an image file to analyze.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await apiService.analyzeImage(
        imageFile, 
        compareMode && originalFile ? originalFile : null
      );
      setAnalysisResult(data);
    } catch (err) {
      setError(err.message || 'Failed to analyze image carrier.');
      setAnalysisResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setImageFile(null);
    setOriginalFile(null);
    setAnalysisResult(null);
    setError(null);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 py-2">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-800/40 text-xs font-mono text-cyan-400">
          <Search className="w-3.5 h-3.5" />
          <span>Image Diagnostics & Fidelity Analytics</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">
          Carrier Analysis & Steganalysis Diagnostics
        </h1>
        <p className="text-sm text-slate-400">
          Inspect image properties, verify StegoVault carrier headers, and compute Mean Squared Error (MSE) and Peak Signal-to-Noise Ratio (PSNR) across original and modified images.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center space-x-2 bg-slate-900/80 border border-slate-800 p-1 rounded-2xl w-fit">
        <button
          type="button"
          onClick={() => { setCompareMode(false); setAnalysisResult(null); setError(null); }}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center space-x-2 ${
            !compareMode 
              ? 'bg-gradient-to-r from-cyan-500/20 to-teal-500/20 text-cyan-300 border border-cyan-500/40' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Search className="w-3.5 h-3.5" />
          <span>Single Carrier Inspection</span>
        </button>

        <button
          type="button"
          onClick={() => { setCompareMode(true); setAnalysisResult(null); setError(null); }}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center space-x-2 ${
            compareMode 
              ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-300 border border-emerald-500/40' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <GitCompare className="w-3.5 h-3.5" />
          <span>Cover vs. Stego Fidelity Comparison (MSE & PSNR)</span>
        </button>
      </div>

      {/* Upload Box */}
      <div className="p-6 rounded-3xl bg-slate-900/50 border border-slate-800/80 space-y-6">
        <div className={`grid gap-6 ${compareMode ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
          {/* Target/Stego Image */}
          <div className="space-y-2">
            <label className="block text-xs font-mono text-cyan-400 font-semibold">
              {compareMode ? '1. STEGO / MODIFIED IMAGE (Target)' : 'TARGET CARRIER IMAGE (To Inspect)'}
            </label>
            <ImageDropzone
              imageFile={imageFile}
              onImageChange={(f) => { setImageFile(f); setAnalysisResult(null); }}
              title={compareMode ? "Upload Stego PNG" : "Upload Carrier Image"}
              subtitle="Inspect for StegoVault payload and metrics"
              disabled={loading}
            />
          </div>

          {/* Optional Original Image for Comparison */}
          {compareMode && (
            <div className="space-y-2">
              <label className="block text-xs font-mono text-emerald-400 font-semibold">
                2. ORIGINAL UNMODIFIED COVER IMAGE (Baseline)
              </label>
              <ImageDropzone
                imageFile={originalFile}
                onImageChange={(f) => { setOriginalFile(f); setAnalysisResult(null); }}
                title="Upload Original Cover Image"
                subtitle="Baseline image to calculate MSE and PSNR"
                disabled={loading}
              />
            </div>
          )}
        </div>

        <button
          onClick={handleAnalyze}
          disabled={loading || !imageFile || (compareMode && !originalFile)}
          className="w-full py-4 rounded-2xl font-bold bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 shadow-lg shadow-cyan-500/20 transition flex items-center justify-center space-x-2.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Analyzing Image Channels & Computing Metrics...</span>
            </>
          ) : (
            <>
              <Activity className="w-5 h-5" />
              <span>{compareMode ? 'Run Fidelity Comparison (MSE / PSNR)' : 'Run Carrier Analysis'}</span>
            </>
          )}
        </button>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-950/40 border border-red-900/60 flex items-start space-x-3 text-red-300 text-xs font-mono">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-400" />
          <div className="space-y-1">
            <span className="font-bold">Analysis Failed:</span>
            <p className="text-red-400">{error}</p>
          </div>
        </div>
      )}

      {/* Analysis Results Display */}
      {analysisResult && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Main Status Header Card */}
          <div className={`p-6 rounded-3xl border shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
            analysisResult.has_stego_payload
              ? 'bg-cyan-950/40 border-cyan-500/40'
              : 'bg-slate-900/70 border-slate-800'
          }`}>
            <div className="flex items-center space-x-4">
              <div className={`p-3 rounded-2xl ${
                analysisResult.has_stego_payload
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}>
                {analysisResult.has_stego_payload ? (
                  <ShieldCheck className="w-7 h-7" />
                ) : (
                  <CheckCircle2 className="w-7 h-7 text-slate-400" />
                )}
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-100">
                  {analysisResult.has_stego_payload
                    ? 'StegoVault Payload Detected!'
                    : 'No StegoVault Carrier Found'}
                </h3>
                <p className="text-xs font-mono text-slate-400">
                  {analysisResult.has_stego_payload
                    ? 'Valid STEGOV01 magic header and payload structure detected in pixel LSB planes.'
                    : 'Clean image or non-StegoVault carrier. No signature headers detected.'}
                </p>
              </div>
            </div>

            <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider self-start sm:self-auto border ${
              analysisResult.has_stego_payload
                ? 'bg-cyan-950 text-cyan-300 border-cyan-500/50'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}>
              {analysisResult.has_stego_payload ? 'Payload Present' : 'Clean Carrier'}
            </span>
          </div>

          {/* Metric Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {/* Dimensions */}
            <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800/80 space-y-1.5">
              <div className="flex items-center space-x-1.5 text-slate-400 text-xs font-mono">
                <Maximize2 className="w-4 h-4 text-cyan-400" />
                <span>DIMENSIONS</span>
              </div>
              <div className="text-xl font-bold font-mono text-slate-100">
                {analysisResult.width} × {analysisResult.height}
              </div>
              <p className="text-[11px] text-slate-500 font-mono">
                {(analysisResult.width * analysisResult.height).toLocaleString()} pixels
              </p>
            </div>

            {/* Color Mode */}
            <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800/80 space-y-1.5">
              <div className="flex items-center space-x-1.5 text-slate-400 text-xs font-mono">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span>COLOR MODE</span>
              </div>
              <div className="text-xl font-bold font-mono text-slate-100">
                {analysisResult.mode}
              </div>
              <p className="text-[11px] text-slate-500 font-mono">
                {analysisResult.format} Lossless Format
              </p>
            </div>

            {/* File Size */}
            <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800/80 space-y-1.5">
              <div className="flex items-center space-x-1.5 text-slate-400 text-xs font-mono">
                <HardDrive className="w-4 h-4 text-teal-400" />
                <span>FILE SIZE</span>
              </div>
              <div className="text-xl font-bold font-mono text-slate-100">
                {(analysisResult.file_size / 1024).toFixed(1)} KB
              </div>
              <p className="text-[11px] text-slate-500 font-mono">
                {analysisResult.file_size.toLocaleString()} bytes
              </p>
            </div>

            {/* Usable Capacity */}
            <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800/80 space-y-1.5">
              <div className="flex items-center space-x-1.5 text-slate-400 text-xs font-mono">
                <Binary className="w-4 h-4 text-cyan-400" />
                <span>MAX CAPACITY</span>
              </div>
              <div className="text-xl font-bold font-mono text-cyan-300">
                {(analysisResult.capacity_bytes / 1024).toFixed(1)} KB
              </div>
              <p className="text-[11px] text-slate-500 font-mono">
                {analysisResult.capacity_bytes.toLocaleString()} bytes
              </p>
            </div>
          </div>

          {/* Advanced Steganalysis (Histogram, Chi-Square, Entropy) */}
          {analysisResult.advanced && (
            <div className="p-6 rounded-3xl bg-slate-900/60 border border-purple-500/30 space-y-6 mt-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2 text-purple-400 font-bold text-sm font-mono">
                  <Activity className="w-4 h-4" />
                  <span>Advanced Steganalysis Metrics</span>
                </div>
                <span className={`text-[11px] font-mono px-2 py-0.5 rounded ${
                  analysisResult.advanced.suspicion_indicator === 'HIGHER INDICATION' 
                    ? 'bg-rose-950 text-rose-400' 
                    : analysisResult.advanced.suspicion_indicator === 'MODERATE INDICATION'
                    ? 'bg-amber-950 text-amber-400'
                    : 'bg-slate-800 text-slate-400'
                }`}>
                  {analysisResult.advanced.suspicion_indicator}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center space-x-2 text-xs font-mono text-slate-400">
                    <Fingerprint className="w-4 h-4" />
                    <span>SHANNON ENTROPY</span>
                  </div>
                  <div className="text-2xl font-bold font-mono text-slate-100">
                    {analysisResult.advanced.entropy.toFixed(3)}
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono">
                    Measures pixel randomness (max 8.0). High values suggest compression or encryption.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center space-x-2 text-xs font-mono text-slate-400">
                    <BarChart3 className="w-4 h-4" />
                    <span>CHI-SQUARE (X²)</span>
                  </div>
                  <div className="text-2xl font-bold font-mono text-slate-100">
                    {analysisResult.advanced.chi_square}
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono">
                    {analysisResult.advanced.chi_square_interpretation}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center space-x-2 text-xs font-mono text-slate-400">
                    <Layers className="w-4 h-4" />
                    <span>LSB ZERO/ONE RATIO</span>
                  </div>
                  <div className="text-2xl font-bold font-mono text-slate-100">
                    {analysisResult.advanced.lsb.zero_percentage}% / {analysisResult.advanced.lsb.one_percentage}%
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono">
                    Near 50/50 balance across the plane suggests randomly distributed encrypted data.
                  </p>
                </div>
              </div>

              {/* Histograms */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
                <div className="text-xs font-mono text-slate-400 border-b border-slate-800 pb-2">RGB PIXEL FREQUENCY HISTOGRAMS</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <HistogramChart data={analysisResult.advanced.histogram.r} color="#ef4444" label="Red Channel" />
                  <HistogramChart data={analysisResult.advanced.histogram.g} color="#10b981" label="Green Channel" />
                  <HistogramChart data={analysisResult.advanced.histogram.b} color="#3b82f6" label="Blue Channel" />
                </div>
              </div>
            </div>
          )}

          {/* Fidelity Comparison Results (MSE / PSNR) */}
          {analysisResult.comparison && (
            <div className="p-6 rounded-3xl bg-slate-900/60 border border-emerald-500/30 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm font-mono">
                  <Gauge className="w-4 h-4" />
                  <span>Image Fidelity Analysis (Cover vs. Stego)</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                  Dual Carrier Evaluation
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* MSE Card */}
                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-400">MEAN SQUARED ERROR (MSE)</span>
                    <span className="text-[10px] text-slate-500 font-mono">Lower is better</span>
                  </div>
                  <div className="text-3xl font-extrabold font-mono text-slate-100">
                    {analysisResult.comparison.mse}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    Average squared pixel difference per channel. Values below 1.0 indicate negligible microscopic variance across color planes.
                  </p>
                </div>

                {/* PSNR Card */}
                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-400">PEAK SIGNAL-TO-NOISE RATIO (PSNR)</span>
                    <span className="text-[10px] text-slate-500 font-mono">Higher is better</span>
                  </div>
                  <div className="text-3xl font-extrabold font-mono text-emerald-400">
                    {analysisResult.comparison.psnr_display}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    {analysisResult.comparison.interpretation}
                  </p>
                </div>
              </div>

              {/* Realistic Steganalysis Academic Notice */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-400 leading-relaxed space-y-2">
                <div className="flex items-center space-x-2 text-amber-400 font-bold">
                  <Info className="w-4 h-4" />
                  <span>Academic Steganalysis Interpretation</span>
                </div>
                <p>
                  A high PSNR (&gt; 50 dB) and low MSE (&lt; 1.0) mathematically confirm that modification is <strong>visually imperceptible</strong> to human observers. 
                  However, these visual fidelity metrics <strong>do not guarantee immunity</strong> against advanced statistical steganalysis (such as Sample Pair Analysis or Chi-Square tests) if a heavy payload alters pixel parity symmetry.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

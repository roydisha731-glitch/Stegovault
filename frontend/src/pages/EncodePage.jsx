import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  Eye, 
  EyeOff, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  HardDrive, 
  RefreshCw,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import ImageDropzone from '../components/ImageDropzone';
import { apiService } from '../services/api';

export default function EncodePage() {
  const [imageFile, setImageFile] = useState(null);
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Analysis & Capacity State
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Encoding & Result State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [resultBlobUrl, setResultBlobUrl] = useState(null);
  const [resultFileSize, setResultFileSize] = useState(null);

  // When an image is chosen, automatically query capacity
  useEffect(() => {
    if (!imageFile) {
      setAnalysis(null);
      setResultBlobUrl(null);
      setError(null);
      return;
    }

    let isMounted = true;
    const fetchAnalysis = async () => {
      setAnalyzing(true);
      setError(null);
      try {
        const data = await apiService.analyzeImage(imageFile);
        if (isMounted) {
          setAnalysis(data);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Failed to inspect carrier image capacity.');
        }
      } finally {
        if (isMounted) setAnalyzing(false);
      }
    };

    fetchAnalysis();

    return () => {
      isMounted = false;
    };
  }, [imageFile]);

  // Clean up blob URL on unmount
  useEffect(() => {
    return () => {
      if (resultBlobUrl) URL.revokeObjectURL(resultBlobUrl);
    };
  }, [resultBlobUrl]);

  // Estimate required payload size: Scrypt/AES overhead (49 bytes) + UTF-8 message bytes
  const messageBytes = new TextEncoder().encode(message).length;
  const estimatedPayloadBytes = message ? 49 + messageBytes : 0;
  const capacityBytes = analysis?.capacity_bytes || 0;
  const isOversized = capacityBytes > 0 && estimatedPayloadBytes > capacityBytes;

  const handleEncode = async (e) => {
    e.preventDefault();
    setError(null);

    // Form Validations
    if (!imageFile) {
      setError('Please upload a carrier PNG image first.');
      return;
    }
    if (!message.trim()) {
      setError('Please enter a secret message to hide.');
      return;
    }
    if (!password) {
      setError('A passphrase is required for AES-256-GCM encryption.');
      return;
    }
    if (isOversized) {
      setError(`Message is too large (${estimatedPayloadBytes} B) for this image capacity (${capacityBytes} B).`);
      return;
    }

    setLoading(true);
    try {
      const blob = await apiService.encodeMessage(imageFile, message, password);
      
      // Revoke old blob url
      if (resultBlobUrl) URL.revokeObjectURL(resultBlobUrl);
      
      const newBlobUrl = URL.createObjectURL(blob);
      setResultBlobUrl(newBlobUrl);
      setResultFileSize((blob.size / 1024).toFixed(1));
    } catch (err) {
      setError(err.message || 'Failed to encode and embed message into image.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setImageFile(null);
    setMessage('');
    setPassword('');
    setResultBlobUrl(null);
    setError(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-2">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-800/40 text-xs font-mono text-cyan-400">
          <Lock className="w-3.5 h-3.5" />
          <span>AES-256-GCM + LSB Embedding Engine</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">
          Hide Secret Data in Image
        </h1>
        <p className="text-sm text-slate-400">
          Your secret message is encrypted with AES-256-GCM using Scrypt key derivation, then embedded into the pixel color channels.
        </p>
      </div>

      {/* Success Result Banner & Download Card */}
      {resultBlobUrl && (
        <div className="p-6 rounded-3xl bg-gradient-to-b from-emerald-950/40 to-slate-900/90 border border-emerald-500/40 shadow-2xl space-y-5 animate-in fade-in duration-300">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-100">
                  Stego Image Successfully Generated!
                </h3>
                <p className="text-xs text-emerald-400 font-mono">
                  AES-256-GCM Encrypted • {resultFileSize} KB • Ready for Transmission
                </p>
              </div>
            </div>

            <button
              onClick={handleReset}
              className="text-xs text-slate-400 hover:text-slate-200 underline cursor-pointer"
            >
              Encode Another
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            {/* Preview image */}
            <div className="sm:col-span-1 rounded-2xl bg-slate-950 border border-slate-800 p-2 overflow-hidden flex items-center justify-center">
              <img
                src={resultBlobUrl}
                alt="Generated Stego Carrier"
                className="max-h-40 object-contain rounded-lg"
              />
            </div>

            {/* Action buttons */}
            <div className="sm:col-span-2 space-y-3">
              <p className="text-xs text-slate-300 leading-relaxed">
                The hidden payload is imperceptible to the human eye. To recover the plaintext, the recipient will need the StegoVault decoder and your secret passphrase.
              </p>

              <a
                href={resultBlobUrl}
                download="stego_vault_carrier.png"
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2.5 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-semibold shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Stego PNG Image</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleEncode} className="space-y-6">
        {/* Step 1: Carrier Image Upload */}
        <div className="p-6 rounded-3xl bg-slate-900/50 border border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 text-xs flex items-center justify-center font-mono">1</span>
              <span>Select Carrier PNG Image</span>
            </h3>

            {analyzing && (
              <span className="flex items-center space-x-1.5 text-xs text-cyan-400 font-mono">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Analyzing capacity...</span>
              </span>
            )}
          </div>

          <ImageDropzone
            imageFile={imageFile}
            onImageChange={setImageFile}
            title="Upload Carrier PNG Image"
            subtitle="Drag & drop or browse for a PNG or BMP image"
            disabled={loading}
          />

          {/* Capacity Metrics Bar */}
          {analysis && (
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div>
                <span className="text-slate-500 block text-[10px]">DIMENSIONS</span>
                <span className="text-slate-300 font-semibold">{analysis.width} × {analysis.height} px</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">COLOR MODE</span>
                <span className="text-slate-300 font-semibold">{analysis.mode}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">MAX CAPACITY</span>
                <span className="text-cyan-400 font-semibold">{(analysis.capacity_bytes / 1024).toFixed(1)} KB ({analysis.capacity_bytes.toLocaleString()} B)</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">PAYLOAD USAGE</span>
                <span className={`font-semibold ${isOversized ? 'text-red-400' : 'text-emerald-400'}`}>
                  {estimatedPayloadBytes > 0 
                    ? `${((estimatedPayloadBytes / capacityBytes) * 100).toFixed(1)}%`
                    : '0%'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Step 2: Secret Message */}
        <div className="p-6 rounded-3xl bg-slate-900/50 border border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 text-xs flex items-center justify-center font-mono">2</span>
              <span>Enter Secret Plaintext Message</span>
            </h3>

            <div className="text-xs font-mono text-slate-400">
              <span>{message.length} chars</span>
              {messageBytes > 0 && <span className="text-slate-500"> ({messageBytes} bytes)</span>}
            </div>
          </div>

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={loading}
            placeholder="Type or paste the confidential message to hide within the carrier image..."
            rows={4}
            className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/60 focus:ring-2 focus:ring-cyan-500/20 font-sans leading-relaxed transition"
          />
        </div>

        {/* Step 3: Encryption Password */}
        <div className="p-6 rounded-3xl bg-slate-900/50 border border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 text-xs flex items-center justify-center font-mono">3</span>
              <span>Encryption Passphrase</span>
            </h3>
            <span className="text-xs font-mono text-emerald-400">AES-256-GCM</span>
          </div>

          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              placeholder="Enter strong encryption passphrase..."
              className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-3.5 pl-4 pr-12 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/60 focus:ring-2 focus:ring-cyan-500/20 font-mono transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-1 cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-slate-500 font-mono">
            Never stored in local storage or logged. Used dynamically in volatile RAM for Scrypt key derivation.
          </p>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="p-4 rounded-2xl bg-red-950/40 border border-red-900/60 flex items-start space-x-3 text-red-300 text-xs font-mono animate-in fade-in">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-400" />
            <div className="space-y-1 flex-1">
              <span className="font-bold">Error Processing Request:</span>
              <p className="text-red-400">{error}</p>
            </div>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || isOversized || !imageFile || !message.trim() || !password}
          className="w-full py-4 rounded-2xl font-bold bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/35 transition-all duration-200 flex items-center justify-center space-x-2.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Encrypting & Embedding LSB Data...</span>
            </>
          ) : (
            <>
              <Lock className="w-5 h-5" />
              <span>Encrypt & Hide Secret Message</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}

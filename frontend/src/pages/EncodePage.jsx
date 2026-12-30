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

  // Estimate required payload size: Scrypt v2 / AES-GCM overhead (52 bytes) + UTF-8 message bytes
  const MIN_PASSPHRASE_LENGTH = 12;
  const messageBytes = new TextEncoder().encode(message).length;
  const estimatedPayloadBytes = message ? 52 + messageBytes : 0;
  const capacityBytes = analysis?.capacity_bytes || 0;
  const isOversized = capacityBytes > 0 && estimatedPayloadBytes > capacityBytes;
  const isPassphraseValid = password.trim().length > 0 && password.length >= MIN_PASSPHRASE_LENGTH;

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
    if (!password || !password.trim()) {
      setError('A passphrase is required for AES-256-GCM encryption.');
      return;
    }
    if (password.length < MIN_PASSPHRASE_LENGTH) {
      setError(`Encryption passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters long.`);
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
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#192B19] border border-[#3D5228] text-[10px] sm:text-xs font-mono text-[#D7D8C9] max-w-full">
          <Lock className="w-3.5 h-3.5 text-[#D4A83F] shrink-0" />
          <span className="truncate">AES-256-GCM + LSB Embedding Engine</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F3E8] break-words">
          Hide Secret Data in Image
        </h1>
        <p className="text-xs sm:text-sm text-[#D7D8C9]">
          Your secret message is encrypted with AES-256-GCM using Scrypt key derivation, then embedded into the pixel color channels.
        </p>
      </div>

      {/* Success Result Banner & Download Card */}
      {resultBlobUrl && (
        <div className="p-6 rounded-3xl glass-card border border-[#3D5228] shadow-2xl space-y-5 animate-in fade-in duration-300">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-[#192B19] text-[#3E9B6B] border border-[#3D5228]">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#F5F3E8]">
                  Stego Image Successfully Generated!
                </h3>
                <p className="text-xs text-[#D7D8C9] font-mono">
                  AES-256-GCM Encrypted • {resultFileSize} KB • Ready for Transmission
                </p>
              </div>
            </div>

            <button
              onClick={handleReset}
              className="text-xs text-[#D7D8C9] hover:text-[#F5F3E8] underline cursor-pointer font-medium"
            >
              Encode Another
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            {/* Preview image */}
            <div className="sm:col-span-1 rounded-2xl bg-[#192B19] border border-[#3D5228] p-2 overflow-hidden flex items-center justify-center">
              <img
                src={resultBlobUrl}
                alt="Generated Stego Carrier"
                className="max-h-40 object-contain rounded-lg"
              />
            </div>

            {/* Action buttons */}
            <div className="sm:col-span-2 space-y-3">
              <p className="text-xs text-[#D7D8C9] leading-relaxed">
                The hidden payload is imperceptible to the human eye. To recover the plaintext, the recipient will need the StegoVault decoder and your secret passphrase.
              </p>

              <a
                href={resultBlobUrl}
                download="stego_vault_carrier.png"
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2.5 px-6 py-3 rounded-xl btn-gold font-semibold shadow-lg transition-all cursor-pointer"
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
        <div className="p-6 rounded-3xl glass-card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#F5F3E8] flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-[#192B19] border border-[#3D5228] text-[#D4A83F] text-xs flex items-center justify-center font-mono font-bold">1</span>
              <span>Select Carrier PNG Image</span>
            </h3>

            {analyzing && (
              <span className="flex items-center space-x-1.5 text-xs text-[#D4A83F] font-mono">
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
            <div className="p-3.5 rounded-2xl bg-[#192B19] border border-[#3D5228] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div>
                <span className="text-[#A8AD9B] block text-[10px]">DIMENSIONS</span>
                <span className="text-[#F5F3E8] font-semibold">{analysis.width} × {analysis.height} px</span>
              </div>
              <div>
                <span className="text-[#A8AD9B] block text-[10px]">COLOR MODE</span>
                <span className="text-[#F5F3E8] font-semibold">{analysis.mode}</span>
              </div>
              <div>
                <span className="text-[#A8AD9B] block text-[10px]">MAX CAPACITY</span>
                <span className="text-[#F5F3E8] font-semibold">{(analysis.capacity_bytes / 1024).toFixed(1)} KB ({analysis.capacity_bytes.toLocaleString()} B)</span>
              </div>
              <div>
                <span className="text-[#A8AD9B] block text-[10px]">PAYLOAD USAGE</span>
                <span className={`font-semibold ${isOversized ? 'text-rose-400' : 'text-[#3E9B6B]'}`}>
                  {estimatedPayloadBytes > 0 
                    ? `${((estimatedPayloadBytes / capacityBytes) * 100).toFixed(1)}%`
                    : '0%'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Step 2: Secret Message */}
        <div className="p-6 rounded-3xl glass-card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#F5F3E8] flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-[#192B19] border border-[#3D5228] text-[#D4A83F] text-xs flex items-center justify-center font-mono font-bold">2</span>
              <span>Enter Secret Plaintext Message</span>
            </h3>

            <div className="text-xs font-mono text-[#D7D8C9]">
              <span>{message.length} chars</span>
              {messageBytes > 0 && <span className="text-[#D7D8C9]"> ({messageBytes} bytes)</span>}
            </div>
          </div>

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={loading}
            placeholder="Type or paste the confidential message to hide within the carrier image..."
            rows={4}
            className="w-full glass-input rounded-2xl p-4 text-sm text-[#F5F3E8] placeholder:text-[#A8AD9B] font-sans leading-relaxed transition"
          />
        </div>

        {/* Step 3: Encryption Password */}
        <div className="p-6 rounded-3xl glass-card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#F5F3E8] flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-[#192B19] border border-[#3D5228] text-[#D4A83F] text-xs flex items-center justify-center font-mono font-bold">3</span>
              <span>Encryption Passphrase</span>
            </h3>
            <span className="text-xs font-mono text-[#D4A83F] font-semibold">AES-256-GCM</span>
          </div>

          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              minLength={MIN_PASSPHRASE_LENGTH}
              placeholder="Enter strong encryption passphrase (min. 12 characters)..."
              className="w-full glass-input rounded-2xl py-3.5 pl-4 pr-12 text-sm text-[#F5F3E8] placeholder:text-[#A8AD9B] font-mono transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide passphrase' : 'Show passphrase'}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#D7D8C9] hover:text-[#F5F3E8] p-1 cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] font-mono">
            <span className={isPassphraseValid ? 'text-[#3E9B6B] font-semibold flex items-center gap-1' : 'text-[#D4A83F]'}>
              {isPassphraseValid && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              <span>
                {password.length} / {MIN_PASSPHRASE_LENGTH} chars minimum required
              </span>
            </span>
            <span className="text-[#A8AD9B]">
              Never stored or logged • Derived in RAM via Scrypt (N=2¹⁷)
            </span>
          </div>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/40 flex items-start space-x-3 text-rose-200 text-xs font-mono animate-in fade-in">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
            <div className="space-y-1 flex-1">
              <span className="font-bold">Error Processing Request:</span>
              <p className="text-rose-300">{error}</p>
            </div>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || isOversized || !imageFile || !message.trim() || !isPassphraseValid}
          className="w-full py-4 rounded-2xl font-bold btn-gold shadow-lg transition-all duration-200 flex items-center justify-center space-x-2.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Encrypting &amp; Embedding LSB Data...</span>
            </>
          ) : (
            <>
              <Lock className="w-5 h-5" />
              <span>Encrypt &amp; Hide Secret Message</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}

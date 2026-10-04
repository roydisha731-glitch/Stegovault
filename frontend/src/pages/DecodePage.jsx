import React, { useState } from 'react';
import { 
  Unlock, 
  Eye, 
  EyeOff, 
  Copy, 
  Check, 
  AlertCircle, 
  Loader2, 
  Key, 
  FileText,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import ImageDropzone from '../components/ImageDropzone';
import { apiService } from '../services/api';

export default function DecodePage() {
  const [imageFile, setImageFile] = useState(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [recoveredMessage, setRecoveredMessage] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleDecode = async (e) => {
    e.preventDefault();
    setError(null);
    setRecoveredMessage(null);

    if (!imageFile) {
      setError('Please upload a StegoVault carrier PNG image.');
      return;
    }
    if (!password) {
      setError('Please enter the decryption passphrase.');
      return;
    }

    setLoading(true);
    try {
      const result = await apiService.decodeMessage(imageFile, password);
      if (result && result.success) {
        setRecoveredMessage(result.message);
      } else {
        throw new Error('Unexpected response format from server.');
      }
    } catch (err) {
      setError(err.message || 'Failed to extract and decrypt secret payload.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (recoveredMessage) {
      navigator.clipboard.writeText(recoveredMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleReset = () => {
    setImageFile(null);
    setPassword('');
    setRecoveredMessage(null);
    setError(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-2">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-800/40 text-xs font-mono text-emerald-400">
          <Unlock className="w-3.5 h-3.5" />
          <span>LSB Extraction & AES-256-GCM Decryption</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">
          Extract Hidden Secret Data
        </h1>
        <p className="text-sm text-slate-400">
          Extract the LSB steganographic bitstream and decrypt the AES-256-GCM authenticated ciphertext using your passphrase.
        </p>
      </div>

      {/* Recovered Message Display Card */}
      {recoveredMessage !== null && (
        <div className="p-6 rounded-3xl bg-gradient-to-b from-emerald-950/40 to-slate-900/90 border border-emerald-500/40 shadow-2xl space-y-4 animate-in fade-in duration-300">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-100">
                  Secret Message Recovered!
                </h3>
                <p className="text-xs text-emerald-400 font-mono">
                  AES-256-GCM Integrity Verified • {recoveredMessage.length} Characters
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={handleCopy}
                className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-mono transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>

              <button
                onClick={handleReset}
                className="text-xs text-slate-400 hover:text-slate-200 underline cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800/90 text-slate-100 font-mono text-sm leading-relaxed whitespace-pre-wrap break-words max-h-72 overflow-y-auto">
            {recoveredMessage === '' ? (
              <span className="text-slate-500 italic">[Empty message was embedded]</span>
            ) : (
              recoveredMessage
            )}
          </div>
        </div>
      )}

      {/* Extraction Form */}
      <form onSubmit={handleDecode} className="space-y-6">
        {/* Step 1: Upload Stego Image */}
        <div className="p-6 rounded-3xl bg-slate-900/50 border border-slate-800/80 space-y-4">
          <h3 className="text-sm font-bold text-slate-200 flex items-center space-x-2">
            <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs flex items-center justify-center font-mono">1</span>
            <span>Upload Stego PNG Image</span>
          </h3>

          <ImageDropzone
            imageFile={imageFile}
            onImageChange={setImageFile}
            title="Upload Stego PNG Carrier"
            subtitle="Drag & drop or select the PNG image containing the hidden message"
            disabled={loading}
          />
        </div>

        {/* Step 2: Decryption Password */}
        <div className="p-6 rounded-3xl bg-slate-900/50 border border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs flex items-center justify-center font-mono">2</span>
              <span>Decryption Passphrase</span>
            </h3>
            <span className="text-xs font-mono text-slate-400">Required</span>
          </div>

          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              placeholder="Enter the passphrase used when embedding the message..."
              className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-3.5 pl-4 pr-12 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 font-mono transition"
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
            Wrong passphrase or corrupted image bits will trigger an immediate authentication failure.
          </p>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="p-4 rounded-2xl bg-red-950/40 border border-red-900/60 flex items-start space-x-3 text-red-300 text-xs font-mono animate-in fade-in">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-400" />
            <div className="space-y-1 flex-1">
              <span className="font-bold">Extraction Error:</span>
              <p className="text-red-400">{error}</p>
            </div>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || !imageFile || !password}
          className="w-full py-4 rounded-2xl font-bold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/35 transition-all duration-200 flex items-center justify-center space-x-2.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Extracting & Decrypting Payload...</span>
            </>
          ) : (
            <>
              <Unlock className="w-5 h-5" />
              <span>Extract & Decrypt Message</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}

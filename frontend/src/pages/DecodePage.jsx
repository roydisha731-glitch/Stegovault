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

  const handleCopy = async () => {
    if (recoveredMessage) {
      try {
        await navigator.clipboard.writeText(recoveredMessage);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        setError('Unable to copy to clipboard automatically. Please select and copy the message manually.');
      }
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
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#192B19] border border-[#3D5228] text-[10px] sm:text-xs font-mono text-[#D7D8C9] max-w-full">
          <Unlock className="w-3.5 h-3.5 text-[#D4A83F] shrink-0" />
          <span className="truncate">LSB Extraction &amp; AES-256-GCM Decryption</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F3E8] break-words">
          Extract Hidden Secret Data
        </h1>
        <p className="text-xs sm:text-sm text-[#D7D8C9]">
          Extract the LSB steganographic bitstream and decrypt the AES-256-GCM authenticated ciphertext using your passphrase.
        </p>
      </div>

      {/* Recovered Message Display Card */}
      {recoveredMessage !== null && (
        <div className="p-6 rounded-3xl glass-card border border-[#3D5228] shadow-2xl space-y-4 animate-in fade-in duration-300">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-[#192B19] text-[#D4A83F] border border-[#3D5228]">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#F5F3E8]">
                  Secret Message Recovered!
                </h3>
                <p className="text-xs text-[#D7D8C9] font-mono font-medium">
                  AES-256-GCM Integrity Verified • {recoveredMessage.length} Characters
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={handleCopy}
                className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-[#192B19] hover:bg-[#1D321D] text-[#F5F3E8] border border-[#3D5228] text-xs font-mono transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#D4A83F]" />
                    <span className="text-[#D4A83F]">Copied!</span>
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
                className="text-xs text-[#D7D8C9] hover:text-[#F5F3E8] underline cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#192B19] border border-[#3D5228] text-[#F5F3E8] font-mono text-sm leading-relaxed whitespace-pre-wrap break-words max-h-72 overflow-y-auto">
            {recoveredMessage === '' ? (
              <span className="text-[#A8AD9B] italic">[Empty message was embedded]</span>
            ) : (
              recoveredMessage
            )}
          </div>
        </div>
      )}

      {/* Extraction Form */}
      <form onSubmit={handleDecode} className="space-y-6">
        {/* Step 1: Upload Stego Image */}
        <div className="p-6 rounded-3xl glass-card space-y-4">
          <h3 className="text-sm font-bold text-[#F5F3E8] flex items-center space-x-2">
            <span className="w-5 h-5 rounded-full bg-[#192B19] border border-[#3D5228] text-[#D4A83F] text-xs flex items-center justify-center font-mono font-bold">1</span>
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
        <div className="p-6 rounded-3xl glass-card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#F5F3E8] flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-[#192B19] border border-[#3D5228] text-[#D4A83F] text-xs flex items-center justify-center font-mono font-bold">2</span>
              <span>Decryption Passphrase</span>
            </h3>
            <span className="text-xs font-mono text-[#D7D8C9]">Required</span>
          </div>

          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              placeholder="Enter the passphrase used when embedding the message..."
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
          <p className="text-[11px] text-[#A8AD9B] font-mono">
            Wrong passphrase or corrupted image bits will trigger an immediate authentication failure.
          </p>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/40 flex items-start space-x-3 text-rose-200 text-xs font-mono animate-in fade-in">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
            <div className="space-y-1 flex-1">
              <span className="font-bold">Extraction Error:</span>
              <p className="text-rose-300">{error}</p>
            </div>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || !imageFile || !password}
          className="w-full py-4 rounded-2xl font-bold btn-gold shadow-lg shadow-black/30 transition-all duration-200 flex items-center justify-center space-x-2.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Extracting &amp; Decrypting Payload...</span>
            </>
          ) : (
            <>
              <Unlock className="w-5 h-5" />
              <span>Extract &amp; Decrypt Message</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}

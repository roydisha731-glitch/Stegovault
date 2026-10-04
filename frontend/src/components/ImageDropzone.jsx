import React, { useState, useRef } from 'react';
import { UploadCloud, Image as ImageIcon, X, AlertCircle } from 'lucide-react';

export default function ImageDropzone({ 
  imageFile, 
  onImageChange, 
  title = "Upload Carrier PNG Image",
  subtitle = "Drag and drop PNG file here, or click to browse",
  disabled = false
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [imageMeta, setImageMeta] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const processFile = (file) => {
    setError(null);
    if (!file) return;

    // Validate MIME / extension
    const isPng = file.type === 'image/png' || file.name.toLowerCase().endsWith('.png');
    const isBmp = file.type === 'image/bmp' || file.name.toLowerCase().endsWith('.bmp');

    if (!isPng && !isBmp) {
      setError('Unsupported file type. Please upload a lossless PNG (or BMP) image.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError('File is too large. Maximum supported size is 15 MB.');
      return;
    }

    // Generate local preview & read dimensions
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    const img = new Image();
    img.onload = () => {
      setImageMeta({
        width: img.width,
        height: img.height,
        size: (file.size / 1024).toFixed(1), // KB
        name: file.name,
      });
    };
    img.src = url;

    onImageChange(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const handleClear = (e) => {
    e.stopPropagation();
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setImageMeta(null);
    setError(null);
    onImageChange(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !disabled && !imageFile && fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl transition-all duration-200 overflow-hidden ${
          disabled ? 'opacity-50 cursor-not-allowed border-slate-800 bg-slate-950/50' :
          isDragging 
            ? 'border-cyan-400 bg-cyan-950/30 ring-4 ring-cyan-500/20' 
            : imageFile 
            ? 'border-slate-700 bg-slate-900/60' 
            : 'border-slate-800 hover:border-cyan-500/60 hover:bg-slate-900/40 bg-slate-950/80 cursor-pointer'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png, image/bmp"
          onChange={handleFileSelect}
          disabled={disabled}
          className="hidden"
        />

        {previewUrl ? (
          <div className="p-4 flex flex-col sm:flex-row items-center gap-5">
            <div className="relative w-36 h-36 sm:w-32 sm:h-32 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden flex-shrink-0 flex items-center justify-center">
              <img
                src={previewUrl}
                alt="Selected Carrier"
                className="w-full h-full object-contain"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent pointer-events-none" />
              <span className="absolute bottom-1 right-1 text-[9px] font-mono bg-slate-900/90 text-cyan-400 px-1.5 py-0.5 rounded border border-slate-700">
                PNG
              </span>
            </div>

            <div className="flex-1 w-full space-y-2 text-left">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-slate-100 truncate max-w-[200px] sm:max-w-xs">
                    {imageMeta?.name || 'carrier_image.png'}
                  </h4>
                  <p className="text-xs text-slate-400 font-mono">
                    {imageMeta ? `${imageMeta.width} × ${imageMeta.height} px • ${imageMeta.size} KB` : 'Image loaded'}
                  </p>
                </div>
                {!disabled && (
                  <button
                    type="button"
                    onClick={handleClear}
                    title="Remove image"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-950/80 hover:text-red-400 text-slate-400 border border-slate-700 transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-slate-950/80 border border-slate-800 text-[11px] font-mono text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                <span>Ready for In-Memory Processing</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-10 px-4 text-center flex flex-col items-center justify-center space-y-3">
            <div className="p-3 rounded-2xl bg-cyan-950/50 border border-cyan-800/40 text-cyan-400">
              <UploadCloud className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-200">{title}</p>
              <p className="text-xs text-slate-400">{subtitle}</p>
            </div>
            <div className="flex items-center space-x-2 text-[11px] font-mono text-slate-500">
              <span>Supports PNG & BMP</span>
              <span>•</span>
              <span>Lossless</span>
              <span>•</span>
              <span>Max 15MB</span>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center space-x-2 text-xs text-red-400 bg-red-950/40 border border-red-900/60 p-2.5 rounded-xl font-mono">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

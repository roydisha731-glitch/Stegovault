import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, X, AlertCircle } from 'lucide-react';

/**
 * Converts a JPEG/JPG image File into a lossless PNG File using an HTML5 Canvas.
 * Preserves original pixel width and height without visual degradation.
 */
async function convertJpegToPng(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;

        if (!width || !height) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Invalid image dimensions'));
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Could not get 2D canvas rendering context'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob((blob) => {
          URL.revokeObjectURL(objectUrl);
          if (!blob) {
            reject(new Error('Conversion to PNG blob failed'));
            return;
          }

          const originalName = file.name || 'image.jpg';
          const baseName = originalName.replace(/\.(jpe?g)$/i, '');
          const newName = `${baseName}.png`;

          const pngFile = new File([blob], newName, {
            type: 'image/png',
            lastModified: file.lastModified || Date.now(),
          });

          resolve(pngFile);
        }, 'image/png');
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode JPEG image'));
    };

    img.src = objectUrl;
  });
}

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

  // Sync internal preview when parent clears imageFile (e.g. "Encode Another" / "Reset")
  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setImageMeta(null);
      setError(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [imageFile]);

  // Revoke object URL on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const processFile = async (file) => {
    setError(null);
    if (!file) return;

    // Validate MIME / extension
    const nameLower = (file.name || '').toLowerCase();
    const isPng = file.type === 'image/png' || nameLower.endsWith('.png');
    const isBmp = file.type === 'image/bmp' || nameLower.endsWith('.bmp');
    const isJpeg = 
      file.type === 'image/jpeg' || 
      file.type === 'image/jpg' || 
      nameLower.endsWith('.jpg') || 
      nameLower.endsWith('.jpeg');

    if (!isPng && !isBmp && !isJpeg) {
      setError('Unsupported file type. Please upload a lossless PNG (or BMP) image.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError('File is too large. Maximum supported size is 15 MB.');
      return;
    }

    let activeFile = file;

    // If JPEG/JPG, silently convert to lossless PNG
    if (isJpeg) {
      try {
        activeFile = await convertJpegToPng(file);
      } catch {
        setError('Failed to process JPEG image. Please ensure the file is a valid image.');
        return;
      }
    }

    // Generate local preview & read dimensions
    const url = URL.createObjectURL(activeFile);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });

    const formatBadge = (activeFile.type === 'image/bmp' || (activeFile.name || '').toLowerCase().endsWith('.bmp'))
      ? 'BMP'
      : 'PNG';

    const img = new Image();
    img.onload = () => {
      setImageMeta({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        size: (activeFile.size / 1024).toFixed(1), // KB
        name: activeFile.name,
        format: formatBadge,
      });
    };
    img.onerror = () => {
      setError('Could not render image preview. Please verify the file is not corrupted.');
      setImageMeta({
        width: 0,
        height: 0,
        size: (activeFile.size / 1024).toFixed(1),
        name: activeFile.name,
        format: formatBadge,
      });
    };
    img.src = url;

    onImageChange(activeFile);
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
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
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
          disabled ? 'opacity-50 cursor-not-allowed border-[#3D5228]/40 bg-[#192B19]/40' :
          isDragging 
            ? 'border-[#D4A83F] bg-[#192B19] ring-4 ring-[#D4A83F]/25' 
            : imageFile 
            ? 'border-[#3D5228] bg-[#192B19]/60' 
            : 'border-[#3D5228] hover:border-[#D4A83F] hover:bg-[#192B19]/80 bg-[#192B19]/50 cursor-pointer shadow-sm'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/bmp,image/jpeg,.png,.bmp,.jpg,.jpeg"
          onChange={handleFileSelect}
          disabled={disabled}
          className="hidden"
        />

        {previewUrl ? (
          <div className="p-4 flex flex-col sm:flex-row items-center gap-5">
            <div className="relative w-36 h-36 sm:w-32 sm:h-32 rounded-xl bg-[#102010] border border-[#3D5228] overflow-hidden flex-shrink-0 flex items-center justify-center">
              <img
                src={previewUrl}
                alt="Selected Carrier"
                className="w-full h-full object-contain"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
              <span className="absolute bottom-1 right-1 text-[9px] font-mono bg-[#1D321D] text-[#F5F3E8] px-1.5 py-0.5 rounded border border-[#3D5228] font-bold">
                {imageMeta?.format || 'PNG'}
              </span>
            </div>

            <div className="flex-1 w-full space-y-2 text-left">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-sm font-bold text-[#F5F3E8] truncate max-w-[200px] sm:max-w-xs">
                    {imageMeta?.name || 'carrier_image.png'}
                  </h4>
                  <p className="text-xs text-[#D7D8C9] font-mono">
                    {imageMeta ? `${imageMeta.width} × ${imageMeta.height} px • ${imageMeta.size} KB` : 'Image loaded'}
                  </p>
                </div>
                {!disabled && (
                  <button
                    type="button"
                    onClick={handleClear}
                    title="Remove image"
                    className="p-1.5 rounded-lg bg-[#192B19] hover:bg-rose-900/60 hover:text-rose-200 text-[#D7D8C9] border border-[#3D5228] transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-[#192B19] border border-[#3D5228] text-[11px] font-mono text-[#F5F3E8] font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3E9B6B] shadow-[0_0_6px_#3E9B6B]"></span>
                <span>Ready for In-Memory Processing</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-10 px-4 text-center flex flex-col items-center justify-center space-y-3">
            <div className="p-3.5 rounded-2xl bg-[#192B19] border border-[#3D5228] text-[#D4A83F] shadow-sm">
              <UploadCloud className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#F5F3E8]">{title}</p>
              <p className="text-xs text-[#D7D8C9]">{subtitle}</p>
            </div>
            <div className="flex items-center space-x-2 text-[11px] font-mono text-[#A8AD9B]">
              <span>Supports PNG, BMP & JPG</span>
              <span>•</span>
              <span>Lossless Conversion</span>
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

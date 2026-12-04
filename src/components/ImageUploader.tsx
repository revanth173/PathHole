import { useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2 } from 'lucide-react';
import { GENERATED_IMAGES } from '../data/seedData';
import { SafeImage } from './SafeImage';

interface ImageUploaderProps {
  photos: string[];
  onChange: (next: string[]) => void;
  maxFiles?: number;
  label?: string;
  helperText?: string;
  samplePreset?: 'damage' | 'wip' | 'completed';
}

function compressFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result));
      img.onload = () => {
        const maxDim = 960;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ImageUploader({
  photos,
  onChange,
  maxFiles = 4,
  label = 'Upload Road Photographs',
  helperText = 'JPG or PNG up to 5MB. Photos are stored with your report for verification.',
  samplePreset = 'damage',
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setProcessing(true);
    try {
      const remaining = maxFiles - photos.length;
      const selected = Array.from(files).slice(0, Math.max(0, remaining));
      const encoded: string[] = [];
      for (const file of selected) {
        if (!file.type.startsWith('image/')) {
          setError('Only image files (JPG, PNG, WebP) are supported.');
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          setError('Each photo must be smaller than 5MB.');
          continue;
        }
        const url = await compressFileToDataUrl(file);
        encoded.push(url);
      }
      if (encoded.length > 0) {
        onChange([...photos, ...encoded]);
      }
    } catch {
      setError('Could not process selected image.');
    } finally {
      setProcessing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const attachSamplePhoto = () => {
    if (photos.length >= maxFiles) return;
    const sampleUrl =
      samplePreset === 'wip'
        ? GENERATED_IMAGES.repairWip
        : samplePreset === 'completed'
          ? GENERATED_IMAGES.repairCompleted
          : photos.length % 2 === 0
            ? GENERATED_IMAGES.potholeMajor
            : GENERATED_IMAGES.potholeModerate;
    if (!photos.includes(sampleUrl)) {
      onChange([...photos, sampleUrl]);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-sm font-medium text-slate-800">
          {label} ({photos.length}/{maxFiles})
        </label>
        {photos.length < maxFiles && (
          <button
            type="button"
            onClick={attachSamplePhoto}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#142B49] hover:text-[#F59E0B] transition-colors"
          >
            <Camera className="w-3.5 h-3.5" />
            Attach Demo Field Photo
          </button>
        )}
      </div>

      <div
        onClick={() => photos.length < maxFiles && inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer.files);
        }}
        className={`border border-dashed rounded-lg p-6 text-center transition-colors ${
          photos.length >= maxFiles
            ? 'border-slate-200 bg-slate-50 cursor-not-allowed'
            : 'border-slate-300 bg-slate-50/70 hover:border-[#142B49] hover:bg-slate-50 cursor-pointer'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <ImagePlus className="w-6 h-6 text-slate-400 mx-auto mb-2" />
        <p className="text-sm font-medium text-slate-700">
          {processing
            ? 'Processing photograph...'
            : photos.length >= maxFiles
              ? 'Maximum photographs attached'
              : 'Click or drag photographs here to upload'}
        </p>
        <p className="mt-1 text-xs text-slate-500">{helperText}</p>
      </div>

      {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

      {photos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {photos.map((src, idx) => (
            <div
              key={`${src.slice(0, 32)}-${idx}`}
              className="relative group rounded-lg overflow-hidden border border-slate-200 bg-slate-100"
            >
              <SafeImage
                src={src}
                alt={`Uploaded evidence ${idx + 1}`}
                className="w-full h-28 object-cover"
              />
              <button
                type="button"
                onClick={() => onChange(photos.filter((_, i) => i !== idx))}
                aria-label={`Remove photograph ${idx + 1}`}
                className="absolute top-1.5 right-1.5 p-1.5 rounded-md bg-slate-900/75 text-white hover:bg-red-600 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

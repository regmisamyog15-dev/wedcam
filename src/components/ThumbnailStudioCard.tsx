import React, { useState, useEffect, useCallback } from 'react';
import { ImagePlus, Trash2, Check, Plus, Sparkles, MapPin } from 'lucide-react';
import { GlassCard } from '../design/components';
import { useI18n } from '../lib/i18n';

export interface MediaThumbnail {
  id: string;
  scope: string;
  slug_key: string;
  title: string;
  image_data: string;
  updated_at: string;
}

interface PresetTitle {
  slugKey: string;
  titleEn: string;
  titleNe: string;
  gradient: string;
}

const CEREMONY_PRESETS: PresetTitle[] = [
  { slugKey: 'party', titleEn: 'Party', titleNe: 'पार्टी', gradient: 'from-rose-500/80 to-amber-500/80' },
  { slugKey: 'mehendi', titleEn: 'Mehendi', titleNe: 'मेहेन्दी', gradient: 'from-emerald-500/80 to-teal-600/80' },
  { slugKey: 'swayamvar', titleEn: 'Swayamvar', titleNe: 'स्वयंवर', gradient: 'from-red-500/80 to-rose-600/80' },
  { slugKey: 'reception', titleEn: 'Reception', titleNe: 'रिसेप्सन', gradient: 'from-indigo-500/80 to-purple-600/80' },
  { slugKey: 'haldi', titleEn: 'Haldi', titleNe: 'हल्दी', gradient: 'from-amber-400/90 to-orange-500/80' },
  { slugKey: 'sangeet', titleEn: 'Sangeet', titleNe: 'संगीत', gradient: 'from-fuchsia-500/80 to-pink-600/80' }
];

const DIRECTORY_PRESETS: PresetTitle[] = [
  { slugKey: 'party-palaces', titleEn: 'Party Palaces', titleNe: 'पार्टी प्यालेस', gradient: 'from-amber-600/85 to-rose-600/85' },
  { slugKey: 'chitwan-venues', titleEn: 'Chitwan Venues', titleNe: 'चितवन भेन्यु', gradient: 'from-emerald-600/85 to-cyan-600/85' },
  { slugKey: 'bharatpur-halls', titleEn: 'Bharatpur Halls', titleNe: 'भरतपुर हलहरू', gradient: 'from-orange-500/85 to-red-600/85' },
  { slugKey: 'wedding-photographers', titleEn: 'Wedding Photographers', titleNe: 'विवाह फोटोग्राफर', gradient: 'from-slate-700/90 to-zinc-900/90' },
  { slugKey: 'kathmandu-venues', titleEn: 'Kathmandu Venues', titleNe: 'काठमाडौं भेन्यु', gradient: 'from-violet-600/85 to-indigo-600/85' },
  { slugKey: 'pokhara-venues', titleEn: 'Pokhara Venues', titleNe: 'पोखरा भेन्यु', gradient: 'from-sky-500/85 to-blue-700/85' }
];

function normalizeKey(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[&+/]+/g, ' ')
    .replace(/[^a-z0-9\s-]+/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

async function fileToCompressedJpegDataUrl(file: File): Promise<string> {
  const readAsDataUrl = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read file'));
      reader.readAsDataURL(blob);
    });

  const rawDataUrl = await readAsDataUrl(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Decode failed'));
      el.src = rawDataUrl;
    });

    const maxDim = 480;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return rawDataUrl;

    ctx.fillStyle = '#111114';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    let out = canvas.toDataURL('image/jpeg', 0.82);
    if (out.length > 165_000) {
      out = canvas.toDataURL('image/jpeg', 0.65);
    }
    if (out.length > 350_000) {
      out = canvas.toDataURL('image/jpeg', 0.5);
    }
    return out;
  } catch {
    return rawDataUrl;
  }
}

export const ThumbnailStudioCard: React.FC<{
  ceremonyScope?: string;
  adminKey?: string;
  ownerKey?: string;
  showDirectoryGroup?: boolean;
}> = ({ ceremonyScope = 'global', adminKey = '', ownerKey = '', showDirectoryGroup = true }) => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';

  const [activeGroup, setActiveGroup] = useState<'ceremony' | 'directory'>('ceremony');
  const [ceremonyThumbs, setCeremonyThumbs] = useState<MediaThumbnail[]>([]);
  const [seoThumbs, setSeoThumbs] = useState<MediaThumbnail[]>([]);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState('');

  const loadThumbnails = useCallback(async () => {
    try {
      const [cRes, sRes] = await Promise.all([
        fetch(`/api/thumbnails?scope=${encodeURIComponent(ceremonyScope)}&include_global=1`),
        showDirectoryGroup ? fetch('/api/thumbnails?scope=seo') : Promise.resolve(null)
      ]);
      if (cRes.ok) {
        const d = (await cRes.json()) as { thumbnails?: MediaThumbnail[] };
        setCeremonyThumbs(d.thumbnails || []);
      }
      if (sRes && sRes.ok) {
        const d = (await sRes.json()) as { thumbnails?: MediaThumbnail[] };
        setSeoThumbs(d.thumbnails || []);
      }
    } catch {
      // Ignore transient offline error
    }
  }, [ceremonyScope, showDirectoryGroup]);

  useEffect(() => {
    loadThumbnails();
  }, [loadThumbnails]);

  const buildAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (adminKey) headers['X-Admin-Key'] = adminKey;
    if (ownerKey) headers['X-Owner-Key'] = ownerKey;
    return headers;
  };

  const handleUploadFile = async (scope: string, slugKey: string, title: string, file: File | null) => {
    if (!file) return;
    setErrorMsg(null);
    setBusyKey(`${scope}:${slugKey}`);
    try {
      const imageData = await fileToCompressedJpegDataUrl(file);
      const res = await fetch('/api/thumbnails', {
        method: 'POST',
        headers: buildAuthHeaders(),
        body: JSON.stringify({
          scope,
          slug_key: slugKey,
          title,
          image_data: imageData
        })
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not save thumbnail');
      await loadThumbnails();
      setSavedKey(`${scope}:${slugKey}`);
      setTimeout(() => setSavedKey((cur) => (cur === `${scope}:${slugKey}` ? null : cur)), 2400);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Thumbnail upload failed');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDelete = async (scope: string, slugKey: string) => {
    setErrorMsg(null);
    setBusyKey(`${scope}:${slugKey}`);
    try {
      const res = await fetch('/api/thumbnails', {
        method: 'DELETE',
        headers: buildAuthHeaders(),
        body: JSON.stringify({ scope, slug_key: slugKey })
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'Delete failed');
      }
      await loadThumbnails();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete thumbnail');
    } finally {
      setBusyKey(null);
    }
  };

  const handleAddCustomUpload = async (file: File | null) => {
    const trimmed = customTitle.trim();
    const slugKey = normalizeKey(trimmed);
    if (!trimmed || !slugKey || !file) return;
    const scope = activeGroup === 'directory' ? 'seo' : ceremonyScope;
    await handleUploadFile(scope, slugKey, trimmed, file);
    setCustomTitle('');
  };

  const currentScope = activeGroup === 'directory' ? 'seo' : ceremonyScope;
  const currentPresets = activeGroup === 'directory' ? DIRECTORY_PRESETS : CEREMONY_PRESETS;
  const currentList = activeGroup === 'directory' ? seoThumbs : ceremonyThumbs;

  const presetKeys = new Set(currentPresets.map((p) => p.slugKey));
  const customThumbs = currentList.filter((t) => !presetKeys.has(t.slug_key));

  const findThumb = (slugKey: string) =>
    currentList.find((t) => t.slug_key === slugKey && t.scope === currentScope) ||
    currentList.find((t) => t.slug_key === slugKey);

  return (
    <GlassCard className="p-5 sm:p-6 space-y-5" data-testid="thumbnail-studio-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C97A63]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isNe ? 'कभर थम्बनेल स्टुडियो' : 'Cover Thumbnail Studio'}</span>
          </div>
          <h3 className="text-[18px] font-bold tracking-[-0.015em]">
            {isNe ? 'समारोह र भेन्यु कभर फोटोहरू' : 'Customize Ceremony & Venue Covers'}
          </h3>
          <p className="text-[12px] text-[#86868B] max-w-xl">
            {isNe
              ? 'पार्टी, मेहेन्दी, स्वयंवर, रिसेप्सन वा भेन्यु कार्डहरूको लागि आफ्नो मनपर्ने कभर फोटो राख्नुहोस् — तुरुन्तै एल्बममा देखिन्छ।'
              : 'Upload or replace crisp cover thumbnails for Party, Mehendi, Swayamvar, Reception, or featured venue directories. Auto-resized for instant mobile loading.'}
          </p>
        </div>

        {showDirectoryGroup && (
          <div className="inline-flex p-1 rounded-full bg-black/[0.06] dark:bg-white/[0.1] gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setActiveGroup('ceremony')}
              data-testid="thumb-group-ceremony"
              className={`min-h-[32px] px-3.5 rounded-full text-[12px] font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                activeGroup === 'ceremony'
                  ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-xs'
                  : 'text-[#86868B]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isNe ? 'विवाह समारोह' : 'Ceremony Titles'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveGroup('directory')}
              data-testid="thumb-group-directory"
              className={`min-h-[32px] px-3.5 rounded-full text-[12px] font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                activeGroup === 'directory'
                  ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-xs'
                  : 'text-[#86868B]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{isNe ? 'भेन्यु र डाइरेक्टरी' : 'Venue & Directory'}</span>
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-[#FF3B30]/10 text-[#D70015] dark:text-[#FF453A] text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {/* Preset & Custom Cover Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {currentPresets.map((preset) => {
          const existing = findThumb(preset.slugKey);
          const idKey = `${currentScope}:${preset.slugKey}`;
          const isBusy = busyKey === idKey;
          const isSaved = savedKey === idKey;
          const label = isNe ? preset.titleNe : preset.titleEn;

          return (
            <div
              key={preset.slugKey}
              data-testid={`thumb-card-${preset.slugKey}`}
              className="rounded-2xl overflow-hidden border border-black/[0.07] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#1C1C1E] flex flex-col"
            >
              <div className={`relative aspect-[4/3] bg-gradient-to-br ${preset.gradient} overflow-hidden`}>
                {existing ? (
                  <img
                    src={existing.image_data}
                    alt={existing.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/90 font-serif text-lg font-bold tracking-tight px-2 text-center">
                    {label}
                  </div>
                )}
                {existing && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(existing.scope, preset.slugKey)}
                    data-testid={`thumb-delete-btn-${preset.slugKey}`}
                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/65 hover:bg-[#FF3B30] text-white flex items-center justify-center cursor-pointer transition"
                    aria-label={`Remove ${preset.titleEn} cover`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                {isSaved && (
                  <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#34C759] text-white text-[10px] font-bold flex items-center gap-0.5 shadow-xs">
                    <Check className="w-3 h-3" /> {isNe ? 'सेभ भयो' : 'Saved'}
                  </span>
                )}
              </div>

              <div className="p-2.5 flex items-center justify-between gap-1.5">
                <span className="text-[12px] font-semibold truncate">{label}</span>
                <label
                  data-testid={`thumb-upload-btn-${preset.slugKey}`}
                  className="px-2 py-1 rounded-lg bg-black/[0.07] dark:bg-white/[0.12] hover:bg-[#0071E3] hover:text-white text-[10px] font-bold cursor-pointer flex items-center gap-1 transition shrink-0"
                >
                  <ImagePlus className="w-3 h-3" />
                  <span>{isBusy ? '...' : existing ? (isNe ? 'बदल्नु' : 'Swap') : (isNe ? 'राख्नु' : 'Add')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    data-testid={`thumb-file-input-${preset.slugKey}`}
                    disabled={isBusy}
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      void handleUploadFile(currentScope, preset.slugKey, preset.titleEn, f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
          );
        })}

        {/* User-added custom titles */}
        {customThumbs.map((ct) => {
          const idKey = `${ct.scope}:${ct.slug_key}`;
          const isBusy = busyKey === idKey;
          return (
            <div
              key={ct.id}
              data-testid={`thumb-card-${ct.slug_key}`}
              className="rounded-2xl overflow-hidden border border-[#C97A63]/35 bg-[#F5F5F7] dark:bg-[#1C1C1E] flex flex-col"
            >
              <div className="relative aspect-[4/3] bg-neutral-900 overflow-hidden">
                <img src={ct.image_data} alt={ct.title} className="w-full h-full object-cover" />
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDelete(ct.scope, ct.slug_key)}
                  data-testid={`thumb-delete-btn-${ct.slug_key}`}
                  className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/65 hover:bg-[#FF3B30] text-white flex items-center justify-center cursor-pointer transition"
                  aria-label={`Remove ${ct.title} cover`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-2.5 flex items-center justify-between gap-1.5">
                <span className="text-[12px] font-semibold truncate">{ct.title}</span>
                <label className="px-2 py-1 rounded-lg bg-black/[0.07] dark:bg-white/[0.12] hover:bg-[#0071E3] hover:text-white text-[10px] font-bold cursor-pointer flex items-center gap-1 transition shrink-0">
                  <ImagePlus className="w-3 h-3" />
                  <span>{isBusy ? '...' : isNe ? 'बदल्नु' : 'Swap'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={isBusy}
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      void handleUploadFile(ct.scope, ct.slug_key, ct.title, f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Custom Title Bar */}
      <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={customTitle}
          onChange={(e) => setCustomTitle(e.target.value)}
          data-testid="custom-thumb-title-input"
          placeholder={
            activeGroup === 'directory'
              ? isNe
                ? 'नयाँ भेन्यु शीर्षक (जस्तै: Sauraha Resorts)'
                : 'Add custom venue title (e.g. Sauraha Resorts)...'
              : isNe
                ? 'नयाँ समारोह शीर्षक (जस्तै: Baraat वा Cocktail Party)'
                : 'Add custom ceremony title (e.g. Baraat, Cocktail Party)...'
          }
          className="flex-1 min-w-[200px] min-h-[38px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#C97A63]"
        />
        <label
          data-testid="custom-thumb-upload-btn"
          className={`min-h-[38px] px-4 rounded-xl text-[12px] font-semibold flex items-center gap-1.5 transition ${
            customTitle.trim()
              ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-black cursor-pointer hover:opacity-90'
              : 'bg-black/[0.06] dark:bg-white/[0.08] text-[#86868B] pointer-events-none'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isNe ? 'नयाँ कभर थप्नुहोस्' : 'Add Custom Cover'}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            data-testid="custom-thumb-file-input"
            disabled={!customTitle.trim()}
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              void handleAddCustomUpload(f);
              e.target.value = '';
            }}
          />
        </label>
      </div>
    </GlassCard>
  );
};

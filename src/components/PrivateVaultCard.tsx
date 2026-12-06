import React, { useRef, useState, useEffect } from 'react';
import { Lock, UploadCloud, Volume2, Square, Trash2, Download, Film, ShieldCheck } from 'lucide-react';
import { inferVideoMimeType, isVideoBlob } from '../lib/imageProcessor';

export const PRIVATE_VAULT_MOMENT = '__PRIVATE_VAULT__';

export interface PrivateVaultItem {
  id: string;
  event_id: string;
  uploader_name: string;
  captured_at: string;
  moment?: string | null;
  media_type?: 'image' | 'video' | null;
  content_type?: string | null;
}

interface PrivateVaultCardProps {
  eventId: string;
  adminKey: string;
  isNe: boolean;
  items: PrivateVaultItem[];
  usedBytes: number;
  onUploaded: () => Promise<void>;
  onDeleteItem: (photoId: string) => Promise<void>;
  onToast: (msg: string) => void;
}

const TEN_GB_BYTES = 10 * 1024 * 1024 * 1024;
const MAX_PHOTO_BYTES = 12 * 1024 * 1024;
const MAX_VIDEO_BYTES = 45 * 1024 * 1024;

function formatVaultStorage(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const PrivateVaultCard: React.FC<PrivateVaultCardProps> = ({
  eventId,
  adminKey,
  isNe,
  items,
  usedBytes,
  onUploaded,
  onDeleteItem,
  onToast
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [playingLang, setPlayingLang] = useState<'en' | 'ne' | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handleToggleTutorial = (lang: 'en' | 'ne') => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (playingLang === lang) {
      setPlayingLang(null);
      return;
    }
    const audio = new Audio(`/audio/vault-tutorial-${lang}.mp3`);
    audioRef.current = audio;
    setPlayingLang(lang);
    audio.onended = () => {
      audioRef.current = null;
      setPlayingLang(null);
    };
    audio.onerror = () => {
      audioRef.current = null;
      setPlayingLang(null);
    };
    void audio.play().catch(() => {
      audioRef.current = null;
      setPlayingLang(null);
    });
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || !eventId) return;
    setUploading(true);
    let uploaded = 0;
    let skipped = 0;
    const list = Array.from(files);

    try {
      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        const isVid = isVideoBlob(file);
        if ((isVid && file.size > MAX_VIDEO_BYTES) || (!isVid && file.size > MAX_PHOTO_BYTES)) {
          skipped++;
          continue;
        }
        setUploadProgress(`${i + 1}/${list.length}`);
        const contentType = isVid ? inferVideoMimeType(file) : file.type || 'image/jpeg';
        const res = await fetch(`/api/events/${encodeURIComponent(eventId)}/upload`, {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': contentType,
            'X-Admin-Key': adminKey,
            'X-Client-Id': `vault_${crypto.randomUUID()}`,
            'X-Uploader-Name': encodeURIComponent('Private Vault'),
            'X-Photo-Source': 'gallery',
            'X-Photo-Width': '0',
            'X-Photo-Height': '0',
            'X-Captured-At': new Date().toISOString(),
            'X-Photo-Moment': encodeURIComponent(PRIVATE_VAULT_MOMENT)
          },
          body: file
        });
        if (res.ok) {
          uploaded++;
        } else {
          skipped++;
        }
      }
      if (uploaded > 0) {
        await onUploaded();
        onToast(
          isNe
            ? `${uploaded} फाइल निजी भल्टमा सुरक्षित गरियो`
            : `Saved ${uploaded} ${uploaded === 1 ? 'file' : 'files'} to Private Vault`
        );
      } else if (skipped > 0) {
        onToast(
          isNe
            ? 'फाइल साइज सीमाभन्दा ठूलो छ (फोटो १२ MB / भिडियो ४५ MB)'
            : 'File exceeded size limit (12 MB photo / 45 MB video)'
        );
      }
    } finally {
      setUploading(false);
      setUploadProgress('');
    }
  };

  const pctUsed = Math.min(100, (usedBytes / TEN_GB_BYTES) * 100);

  return (
    <section
      data-testid="private-vault-card"
      className="rounded-2xl bg-gradient-to-br from-[#1D1D1F] via-[#262629] to-[#1D1D1F] text-white border border-white/10 p-4 sm:p-5 space-y-4 shadow-[0_8px_24px_rgba(0,0,0,0.16)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10.5px] font-semibold uppercase tracking-wider text-[#FFD60A]">
            <Lock className="w-3 h-3" />
            <span>{isNe ? 'तेस्रो एल्बम · दम्पती मात्र' : '3rd Album · Private Owner Vault'}</span>
          </div>
          <h3 className="text-[18px] font-semibold tracking-[-0.015em] flex items-center gap-2">
            <span>{isNe ? 'निजी भल्ट एल्बम (१० GB आजीवन क्लाउड)' : 'Private Vault Album (10 GB Lifelong Cloud)'}</span>
          </h3>
          <p className="text-[12.5px] text-white/75 leading-relaxed">
            {isNe
              ? 'आफ्ना व्यक्तिगत फोटो र भिडियो यहाँ सुरक्षित राख्नुहोस् — पाहुनाहरूले कहिल्यै देख्न सक्दैनन्। आइक्लाउड वा गुगल ड्राइभको मासिक शुल्कको सट्टा यही १० GB आजीवन स्टोरेज प्रयोग गर्नुहोस्।'
              : 'Upload your own personal original-quality photos & videos here — 100% hidden from guests. Use your included 10 GB lifelong private cloud instead of paying monthly for iCloud or Google Cloud.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            data-testid="private-vault-file-input"
            onChange={(e) => {
              void handleUploadFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={uploading}
            data-testid="private-vault-upload-btn"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[38px] px-4 rounded-full bg-white text-[#1D1D1F] hover:bg-white/90 text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
          >
            <UploadCloud className="w-4 h-4" />
            <span>
              {uploading
                ? isNe
                  ? `अपलोड हुँदैछ ${uploadProgress}...`
                  : `Uploading ${uploadProgress}...`
                : isNe
                  ? 'निजी फोटो / भिडियो राख्नुहोस्'
                  : 'Upload to Private Vault'}
            </span>
          </button>
        </div>
      </div>

      {/* Natural Neural Voice Tutorial Bar (EN & नेपाली) */}
      <div className="rounded-xl bg-white/[0.07] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-[12px] text-white/90">
          <ShieldCheck className="w-4 h-4 text-[#30D158] shrink-0" />
          <span>
            {isNe
              ? 'यो निजी भल्ट कसरी चलाउने? प्राकृतिक आवाजमा ट्युटोरियल सुन्नुहोस्:'
              : 'New to Private Vault? Listen to the 20-second voice guide:'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="vault-tutorial-en-btn"
            onClick={() => handleToggleTutorial('en')}
            className={`min-h-[32px] px-3 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${
              playingLang === 'en'
                ? 'bg-[#30D158] text-black'
                : 'bg-white/12 hover:bg-white/20 text-white'
            }`}
          >
            {playingLang === 'en' ? <Square className="w-3 h-3 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{playingLang === 'en' ? 'Stop' : 'English Guide'}</span>
          </button>
          <button
            type="button"
            data-testid="vault-tutorial-ne-btn"
            onClick={() => handleToggleTutorial('ne')}
            className={`min-h-[32px] px-3 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${
              playingLang === 'ne'
                ? 'bg-[#30D158] text-black'
                : 'bg-white/12 hover:bg-white/20 text-white'
            }`}
          >
            {playingLang === 'ne' ? <Square className="w-3 h-3 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{playingLang === 'ne' ? 'रोक्नुहोस्' : 'नेपाली गाइड'}</span>
          </button>
        </div>
      </div>

      {/* 10 GB Lifelong Storage Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11.5px] text-white/75 tabular-nums">
          <span>
            {isNe ? 'निजी भल्ट आइटम:' : 'Private Vault items:'} <strong className="text-white">{items.length}</strong>
          </span>
          <span>
            {formatVaultStorage(usedBytes)} / 10 GB {isNe ? 'प्रयोग भयो' : 'used'}
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#30D158] to-[#0A84FF] transition-all"
            style={{ width: `${Math.max(pctUsed, items.length > 0 ? 2 : 0)}%` }}
          />
        </div>
      </div>

      {/* Private Media Grid */}
      {items.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1" data-testid="private-vault-grid">
          {items.map((item) => {
            const isVideo =
              item.media_type === 'video' || Boolean(item.content_type?.toLowerCase().startsWith('video/'));
            const mediaUrl = `/api/photos/${encodeURIComponent(item.id)}/file`;
            return (
              <div
                key={item.id}
                data-testid={`private-vault-item-${item.id}`}
                className="relative aspect-square rounded-xl overflow-hidden bg-black/50 border border-white/10 group"
              >
                {isVideo ? (
                  <>
                    <video
                      src={`${mediaUrl}#t=0.001`}
                      muted
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/65 text-[9.5px] font-semibold inline-flex items-center gap-1">
                      <Film className="w-2.5 h-2.5" /> Video
                    </span>
                  </>
                ) : (
                  <img src={mediaUrl} alt="Private vault memory" className="w-full h-full object-cover" />
                )}
                <div className="absolute inset-x-1 bottom-1 flex items-center justify-end gap-1 opacity-95">
                  <a
                    href={mediaUrl}
                    download
                    aria-label="Download private item"
                    className="w-7 h-7 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => void onDeleteItem(item.id)}
                    aria-label="Delete private item"
                    className="w-7 h-7 rounded-full bg-[#FF3B30]/85 hover:bg-[#FF3B30] text-white flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

import React from 'react';
import { Users, Printer, RotateCcw } from 'lucide-react';
import { GlassCard, PrimaryButton, StateBanner } from '../design/components';

export interface OwnerPhoto {
  id: string;
  event_id: string;
  client_id: string;
  hd_status: 'none' | 'pending' | 'done';
  width: number;
  height: number;
  captured_at: string;
  source: 'camera' | 'gallery';
  status: 'pending' | 'published' | 'hidden' | 'rejected_blur' | 'deleted';
  blur_score: number;
  uploader_name: string;
  created_at: string;
}

export const OwnerPhotoGrid: React.FC<{
  photos: OwnerPhoto[];
  selectedIds: Set<string>;
  setSelectedIds: (s: Set<string>) => void;
  guestToken: string;
  onRestoreBlur: (id: string) => void;
}> = ({ photos, selectedIds, setSelectedIds, guestToken, onRestoreBlur }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5" data-testid="owner-photo-grid">
    {photos.map((p) => {
      const selected = selectedIds.has(p.id);
      return (
        <div
          key={p.id}
          data-testid={`owner-photo-card-${p.id}`}
          onClick={() => {
            const next = new Set(selectedIds);
            if (next.has(p.id)) next.delete(p.id);
            else next.add(p.id);
            setSelectedIds(next);
          }}
          className={`group relative rounded-2xl overflow-hidden border-2 transition cursor-pointer aspect-[4/5] bg-neutral-200 dark:bg-neutral-800 ${
            selected ? 'border-[#C97A63] ring-2 ring-[#C97A63]' : 'border-transparent'
          }`}
        >
          <img
            src={`/api/photos/${p.id}/file?t=${encodeURIComponent(guestToken)}`}
            alt={`By ${p.uploader_name}`}
            loading="lazy"
            className="w-full h-full object-cover"
          />
          <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
            <span className="px-2 py-0.5 rounded-full bg-black/65 text-white text-[11px] font-medium truncate">
              {p.uploader_name}
            </span>
            {p.hd_status === 'done' && (
              <span className="px-1.5 py-0.5 rounded-md bg-[#C97A63] text-white text-[10px] font-bold">HD</span>
            )}
          </div>
          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1">
            <span className="px-2 py-0.5 rounded-md bg-black/60 text-white/90 text-[10px] font-mono">
              Sharpness: {p.blur_score}
            </span>
            {p.status === 'rejected_blur' && (
              <button
                type="button"
                data-testid={`restore-blur-btn-${p.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRestoreBlur(p.id);
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Restore
              </button>
            )}
          </div>
        </div>
      );
    })}
  </div>
);

export const OwnerUploadersTab: React.FC<{
  uploaders: Array<{ name: string; count: number; published: number; hidden: number }>;
  renameTarget: { oldName: string; newName: string } | null;
  setRenameTarget: (t: { oldName: string; newName: string } | null) => void;
  onMutate: (payload: Record<string, unknown>) => Promise<void>;
}> = ({ uploaders, renameTarget, setRenameTarget, onMutate }) => (
  <GlassCard className="space-y-4" data-testid="uploader-management-card">
    <h2 className="font-bold text-lg flex items-center gap-2">
      <Users className="w-5 h-5 text-[#C97A63]" /> Guest Uploaders ({uploaders.length})
    </h2>
    <div className="divide-y divide-black/10 dark:divide-white/10">
      {uploaders.map((u) => (
        <div key={u.name} className="py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">{u.name}</p>
            <p className="text-xs text-neutral-500">
              {u.count} total • {u.published} published • {u.hidden} hidden
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRenameTarget({ oldName: u.name, newName: u.name })}
              className="min-h-[40px] px-3 rounded-xl bg-black/5 dark:bg-white/10 text-xs font-medium cursor-pointer"
            >
              Rename
            </button>
            <button
              type="button"
              onClick={() => onMutate({ action: 'hide_uploader', uploader_name: u.name })}
              className="min-h-[40px] px-3 rounded-xl bg-amber-600/15 text-amber-800 dark:text-amber-300 text-xs font-medium cursor-pointer"
            >
              Hide All from {u.name}
            </button>
          </div>
        </div>
      ))}
    </div>
    {renameTarget && (
      <div className="p-4 rounded-2xl bg-black/5 dark:bg-white/5 flex items-center gap-2">
        <input
          type="text"
          value={renameTarget.newName}
          onChange={(e) => setRenameTarget({ ...renameTarget, newName: e.target.value })}
          className="flex-1 min-h-[44px] px-3 rounded-xl bg-white dark:bg-neutral-800 border border-black/15"
        />
        <PrimaryButton
          type="button"
          onClick={async () => {
            await onMutate({
              action: 'rename_uploader',
              old_name: renameTarget.oldName,
              new_name: renameTarget.newName
            });
            setRenameTarget(null);
          }}
        >
          Save Name
        </PrimaryButton>
      </div>
    )}
  </GlassCard>
);

export const OwnerQrPrintTab: React.FC<{
  coupleNames: string;
  qrUrl: string;
  guestShareUrl?: string;
  unlocked: boolean;
}> = ({ coupleNames, qrUrl, guestShareUrl, unlocked }) => {
  const placementCards = [
    {
      spot: 'Table Tent · टेबल कार्ड',
      headlineEn: 'Catch Us From Your POV!',
      headlineNe: 'आफ्नो आँखाबाट विवाह कैद गर्नुहोस्!',
      subEn: 'Scan to snap candids & 4-Strip Photo Booth shots — No App · No Login · 2 Seconds',
      subNe: 'एप डाउनलोड पर्दैन · सिधै स्क्यान गरी फोटो र ४-स्ट्रिप बुथ खिच्नुहोस्!'
    },
    {
      spot: 'Dining & Drinks · खानपिन काउन्टर',
      headlineEn: 'Waiting? Snap Your Table!',
      headlineNe: 'पर्खिँदै हुनुहुन्छ? साथीहरूसँग फोटो खिच्नुहोस्!',
      subEn: 'Point your phone camera here. Every photo goes straight to the wedding album.',
      subNe: 'फोनको क्यामेरा यहाँ देखाउनुहोस् — फोटो सिधै विवाहको एल्बममा पुग्छ।'
    },
    {
      spot: 'Mirror Selfie · ऐना स्टिकर',
      headlineEn: 'Looking Stunning Tonight!',
      headlineNe: 'आज धेरै राम्रो देखिनुभएको छ!',
      subEn: 'Scan for Vintage 35mm & Dog filters — share your outfit look with the couple.',
      subNe: 'भिन्टेज र रमाइला फिल्टरमा सेल्फी खिची जोडीलाई उपहार दिनुहोस्।'
    },
    {
      spot: 'Dance Floor · नाचगान क्षेत्र',
      headlineEn: 'Capture the Dance Chaos!',
      headlineNe: 'नाचगानका रमाइला पल नछुटाउनुहोस्!',
      subEn: 'Snap candid dance moves our photographer might miss. Instant upload, no app needed!',
      subNe: 'एप चाहिँदैन — स्क्यान गरी तुरुन्तै रमाइला पलहरू खिच्नुहोस्!'
    }
  ];

  const handleWhatsAppBlast = () => {
    if (!guestShareUrl) return;
    const text = `📸 You're invited to ${coupleNames}'s Wedding Camera!\nTap to snap candid photos, 4-Strip Photo Booth shots & sign their Eternal Blessings — no app or login needed:\n${guestShareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4" data-testid="printable-qr-section">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          High-conversion table, bar, mirror &amp; dance-floor QR cards — designed for maximum guest scans.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {guestShareUrl && (
            <button
              type="button"
              onClick={handleWhatsAppBlast}
              data-testid="owner-whatsapp-blast-btn"
              className="min-h-[42px] px-4 rounded-2xl bg-[#25D366] hover:bg-[#1FB858] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
            >
              <span>Share in Family WhatsApp</span>
            </button>
          )}
          <PrimaryButton type="button" disabled={!unlocked} onClick={() => window.print()}>
            <Printer className="w-4 h-4" /> Print A4 QR Pack
          </PrimaryButton>
        </div>
      </div>
      {!unlocked ? (
        <StateBanner
          type="error"
          title="Payment Confirmation Required"
          subtitle="Printable A4 QR cards unlock once payment_confirmed or test_mode is enabled."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-white text-black p-8 rounded-3xl border border-black/15 shadow-sm">
          {placementCards.map((card, idx) => (
            <div
              key={idx}
              className="border-2 border-[#C97A63]/45 rounded-3xl p-6 flex flex-col items-center text-center space-y-2.5"
            >
              <span className="px-3 py-0.5 rounded-full bg-[#FAF3ED] text-[10px] font-bold uppercase tracking-widest text-[#B5654D]">
                {card.spot}
              </span>
              <h3 className="text-xl font-bold tracking-tight">{coupleNames}</h3>
              <p className="text-[14px] font-bold text-[#1D1D1F]">{card.headlineEn}</p>
              {qrUrl && (
                <div className="p-2 bg-white rounded-2xl border border-black/10">
                  <img src={qrUrl} alt={`QR Card ${idx + 1}`} className="w-44 h-44" />
                </div>
              )}
              <p className="text-[12px] font-semibold text-[#1D1D1F] leading-snug max-w-[260px]">{card.subEn}</p>
              <p className="text-[11px] text-neutral-600 leading-snug max-w-[260px]">
                {card.headlineNe} — {card.subNe}
              </p>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                ✓ Point Phone Camera · No App Store · No Login
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

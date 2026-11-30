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
  unlocked: boolean;
}> = ({ coupleNames, qrUrl, unlocked }) => (
  <div className="space-y-4" data-testid="printable-qr-section">
    <div className="flex items-center justify-between print:hidden">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        Print these A4 table cards so guests can scan and install the Wedding Camera at their tables.
      </p>
      <PrimaryButton type="button" disabled={!unlocked} onClick={() => window.print()}>
        <Printer className="w-4 h-4" /> Print A4 Table Cards
      </PrimaryButton>
    </div>
    {!unlocked ? (
      <StateBanner
        type="error"
        title="Payment Confirmation Required"
        subtitle="Printable A4 QR cards unlock once payment_confirmed or test_mode is enabled."
      />
    ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-white text-black p-8 rounded-3xl border border-black/15 shadow-sm">
        {[1, 2, 3, 4].map((tableNum) => (
          <div
            key={tableNum}
            className="border-2 border-[#C97A63]/40 rounded-3xl p-6 flex flex-col items-center text-center space-y-3"
          >
            <span className="text-xs font-semibold uppercase tracking-widest text-[#C97A63]">
              Every Guest Is a Photographer • प्रत्येक पाहुना फोटोग्राफर
            </span>
            <h3 className="text-2xl font-bold">{coupleNames}</h3>
            {qrUrl && <img src={qrUrl} alt="Table QR" className="w-44 h-44" />}
            <p className="text-sm font-medium">Scan to Install Our Wedding Camera &amp; Snap Photos All Night!</p>
            <p className="text-xs text-neutral-600">
              स्क्यान गरी विवाह क्यामेरा होम स्क्रिनमा राख्नुहोस् र फोटो खिच्नुहोस्!
            </p>
          </div>
        ))}
      </div>
    )}
  </div>
);

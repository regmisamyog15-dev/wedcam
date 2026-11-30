import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Check,
  EyeOff,
  Trash2,
  RotateCcw,
  Download,
  Printer,
  Sparkles,
  Users,
  HardDrive,
  ExternalLink,
  ScanFace
} from 'lucide-react';
import { GlassBar, GlassCard, PrimaryButton, StateBanner } from '../design/components';
import { downloadEventZipInBrowser } from '../lib/zipExport';
import { rescanMissingFacesForOwner } from '../lib/faceEngine';

interface OwnerPhoto {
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

interface OwnerDashboardData {
  event: {
    id: string;
    name: string;
    couple_names: string;
    event_date: string;
    gallery_state: 'collecting' | 'published';
    auto_publish: boolean;
    filter_enabled: boolean;
    face_search_enabled: boolean;
    hd_enabled: boolean;
    payment_confirmed: boolean;
    test_mode: boolean;
    expires_at: string;
  };
  guest_token: string;
  guest_url: string;
  photos: OwnerPhoto[];
  uploaders: Array<{ name: string; count: number; published: number; hidden: number }>;
  storage: {
    estimated_bytes: number;
    warning_bytes: number;
    near_limit: boolean;
  };
}

export const OwnerDashboardPage: React.FC = () => {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [data, setData] = useState<OwnerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'pending' | 'published' | 'rejected_blur' | 'hidden' | 'uploaders' | 'qr'>('pending');
  const [selectedUploader, setSelectedUploader] = useState<string>('ALL');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [qrUrl, setQrUrl] = useState<string>('');
  const [zipProgress, setZipProgress] = useState<string | null>(null);
  const [rescanProgress, setRescanProgress] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<{ oldName: string; newName: string } | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!eventId) return;
    try {
      const keyFromUrl = searchParams.get('key');
      if (keyFromUrl) {
        const authRes = await fetch(`/api/events/${eventId}/owner-auth`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key: keyFromUrl })
        });
        if (!authRes.ok) {
          throw new Error('Invalid owner key');
        }
        // Strip key from URL bar after HttpOnly cookie is set
        window.history.replaceState({}, '', `/e/${eventId}/owner`);
      }

      const res = await fetch(`/api/events/${eventId}/owner`);
      const json = (await res.json()) as OwnerDashboardData & { error?: string };
      if (!res.ok) throw new Error(json.error || 'Owner authentication required');
      setData(json);

      const fullGuestUrl = `${window.location.origin}${json.guest_url}`;
      const qr = await QRCode.toDataURL(fullGuestUrl, { width: 320, margin: 2 });
      setQrUrl(qr);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load owner dashboard');
    } finally {
      setLoading(false);
    }
  }, [eventId, searchParams]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const mutateOwner = async (payload: Record<string, unknown>) => {
    const res = await fetch(`/api/events/${eventId}/owner`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      setSelectedIds(new Set());
      await loadDashboard();
    }
  };

  const filteredPhotos = useMemo(() => {
    if (!data) return [];
    return data.photos.filter((p) => {
      if (activeTab === 'pending' && p.status !== 'pending') return false;
      if (activeTab === 'published' && p.status !== 'published') return false;
      if (activeTab === 'rejected_blur' && p.status !== 'rejected_blur') return false;
      if (activeTab === 'hidden' && p.status !== 'hidden') return false;
      if (selectedUploader !== 'ALL' && p.uploader_name !== selectedUploader) return false;
      return true;
    });
  }, [data, activeTab, selectedUploader]);

  if (loading) {
    return (
      <div className="min-h-dvh p-6 max-w-4xl mx-auto">
        <StateBanner type="loading" title="Loading Owner Dashboard..." />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-dvh p-6 max-w-md mx-auto flex flex-col justify-center">
        <StateBanner
          type="error"
          title="Owner Access Denied"
          subtitle={error || 'Please use your private owner key link.'}
        />
      </div>
    );
  }

  const { event, photos, uploaders, storage } = data;
  const storageMB = Math.round((storage.estimated_bytes / (1024 * 1024)) * 10) / 10;
  const storagePct = Math.min(100, Math.round((storage.estimated_bytes / storage.warning_bytes) * 100));

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF9F6] dark:bg-[#0A0A0A]">
      <GlassBar className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20 print:hidden">
        <div>
          <h1 className="font-bold text-lg tracking-tight" data-testid="owner-dashboard-title">
            {event.couple_names} — Owner Curation
          </h1>
          <p className="text-xs text-neutral-500">
            Status:{' '}
            <span className="font-semibold uppercase text-[#C97A63]" data-testid="gallery-state-badge">
              {event.gallery_state}
            </span>{' '}
            • {photos.length} total photos
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <PrimaryButton
            type="button"
            variant="secondary"
            onClick={() => navigate(`/e/${eventId}/gallery?t=${encodeURIComponent(data.guest_token)}`)}
            data-testid="owner-preview-gallery-btn"
          >
            <ExternalLink className="w-4 h-4" /> Guest Gallery
          </PrimaryButton>
          <PrimaryButton
            type="button"
            data-testid="publish-gallery-btn"
            onClick={() =>
              mutateOwner({
                action: 'settings',
                gallery_state: 'published',
                approve_all_pending: true
              })
            }
          >
            <Sparkles className="w-4 h-4" />
            {event.gallery_state === 'published' ? 'Published (Approve Pending)' : 'PUBLISH GALLERY'}
          </PrimaryButton>
        </div>
      </GlassBar>

      <main className="flex-1 max-w-6xl w-full mx-auto p-5 space-y-5 print:p-0">
        {/* Top Stats, Toggles & ZIP Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 print:hidden">
          <GlassCard className="space-y-2">
            <div className="flex items-center justify-between text-sm font-semibold">
              <span className="flex items-center gap-1.5">
                <HardDrive className="w-4 h-4 text-[#C97A63]" /> R2 Storage Meter
              </span>
              <span className="font-mono">{storageMB} MB / 8192 MB</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full ${storage.near_limit ? 'bg-red-600' : 'bg-[#C97A63]'}`}
                style={{ width: `${Math.max(2, storagePct)}%` }}
              />
            </div>
            {storage.near_limit && (
              <p className="text-xs text-red-600 font-medium">
                Warning: Approaching 8 GB R2 threshold. Consider disabling HD originals.
              </p>
            )}
          </GlassCard>

          <GlassCard className="space-y-2 text-sm">
            <label className="flex items-center justify-between cursor-pointer">
              <span>Auto-Publish New Uploads</span>
              <input
                type="checkbox"
                checked={event.auto_publish}
                onChange={(e) => mutateOwner({ action: 'settings', auto_publish: e.target.checked })}
                className="w-4 h-4 accent-[#C97A63]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Blur Filter (Laplacian Auto-Reject)</span>
              <input
                type="checkbox"
                checked={event.filter_enabled}
                onChange={(e) => mutateOwner({ action: 'settings', filter_enabled: e.target.checked })}
                className="w-4 h-4 accent-[#C97A63]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Face Search &amp; Family Profiles</span>
              <input
                type="checkbox"
                checked={event.face_search_enabled}
                onChange={(e) => mutateOwner({ action: 'settings', face_search_enabled: e.target.checked })}
                className="w-4 h-4 accent-[#C97A63]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Allow HD Originals (Warning: 5x R2 size)</span>
              <input
                type="checkbox"
                checked={event.hd_enabled}
                onChange={(e) => mutateOwner({ action: 'settings', hd_enabled: e.target.checked })}
                className="w-4 h-4 accent-[#C97A63]"
              />
            </label>
          </GlassCard>

          <GlassCard className="space-y-2.5 flex flex-col justify-between">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="download-zip-tier1-btn"
                onClick={async () => {
                  setZipProgress('Building Event Copy ZIP...');
                  await downloadEventZipInBrowser(
                    event.couple_names,
                    photos,
                    'tier1',
                    data.guest_token,
                    (d, t) => setZipProgress(`Zipping ${d}/${t}...`)
                  );
                  setZipProgress(null);
                }}
                className="flex-1 min-h-[44px] px-3 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-black text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> ZIP (Event Copies)
              </button>
              <button
                type="button"
                data-testid="download-zip-hd-btn"
                onClick={async () => {
                  setZipProgress('Building HD ZIP...');
                  await downloadEventZipInBrowser(
                    event.couple_names,
                    photos,
                    'hd',
                    data.guest_token,
                    (d, t) => setZipProgress(`Zipping HD ${d}/${t}...`)
                  );
                  setZipProgress(null);
                }}
                className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#C97A63] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> ZIP (HD Originals)
              </button>
            </div>
            <button
              type="button"
              data-testid="rescan-faces-btn"
              onClick={async () => {
                setRescanProgress('Scanning photos for faces...');
                const count = await rescanMissingFacesForOwner(
                  eventId,
                  photos.map((p) => p.id),
                  data.guest_token,
                  (d, t) => setRescanProgress(`Scanned ${d}/${t} photos...`)
                );
                setRescanProgress(`Face scan complete (${count} faces indexed)`);
              }}
              className="min-h-[40px] w-full rounded-xl bg-black/5 dark:bg-white/10 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ScanFace className="w-4 h-4 text-[#C97A63]" />
              {rescanProgress || zipProgress || 'Re-Scan Photos Without Face Data'}
            </button>
          </GlassCard>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 dark:border-white/10 pb-3 print:hidden">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['pending', `Pending (${photos.filter((p) => p.status === 'pending').length})`],
                ['published', `Published (${photos.filter((p) => p.status === 'published').length})`],
                ['rejected_blur', `Rejected Blur (${photos.filter((p) => p.status === 'rejected_blur').length})`],
                ['hidden', `Hidden (${photos.filter((p) => p.status === 'hidden').length})`],
                ['uploaders', `Uploaders (${uploaders.length})`],
                ['qr', 'Printable A4 QR Cards']
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                data-testid={`tab-${key}`}
                onClick={() => setActiveTab(key)}
                className={`min-h-[44px] px-4 rounded-full text-sm font-medium transition cursor-pointer ${
                  activeTab === key
                    ? 'bg-[#C97A63] text-white'
                    : 'bg-black/5 dark:bg-white/10 text-neutral-700 dark:text-neutral-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={selectedUploader}
            onChange={(e) => setSelectedUploader(e.target.value)}
            aria-label="Filter by uploader"
            className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-neutral-800 border border-black/15 text-sm"
          >
            <option value="ALL">All Uploaders</option>
            {uploaders.map((u) => (
              <option key={u.name} value={u.name}>
                {u.name} ({u.count})
              </option>
            ))}
          </select>
        </div>

        {/* Bulk Action Toolbar */}
        {['pending', 'published', 'rejected_blur', 'hidden'].includes(activeTab) && (
          <div className="space-y-4">
            {filteredPhotos.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-black/5 dark:bg-white/5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedIds.size === filteredPhotos.length) {
                        setSelectedIds(new Set());
                      } else {
                        setSelectedIds(new Set(filteredPhotos.map((p) => p.id)));
                      }
                    }}
                    className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-neutral-800 text-xs font-semibold cursor-pointer"
                    data-testid="select-all-photos-btn"
                  >
                    {selectedIds.size === filteredPhotos.length ? 'Deselect All' : 'Select All'} (
                    {selectedIds.size})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={selectedIds.size === 0}
                    onClick={() =>
                      mutateOwner({
                        action: 'curate',
                        photo_ids: Array.from(selectedIds),
                        status: 'published'
                      })
                    }
                    data-testid="bulk-approve-btn"
                    className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <Check className="w-4 h-4" /> Approve
                  </button>
                  <button
                    type="button"
                    disabled={selectedIds.size === 0}
                    onClick={() =>
                      mutateOwner({
                        action: 'curate',
                        photo_ids: Array.from(selectedIds),
                        status: 'hidden'
                      })
                    }
                    data-testid="bulk-hide-btn"
                    className="min-h-[40px] px-3.5 rounded-xl bg-amber-600 text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <EyeOff className="w-4 h-4" /> Hide
                  </button>
                  <button
                    type="button"
                    disabled={selectedIds.size === 0}
                    onClick={() =>
                      mutateOwner({
                        action: 'curate',
                        photo_ids: Array.from(selectedIds),
                        status: 'deleted'
                      })
                    }
                    data-testid="bulk-delete-btn"
                    className="min-h-[40px] px-3.5 rounded-xl bg-red-600 text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </div>
              </div>
            )}

            {filteredPhotos.length === 0 ? (
              <StateBanner type="empty" title={`No photos in ${activeTab.replace('_', ' ')}`} />
            ) : (
              <div
                className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5"
                data-testid="owner-photo-grid"
              >
                {filteredPhotos.map((p) => {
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
                        src={`/api/photos/${p.id}/file?t=${encodeURIComponent(data.guest_token)}`}
                        alt={`By ${p.uploader_name}`}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded-full bg-black/65 text-white text-[11px] font-medium truncate">
                          {p.uploader_name}
                        </span>
                        {p.hd_status === 'done' && (
                          <span className="px-1.5 py-0.5 rounded-md bg-[#C97A63] text-white text-[10px] font-bold">
                            HD
                          </span>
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
                              mutateOwner({
                                action: 'curate',
                                photo_ids: [p.id],
                                status: 'published'
                              });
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
            )}
          </div>
        )}

        {/* Uploader Management Tab */}
        {activeTab === 'uploaders' && (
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
                      onClick={() => mutateOwner({ action: 'hide_uploader', uploader_name: u.name })}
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
                    await mutateOwner({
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
        )}

        {/* Printable A4 Table QR Cards Tab */}
        {activeTab === 'qr' && (
          <div className="space-y-4" data-testid="printable-qr-section">
            <div className="flex items-center justify-between print:hidden">
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                Print these A4 table cards so guests can scan and install the Wedding Camera at their tables.
              </p>
              <PrimaryButton
                type="button"
                disabled={!event.payment_confirmed && !event.test_mode}
                onClick={() => window.print()}
              >
                <Printer className="w-4 h-4" /> Print A4 Table Cards
              </PrimaryButton>
            </div>

            {!event.payment_confirmed && !event.test_mode ? (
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
                    <h3 className="text-2xl font-bold">{event.couple_names}</h3>
                    {qrUrl && <img src={qrUrl} alt="Table QR" className="w-44 h-44" />}
                    <p className="text-sm font-medium">
                      Scan to Install Our Wedding Camera &amp; Snap Photos All Night!
                    </p>
                    <p className="text-xs text-neutral-600">
                      स्क्यान गरी विवाह क्यामेरा होम स्क्रिनमा राख्नुहोस् र फोटो खिच्नुहोस्!
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

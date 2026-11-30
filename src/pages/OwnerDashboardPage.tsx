import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import { Check, EyeOff, Trash2, Download, HardDrive, ExternalLink, ScanFace } from 'lucide-react';
import { GlassBar, GlassCard, PrimaryButton, StateBanner, AppleBackButton } from '../design/components';
import { downloadEventZipInBrowser } from '../lib/zipExport';
import { rescanMissingFacesForOwner } from '../lib/faceEngine';
import { OwnerPhoto, OwnerPhotoGrid, OwnerUploadersTab, OwnerQrPrintTab } from '../components/OwnerSections';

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
  storage: { estimated_bytes: number; warning_bytes: number; near_limit: boolean };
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
  const [statusNote, setStatusNote] = useState<string | null>(null);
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
        if (!authRes.ok) throw new Error('Invalid owner key');
        window.history.replaceState({}, '', `/e/${eventId}/owner`);
      }
      const res = await fetch(`/api/events/${eventId}/owner`);
      const json = (await res.json()) as OwnerDashboardData & { error?: string };
      if (!res.ok) throw new Error(json.error || 'Owner authentication required');
      setData(json);
      const qr = await QRCode.toDataURL(`${window.location.origin}${json.guest_url}`, { width: 320, margin: 2 });
      setQrUrl(qr);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load owner dashboard');
    } finally {
      setLoading(false);
    }
  }, [eventId, searchParams]);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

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
      if (['pending', 'published', 'rejected_blur', 'hidden'].includes(activeTab) && p.status !== activeTab) return false;
      if (selectedUploader !== 'ALL' && p.uploader_name !== selectedUploader) return false;
      return true;
    });
  }, [data, activeTab, selectedUploader]);

  if (loading) return <div className="min-h-dvh p-6 max-w-4xl mx-auto"><StateBanner type="loading" title="Loading Owner Dashboard..." /></div>;
  if (error || !data) return <div className="min-h-dvh p-6 max-w-md mx-auto flex flex-col justify-center"><StateBanner type="error" title="Owner Access Denied" subtitle={error || 'Use private owner link'} /></div>;

  const { event, photos, uploaders, storage } = data;
  const storageMB = Math.round((storage.estimated_bytes / 1048576) * 10) / 10;
  const storagePct = Math.min(100, Math.round((storage.estimated_bytes / storage.warning_bytes) * 100));

  return (
    <div className="min-h-dvh flex flex-col bg-[#F2F2F7] dark:bg-[#000000] text-[#1C1C1E] dark:text-white">
      <GlassBar className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20 print:hidden">
        <div className="flex items-center gap-3">
          <AppleBackButton to="/" label="Home" />
          <div className="h-4 w-px bg-black/10 dark:bg-white/15" />
          <div>
            <h1 className="font-semibold text-[16px] tracking-[-0.01em]" data-testid="owner-dashboard-title">{event.couple_names}</h1>
            <p className="text-[12px] text-neutral-500">Status: <span className="font-medium uppercase text-[#1C1C1E] dark:text-white" data-testid="gallery-state-badge">{event.gallery_state}</span> • {photos.length} photos</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <PrimaryButton type="button" variant="secondary" onClick={() => navigate(`/e/${eventId}/live?t=${encodeURIComponent(data.guest_token)}`)} data-testid="owner-live-wall-btn">
            Live Wall
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" onClick={() => navigate(`/e/${eventId}/gallery?t=${encodeURIComponent(data.guest_token)}`)} data-testid="owner-preview-gallery-btn">
            <ExternalLink className="w-4 h-4" /> Guest Gallery
          </PrimaryButton>
          <PrimaryButton type="button" data-testid="publish-gallery-btn" onClick={() => mutateOwner({ action: 'settings', gallery_state: 'published', approve_all_pending: true })}>
            {event.gallery_state === 'published' ? 'Published (Approve Pending)' : 'Publish Gallery'}
          </PrimaryButton>
        </div>
      </GlassBar>

      <main className="flex-1 max-w-6xl w-full mx-auto p-5 space-y-5 print:p-0">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 print:hidden">
          <GlassCard className="space-y-2">
            <div className="flex items-center justify-between text-sm font-semibold">
              <span className="flex items-center gap-1.5"><HardDrive className="w-4 h-4 text-[#C97A63]" /> R2 Storage Meter</span>
              <span className="font-mono">{storageMB} MB / 8192 MB</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div className={`h-full rounded-full ${storage.near_limit ? 'bg-red-600' : 'bg-[#C97A63]'}`} style={{ width: `${Math.max(2, storagePct)}%` }} />
            </div>
          </GlassCard>

          <GlassCard className="space-y-2 text-sm">
            {[
              ['Auto-Publish New Uploads', 'auto_publish', event.auto_publish],
              ['Blur Filter (Laplacian Auto-Reject)', 'filter_enabled', event.filter_enabled],
              ['Face Search & Family Profiles', 'face_search_enabled', event.face_search_enabled],
              ['Allow HD Originals (Warning: 5x R2 size)', 'hd_enabled', event.hd_enabled]
            ].map(([label, field, checked]) => (
              <label key={String(field)} className="flex items-center justify-between cursor-pointer">
                <span>{label}</span>
                <input type="checkbox" checked={Boolean(checked)} onChange={(e) => mutateOwner({ action: 'settings', [String(field)]: e.target.checked })} className="w-4 h-4 accent-[#C97A63]" />
              </label>
            ))}
          </GlassCard>

          <GlassCard className="space-y-2.5 flex flex-col justify-between">
            <div className="flex flex-wrap gap-2">
              <button type="button" data-testid="download-zip-tier1-btn" onClick={async () => { setStatusNote('Zipping Event Copies...'); await downloadEventZipInBrowser(event.couple_names, photos, 'tier1', data.guest_token); setStatusNote(null); }} className="flex-1 min-h-[44px] px-3 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-black text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"><Download className="w-3.5 h-3.5" /> ZIP (Event Copies)</button>
              <button type="button" data-testid="download-zip-hd-btn" onClick={async () => { setStatusNote('Zipping HD...'); await downloadEventZipInBrowser(event.couple_names, photos, 'hd', data.guest_token); setStatusNote(null); }} className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#C97A63] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"><Download className="w-3.5 h-3.5" /> ZIP (HD Originals)</button>
            </div>
            <button type="button" data-testid="rescan-faces-btn" onClick={async () => { setStatusNote('Scanning faces...'); const c = await rescanMissingFacesForOwner(eventId, photos.map((p) => p.id), data.guest_token); setStatusNote(`Indexed ${c} faces`); }} className="min-h-[40px] w-full rounded-xl bg-black/5 dark:bg-white/10 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer">
              <ScanFace className="w-4 h-4 text-[#C97A63]" /> {statusNote || 'Re-Scan Photos Without Face Data'}
            </button>
          </GlassCard>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pb-1 print:hidden">
          <div className="inline-flex flex-wrap p-1 rounded-2xl bg-black/[0.06] dark:bg-white/[0.08] gap-1">
            {([
              ['pending', `Pending (${photos.filter((p) => p.status === 'pending').length})`],
              ['published', `Published (${photos.filter((p) => p.status === 'published').length})`],
              ['rejected_blur', `Rejected Blur (${photos.filter((p) => p.status === 'rejected_blur').length})`],
              ['hidden', `Hidden (${photos.filter((p) => p.status === 'hidden').length})`],
              ['uploaders', `Uploaders (${uploaders.length})`],
              ['qr', 'Printable A4 QR Cards']
            ] as const).map(([k, l]) => (
              <button
                key={k}
                type="button"
                data-testid={`tab-${k}`}
                onClick={() => setActiveTab(k)}
                className={`min-h-[36px] px-3.5 rounded-xl text-[13px] font-semibold transition cursor-pointer ${
                  activeTab === k
                    ? 'bg-white dark:bg-[#2C2C2E] text-[#1C1C1E] dark:text-white shadow-xs'
                    : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <select value={selectedUploader} onChange={(e) => setSelectedUploader(e.target.value)} aria-label="Filter by uploader" className="min-h-[38px] px-3.5 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/10 text-[13px] font-medium">
            <option value="ALL">All Uploaders</option>
            {uploaders.map((u) => <option key={u.name} value={u.name}>{u.name} ({u.count})</option>)}
          </select>
        </div>

        {['pending', 'published', 'rejected_blur', 'hidden'].includes(activeTab) && (
          <div className="space-y-4">
            {filteredPhotos.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-black/5 dark:bg-white/5">
                <button type="button" onClick={() => setSelectedIds(selectedIds.size === filteredPhotos.length ? new Set() : new Set(filteredPhotos.map((p) => p.id)))} className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-neutral-800 text-xs font-semibold cursor-pointer" data-testid="select-all-photos-btn">{selectedIds.size === filteredPhotos.length ? 'Deselect All' : 'Select All'} ({selectedIds.size})</button>
                <div className="flex items-center gap-2">
                  <button type="button" disabled={selectedIds.size === 0} onClick={() => mutateOwner({ action: 'curate', photo_ids: Array.from(selectedIds), status: 'published' })} data-testid="bulk-approve-btn" className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"><Check className="w-4 h-4" /> Approve</button>
                  <button type="button" disabled={selectedIds.size === 0} onClick={() => mutateOwner({ action: 'curate', photo_ids: Array.from(selectedIds), status: 'hidden' })} data-testid="bulk-hide-btn" className="min-h-[40px] px-3.5 rounded-xl bg-amber-600 text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"><EyeOff className="w-4 h-4" /> Hide</button>
                  <button type="button" disabled={selectedIds.size === 0} onClick={() => mutateOwner({ action: 'curate', photo_ids: Array.from(selectedIds), status: 'deleted' })} data-testid="bulk-delete-btn" className="min-h-[40px] px-3.5 rounded-xl bg-red-600 text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"><Trash2 className="w-4 h-4" /> Delete</button>
                </div>
              </div>
            )}
            {filteredPhotos.length === 0 ? <StateBanner type="empty" title={`No photos in ${activeTab.replace('_', ' ')}`} /> : <OwnerPhotoGrid photos={filteredPhotos} selectedIds={selectedIds} setSelectedIds={setSelectedIds} guestToken={data.guest_token} onRestoreBlur={(id) => mutateOwner({ action: 'curate', photo_ids: [id], status: 'published' })} />}
          </div>
        )}

        {activeTab === 'uploaders' && <OwnerUploadersTab uploaders={uploaders} renameTarget={renameTarget} setRenameTarget={setRenameTarget} onMutate={mutateOwner} />}
        {activeTab === 'qr' && <OwnerQrPrintTab coupleNames={event.couple_names} qrUrl={qrUrl} unlocked={event.payment_confirmed || event.test_mode} />}
      </main>
    </div>
  );
};

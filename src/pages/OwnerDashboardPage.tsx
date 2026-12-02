import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import { Check, EyeOff, Trash2, Download, HardDrive, ExternalLink, ScanFace, Tv, SlidersHorizontal, Image as ImageIcon } from 'lucide-react';
import { GlassBar, GlassCard, PrimaryButton, StateBanner, AppleBackButton, AppleSwitch } from '../design/components';
import { downloadEventZipInBrowser } from '../lib/zipExport';
import { rescanMissingFacesForOwner } from '../lib/faceEngine';
import { OwnerPhoto, OwnerPhotoGrid, OwnerUploadersTab, OwnerQrPrintTab } from '../components/OwnerSections';
import { ThumbnailStudioCard } from '../components/ThumbnailStudioCard';

interface OwnerDashboardData {
  event: {
    id: string;
    slug?: string | null;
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
  const [activeTab, setActiveTab] = useState<'pending' | 'published' | 'rejected_blur' | 'hidden' | 'uploaders' | 'qr' | 'covers'>('pending');
  const [selectedUploader, setSelectedUploader] = useState<string>('ALL');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [qrUrl, setQrUrl] = useState<string>('');
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<{ oldName: string; newName: string } | null>(null);
  const [showSettings, setShowSettings] = useState(false);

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
        window.history.replaceState({}, '', `/w/${eventId}/manage`);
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

  if (loading) return <div className="min-h-dvh p-6 max-w-4xl mx-auto"><StateBanner type="loading" title="Loading Owner Curation..." /></div>;
  if (error || !data) return <div className="min-h-dvh p-6 max-w-md mx-auto flex flex-col justify-center"><StateBanner type="error" title="Owner Access Denied" subtitle={error || 'Use private owner link'} /></div>;

  const { event, photos, uploaders, storage } = data;
  const storageMB = Math.round((storage.estimated_bytes / 1048576) * 10) / 10;
  const storagePct = Math.min(100, Math.round((storage.estimated_bytes / storage.warning_bytes) * 100));

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7]">
      <GlassBar className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20 print:hidden">
        <div className="flex items-center gap-3">
          <AppleBackButton to="/" label="Home" />
          <div className="h-4 w-px bg-black/10 dark:bg-white/15" />
          <div className="flex items-center gap-2.5">
            <h1 className="font-semibold text-[16px] tracking-[-0.015em]" data-testid="owner-dashboard-title">{event.couple_names}</h1>
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase ${event.gallery_state === 'published' ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]' : 'bg-black/[0.06] dark:bg-white/[0.12] text-[#86868B]'}`} data-testid="gallery-state-badge">
              {event.gallery_state}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PrimaryButton type="button" variant="secondary" onClick={() => navigate(`/w/${eventId}/live?t=${encodeURIComponent(data.guest_token)}`)} data-testid="owner-live-wall-btn">
            <Tv className="w-4 h-4" /> Live Wall
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" onClick={() => navigate(`/w/${eventId}/album?t=${encodeURIComponent(data.guest_token)}`)} data-testid="owner-preview-gallery-btn">
            <ExternalLink className="w-4 h-4" /> Guest Album
          </PrimaryButton>
          <PrimaryButton type="button" variant="accent" data-testid="publish-gallery-btn" onClick={() => mutateOwner({ action: 'settings', gallery_state: 'published', approve_all_pending: true })}>
            {event.gallery_state === 'published' ? 'Approve Pending' : 'Publish Album'}
          </PrimaryButton>
        </div>
      </GlassBar>

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-5 space-y-4 print:p-0">
        {/* Compact Single-Row Summary Bar (keeps the photo grid immediately visible above the fold!) */}
        <GlassCard className="p-4 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex flex-wrap items-center gap-5">
            <div>
              <p className="text-[20px] font-bold leading-none">{photos.length}</p>
              <p className="text-[11px] text-[#86868B] mt-1">Photos</p>
            </div>
            <div className="h-7 w-px bg-black/[0.08] dark:bg-white/[0.1]" />
            <div>
              <p className="text-[20px] font-bold leading-none">{uploaders.length}</p>
              <p className="text-[11px] text-[#86868B] mt-1">Guests</p>
            </div>
            <div className="h-7 w-px bg-black/[0.08] dark:bg-white/[0.1]" />
            <div className="min-w-[140px] space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#86868B]">
                <span className="flex items-center gap-1"><HardDrive className="w-3.5 h-3.5 text-[#0071E3]" /> Studio Vault</span>
                <span className="font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">{storageMB} MB</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-black/[0.07] dark:bg-white/[0.1] overflow-hidden">
                <div className={`h-full rounded-full ${storage.near_limit ? 'bg-[#FF3B30]' : 'bg-[#0071E3]'}`} style={{ width: `${Math.max(2, storagePct)}%` }} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="download-zip-hd-btn"
              onClick={async () => {
                setStatusNote('Zipping HD...');
                await downloadEventZipInBrowser(event.couple_names, photos, 'hd', data.guest_token);
                setStatusNote(null);
              }}
              className="min-h-[36px] px-3.5 rounded-full bg-[#0071E3] text-white text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> {statusNote || 'Download ZIP'}
            </button>
            <button
              type="button"
              onClick={() => setShowSettings((s) => !s)}
              data-testid="toggle-owner-settings-btn"
              className={`min-h-[36px] px-3.5 rounded-full text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                showSettings ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-black' : 'bg-black/[0.06] dark:bg-white/[0.1]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Settings
            </button>
          </div>
        </GlassCard>

        {showSettings && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:hidden">
            <GlassCard className="divide-y divide-black/[0.06] dark:divide-white/[0.08] py-2 px-5">
              <AppleSwitch label="Auto-Publish Uploads" checked={event.auto_publish} onChange={(v) => mutateOwner({ action: 'settings', auto_publish: v })} />
              <AppleSwitch label="Blur Filter (Laplacian)" checked={event.filter_enabled} onChange={(v) => mutateOwner({ action: 'settings', filter_enabled: v })} />
              <AppleSwitch label="Face Search & Profiles" checked={event.face_search_enabled} onChange={(v) => mutateOwner({ action: 'settings', face_search_enabled: v })} />
              <AppleSwitch label="Keep HD Originals" checked={event.hd_enabled} onChange={(v) => mutateOwner({ action: 'settings', hd_enabled: v })} />
            </GlassCard>

            <GlassCard className="p-5 flex flex-col justify-between space-y-3">
              <div>
                <p className="text-[13px] font-semibold">Archive &amp; AI Face Index</p>
                <p className="text-[12px] text-[#86868B] mt-0.5">Download lighter web copies or re-scan uploaded photos for guest face search.</p>
              </div>
              <div className="space-y-2">
                <button type="button" data-testid="download-zip-tier1-btn" onClick={async () => { setStatusNote('Zipping Event Copies...'); await downloadEventZipInBrowser(event.couple_names, photos, 'tier1', data.guest_token); setStatusNote(null); }} className="w-full min-h-[40px] px-3 rounded-xl bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"><Download className="w-3.5 h-3.5" /> Download Web-Sized ZIP</button>
                <button type="button" data-testid="rescan-faces-btn" onClick={async () => { setStatusNote('Scanning faces...'); const c = await rescanMissingFacesForOwner(eventId, photos.map((p) => p.id), data.guest_token); setStatusNote(`Indexed ${c} faces`); }} className="w-full min-h-[40px] px-3 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer">
                  <ScanFace className="w-4 h-4 text-[#0071E3]" /> Re-Index Faces Across Album
                </button>
              </div>
            </GlassCard>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pb-1 print:hidden">
          <div className="inline-flex flex-wrap p-1 rounded-2xl bg-black/[0.06] dark:bg-white/[0.09] gap-1">
            {([
              ['pending', `Pending (${photos.filter((p) => p.status === 'pending').length})`],
              ['published', `Published (${photos.filter((p) => p.status === 'published').length})`],
              ['rejected_blur', `Rejected Blur (${photos.filter((p) => p.status === 'rejected_blur').length})`],
              ['hidden', `Hidden (${photos.filter((p) => p.status === 'hidden').length})`],
              ['uploaders', `Uploaders (${uploaders.length})`],
              ['qr', 'Printable A4 QR Cards'],
              ['covers', 'Cover Thumbnails']
            ] as const).map(([k, l]) => (
              <button key={k} type="button" data-testid={`tab-${k}`} onClick={() => setActiveTab(k)} className={`min-h-[34px] px-3.5 rounded-xl text-[13px] font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${activeTab === k ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-xs' : 'text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white'}`}>
                {k === 'covers' && <ImageIcon className="w-3.5 h-3.5" />}
                <span>{l}</span>
              </button>
            ))}
          </div>
          <select value={selectedUploader} onChange={(e) => setSelectedUploader(e.target.value)} aria-label="Filter by uploader" className="min-h-[38px] px-3.5 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] text-[13px] font-medium">
            <option value="ALL">All Guests</option>
            {uploaders.map((u) => <option key={u.name} value={u.name}>{u.name} ({u.count})</option>)}
          </select>
        </div>

        {['pending', 'published', 'rejected_blur', 'hidden'].includes(activeTab) && (
          <div className="space-y-4">
            {filteredPhotos.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08]">
                <button type="button" onClick={() => setSelectedIds(selectedIds.size === filteredPhotos.length ? new Set() : new Set(filteredPhotos.map((p) => p.id)))} className="min-h-[36px] px-3.5 rounded-xl bg-black/[0.05] dark:bg-white/[0.1] text-xs font-semibold cursor-pointer" data-testid="select-all-photos-btn">{selectedIds.size === filteredPhotos.length ? 'Deselect All' : 'Select All'} ({selectedIds.size})</button>
                <div className="flex items-center gap-2">
                  <button type="button" disabled={selectedIds.size === 0} onClick={() => mutateOwner({ action: 'curate', photo_ids: Array.from(selectedIds), status: 'published' })} data-testid="bulk-approve-btn" className="min-h-[36px] px-3.5 rounded-xl bg-[#34C759] text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"><Check className="w-3.5 h-3.5" /> Approve</button>
                  <button type="button" disabled={selectedIds.size === 0} onClick={() => mutateOwner({ action: 'curate', photo_ids: Array.from(selectedIds), status: 'hidden' })} data-testid="bulk-hide-btn" className="min-h-[36px] px-3.5 rounded-xl bg-[#FF9500] text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"><EyeOff className="w-3.5 h-3.5" /> Hide</button>
                  <button type="button" disabled={selectedIds.size === 0} onClick={() => mutateOwner({ action: 'curate', photo_ids: Array.from(selectedIds), status: 'deleted' })} data-testid="bulk-delete-btn" className="min-h-[36px] px-3.5 rounded-xl bg-[#FF3B30] text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
                </div>
              </div>
            )}
            {filteredPhotos.length === 0 ? <StateBanner type="empty" title={`No photos in ${activeTab.replace('_', ' ')}`} /> : <OwnerPhotoGrid photos={filteredPhotos} selectedIds={selectedIds} setSelectedIds={setSelectedIds} guestToken={data.guest_token} onRestoreBlur={(id) => mutateOwner({ action: 'curate', photo_ids: [id], status: 'published' })} />}
          </div>
        )}

        {activeTab === 'uploaders' && <OwnerUploadersTab uploaders={uploaders} renameTarget={renameTarget} setRenameTarget={setRenameTarget} onMutate={mutateOwner} />}
        {activeTab === 'qr' && (
          <OwnerQrPrintTab
            coupleNames={event.couple_names}
            qrUrl={qrUrl}
            guestShareUrl={`${window.location.origin}${data.guest_url}`}
            unlocked={event.payment_confirmed || event.test_mode}
          />
        )}
        {activeTab === 'covers' && <ThumbnailStudioCard ceremonyScope={event.id} showDirectoryGroup />}
      </main>
    </div>
  );
};

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Heart,
  Eye,
  EyeOff,
  Trash2,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  Tv,
  LogOut,
  Copy,
  Check,
  QrCode,
  Globe,
  Lock,
  Download,
  X,
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  FolderOpen,
  MessageCircle,
  Pencil,
  CheckSquare,
  Share2,
  ArrowRightLeft,
  Tag,
  Plus,
  Film
} from 'lucide-react';
import { GlassBar, PrimaryButton, AppleBackButton, LanguageToggle } from '../design/components';
import {
  AdminExecutiveTelemetry,
  AdminEventTelemetryItem,
  StudioTelemetryData,
  TelemetryGuestItem,
  TelemetryBlessingItem,
  TelemetryAlbumItem
} from '../components/AdminExecutiveTelemetry';
import { ThumbnailStudioCard } from '../components/ThumbnailStudioCard';
import { PrivateVaultCard, PRIVATE_VAULT_MOMENT } from '../components/PrivateVaultCard';
import { downloadEventZipInBrowser } from '../lib/zipExport';
import { useI18n } from '../lib/i18n';

interface AdminPhotoItem {
  id: string;
  event_id: string;
  uploader_name: string;
  moment?: string;
  status: 'pending' | 'published' | 'hidden' | 'rejected_blur' | 'deleted';
  hd_status?: 'none' | 'pending' | 'done';
  hearts?: number;
  created_at: string;
  captured_at: string;
  couple_names?: string;
  media_type?: 'image' | 'video';
  content_type?: string;
}

type StudioEventItem = AdminEventTelemetryItem & {
  custom_tags?: string[];
  custom_album_title?: string;
  event_type?: 'wedding' | 'party';
};

const SUGGESTED_EVENT_TAGS = ['Wedding', 'Mehendi', 'Reception', 'Party', 'Cake', 'Dance'];

function mediaDownloadExt(item: Pick<AdminPhotoItem, 'media_type' | 'content_type'>): string {
  if (item.media_type === 'video') {
    if (item.content_type === 'video/webm') return 'webm';
    if (item.content_type === 'video/quicktime') return 'mov';
    return 'mp4';
  }
  return 'jpg';
}

type StudioTab = 'photos' | 'albums' | 'guests' | 'blessings' | 'share';
type PhotoFilterTab = 'all' | 'published' | 'pending' | 'hidden';

const DEFAULT_ALBUMS = ['Reception', 'Party', 'Mehendi', 'Swayamvar'];

function extractTokenFromUrl(urlStr?: string): string {
  if (!urlStr) return '';
  try {
    const u = new URL(urlStr, 'https://wedcam.local');
    return u.searchParams.get('t') || '';
  } catch {
    return '';
  }
}

function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}

export const AdminPage: React.FC = () => {
  const navigate = useNavigate();
  const { lang } = useI18n();
  const isNe = lang === 'ne';

  const [adminKey, setAdminKey] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [events, setEvents] = useState<StudioEventItem[]>([]);
  const [telemetry, setTelemetry] = useState<StudioTelemetryData>({});
  const [photos, setPhotos] = useState<AdminPhotoItem[]>([]);

  // Owner-verified Custom Album Title, Event Tags (max 3), and Event Type
  const [draftCustomAlbumTitle, setDraftCustomAlbumTitle] = useState('Untitled');
  const [draftCustomTags, setDraftCustomTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');
  const [draftEventType, setDraftEventType] = useState<'wedding' | 'party'>('wedding');

  const [activeTab, setActiveTab] = useState<StudioTab>('photos');
  const [photoFilter, setPhotoFilter] = useState<PhotoFilterTab>('all');
  const [albumFilter, setAlbumFilter] = useState<string>('ALL');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<Set<string>>(new Set());
  const [moveTargetAlbum, setMoveTargetAlbum] = useState<string>('Reception');
  const [showMoveMenu, setShowMoveMenu] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  // Album creation state
  const [showCreateAlbum, setShowCreateAlbum] = useState(false);
  const [newAlbumName, setNewAlbumName] = useState('');
  const [newAlbumPhotoIds, setNewAlbumPhotoIds] = useState<Set<string>>(new Set());
  const [customAlbumNames, setCustomAlbumNames] = useState<string[]>([]);

  // Wedding title inline edit
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDate, setDraftDate] = useState('');

  // Guest moderation state
  const [renamingGuest, setRenamingGuest] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteGuest, setConfirmDeleteGuest] = useState<string | null>(null);

  // Blessing moderation state
  const [confirmDeleteBlessing, setConfirmDeleteBlessing] = useState<string | null>(null);

  // Action busy & feedback states
  const [publishingAll, setPublishingAll] = useState(false);
  const [zipStatus, setZipStatus] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  const authHeaders = useCallback(
    (json = false): Record<string, string> => {
      const h: Record<string, string> = {};
      if (json) h['Content-Type'] = 'application/json';
      if (adminKey) h['X-Admin-Key'] = adminKey;
      return h;
    },
    [adminKey]
  );

  const fetchDashboard = useCallback(async (keyToUse = '') => {
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = {};
      if (keyToUse) headers['X-Admin-Key'] = keyToUse;
      const res = await fetch('/api/admin/events', { headers });
      const data = (await res.json()) as {
        events?: StudioEventItem[];
        telemetry?: StudioTelemetryData;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Invalid couple passcode');

      const photosRes = await fetch('/api/admin/photos', { headers });
      const photosData = photosRes.ok
        ? ((await photosRes.json()) as { photos?: AdminPhotoItem[] })
        : { photos: [] };

      setEvents(data.events || []);
      setTelemetry(data.telemetry || {});
      setPhotos(photosData.photos || []);
      setUnlocked(true);
    } catch (err) {
      if (keyToUse) setError(err instanceof Error ? err.message : 'Invalid couple passcode');
      setUnlocked(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard('');
  }, [fetchDashboard]);

  // Single-couple primary active wedding
  const activeEvent = useMemo(() => {
    if (events.length === 0) return null;
    return events.find((e) => e.photo_count > 0) || events[0];
  }, [events]);

  useEffect(() => {
    if (!activeEvent) return;
    setDraftCustomAlbumTitle(activeEvent.custom_album_title?.trim() || 'Untitled');
    setDraftCustomTags(Array.isArray(activeEvent.custom_tags) ? activeEvent.custom_tags.slice(0, 3) : []);
    setDraftEventType(activeEvent.event_type === 'party' ? 'party' : 'wedding');
  }, [activeEvent]);

  const handleAddCustomTag = (rawTag: string) => {
    const clean = rawTag.trim().slice(0, 24);
    if (!clean) return;
    setDraftCustomTags((prev) => {
      if (prev.length >= 3) return prev;
      if (prev.some((t) => t.toLowerCase() === clean.toLowerCase())) return prev;
      return [...prev, clean];
    });
    setNewTagInput('');
  };

  const handleRemoveCustomTag = (tagToRemove: string) => {
    setDraftCustomTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleSaveAlbumSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent) return;
    setBusyKey('save-album-settings');
    try {
      const cleanTitle = draftCustomAlbumTitle.trim().slice(0, 40) || 'Untitled';
      await postAdminAction(
        {
          action: 'update_wedding',
          event_id: activeEvent.id,
          custom_album_title: cleanTitle,
          custom_tags: draftCustomTags.slice(0, 3),
          event_type: draftEventType
        },
        isNe ? 'एल्बम सेटिङ र ट्यागहरू सेभ भयो' : 'Album title, event mode & tags saved'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const weddingTitle = activeEvent?.couple_names?.trim() || 'WEDCAM BETA';
  const routeKey = activeEvent?.slug || activeEvent?.id || '';
  const activeGuestToken = extractTokenFromUrl(activeEvent?.gallery_url || activeEvent?.guest_url);

  // Post helper for /api/admin/photos actions
  const postAdminAction = async (payload: Record<string, unknown>, successMsg?: string) => {
    const res = await fetch('/api/admin/photos', {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      await fetchDashboard(adminKey);
      if (successMsg) showToast(successMsg);
      return true;
    }
    return false;
  };

  const handleToggleGalleryLive = async () => {
    if (!activeEvent) return;
    setBusyKey('toggle-live');
    try {
      const nextState = activeEvent.gallery_state === 'published' ? 'collecting' : 'published';
      await fetch('/api/admin/events', {
        method: 'PATCH',
        headers: authHeaders(true),
        body: JSON.stringify({
          event_id: activeEvent.id,
          gallery_state: nextState,
          auto_publish: nextState === 'published'
        })
      });
      await fetchDashboard(adminKey);
      showToast(
        nextState === 'published'
          ? isNe
            ? 'एल्बम सबै पाहुनाको लागि लाइभ भयो'
            : 'Public Album is now live for all guests'
          : isNe
            ? 'सङ्कलन मोडमा राखियो'
            : 'Album set to Collecting mode'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handlePublishAll = async () => {
    setPublishingAll(true);
    try {
      await postAdminAction(
        { action: 'publish_all', event_id: activeEvent?.id },
        isNe ? 'सबै फोटोहरू लाइभ भए!' : 'All photos are now published live for guests!'
      );
    } finally {
      setPublishingAll(false);
    }
  };

  const handleDownloadZip = async () => {
    if (photos.length === 0) return;
    setZipStatus(isNe ? 'जिप बन्दैछ...' : 'Preparing ZIP...');
    try {
      await downloadEventZipInBrowser(
        weddingTitle,
        photos.map((p) => ({
          id: p.id,
          uploader_name: p.uploader_name,
          captured_at: p.captured_at,
          hd_status: p.hd_status || 'none'
        })),
        'hd',
        activeGuestToken,
        (done, total) => setZipStatus(`${done}/${total}`)
      );
      showToast(isNe ? 'एल्बम ZIP डाउनलोड भयो' : 'Album ZIP downloaded');
    } finally {
      setZipStatus(null);
    }
  };

  const handleSaveWeddingMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent || !draftTitle.trim()) return;
    setBusyKey('save-meta');
    try {
      const ok = await postAdminAction(
        {
          action: 'update_wedding',
          event_id: activeEvent.id,
          couple_names: draftTitle.trim(),
          event_date: draftDate || activeEvent.event_date
        },
        isNe ? 'विवाह विवरण अपडेट भयो' : 'Wedding details updated'
      );
      if (ok) setEditingTitle(false);
    } finally {
      setBusyKey(null);
    }
  };

  const handleBulkCurate = async (status: 'published' | 'hidden' | 'deleted', ids?: string[]) => {
    const targetIds = ids || Array.from(selectedPhotoIds);
    if (targetIds.length === 0) return;
    setBusyKey(`curate-${status}`);
    try {
      const ok = await postAdminAction(
        { action: 'curate', photo_ids: targetIds, status },
        status === 'published'
          ? isNe
            ? `${targetIds.length} फोटो लाइभ गरियो`
            : `Published ${targetIds.length} photo${targetIds.length === 1 ? '' : 's'}`
          : status === 'hidden'
            ? isNe
              ? `${targetIds.length} फोटो लुकाइयो`
              : `Hidden ${targetIds.length} photo${targetIds.length === 1 ? '' : 's'}`
            : isNe
              ? `${targetIds.length} फोटो हटाइयो`
              : `Deleted ${targetIds.length} photo${targetIds.length === 1 ? '' : 's'}`
      );
      if (ok) {
        setSelectedPhotoIds(new Set());
        if (status === 'deleted') setPreviewIndex(null);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleAssignAlbum = async (albumName: string, ids?: string[]) => {
    const clean = albumName.trim();
    const targetIds = ids || Array.from(selectedPhotoIds);
    if (!clean) return;
    if (!customAlbumNames.includes(clean)) {
      setCustomAlbumNames((prev) => [...prev, clean]);
    }
    if (targetIds.length === 0) {
      setShowCreateAlbum(false);
      setNewAlbumName('');
      showToast(isNe ? `"${clean}" एल्बम तयार भयो` : `Album "${clean}" created`);
      return;
    }
    setBusyKey('assign-album');
    try {
      const ok = await postAdminAction(
        { action: 'assign_album', photo_ids: targetIds, album_name: clean },
        isNe
          ? `${targetIds.length} फोटो "${clean}" मा सारियो`
          : `Moved ${targetIds.length} photo${targetIds.length === 1 ? '' : 's'} to "${clean}"`
      );
      if (ok) {
        setSelectedPhotoIds(new Set());
        setNewAlbumPhotoIds(new Set());
        setShowMoveMenu(false);
        setShowCreateAlbum(false);
        setNewAlbumName('');
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handlePublishAlbum = async (albumName: string) => {
    setBusyKey(`pub-album-${albumName}`);
    try {
      await postAdminAction(
        { action: 'publish_album', album_name: albumName, event_id: activeEvent?.id },
        isNe ? `"${albumName}" एल्बम लाइभ भयो` : `Published "${albumName}" album`
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleRenameGuest = async (oldName: string) => {
    const clean = renameDraft.trim();
    if (!clean || clean === oldName) {
      setRenamingGuest(null);
      return;
    }
    setBusyKey(`rename-${oldName}`);
    try {
      const ok = await postAdminAction(
        { action: 'rename_uploader', old_name: oldName, new_name: clean, event_id: activeEvent?.id },
        isNe ? `"${oldName}" लाई "${clean}" बनाइयो` : `Renamed "${oldName}" to "${clean}"`
      );
      if (ok) setRenamingGuest(null);
    } finally {
      setBusyKey(null);
    }
  };

  const handleHideGuestUploads = async (uploaderName: string) => {
    setBusyKey(`hide-guest-${uploaderName}`);
    try {
      await postAdminAction(
        { action: 'hide_uploader', uploader_name: uploaderName, event_id: activeEvent?.id },
        isNe ? `${uploaderName} का फोटोहरू लुकाइयो` : `Hid all uploads by ${uploaderName}`
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteGuestUploads = async (uploaderName: string) => {
    setBusyKey(`del-guest-${uploaderName}`);
    try {
      const ok = await postAdminAction(
        { action: 'delete_uploader', uploader_name: uploaderName, event_id: activeEvent?.id },
        isNe ? `${uploaderName} का सबै फोटो हटाइयो` : `Deleted all uploads by ${uploaderName}`
      );
      if (ok) setConfirmDeleteGuest(null);
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteBlessing = async (blessingId: string) => {
    setBusyKey(`del-blessing-${blessingId}`);
    try {
      const ok = await postAdminAction(
        { action: 'delete_blessing', blessing_id: blessingId },
        isNe ? 'सन्देश हटाइयो' : 'Blessing removed'
      );
      if (ok) setConfirmDeleteBlessing(null);
    } finally {
      setBusyKey(null);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' })
    }).catch(() => {});
    setUnlocked(false);
    setAdminKey('');
    setEvents([]);
    setPhotos([]);
    setTelemetry({});
  };

  const handleCopy = (fullUrl: string) => {
    navigator.clipboard?.writeText(fullUrl).catch(() => {});
    setCopiedUrl(fullUrl);
    window.setTimeout(() => setCopiedUrl((c) => (c === fullUrl ? null : c)), 1800);
  };

  // Derived photo counts, albums, guests, blessings
  const photoCounts = useMemo(() => {
    let published = 0;
    let pending = 0;
    let hidden = 0;
    let hearts = 0;
    for (const p of photos) {
      hearts += p.hearts || 0;
      if (p.status === 'published') published++;
      else if (p.status === 'hidden') hidden++;
      else pending++;
    }
    return { all: photos.length, published, pending, hidden, hearts };
  }, [photos]);

  const albumList = useMemo<Array<TelemetryAlbumItem & { coverPhotoId?: string }>>(() => {
    const map = new Map<string, { photo_count: number; published_count: number; coverPhotoId?: string }>();
    for (const name of DEFAULT_ALBUMS) {
      map.set(name, { photo_count: 0, published_count: 0 });
    }
    for (const name of customAlbumNames) {
      if (!map.has(name)) map.set(name, { photo_count: 0, published_count: 0 });
    }
    for (const a of telemetry.albums || []) {
      map.set(a.name, {
        photo_count: a.photo_count,
        published_count: a.published_count
      });
    }
    for (const p of photos) {
      const name = (p.moment || 'Reception').trim() || 'Reception';
      const cur = map.get(name) || { photo_count: 0, published_count: 0 };
      if (!cur.coverPhotoId) cur.coverPhotoId = p.id;
      if (!telemetry.albums) {
        cur.photo_count += 1;
        if (p.status === 'published') cur.published_count += 1;
      }
      map.set(name, cur);
    }
    return Array.from(map.entries())
      .map(([name, info]) => ({ name, ...info }))
      .sort((a, b) => b.photo_count - a.photo_count || a.name.localeCompare(b.name));
  }, [telemetry.albums, photos, customAlbumNames]);

  const guestList = useMemo<TelemetryGuestItem[]>(() => {
    if (telemetry.guests && telemetry.guests.length > 0) return telemetry.guests;
    const map = new Map<string, TelemetryGuestItem>();
    for (const p of photos) {
      const name = p.uploader_name || 'Guest';
      const cur = map.get(name) || {
        name,
        photo_count: 0,
        published_count: 0,
        hidden_count: 0,
        hearts_count: 0,
        last_upload_at: p.created_at
      };
      cur.photo_count += 1;
      if (p.status === 'published') cur.published_count += 1;
      if (p.status === 'hidden') cur.hidden_count += 1;
      cur.hearts_count += p.hearts || 0;
      map.set(name, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.photo_count - a.photo_count);
  }, [telemetry.guests, photos]);

  const blessingsList = useMemo<TelemetryBlessingItem[]>(() => telemetry.blessings || [], [telemetry.blessings]);

  const displayedPhotos = useMemo(() => {
    return photos.filter((p) => {
      if (photoFilter === 'published' && p.status !== 'published') return false;
      if (photoFilter === 'hidden' && p.status !== 'hidden') return false;
      if (photoFilter === 'pending' && p.status !== 'pending' && p.status !== 'rejected_blur') {
        return false;
      }
      if (albumFilter !== 'ALL' && (p.moment || 'Reception') !== albumFilter) return false;
      return true;
    });
  }, [photos, photoFilter, albumFilter]);

  const hasUnpublished =
    photoCounts.pending > 0 || (activeEvent ? activeEvent.gallery_state !== 'published' : false);

  const activePreviewPhoto = previewIndex !== null ? displayedPhotos[previewIndex] || null : null;

  const toggleSelectPhoto = (id: string) => {
    setSelectedPhotoIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const shareLinks = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return [
      {
        id: 'camera',
        label: isNe ? 'पाहुना क्यामेरा' : 'Instant Camera',
        desc: isNe ? 'सिधै क्यामेरा खुल्ने लिङ्क' : 'Direct camera shutter for guests',
        path: '/camera',
        full: `${origin}/camera`
      },
      {
        id: 'photos',
        label: isNe ? 'विवाह एल्बम' : 'Wedding Album',
        desc: isNe ? 'लाइभ फोटो ग्यालरी र रील' : 'Shared album, Reel mode & Blessings',
        path: '/photos',
        full: `${origin}/photos`
      },
      {
        id: 'join',
        label: isNe ? 'स्वागत र इन्स्टल पेज' : 'Guest Welcome',
        desc: isNe ? 'नाम छान्ने र होम स्क्रिनमा राख्ने' : 'Guest welcome & Home Screen install',
        path: '/join',
        full: `${origin}/join`
      },
      {
        id: 'live',
        label: isNe ? 'लाइभ प्रोजेक्टर वाल' : 'Live Projector Wall',
        desc: isNe ? 'भेन्यु टिभी वा प्रोजेक्टरको लागि' : 'Full-screen venue slideshow',
        path: '/live',
        full: `${origin}/live`
      }
    ];
  }, [isNe]);

  const supportWhatsAppUrl = `https://wa.me/9779768530353?text=${encodeURIComponent(
    `Namaste WedCam! I am inside ${weddingTitle} Couple Studio and would love quick assistance.`
  )}`;

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7]">
      {/* Translucent macOS / iOS Top Bar */}
      <GlassBar className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-2 sticky top-0 z-30">
        <div className="flex items-center gap-2 min-w-0">
          <AppleBackButton to="/" label="Home" />
          <span className="h-4 w-px bg-black/10 dark:bg-white/15 hidden sm:inline-block" />
          <h1
            data-testid="couple-studio-title"
            className="font-semibold text-[15px] tracking-[-0.015em] truncate"
          >
            {unlocked ? weddingTitle : 'WEDCAM BETA'}
          </h1>
          {unlocked && activeEvent && (
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                activeEvent.gallery_state === 'published'
                  ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]'
                  : 'bg-[#FF9500]/15 text-[#B25000] dark:text-[#FF9F0A]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  activeEvent.gallery_state === 'published' ? 'bg-[#34C759]' : 'bg-[#FF9500]'
                }`}
              />
              {activeEvent.gallery_state === 'published'
                ? isNe
                  ? 'लाइभ एल्बम'
                  : 'Public Album'
                : isNe
                  ? 'सङ्कलन मोड'
                  : 'Collecting'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <LanguageToggle />
          {unlocked && (
            <>
              <button
                type="button"
                onClick={() => fetchDashboard(adminKey)}
                className="w-8 h-8 rounded-full bg-black/[0.05] dark:bg-white/[0.1] hover:bg-black/[0.1] flex items-center justify-center cursor-pointer transition"
                title={isNe ? 'रिफ्रेस' : 'Refresh'}
                aria-label="Refresh studio"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-8 h-8 rounded-full bg-black/[0.05] dark:bg-white/[0.1] hover:bg-black/[0.1] flex items-center justify-center cursor-pointer transition"
                title={isNe ? 'लग आउट' : 'Sign Out'}
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </GlassBar>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col justify-center">
        {!unlocked ? (
          /* Apple iCloud-Style Private Passcode Unlock Card */
          <div className="max-w-[390px] w-full mx-auto rounded-[24px] bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.09] shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-7 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-[18px] bg-[#1D1D1F] dark:bg-white text-white dark:text-black flex items-center justify-center mx-auto shadow-xs">
                <Lock className="w-6 h-6" />
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#86868B] pt-1">
                WEDCAM BETA
              </p>
              <h2 className="text-[24px] font-semibold tracking-[-0.025em]">
                {isNe ? 'दम्पती स्टुडियो' : 'Couple Studio'}
              </h2>
              <p className="text-[13.5px] text-[#86868B] leading-relaxed">
                {isNe
                  ? 'फोटो, एल्बम, पाहुना र शुभकामनाहरू व्यवस्थापन गर्न निजी पासकोड राख्नुहोस्।'
                  : 'Enter your private studio passcode to manage photos, albums, guests, and blessings.'}
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#FF3B30]/10 text-[#D70015] dark:text-[#FF453A] text-xs font-medium text-center">
                {error}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (adminKey) fetchDashboard(adminKey);
              }}
              className="space-y-3"
            >
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  placeholder={isNe ? 'स्टुडियो पासकोड' : 'Studio Passcode'}
                  data-testid="admin-key-input"
                  className="w-full min-h-[46px] pl-4 pr-11 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[15px] focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white cursor-pointer"
                  aria-label="Toggle passcode visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <PrimaryButton
                type="submit"
                variant="accent"
                disabled={!adminKey || loading}
                className="w-full"
                data-testid="admin-unlock-btn"
              >
                {loading
                  ? isNe
                    ? 'खोल्दैछ...'
                    : 'Opening Studio...'
                  : isNe
                    ? 'स्टुडियो खोल्नुहोस्'
                    : 'Continue'}
              </PrimaryButton>

              {window.location.hostname === 'localhost' && (
                <button
                  type="button"
                  onClick={() => {
                    const devKey = '676767';
                    setAdminKey(devKey);
                    fetchDashboard(devKey);
                  }}
                  data-testid="admin-dev-quickfill-btn"
                  className="w-full min-h-[36px] rounded-xl text-[12.5px] font-medium text-[#0071E3] dark:text-[#2997FF] hover:underline cursor-pointer"
                >
                  {isNe ? 'लोकल स्टुडियो पासकोड प्रयोग गर्नुहोस्' : 'Use Local Studio Passcode'}
                </button>
              )}
            </form>
          </div>
        ) : (
          <div className="space-y-5 self-start w-full">
            {toastMsg && (
              <div
                data-testid="couple-toast-banner"
                className="px-4 py-2.5 rounded-2xl bg-[#34C759]/12 border border-[#34C759]/25 text-[#1F7A36] dark:text-[#30D158] text-[13px] font-medium flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{toastMsg}</span>
              </div>
            )}

            {/* 1. Single-Wedding macOS Sequoia Header Bar */}
            <section className="rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  {editingTitle && activeEvent ? (
                    <form onSubmit={handleSaveWeddingMeta} className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        className="min-h-[36px] px-3 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[15px] font-semibold focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                        placeholder="Wedding title"
                        autoFocus
                      />
                      <input
                        type="date"
                        value={draftDate}
                        onChange={(e) => setDraftDate(e.target.value)}
                        className="min-h-[36px] px-3 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                      />
                      <button
                        type="submit"
                        disabled={busyKey === 'save-meta'}
                        className="min-h-[36px] px-3.5 rounded-full bg-[#0071E3] text-white text-[12px] font-semibold cursor-pointer"
                      >
                        {isNe ? 'सेभ' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingTitle(false)}
                        className="min-h-[36px] px-3 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-medium cursor-pointer"
                      >
                        {isNe ? 'रद्द' : 'Cancel'}
                      </button>
                    </form>
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <h2 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.025em] truncate">
                          {weddingTitle}
                        </h2>
                        {activeEvent && (
                          <button
                            type="button"
                            onClick={() => {
                              setDraftTitle(activeEvent.couple_names);
                              setDraftDate(activeEvent.event_date);
                              setEditingTitle(true);
                            }}
                            className="w-7 h-7 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#86868B] flex items-center justify-center cursor-pointer transition"
                            title={isNe ? 'शीर्षक सम्पादन' : 'Edit wedding title'}
                            aria-label="Edit wedding title"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="text-[12.5px] text-[#86868B]">
                        {activeEvent
                          ? `${formatShortDate(activeEvent.event_date)} · ${isNe ? 'निजी विवाह स्मृति स्टुडियो' : 'Private Wedding Memory Studio'}`
                          : isNe
                            ? 'निजी विवाह स्मृति स्टुडियो'
                            : 'Private Wedding Memory Studio'}
                      </p>
                    </>
                  )}
                </div>

                {/* Single-Row macOS Toolbar Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  {activeEvent && (
                    <button
                      type="button"
                      disabled={busyKey === 'toggle-live'}
                      onClick={handleToggleGalleryLive}
                      data-testid="couple-toggle-visibility-btn"
                      className={`min-h-[36px] px-3.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                        activeEvent.gallery_state === 'published'
                          ? 'bg-[#34C759]/14 text-[#1F7A36] dark:text-[#30D158]'
                          : 'bg-[#FF9500]/14 text-[#B25000] dark:text-[#FF9F0A]'
                      }`}
                    >
                      {activeEvent.gallery_state === 'published' ? (
                        <Globe className="w-3.5 h-3.5" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {activeEvent.gallery_state === 'published'
                          ? isNe
                            ? 'लाइभ एल्बम'
                            : 'Public Album'
                          : isNe
                            ? 'सङ्कलन मोड'
                            : 'Collecting'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={publishingAll}
                    onClick={handlePublishAll}
                    data-testid="admin-publish-all-btn"
                    className={`min-h-[36px] px-4 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer active:scale-[0.98] disabled:opacity-50 ${
                      hasUnpublished
                        ? 'bg-[#0071E3] hover:bg-[#0077ED] text-white shadow-xs'
                        : 'bg-black/[0.06] dark:bg-white/[0.1] text-[#1D1D1F] dark:text-white'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {publishingAll
                        ? isNe
                          ? 'लाइभ हुँदैछ...'
                          : 'Publishing...'
                        : hasUnpublished
                          ? isNe
                            ? `सबै लाइभ गर्नुहोस्${photoCounts.pending > 0 ? ` (${photoCounts.pending})` : ''}`
                            : `Publish All${photoCounts.pending > 0 ? ` (${photoCounts.pending})` : ''}`
                          : isNe
                            ? 'सबै लाइभ छन्'
                            : 'All Published'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={photos.length === 0 || !!zipStatus}
                    onClick={handleDownloadZip}
                    data-testid="couple-download-zip-btn"
                    className="min-h-[36px] px-3.5 rounded-full bg-black/[0.05] dark:bg-white/[0.09] hover:bg-black/[0.09] dark:hover:bg-white/[0.14] text-[12px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{zipStatus || (isNe ? 'ZIP डाउनलोड' : 'Download ZIP')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/photos')}
                    className="min-h-[36px] px-3.5 rounded-full bg-black/[0.05] dark:bg-white/[0.09] hover:bg-black/[0.09] dark:hover:bg-white/[0.14] text-[12px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{isNe ? 'लाइभ एल्बम' : 'View Live Album'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/live')}
                    className="min-h-[36px] px-3.5 rounded-full bg-black/[0.05] dark:bg-white/[0.09] hover:bg-black/[0.09] dark:hover:bg-white/[0.14] text-[12px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Tv className="w-3.5 h-3.5" />
                    <span>{isNe ? 'लाइभ वाल' : 'Live Wall'}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* 2. Real Byte Album Space & 4 Apple KPI Tiles */}
            <AdminExecutiveTelemetry
              events={events}
              telemetry={telemetry}
              totalBlessings={telemetry.total_blessings ?? blessingsList.length}
              totalPhotosOverride={photoCounts.all}
              publishedPhotosOverride={photoCounts.published}
              pendingPhotosOverride={photoCounts.pending}
              totalHeartsOverride={photoCounts.hearts}
            />

            {/* 3. Apple Segmented Tab Control */}
            <div className="flex items-center justify-between gap-3 overflow-x-auto pb-0.5">
              <div
                className="inline-flex p-1 rounded-[14px] bg-black/[0.06] dark:bg-white/[0.09] gap-0.5 shrink-0"
                role="tablist"
                aria-label="Couple Studio Sections"
              >
                {([
                  ['photos', isNe ? 'फोटोहरू' : 'Photos', photoCounts.all],
                  ['albums', isNe ? 'एल्बम' : 'Albums', albumList.length],
                  ['guests', isNe ? 'पाहुना' : 'Guests', guestList.length],
                  ['blessings', isNe ? 'आशीर्वाद' : 'Blessings', blessingsList.length],
                  ['share', isNe ? 'सेयर र क्युआर' : 'Share & QR', null]
                ] as const).map(([key, label, count]) => {
                  const active = activeTab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={`couple-tab-${key}`}
                      onClick={() => setActiveTab(key)}
                      className={`min-h-[34px] px-3.5 sm:px-4 rounded-[11px] text-[12.5px] font-semibold transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                        active
                          ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                          : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-white'
                      }`}
                    >
                      <span>{label}</span>
                      {count !== null && (
                        <span
                          className={`text-[11px] tabular-nums ${
                            active ? 'text-[#86868B]' : 'opacity-65'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* TAB 1: PHOTOS (Apple Photos-Style Grid + Bulk Actions + Lightbox) */}
            {activeTab === 'photos' && (
              <section
                className="rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] p-4 sm:p-5 space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                data-testid="couple-photos-section"
              >
                {/* Filter + Album + Multi-Select Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {([
                      ['all', isNe ? `सबै (${photoCounts.all})` : `All (${photoCounts.all})`],
                      ['published', isNe ? `लाइभ (${photoCounts.published})` : `Published (${photoCounts.published})`],
                      ['pending', isNe ? `पर्खाइ (${photoCounts.pending})` : `Pending (${photoCounts.pending})`],
                      ['hidden', isNe ? `लुकेको (${photoCounts.hidden})` : `Hidden (${photoCounts.hidden})`]
                    ] as const).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        data-testid={`couple-photos-tab-${key}`}
                        onClick={() => setPhotoFilter(key)}
                        className={`min-h-[32px] px-3 rounded-full text-[12px] font-semibold transition cursor-pointer shrink-0 ${
                          photoFilter === key
                            ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-black'
                            : 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={albumFilter}
                      onChange={(e) => setAlbumFilter(e.target.value)}
                      data-testid="couple-album-filter"
                      aria-label="Filter by album"
                      className="min-h-[32px] px-3 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[12px] font-medium focus:outline-none"
                    >
                      <option value="ALL">{isNe ? 'सबै एल्बम' : 'All Albums'}</option>
                      {albumList.map((a) => (
                        <option key={a.name} value={a.name}>
                          {a.name} ({a.photo_count})
                        </option>
                      ))}
                    </select>

                    {displayedPhotos.length > 0 && (
                      <button
                        type="button"
                        data-testid="couple-select-mode-btn"
                        onClick={() => {
                          setSelectMode((s) => !s);
                          setSelectedPhotoIds(new Set());
                          setShowMoveMenu(false);
                        }}
                        className={`min-h-[32px] px-3 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                          selectMode
                            ? 'bg-[#0071E3] text-white'
                            : 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white'
                        }`}
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        <span>{selectMode ? (isNe ? 'सकियो' : 'Done') : isNe ? 'छान्नुहोस्' : 'Select'}</span>
                      </button>
                    )}

                    {selectMode && displayedPhotos.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedPhotoIds(
                            selectedPhotoIds.size === displayedPhotos.length
                              ? new Set()
                              : new Set(displayedPhotos.map((p) => p.id))
                          )
                        }
                        className="min-h-[32px] px-3 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[12px] font-semibold cursor-pointer"
                      >
                        {selectedPhotoIds.size === displayedPhotos.length
                          ? isNe
                            ? 'सबै हटाउनु'
                            : 'Deselect All'
                          : isNe
                            ? 'सबै छान्नु'
                            : 'Select All'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Bulk Selection Action Bar */}
                {selectedPhotoIds.size > 0 && (
                  <div
                    data-testid="couple-bulk-action-bar"
                    className="p-3 rounded-2xl bg-[#0071E3]/[0.07] dark:bg-[#0071E3]/[0.15] border border-[#0071E3]/20 flex flex-wrap items-center justify-between gap-2.5"
                  >
                    <span className="text-[12.5px] font-semibold tabular-nums text-[#0071E3] dark:text-[#2997FF]">
                      {selectedPhotoIds.size} {isNe ? 'फोटो छानियो' : 'selected'}
                    </span>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!!busyKey}
                        onClick={() => handleBulkCurate('published')}
                        data-testid="couple-bulk-publish-btn"
                        className="min-h-[32px] px-3 rounded-full bg-[#34C759] text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> {isNe ? 'लाइभ' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        disabled={!!busyKey}
                        onClick={() => handleBulkCurate('hidden')}
                        data-testid="couple-bulk-hide-btn"
                        className="min-h-[32px] px-3 rounded-full bg-[#FF9500] text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <EyeOff className="w-3.5 h-3.5" /> {isNe ? 'लुकाउनु' : 'Hide'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowMoveMenu((s) => !s)}
                        data-testid="couple-bulk-move-toggle-btn"
                        className="min-h-[32px] px-3 rounded-full bg-[#1D1D1F] dark:bg-white text-white dark:text-black text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" /> {isNe ? 'एल्बम सार्नु' : 'Move to Album'}
                      </button>
                      <button
                        type="button"
                        disabled={!!busyKey}
                        onClick={() => handleBulkCurate('deleted')}
                        data-testid="couple-bulk-delete-btn"
                        className="min-h-[32px] px-3 rounded-full bg-[#FF3B30] text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> {isNe ? 'मेटाउनु' : 'Delete'}
                      </button>
                    </div>

                    {showMoveMenu && (
                      <div className="w-full pt-2 mt-1 border-t border-[#0071E3]/15 flex flex-wrap items-center gap-2">
                        <select
                          value={moveTargetAlbum}
                          onChange={(e) => setMoveTargetAlbum(e.target.value)}
                          className="min-h-[34px] px-3 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/10 dark:border-white/15 text-[12px] font-medium"
                        >
                          {albumList.map((a) => (
                            <option key={a.name} value={a.name}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={moveTargetAlbum}
                          onChange={(e) => setMoveTargetAlbum(e.target.value)}
                          placeholder={isNe ? 'वा नयाँ एल्बम नाम लेख्नुहोस्' : 'Or type a new album name...'}
                          className="flex-1 min-w-[160px] min-h-[34px] px-3 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/10 dark:border-white/15 text-[12px]"
                        />
                        <button
                          type="button"
                          disabled={!moveTargetAlbum.trim() || busyKey === 'assign-album'}
                          onClick={() => handleAssignAlbum(moveTargetAlbum)}
                          className="min-h-[34px] px-3.5 rounded-full bg-[#0071E3] text-white text-[12px] font-semibold cursor-pointer"
                        >
                          {isNe ? 'सार्नुहोस्' : 'Move Here'}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Photos Grid */}
                <div data-testid="couple-admin-photos-grid">
                  {displayedPhotos.length === 0 ? (
                    <div className="py-12 px-4 text-center rounded-2xl bg-[#F5F5F7]/70 dark:bg-[#141416] space-y-1.5">
                      <p className="text-[14px] font-semibold">
                        {isNe ? 'यहाँ अहिले फोटो छैन' : 'No photos in this filter'}
                      </p>
                      <p className="text-[12.5px] text-[#86868B]">
                        {isNe
                          ? 'पाहुनाले फोटो खिच्नासाथ यहाँ स्वतः देखिन्छन्।'
                          : 'New guest photos appear here automatically as soon as they are shared.'}
                      </p>
                    </div>
                  ) : (
                    <div
                      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
                      data-testid="admin-photos-grid"
                    >
                      {displayedPhotos.map((p, idx) => {
                        const isSelected = selectedPhotoIds.has(p.id);
                        const imgUrl = `/api/photos/${p.id}/file`;
                        const downloadUrl = `/api/photos/${p.id}/file${p.hd_status === 'done' ? '?tier=hd' : ''}`;
                        const statusPill =
                          p.status === 'published'
                            ? { text: isNe ? 'लाइभ' : 'Live', cls: 'bg-[#34C759]/90 text-white' }
                            : p.status === 'hidden'
                              ? { text: isNe ? 'लुकेको' : 'Hidden', cls: 'bg-black/75 text-white/90' }
                              : { text: isNe ? 'पर्खाइ' : 'Pending', cls: 'bg-[#0071E3]/90 text-white' };

                        return (
                          <div
                            key={p.id}
                            data-testid={`couple-photo-card-${p.id}`}
                            className={`rounded-2xl overflow-hidden bg-[#F5F5F7] dark:bg-[#141416] border flex flex-col transition ${
                              isSelected
                                ? 'border-[#0071E3] ring-2 ring-[#0071E3]/40'
                                : 'border-black/[0.06] dark:border-white/[0.08]'
                            }`}
                          >
                            <div
                              onClick={() => (selectMode ? toggleSelectPhoto(p.id) : setPreviewIndex(idx))}
                              className="relative aspect-[4/5] w-full bg-neutral-200 dark:bg-neutral-900 overflow-hidden cursor-pointer group"
                            >
                              {p.media_type === 'video' ? (
                                <video
                                  src={imgUrl}
                                  muted
                                  playsInline
                                  preload="metadata"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <img
                                  src={imgUrl}
                                  alt={`Uploaded by ${p.uploader_name}`}
                                  loading={idx < 10 ? 'eager' : 'lazy'}
                                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                                />
                              )}

                              <div className="absolute top-2 left-2 flex items-center gap-1">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold backdrop-blur-xs ${statusPill.cls}`}
                                >
                                  {statusPill.text}
                                </span>
                                {p.media_type === 'video' && (
                                  <span className="px-1.5 py-0.5 rounded-full bg-black/70 text-white text-[10px] font-semibold inline-flex items-center gap-0.5">
                                    <Film className="w-2.5 h-2.5" />
                                    Video
                                  </span>
                                )}
                              </div>

                              {/* Multi-select checkbox */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleSelectPhoto(p.id);
                                }}
                                aria-label={isSelected ? 'Deselect photo' : 'Select photo'}
                                className={`absolute top-2 right-2 w-6 h-6 rounded-full border-[1.5px] flex items-center justify-center transition cursor-pointer ${
                                  isSelected
                                    ? 'bg-[#0071E3] border-[#0071E3] text-white'
                                    : selectMode
                                      ? 'bg-black/45 border-white/85 text-transparent'
                                      : 'bg-black/30 border-white/70 text-transparent opacity-0 group-hover:opacity-100'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                              </button>

                              <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/75 via-black/30 to-transparent text-white flex items-end justify-between gap-1">
                                <div className="min-w-0">
                                  <p className="text-[11.5px] font-semibold truncate">{p.uploader_name}</p>
                                  <p className="text-[10px] text-white/75 truncate">{p.moment || 'Reception'}</p>
                                </div>
                                {(p.hearts || 0) > 0 && (
                                  <span className="px-1.5 py-0.5 rounded-full bg-black/55 text-[10px] font-semibold inline-flex items-center gap-0.5 shrink-0">
                                    <Heart className="w-2.5 h-2.5 fill-rose-500 text-rose-500" />
                                    {p.hearts}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="p-1.5 flex items-center justify-between gap-1 bg-white dark:bg-[#1C1C1E]">
                              {p.status !== 'published' ? (
                                <button
                                  type="button"
                                  disabled={!!busyKey}
                                  data-testid={`couple-approve-photo-${p.id}`}
                                  onClick={() => handleBulkCurate('published', [p.id])}
                                  className="flex-1 min-h-[28px] px-2 rounded-lg bg-[#34C759]/14 hover:bg-[#34C759] text-[#1F7A36] dark:text-[#30D158] hover:text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition cursor-pointer"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>{isNe ? 'लाइभ' : 'Publish'}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={!!busyKey}
                                  data-testid={`couple-hide-photo-${p.id}`}
                                  onClick={() => handleBulkCurate('hidden', [p.id])}
                                  className="flex-1 min-h-[28px] px-2 rounded-lg bg-black/[0.04] dark:bg-white/[0.07] hover:bg-[#FF9500]/20 text-[#6E6E73] dark:text-[#A1A1A6] text-[11px] font-medium inline-flex items-center justify-center gap-1 transition cursor-pointer"
                                >
                                  <EyeOff className="w-3 h-3" />
                                  <span>{isNe ? 'लुकाउनु' : 'Hide'}</span>
                                </button>
                              )}
                              <a
                                href={downloadUrl}
                                download={`wedding-${p.id.slice(0, 8)}.${mediaDownloadExt(p)}`}
                                className="w-7 h-[28px] rounded-lg bg-black/[0.04] dark:bg-white/[0.07] hover:bg-black/[0.09] text-[#1D1D1F] dark:text-white flex items-center justify-center transition"
                                aria-label="Download photo"
                                title="Download"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                              <button
                                type="button"
                                disabled={!!busyKey}
                                data-testid={`couple-delete-photo-${p.id}`}
                                onClick={() => handleBulkCurate('deleted', [p.id])}
                                className="w-7 h-[28px] rounded-lg bg-[#FF3B30]/10 hover:bg-[#FF3B30] text-[#D70015] dark:text-[#FF453A] hover:text-white flex items-center justify-center transition cursor-pointer"
                                aria-label="Delete photo"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* TAB 2: ALBUMS + COVER THUMBNAILS */}
            {activeTab === 'albums' && (
              <div className="space-y-5" data-testid="couple-albums-section">
                {/* Owner-Verified Album Title, Event Type & Custom Tags (max 3) */}
                {activeEvent && (
                  <form
                    onSubmit={handleSaveAlbumSettings}
                    data-testid="album-settings-card"
                    className="rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] p-4 sm:p-5 space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-[17px] font-semibold tracking-[-0.015em] flex items-center gap-2">
                          <Tag className="w-4 h-4 text-[#0071E3]" />
                          <span>
                            {isNe ? 'एल्बम शीर्षक र ट्यागहरू' : 'Album Title, Event Mode & Tags'}
                          </span>
                        </h3>
                        <p className="text-[12.5px] text-[#86868B]">
                          {isNe
                            ? 'पाहुनाको एल्बममा देखिने कस्टम एल्बमको नाम र अधिकतम ३ वटा प्रमाणित ट्याग छान्नुहोस्।'
                            : 'Customize the second album box title, event mode, and up to 3 verified filter tags for guests.'}
                        </p>
                      </div>
                      <button
                        type="submit"
                        disabled={busyKey === 'save-album-settings'}
                        data-testid="save-album-settings-btn"
                        className="min-h-[36px] px-4 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>
                          {busyKey === 'save-album-settings'
                            ? isNe
                              ? 'सेभ हुँदैछ...'
                              : 'Saving...'
                            : isNe
                              ? 'सेटिङ सेभ गर्नुहोस्'
                              : 'Save Album Settings'}
                        </span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Custom Album Title */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="custom-album-title-input"
                          className="block text-[12px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]"
                        >
                          {isNe ? 'कस्टम एल्बम शीर्षक' : 'Custom Album Title'}
                        </label>
                        <input
                          id="custom-album-title-input"
                          type="text"
                          maxLength={40}
                          value={draftCustomAlbumTitle}
                          onChange={(e) => setDraftCustomAlbumTitle(e.target.value)}
                          placeholder="Untitled"
                          data-testid="custom-album-title-input"
                          className="w-full min-h-[40px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] border border-black/[0.06] dark:border-white/[0.08] text-[13.5px] font-medium focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                        />
                        <p className="text-[11px] text-[#86868B]">
                          {isNe
                            ? 'खाली छोडेमा "Untitled" देखिनेछ।'
                            : 'Defaults to "Untitled" if left blank.'}
                        </p>
                      </div>

                      {/* Event Mode: Wedding vs Party / Event */}
                      <div className="space-y-1.5">
                        <span className="block text-[12px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                          {isNe ? 'कार्यक्रमको प्रकार' : 'Event Mode'}
                        </span>
                        <div className="inline-flex w-full p-1 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] border border-black/[0.06] dark:border-white/[0.08] gap-1">
                          <button
                            type="button"
                            data-testid="event-type-wedding-btn"
                            onClick={() => setDraftEventType('wedding')}
                            className={`flex-1 min-h-[34px] px-3 rounded-lg text-[12.5px] font-semibold transition cursor-pointer ${
                              draftEventType === 'wedding'
                                ? 'bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-white shadow-xs'
                                : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                            }`}
                          >
                            {isNe ? 'विवाह (Blessings)' : 'Wedding (Blessings)'}
                          </button>
                          <button
                            type="button"
                            data-testid="event-type-party-btn"
                            onClick={() => setDraftEventType('party')}
                            className={`flex-1 min-h-[34px] px-3 rounded-lg text-[12.5px] font-semibold transition cursor-pointer ${
                              draftEventType === 'party'
                                ? 'bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-white shadow-xs'
                                : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                            }`}
                          >
                            {isNe ? 'पार्टी / इभेन्ट (Messages)' : 'Party / Event (Messages)'}
                          </button>
                        </div>
                        <p className="text-[11px] text-[#86868B]">
                          {isNe
                            ? 'पाहुना एल्बममा "आशीर्वाद" वा "सन्देश" ट्याब नाम बदलिन्छ।'
                            : 'Switches the guestbook tab label between Blessings and Messages.'}
                        </p>
                      </div>
                    </div>

                    {/* Event Tags (max 3) */}
                    <div className="space-y-2.5" data-testid="custom-tags-section">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="custom-tag-input"
                          className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]"
                        >
                          {isNe ? 'इभेन्ट ट्यागहरू (अधिकतम ३)' : 'Event Tags (max 3)'}
                        </label>
                        <span className="text-[11.5px] font-semibold tabular-nums text-[#86868B]">
                          {draftCustomTags.length} / 3
                        </span>
                      </div>

                      {draftCustomTags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          {draftCustomTags.map((tag) => (
                            <span
                              key={tag}
                              data-testid={`custom-tag-pill-${tag}`}
                              className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1 rounded-full bg-[#0071E3]/12 text-[#0071E3] dark:text-[#2997FF] text-[12.5px] font-semibold"
                            >
                              <span>{tag}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveCustomTag(tag)}
                                aria-label={`Remove tag ${tag}`}
                                className="w-4 h-4 rounded-full hover:bg-[#0071E3]/20 flex items-center justify-center cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          id="custom-tag-input"
                          type="text"
                          maxLength={24}
                          disabled={draftCustomTags.length >= 3}
                          value={newTagInput}
                          onChange={(e) => setNewTagInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCustomTag(newTagInput);
                            }
                          }}
                          placeholder={
                            draftCustomTags.length >= 3
                              ? isNe
                                ? 'अधिकतम ३ ट्याग पूरा भयो'
                                : 'Maximum 3 tags reached'
                              : isNe
                                ? 'ट्याग थप्नुहोस् (जस्तै: Wedding, Mehendi, Party)'
                                : 'Add tag (e.g. Wedding, Mehendi, Reception or Party, Cake, Dance)'
                          }
                          data-testid="custom-tag-input"
                          className="flex-1 min-w-[200px] min-h-[38px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] border border-black/[0.06] dark:border-white/[0.08] text-[13px] disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                        />
                        <button
                          type="button"
                          disabled={draftCustomTags.length >= 3 || !newTagInput.trim()}
                          data-testid="add-custom-tag-btn"
                          onClick={() => handleAddCustomTag(newTagInput)}
                          className="min-h-[38px] px-3.5 rounded-xl bg-[#1D1D1F] dark:bg-white text-white dark:text-black text-[12.5px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isNe ? 'थप्नुहोस्' : 'Add Tag'}</span>
                        </button>
                      </div>

                      {draftCustomTags.length < 3 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <span className="text-[11px] text-[#86868B] mr-1">
                            {isNe ? 'सुझाव:' : 'Quick add:'}
                          </span>
                          {SUGGESTED_EVENT_TAGS.filter(
                            (s) => !draftCustomTags.some((t) => t.toLowerCase() === s.toLowerCase())
                          ).map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => handleAddCustomTag(preset)}
                              className="px-2.5 py-1 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] text-[11.5px] font-medium text-[#6E6E73] dark:text-[#A1A1A6] cursor-pointer transition"
                            >
                              + {preset}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </form>
                )}

                {/* 3rd Album: Couple-Only Private Vault (10 GB Lifelong Cloud + Neural Voice Tutorial) */}
                {activeEvent && (
                  <PrivateVaultCard
                    eventId={activeEvent.id}
                    adminKey={adminKey}
                    isNe={isNe}
                    items={photos.filter((p) => p.moment === PRIVATE_VAULT_MOMENT)}
                    usedBytes={activeEvent.total_bytes || 0}
                    onUploaded={async () => {
                      await fetchDashboard(adminKey);
                    }}
                    onDeleteItem={async (photoId) => {
                      await handleBulkCurate('deleted', [photoId]);
                    }}
                    onToast={showToast}
                  />
                )}

                <section className="rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] p-4 sm:p-5 space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-[17px] font-semibold tracking-[-0.015em]">
                        {isNe ? 'समारोह र कस्टम एल्बमहरू' : 'Ceremony & Custom Albums'}
                      </h3>
                      <p className="text-[12.5px] text-[#86868B]">
                        {isNe
                          ? 'फोटोहरूलाई समारोह अनुसार मिलाउनुहोस् र एक क्लिकमा एल्बम लाइभ गर्नुहोस्।'
                          : 'Organize photos by ceremony or create custom collections for your family.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="create-album-toggle-btn"
                      onClick={() => setShowCreateAlbum((s) => !s)}
                      className="min-h-[36px] px-4 rounded-full bg-[#1D1D1F] dark:bg-white text-white dark:text-black text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <FolderPlus className="w-4 h-4" />
                      <span>{isNe ? 'नयाँ एल्बम बनाउनुहोस्' : 'Create New Album'}</span>
                    </button>
                  </div>

                  {/* Create New Album Sheet */}
                  {showCreateAlbum && (
                    <div
                      data-testid="create-album-panel"
                      className="rounded-2xl bg-[#F5F5F7] dark:bg-[#2C2C2E]/70 border border-black/[0.06] dark:border-white/[0.08] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={newAlbumName}
                          onChange={(e) => setNewAlbumName(e.target.value)}
                          data-testid="new-album-name-input"
                          placeholder={isNe ? 'एल्बमको नाम (जस्तै: Sangeet, After Party)' : 'Album name (e.g. Sangeet, Portraits, After Party)'}
                          className="flex-1 min-w-[200px] min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                        />
                        <button
                          type="button"
                          disabled={!newAlbumName.trim() || busyKey === 'assign-album'}
                          data-testid="create-album-submit-btn"
                          onClick={() => handleAssignAlbum(newAlbumName, Array.from(newAlbumPhotoIds))}
                          className="min-h-[40px] px-4 rounded-xl bg-[#0071E3] text-white text-[12.5px] font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          {newAlbumPhotoIds.size > 0
                            ? isNe
                              ? `बनाउनुहोस् (${newAlbumPhotoIds.size} फोटो)`
                              : `Create & Move (${newAlbumPhotoIds.size})`
                            : isNe
                              ? 'एल्बम बनाउनुहोस्'
                              : 'Create Album'}
                        </button>
                      </div>

                      {photos.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[11.5px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                            {isNe
                              ? 'यो एल्बममा राख्न चाहनुभएका फोटोहरू छान्नुहोस् (ऐच्छिक):'
                              : 'Optional: tap photos below to move them into this album right away:'}
                          </p>
                          <div className="flex items-center gap-2 overflow-x-auto pb-1">
                            {photos.slice(0, 24).map((p) => {
                              const picked = newAlbumPhotoIds.has(p.id);
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  data-testid={`new-album-pick-${p.id}`}
                                  onClick={() =>
                                    setNewAlbumPhotoIds((prev) => {
                                      const next = new Set(prev);
                                      if (next.has(p.id)) next.delete(p.id);
                                      else next.add(p.id);
                                      return next;
                                    })
                                  }
                                  className={`relative w-14 h-16 rounded-xl overflow-hidden shrink-0 cursor-pointer transition ${
                                    picked ? 'ring-2 ring-[#0071E3] scale-95' : 'opacity-80 hover:opacity-100'
                                  }`}
                                >
                                  <img
                                    src={`/api/photos/${p.id}/file`}
                                    alt={p.uploader_name}
                                    className="w-full h-full object-cover"
                                  />
                                  {picked && (
                                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#0071E3] text-white flex items-center justify-center">
                                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Album Cards Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5" data-testid="couple-albums-grid">
                    {albumList.map((album) => (
                      <div
                        key={album.name}
                        data-testid={`couple-album-card-${album.name}`}
                        className="rounded-2xl overflow-hidden border border-black/[0.06] dark:border-white/[0.08] bg-[#F5F5F7] dark:bg-[#141416] flex flex-col"
                      >
                        <div className="relative aspect-[16/10] bg-gradient-to-br from-[#2C2C2E] to-[#141416] overflow-hidden">
                          {album.coverPhotoId ? (
                            <img
                              src={`/api/photos/${album.coverPhotoId}/file`}
                              alt={album.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-white/35">
                              <FolderOpen className="w-8 h-8" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex items-end p-3">
                            <div>
                              <p className="text-[15px] font-semibold text-white leading-tight">{album.name}</p>
                              <p className="text-[11px] text-white/75 tabular-nums">
                                {album.photo_count} {isNe ? 'फोटो' : 'photos'} · {album.published_count}{' '}
                                {isNe ? 'लाइभ' : 'live'}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="p-2.5 bg-white dark:bg-[#1C1C1E] flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setAlbumFilter(album.name);
                              setActiveTab('photos');
                            }}
                            className="flex-1 min-h-[32px] px-2.5 rounded-xl bg-black/[0.05] dark:bg-white/[0.09] hover:bg-black/[0.09] text-[12px] font-semibold cursor-pointer transition"
                          >
                            {isNe ? 'फोटो हेर्नुहोस्' : 'Open'}
                          </button>
                          <button
                            type="button"
                            disabled={album.photo_count === 0 || busyKey === `pub-album-${album.name}`}
                            data-testid={`publish-album-btn-${album.name}`}
                            onClick={() => handlePublishAlbum(album.name)}
                            className="flex-1 min-h-[32px] px-2.5 rounded-xl bg-[#0071E3]/12 hover:bg-[#0071E3] text-[#0071E3] dark:text-[#2997FF] hover:text-white text-[12px] font-semibold disabled:opacity-40 cursor-pointer transition"
                          >
                            {isNe ? 'लाइभ गर्नुहोस्' : 'Publish Album'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Cover Thumbnail Manager */}
                <ThumbnailStudioCard ceremonyScope="global" adminKey={adminKey} showDirectoryGroup />
              </div>
            )}

            {/* TAB 3: GUESTS (Apple Contacts / Settings Grouped List) */}
            {activeTab === 'guests' && (
              <section
                className="rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                data-testid="couple-guests-section"
              >
                <div className="px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
                  <div>
                    <h3 className="text-[17px] font-semibold tracking-[-0.015em]">
                      {isNe ? `कुल पाहुना (${guestList.length})` : `Total Guests (${guestList.length})`}
                    </h3>
                    <p className="text-[12.5px] text-[#86868B]">
                      {isNe
                        ? 'पाहुनाको नाम सच्याउनुहोस् वा आवश्यक परे सबै फोटो लुकाउन/हटाउन सक्नुहुन्छ।'
                        : 'Rename contributors, hide a guest’s uploads, or permanently remove unwanted uploads.'}
                    </p>
                  </div>
                </div>

                {guestList.length === 0 ? (
                  <div className="py-12 px-6 text-center text-[13.5px] text-[#86868B]">
                    {isNe ? 'अहिलेसम्म कुनै पाहुनाले फोटो अपलोड गर्नुभएको छैन।' : 'No guest uploads yet.'}
                  </div>
                ) : (
                  <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]" data-testid="couple-guests-list">
                    {guestList.map((g) => {
                      const isRenaming = renamingGuest === g.name;
                      const isConfirmDel = confirmDeleteGuest === g.name;
                      return (
                        <div
                          key={g.name}
                          data-testid={`couple-guest-row-${g.name}`}
                          className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-full bg-[#0071E3]/12 text-[#0071E3] dark:text-[#2997FF] font-semibold text-[14px] flex items-center justify-center shrink-0">
                              {(g.name || 'G').slice(0, 1).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              {isRenaming ? (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={renameDraft}
                                    onChange={(e) => setRenameDraft(e.target.value)}
                                    data-testid="rename-guest-input"
                                    className="min-h-[32px] px-2.5 rounded-lg bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                                    autoFocus
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleRenameGuest(g.name)}
                                    className="min-h-[32px] px-3 rounded-full bg-[#0071E3] text-white text-[11.5px] font-semibold cursor-pointer"
                                  >
                                    {isNe ? 'सेभ' : 'Save'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setRenamingGuest(null)}
                                    className="min-h-[32px] px-2.5 rounded-full bg-black/[0.05] dark:bg-white/[0.1] text-[11.5px] cursor-pointer"
                                  >
                                    {isNe ? 'रद्द' : 'Cancel'}
                                  </button>
                                </div>
                              ) : (
                                <p className="text-[14.5px] font-semibold truncate">{g.name}</p>
                              )}
                              <p className="text-[12px] text-[#86868B] tabular-nums">
                                {g.photo_count} {isNe ? 'फोटो' : 'photos'} · {g.published_count}{' '}
                                {isNe ? 'लाइभ' : 'live'} · {g.hearts_count} {isNe ? 'माया' : 'hearts'}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {!isRenaming && !isConfirmDel && (
                              <>
                                <button
                                  type="button"
                                  data-testid={`guest-rename-btn-${g.name}`}
                                  onClick={() => {
                                    setRenamingGuest(g.name);
                                    setRenameDraft(g.name);
                                  }}
                                  className="min-h-[32px] px-3 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-black/[0.08] text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer transition"
                                >
                                  <Pencil className="w-3 h-3" /> {isNe ? 'नाम बदल्नु' : 'Rename'}
                                </button>
                                <button
                                  type="button"
                                  disabled={!!busyKey}
                                  data-testid={`guest-hide-all-btn-${g.name}`}
                                  onClick={() => handleHideGuestUploads(g.name)}
                                  className="min-h-[32px] px-3 rounded-full bg-[#FF9500]/12 hover:bg-[#FF9500]/22 text-[#B25000] dark:text-[#FF9F0A] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                                >
                                  <EyeOff className="w-3 h-3" /> {isNe ? 'सबै लुकाउनु' : 'Hide All'}
                                </button>
                                <button
                                  type="button"
                                  data-testid={`guest-delete-all-btn-${g.name}`}
                                  onClick={() => setConfirmDeleteGuest(g.name)}
                                  className="min-h-[32px] px-3 rounded-full bg-[#FF3B30]/10 hover:bg-[#FF3B30]/20 text-[#D70015] dark:text-[#FF453A] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                                >
                                  <Trash2 className="w-3 h-3" /> {isNe ? 'सबै हटाउनु' : 'Delete All'}
                                </button>
                              </>
                            )}
                            {isConfirmDel && (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyKey === `del-guest-${g.name}`}
                                  data-testid={`guest-confirm-delete-btn-${g.name}`}
                                  onClick={() => handleDeleteGuestUploads(g.name)}
                                  className="min-h-[32px] px-3.5 rounded-full bg-[#FF3B30] text-white text-[12px] font-semibold cursor-pointer"
                                >
                                  {busyKey === `del-guest-${g.name}`
                                    ? '...'
                                    : isNe
                                      ? 'पक्का हटाउनुहोस्'
                                      : 'Confirm Delete'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteGuest(null)}
                                  className="min-h-[32px] px-3 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-medium cursor-pointer"
                                >
                                  {isNe ? 'रद्द' : 'Cancel'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB 4: BLESSINGS MODERATION */}
            {activeTab === 'blessings' && (
              <section
                className="rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                data-testid="couple-blessings-section"
              >
                <div className="px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
                  <div>
                    <h3 className="text-[17px] font-semibold tracking-[-0.015em]">
                      {isNe ? `शुभकामना सन्देशहरू (${blessingsList.length})` : `Eternal Blessings (${blessingsList.length})`}
                    </h3>
                    <p className="text-[12.5px] text-[#86868B]">
                      {isNe
                        ? 'पाहुनाहरूले लेख्नुभएको सबै सन्देश यहाँ पढ्न र आवश्यक परे हटाउन सक्नुहुन्छ।'
                        : 'Review every note sealed in your guestbook and remove any unwanted entries.'}
                    </p>
                  </div>
                </div>

                {blessingsList.length === 0 ? (
                  <div className="py-12 px-6 text-center text-[13.5px] text-[#86868B]">
                    {isNe ? 'अहिलेसम्म कुनै शुभकामना सन्देश आएको छैन।' : 'No blessings posted yet.'}
                  </div>
                ) : (
                  <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]" data-testid="couple-blessings-list">
                    {blessingsList.map((b) => {
                      const isConfirming = confirmDeleteBlessing === b.id;
                      return (
                        <article
                          key={b.id}
                          data-testid={`couple-blessing-row-${b.id}`}
                          className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                        >
                          <div className="space-y-2 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#86868B]">
                              <span className="font-semibold uppercase tracking-[0.12em]">
                                {b.tag || 'Blessing'}
                              </span>
                              <span>·</span>
                              <span className="tabular-nums">{formatShortDate(b.created_at)}</span>
                              {(b.hearts || 0) > 0 && (
                                <>
                                  <span>·</span>
                                  <span className="inline-flex items-center gap-1 text-rose-500 font-semibold">
                                    <Heart className="w-3 h-3 fill-rose-500" /> {b.hearts}
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="editorial-serif text-[15.5px] leading-relaxed text-[#1D1D1F] dark:text-[#F5F5F7] whitespace-pre-wrap break-words">
                              {b.message}
                            </p>
                            <p className="editorial-serif italic text-[13.5px] text-[#6E6E73] dark:text-[#A1A1A6]">
                              — {b.author_name}
                            </p>
                          </div>

                          <div className="shrink-0 flex items-center gap-1.5">
                            {isConfirming ? (
                              <>
                                <button
                                  type="button"
                                  disabled={busyKey === `del-blessing-${b.id}`}
                                  data-testid={`confirm-delete-blessing-${b.id}`}
                                  onClick={() => handleDeleteBlessing(b.id)}
                                  className="min-h-[32px] px-3.5 rounded-full bg-[#FF3B30] text-white text-[12px] font-semibold cursor-pointer"
                                >
                                  {busyKey === `del-blessing-${b.id}` ? '...' : isNe ? 'हटाउनुहोस्' : 'Confirm'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteBlessing(null)}
                                  className="min-h-[32px] px-3 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[12px] cursor-pointer"
                                >
                                  {isNe ? 'रद्द' : 'Cancel'}
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                data-testid={`delete-blessing-btn-${b.id}`}
                                onClick={() => setConfirmDeleteBlessing(b.id)}
                                className="min-h-[32px] px-3 rounded-full bg-[#FF3B30]/10 hover:bg-[#FF3B30]/20 text-[#D70015] dark:text-[#FF453A] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> {isNe ? 'हटाउनु' : 'Delete'}
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB 5: SHARE, QR PACK & CONCIERGE */}
            {activeTab === 'share' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4" data-testid="couple-share-section">
                <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <div className="px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.08]">
                    <h3 className="text-[17px] font-semibold tracking-[-0.015em] flex items-center gap-2">
                      <Share2 className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
                      <span>{isNe ? 'सजिलो सेयर लिङ्कहरू' : 'Clean Guest Links'}</span>
                    </h3>
                    <p className="text-[12.5px] text-[#86868B] mt-0.5">
                      {isNe
                        ? 'पाहुनाहरूलाई व्हाट्सएप वा विवाह कार्डमा पठाउन मिल्ने छोटा लिङ्कहरू।'
                        : 'Short, memorable links ready for wedding invitations, WhatsApp groups, and QR cards.'}
                    </p>
                  </div>
                  <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
                    {shareLinks.map((item) => {
                      const isCopied = copiedUrl === item.full;
                      return (
                        <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold">{item.label}</p>
                            <p className="text-[12px] text-[#86868B]">{item.desc}</p>
                            <p className="text-[12px] font-mono font-semibold text-[#0071E3] dark:text-[#2997FF] mt-0.5 truncate">
                              {item.path}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCopy(item.full)}
                              className="min-h-[34px] px-3 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-black/[0.09] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-[#34C759]" />
                                  <span>{isNe ? 'कपी भयो' : 'Copied'}</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>{isNe ? 'कपी' : 'Copy'}</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(item.path)}
                              className="w-8 h-8 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-black/[0.09] flex items-center justify-center cursor-pointer transition"
                              aria-label={`Open ${item.label}`}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <div className="lg:col-span-5 space-y-4">
                  {/* A4 Printable QR Pack */}
                  <div className="rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] p-5 space-y-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#0071E3] dark:text-[#2997FF]">
                      <QrCode className="w-4 h-4" />
                      <span>{isNe ? 'प्रिन्ट गर्न मिल्ने QR कार्ड' : 'Printable Table Cards'}</span>
                    </div>
                    <h4 className="text-[17px] font-semibold tracking-[-0.015em]">
                      {isNe ? 'A4 प्रिन्ट गर्न मिल्ने QR प्याक' : 'A4 Printable QR Pack'}
                    </h4>
                    <p className="text-[12.5px] text-[#86868B] leading-relaxed">
                      {isNe
                        ? 'भेन्युका हरेक टेबलमा राख्न मिल्ने आकर्षक A4 QR कार्डहरू सिधै प्रिन्ट वा PDF सेभ गर्नुहोस्।'
                        : 'Print ready-to-frame table cards so guests scan once with their phone camera and start sharing.'}
                    </p>
                    {routeKey && (
                      <button
                        type="button"
                        onClick={() => navigate(`/w/${routeKey}/manage`)}
                        className="w-full min-h-[40px] px-4 rounded-xl bg-[#1D1D1F] dark:bg-white text-white dark:text-black text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition hover:opacity-90"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>{isNe ? 'QR प्रिन्ट प्याक खोल्नुहोस्' : 'Open Printable QR Pack'}</span>
                      </button>
                    )}
                  </div>

                  {/* WhatsApp Concierge Support */}
                  <div className="rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] p-5 space-y-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#25D366]">
                      <MessageCircle className="w-4 h-4" />
                      <span>{isNe ? 'वेडक्याम सहायता' : 'WedCam Concierge'}</span>
                    </div>
                    <h4 className="text-[17px] font-semibold tracking-[-0.015em]">
                      {isNe ? 'तुरुन्त व्हाट्सएप सहायता' : 'Need Help with Your Album?'}
                    </h4>
                    <p className="text-[12.5px] text-[#86868B] leading-relaxed">
                      {isNe
                        ? 'प्रोजेक्टर सेटअप, QR कार्ड वा फुल HD डाउनलोडको लागि सिधै म्यासेज गर्नुहोस्।'
                        : 'Message our concierge directly for projector setup, custom table cards, or full HD archive help.'}
                    </p>
                    <a
                      href={supportWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="couple-studio-whatsapp-support"
                      className="w-full min-h-[40px] px-4 rounded-xl bg-[#25D366] hover:bg-[#20BD5A] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 no-underline transition"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp 9768530353</span>
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Fullscreen Lightbox Preview Modal */}
      {activePreviewPhoto && previewIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl text-white flex flex-col justify-between p-4"
          data-testid="couple-photo-lightbox"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">{activePreviewPhoto.uploader_name}</p>
              <p className="text-xs text-white/60 tabular-nums">
                {activePreviewPhoto.moment || 'Reception'} · {previewIndex + 1} / {displayedPhotos.length}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {activePreviewPhoto.status !== 'published' ? (
                <button
                  type="button"
                  onClick={() => handleBulkCurate('published', [activePreviewPhoto.id])}
                  className="min-h-[34px] px-3.5 rounded-full bg-[#34C759] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> {isNe ? 'लाइभ' : 'Publish'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleBulkCurate('hidden', [activePreviewPhoto.id])}
                  className="min-h-[34px] px-3.5 rounded-full bg-white/15 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" /> {isNe ? 'लुकाउनु' : 'Hide'}
                </button>
              )}
              <a
                href={`/api/photos/${activePreviewPhoto.id}/file${activePreviewPhoto.hd_status === 'done' ? '?tier=hd' : ''}`}
                download={`wedding-${activePreviewPhoto.id.slice(0, 8)}.${mediaDownloadExt(activePreviewPhoto)}`}
                className="min-h-[34px] px-3.5 rounded-full bg-white text-black text-xs font-semibold inline-flex items-center gap-1 no-underline"
              >
                <Download className="w-3.5 h-3.5" /> {isNe ? 'डाउनलोड' : 'Download'}
              </a>
              <button
                type="button"
                onClick={() => handleBulkCurate('deleted', [activePreviewPhoto.id])}
                className="w-8 h-8 rounded-full bg-[#FF3B30]/25 hover:bg-[#FF3B30] text-white flex items-center justify-center cursor-pointer"
                aria-label="Delete photo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewIndex(null)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="relative flex-1 flex items-center justify-center my-4 overflow-hidden">
            {previewIndex > 0 && (
              <button
                type="button"
                onClick={() => setPreviewIndex(previewIndex - 1)}
                className="absolute left-2 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            {activePreviewPhoto.media_type === 'video' ? (
              <video
                src={`/api/photos/${activePreviewPhoto.id}/file`}
                controls
                playsInline
                autoPlay
                className="max-h-[78dvh] max-w-full object-contain rounded-2xl bg-black"
              />
            ) : (
              <img
                src={`/api/photos/${activePreviewPhoto.id}/file`}
                alt={`Photo by ${activePreviewPhoto.uploader_name}`}
                className="max-h-[78dvh] max-w-full object-contain rounded-2xl"
              />
            )}
            {previewIndex < displayedPhotos.length - 1 && (
              <button
                type="button"
                onClick={() => setPreviewIndex(previewIndex + 1)}
                className="absolute right-2 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                aria-label="Next photo"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          <div className="text-center text-xs text-white/50">
            {weddingTitle}
          </div>
        </div>
      )}
    </div>
  );
};

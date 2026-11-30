import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  Eye,
  EyeOff,
  Trash2,
  CheckCircle2,
  FlaskConical,
  RefreshCw,
  ExternalLink,
  Camera,
  Tv,
  LogOut,
  Search
} from 'lucide-react';
import { GlassBar, GlassCard, PrimaryButton, StateBanner, AppleBackButton } from '../design/components';

interface AdminEventItem {
  id: string;
  name: string;
  couple_names: string;
  event_date: string;
  gallery_state: string;
  guest_count_expected: number;
  price_per_guest: number;
  total_price_npr: number;
  payment_confirmed: boolean;
  test_mode: boolean;
  photo_count: number;
  hd_count: number;
  estimated_mb: number;
  expires_at: string;
  guest_url: string;
  gallery_url: string;
  live_url: string;
  owner_url: string;
}

export const AdminPage: React.FC = () => {
  const navigate = useNavigate();
  const [adminKey, setAdminKey] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [events, setEvents] = useState<AdminEventItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async (keyToUse = '') => {
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = {};
      if (keyToUse) headers['X-Admin-Key'] = keyToUse;
      const res = await fetch('/api/admin/events', { headers });
      const data = (await res.json()) as { events?: AdminEventItem[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Invalid ADMIN_KEY');
      setEvents(data.events || []);
      setUnlocked(true);
    } catch (err) {
      if (keyToUse) setError(err instanceof Error ? err.message : 'Invalid ADMIN_KEY');
      setUnlocked(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents('');
  }, [fetchEvents]);

  const toggleFlag = async (
    eventId: string,
    patch: { payment_confirmed?: boolean; test_mode?: boolean }
  ) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (adminKey) headers['X-Admin-Key'] = adminKey;
    await fetch('/api/admin/events', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ event_id: eventId, ...patch })
    });
    await fetchEvents(adminKey);
  };

  const forceDelete = async (eventId: string) => {
    const headers: Record<string, string> = {};
    if (adminKey) headers['X-Admin-Key'] = adminKey;
    await fetch(`/api/admin/events?event_id=${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
      headers
    });
    await fetchEvents(adminKey);
  };

  const handleLogout = async () => {
    await fetch('/api/admin/events?logout=1', { method: 'DELETE' });
    setUnlocked(false);
    setAdminKey('');
    setEvents([]);
  };

  const filteredEvents = events.filter(
    (e) =>
      !searchQuery.trim() ||
      e.couple_names.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.id.includes(searchQuery.toLowerCase())
  );

  const totalStorageMB = Math.round(events.reduce((a, e) => a + e.estimated_mb, 0) * 10) / 10;
  const totalPhotos = events.reduce((a, e) => a + e.photo_count, 0);
  const totalRevenueNpr = events
    .filter((e) => e.payment_confirmed)
    .reduce((a, e) => a + e.total_price_npr, 0);

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7]">
      <GlassBar className="px-5 py-3 flex items-center justify-between sticky top-0 z-20">
        <AppleBackButton to="/" label="Home" />
        <h1 className="font-semibold text-[16px] tracking-[-0.015em]">Studio Control Plane</h1>
        {unlocked ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchEvents(adminKey)}
              className="min-h-[32px] px-3 rounded-full bg-black/[0.06] dark:bg-white/[0.12] text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[32px] px-2.5 rounded-full bg-black/[0.06] dark:bg-white/[0.12] text-[12px] font-semibold flex items-center cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="w-12" />
        )}
      </GlassBar>

      <main className="flex-1 max-w-5xl w-full mx-auto px-5 py-7 flex flex-col justify-center">
        {!unlocked ? (
          <GlassCard className="max-w-[380px] w-full mx-auto space-y-6 p-7">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-[18px] bg-[#0071E3]/10 dark:bg-[#0071E3]/20 text-[#0071E3] dark:text-[#2997FF] flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-[24px] font-bold tracking-[-0.02em]">Studio Sign In</h2>
              <p className="text-[14px] text-[#86868B] leading-relaxed">
                Enter your master studio key to manage wedding albums, R2 storage, and billing gates.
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
                if (adminKey) fetchEvents(adminKey);
              }}
              className="space-y-3"
            >
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  placeholder="Studio Admin Key"
                  data-testid="admin-key-input"
                  className="w-full min-h-[48px] pl-4 pr-11 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[15px] focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white cursor-pointer"
                  aria-label="Toggle key visibility"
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
                {loading ? 'Signing In...' : 'Sign In'}
              </PrimaryButton>

              {window.location.hostname === 'localhost' && (
                <button
                  type="button"
                  onClick={() => {
                    const devKey = 'super-secret-admin-key-nepal-2026';
                    setAdminKey(devKey);
                    fetchEvents(devKey);
                  }}
                  data-testid="admin-dev-quickfill-btn"
                  className="w-full min-h-[38px] rounded-xl text-[13px] font-medium text-[#0071E3] dark:text-[#2997FF] hover:underline cursor-pointer"
                >
                  Sign In with Local Dev Key
                </button>
              )}
            </form>
          </GlassCard>
        ) : (
          <div className="space-y-6 self-start w-full">
            {/* Studio Metrics Bento Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <GlassCard className="p-4 space-y-1">
                <p className="text-[12px] font-medium text-[#86868B]">Active Albums</p>
                <p className="text-[26px] font-bold tracking-[-0.02em]">{events.length}</p>
              </GlassCard>
              <GlassCard className="p-4 space-y-1">
                <p className="text-[12px] font-medium text-[#86868B]">Photos Stored</p>
                <p className="text-[26px] font-bold tracking-[-0.02em]">{totalPhotos}</p>
              </GlassCard>
              <GlassCard className="p-4 space-y-1">
                <p className="text-[12px] font-medium text-[#86868B]">Cloudflare R2</p>
                <p className="text-[26px] font-bold tracking-[-0.02em]">{totalStorageMB} MB</p>
              </GlassCard>
              <GlassCard className="p-4 space-y-1">
                <p className="text-[12px] font-medium text-[#86868B]">Confirmed Revenue</p>
                <p className="text-[26px] font-bold tracking-[-0.02em] text-[#34C759]">NPR {totalRevenueNpr}</p>
              </GlassCard>
            </div>

            {/* Search Bar */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#86868B] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter albums by couple name or ID..."
                className="w-full min-h-[44px] pl-10 pr-4 rounded-[16px] bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.09] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
              />
            </div>

            {filteredEvents.length === 0 ? (
              <StateBanner type="empty" title="No matching wedding albums" />
            ) : (
              <div className="space-y-3" data-testid="admin-events-list">
                {filteredEvents.map((ev) => (
                  <GlassCard
                    key={ev.id}
                    data-testid={`admin-event-row-${ev.id}`}
                    className="space-y-4 p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-[18px] tracking-[-0.015em]">{ev.couple_names}</span>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full uppercase tracking-wide ${
                              ev.gallery_state === 'published'
                                ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]'
                                : 'bg-black/[0.06] dark:bg-white/[0.12] text-[#86868B]'
                            }`}
                          >
                            {ev.gallery_state}
                          </span>
                        </div>
                        <p className="text-[13px] text-[#86868B]">
                          {ev.name} • Wedding Date: {ev.event_date} • Auto-Purge: {ev.expires_at.slice(0, 10)}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-[12px] font-medium">
                          <span>{ev.photo_count} Photos ({ev.hd_count} HD)</span>
                          <span className="text-[#86868B]">•</span>
                          <span>{ev.estimated_mb} MB R2</span>
                          <span className="text-[#86868B]">•</span>
                          <span className="text-[#0071E3] dark:text-[#2997FF]">
                            {ev.guest_count_expected} guests × NPR {ev.price_per_guest} = NPR {ev.total_price_npr}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          data-testid={`toggle-payment-btn-${ev.id}`}
                          onClick={() => toggleFlag(ev.id, { payment_confirmed: !ev.payment_confirmed })}
                          className={`min-h-[34px] px-3.5 rounded-full text-[12px] font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                            ev.payment_confirmed
                              ? 'bg-[#34C759] text-white'
                              : 'bg-black/[0.06] dark:bg-white/[0.1] text-[#86868B]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {ev.payment_confirmed ? 'Payment Confirmed' : 'Unpaid'}
                        </button>
                        <button
                          type="button"
                          data-testid={`toggle-testmode-btn-${ev.id}`}
                          onClick={() => toggleFlag(ev.id, { test_mode: !ev.test_mode })}
                          className={`min-h-[34px] px-3.5 rounded-full text-[12px] font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                            ev.test_mode
                              ? 'bg-[#0071E3] text-white'
                              : 'bg-black/[0.06] dark:bg-white/[0.1] text-[#86868B]'
                          }`}
                        >
                          <FlaskConical className="w-3.5 h-3.5" />
                          {ev.test_mode ? 'Test Mode ON' : 'Test Mode OFF'}
                        </button>
                        <button
                          type="button"
                          data-testid={`force-delete-btn-${ev.id}`}
                          onClick={() => forceDelete(ev.id)}
                          className="min-h-[34px] px-3 rounded-full bg-[#FF3B30]/12 hover:bg-[#FF3B30]/20 text-[#D70015] dark:text-[#FF453A] text-[12px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Force Delete
                        </button>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(ev.owner_url)}
                        className="min-h-[34px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-black/[0.08] text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#2997FF]" /> Owner Curation
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(ev.gallery_url)}
                        className="min-h-[34px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-black/[0.08] text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#2997FF]" /> Guest Album
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(ev.live_url)}
                        className="min-h-[34px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-black/[0.08] text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Tv className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#2997FF]" /> Live Projector Wall
                      </button>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

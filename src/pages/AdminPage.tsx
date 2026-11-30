import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  Eye,
  EyeOff,
  Trash2,
  CheckCircle,
  FlaskConical,
  RefreshCw,
  ExternalLink,
  Camera,
  Tv,
  LogOut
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
      if (keyToUse) {
        setError(err instanceof Error ? err.message : 'Invalid ADMIN_KEY');
      }
      setUnlocked(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Auto-check HttpOnly admin session cookie on mount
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

  const totalStorageMB = Math.round(events.reduce((a, e) => a + e.estimated_mb, 0) * 10) / 10;
  const totalRevenueNpr = events
    .filter((e) => e.payment_confirmed)
    .reduce((a, e) => a + e.total_price_npr, 0);

  return (
    <div className="min-h-dvh flex flex-col bg-[#F2F2F7] dark:bg-[#000000] text-[#1C1C1E] dark:text-white">
      <GlassBar className="px-4 py-2.5 flex items-center justify-between sticky top-0 z-20">
        <AppleBackButton to="/" label="Home" />
        <h1 className="font-semibold text-[16px] tracking-[-0.01em]">Studio Admin</h1>
        {unlocked ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchEvents(adminKey)}
              className="min-h-[34px] px-3 rounded-full bg-black/[0.06] dark:bg-white/[0.12] text-xs font-medium flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[34px] px-2.5 rounded-full bg-black/[0.06] dark:bg-white/[0.12] text-xs font-medium flex items-center cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="w-12" />
        )}
      </GlassBar>

      <main className="flex-1 max-w-5xl w-full mx-auto p-5 space-y-5 flex flex-col justify-center">
        {!unlocked ? (
          <GlassCard className="max-w-sm w-full mx-auto space-y-5 p-6">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6 text-[#1C1C1E] dark:text-white" />
              </div>
              <h2 className="text-[22px] font-bold tracking-[-0.02em]">Admin Passcode</h2>
              <p className="text-[14px] text-neutral-500">
                Sign in to manage wedding events, R2 storage, and payment gates.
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
                  placeholder="Enter ADMIN_KEY"
                  data-testid="admin-key-input"
                  className="w-full min-h-[48px] pl-4 pr-11 rounded-[14px] bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[15px] focus:outline-none focus:ring-2 focus:ring-black/20 dark:focus:ring-white/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer"
                  aria-label="Toggle key visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <PrimaryButton
                type="submit"
                disabled={!adminKey || loading}
                className="w-full"
                data-testid="admin-unlock-btn"
              >
                {loading ? 'Signing In...' : 'Continue'}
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
                  className="w-full min-h-[38px] rounded-xl text-[13px] font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                >
                  Use Local Dev Passcode
                </button>
              )}
            </form>
          </GlassCard>
        ) : (
          <div className="space-y-5 self-start w-full">
            {/* KPI Summary Row */}
            <div className="grid grid-cols-3 gap-3.5">
              <GlassCard className="p-4">
                <p className="text-[12px] font-medium text-neutral-500">Total Weddings</p>
                <p className="text-[24px] font-bold tracking-tight mt-0.5">{events.length}</p>
              </GlassCard>
              <GlassCard className="p-4">
                <p className="text-[12px] font-medium text-neutral-500">R2 Bucket Usage</p>
                <p className="text-[24px] font-bold tracking-tight mt-0.5">{totalStorageMB} MB</p>
              </GlassCard>
              <GlassCard className="p-4">
                <p className="text-[12px] font-medium text-neutral-500">Confirmed Revenue</p>
                <p className="text-[24px] font-bold tracking-tight mt-0.5">NPR {totalRevenueNpr}</p>
              </GlassCard>
            </div>

            {events.length === 0 ? (
              <StateBanner type="empty" title="No wedding events created yet" />
            ) : (
              <div className="space-y-3" data-testid="admin-events-list">
                {events.map((ev) => (
                  <GlassCard
                    key={ev.id}
                    data-testid={`admin-event-row-${ev.id}`}
                    className="space-y-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[17px] tracking-[-0.01em]">{ev.couple_names}</span>
                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-black/[0.06] dark:bg-white/[0.12] uppercase">
                            {ev.gallery_state}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-500">
                          {ev.event_date} • Expires {ev.expires_at.slice(0, 10)} • {ev.photo_count} photos ({ev.hd_count} HD) • {ev.estimated_mb} MB
                        </p>
                        <p className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                          Billing: {ev.guest_count_expected} guests × NPR {ev.price_per_guest} = NPR {ev.total_price_npr}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          data-testid={`toggle-payment-btn-${ev.id}`}
                          onClick={() => toggleFlag(ev.id, { payment_confirmed: !ev.payment_confirmed })}
                          className={`min-h-[36px] px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                            ev.payment_confirmed
                              ? 'bg-emerald-600 text-white'
                              : 'bg-black/[0.06] dark:bg-white/[0.1] text-neutral-600 dark:text-neutral-300'
                          }`}
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          {ev.payment_confirmed ? 'Payment Confirmed' : 'Unpaid'}
                        </button>
                        <button
                          type="button"
                          data-testid={`toggle-testmode-btn-${ev.id}`}
                          onClick={() => toggleFlag(ev.id, { test_mode: !ev.test_mode })}
                          className={`min-h-[36px] px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                            ev.test_mode
                              ? 'bg-[#007AFF] text-white'
                              : 'bg-black/[0.06] dark:bg-white/[0.1] text-neutral-600 dark:text-neutral-300'
                          }`}
                        >
                          <FlaskConical className="w-3.5 h-3.5" />
                          {ev.test_mode ? 'Test Mode ON' : 'Test Mode OFF'}
                        </button>
                        <button
                          type="button"
                          data-testid={`force-delete-btn-${ev.id}`}
                          onClick={() => forceDelete(ev.id)}
                          className="min-h-[36px] px-3 rounded-full bg-[#FF3B30]/15 text-[#D70015] dark:text-[#FF453A] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Force Delete
                        </button>
                      </div>
                    </div>

                    {/* Quick Jump Actions */}
                    <div className="pt-2.5 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(ev.owner_url)}
                        className="min-h-[34px] px-3 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Owner Curation
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(ev.gallery_url)}
                        className="min-h-[34px] px-3 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" /> Guest Album
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(ev.live_url)}
                        className="min-h-[34px] px-3 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Tv className="w-3.5 h-3.5" /> Live Projector Wall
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

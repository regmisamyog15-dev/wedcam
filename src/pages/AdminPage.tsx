import React, { useState } from 'react';
import { Trash2, CheckCircle, FlaskConical, RefreshCw } from 'lucide-react';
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
}

export const AdminPage: React.FC = () => {
  const [adminKey, setAdminKey] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [events, setEvents] = useState<AdminEventItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = async (keyToUse = adminKey) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/events', {
        headers: { 'X-Admin-Key': keyToUse }
      });
      const data = (await res.json()) as { events?: AdminEventItem[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Invalid ADMIN_KEY');
      setEvents(data.events || []);
      setUnlocked(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin request failed');
      setUnlocked(false);
    } finally {
      setLoading(false);
    }
  };

  const toggleFlag = async (
    eventId: string,
    patch: { payment_confirmed?: boolean; test_mode?: boolean }
  ) => {
    await fetch('/api/admin/events', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Key': adminKey
      },
      body: JSON.stringify({ event_id: eventId, ...patch })
    });
    await fetchEvents();
  };

  const forceDelete = async (eventId: string) => {
    await fetch(`/api/admin/events?event_id=${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
      headers: { 'X-Admin-Key': adminKey }
    });
    await fetchEvents();
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#F2F2F7] dark:bg-[#000000] text-[#1C1C1E] dark:text-white">
      <GlassBar className="px-4 py-2.5 flex items-center justify-between">
        <AppleBackButton to="/" label="Home" />
        <h1 className="font-semibold text-[16px] tracking-[-0.01em]">Admin</h1>
        {unlocked ? (
          <button
            type="button"
            onClick={() => fetchEvents()}
            className="min-h-[36px] px-3 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        ) : <div className="w-12" />}
      </GlassBar>

      <main className="flex-1 max-w-5xl w-full mx-auto p-5 space-y-5">
        {!unlocked ? (
          <GlassCard className="max-w-md mx-auto space-y-4 my-10">
            <h2 className="text-xl font-bold">Enter Super-Admin Key</h2>
            {error && (
              <div className="p-3 rounded-xl bg-red-500/15 text-red-600 dark:text-red-300 text-sm">
                {error}
              </div>
            )}
            <input
              type="password"
              value={adminKey}
              onChange={(e) => setAdminKey(e.target.value)}
              placeholder="ADMIN_KEY header secret"
              data-testid="admin-key-input"
              className="w-full min-h-[48px] px-4 rounded-xl bg-white dark:bg-neutral-800 border border-black/15"
            />
            <PrimaryButton
              type="button"
              disabled={!adminKey || loading}
              onClick={() => fetchEvents(adminKey)}
              className="w-full"
              data-testid="admin-unlock-btn"
            >
              {loading ? 'Verifying...' : 'Unlock Super-Admin'}
            </PrimaryButton>
          </GlassCard>
        ) : events.length === 0 ? (
          <StateBanner type="empty" title="No wedding events created yet" />
        ) : (
          <div className="space-y-3" data-testid="admin-events-list">
            {events.map((ev) => (
              <GlassCard
                key={ev.id}
                data-testid={`admin-event-row-${ev.id}`}
                className="flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base">{ev.couple_names}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 uppercase">
                      {ev.gallery_state}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500">
                    Date: {ev.event_date} • Expires: {ev.expires_at.slice(0, 10)} • Photos:{' '}
                    {ev.photo_count} ({ev.hd_count} HD) • Storage: {ev.estimated_mb} MB
                  </p>
                  <p className="text-xs font-mono text-[#C97A63]">
                    Price Gate: {ev.guest_count_expected} guests × NPR {ev.price_per_guest} = NPR{' '}
                    {ev.total_price_npr}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid={`toggle-payment-btn-${ev.id}`}
                    onClick={() =>
                      toggleFlag(ev.id, { payment_confirmed: !ev.payment_confirmed })
                    }
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      ev.payment_confirmed
                        ? 'bg-emerald-600 text-white'
                        : 'bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    <CheckCircle className="w-4 h-4" />
                    {ev.payment_confirmed ? 'Payment Confirmed' : 'Unpaid'}
                  </button>

                  <button
                    type="button"
                    data-testid={`toggle-testmode-btn-${ev.id}`}
                    onClick={() => toggleFlag(ev.id, { test_mode: !ev.test_mode })}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      ev.test_mode
                        ? 'bg-blue-600 text-white'
                        : 'bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    <FlaskConical className="w-4 h-4" />
                    {ev.test_mode ? 'Test Mode ON' : 'Test Mode OFF'}
                  </button>

                  <button
                    type="button"
                    data-testid={`force-delete-btn-${ev.id}`}
                    onClick={() => forceDelete(ev.id)}
                    className="min-h-[40px] px-3.5 rounded-xl bg-red-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" /> Force Delete
                  </button>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

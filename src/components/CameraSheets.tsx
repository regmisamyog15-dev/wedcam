import React, { useState } from 'react';
import { useI18n } from '../lib/i18n';
import { getStoredSession, lockDeviceIdentity, saveStoredSession } from '../lib/session';
import { uploadHdOriginalsForEvent } from '../lib/uploadEngine';
import { ELDER_KINSHIP_CHIPS } from '../lib/elderHelper';

export const SendHdModalSheet: React.FC<{
  eventId: string;
  hdCount: number;
  hdTotalMB: number;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}> = ({ eventId, hdCount, hdTotalMB, onClose, onRefresh }) => {
  const { t } = useI18n();
  const [wifiOnly, setWifiOnly] = useState(true);
  const [hdProgress, setHdProgress] = useState<{ done: number; total: number } | null>(null);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-4"
      data-testid="send-hd-sheet"
    >
      <div className="w-full max-w-sm rounded-3xl bg-neutral-900 border border-white/15 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{t('sendHdTitle')}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-neutral-400 hover:text-white cursor-pointer"
          >
            Close
          </button>
        </div>
        <p className="text-xs text-neutral-400">{t('sendHdSubtitle')}</p>
        <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-between text-sm">
          <span>Pending HD Originals</span>
          <span className="font-mono font-semibold" data-testid="hd-pending-summary">
            {hdCount} photos ({hdTotalMB} MB)
          </span>
        </div>
        <label className="flex items-center justify-between text-sm cursor-pointer">
          <span>{t('wifiOnly')}</span>
          <input
            type="checkbox"
            checked={wifiOnly}
            onChange={(e) => setWifiOnly(e.target.checked)}
            className="w-5 h-5 accent-[#C97A63]"
          />
        </label>
        {hdProgress && (
          <div className="text-xs text-emerald-400 font-mono">
            Uploaded {hdProgress.done} / {hdProgress.total} HD originals
          </div>
        )}
        <button
          type="button"
          data-testid="trigger-send-hd-btn"
          disabled={hdCount === 0}
          onClick={async () => {
            await uploadHdOriginalsForEvent(eventId, (done, total) => setHdProgress({ done, total }));
            await onRefresh();
          }}
          className="w-full min-h-[48px] rounded-2xl bg-[#C97A63] text-white font-semibold cursor-pointer disabled:opacity-40"
        >
          Send {hdCount} HD Originals Now
        </button>
      </div>
    </div>
  );
};

export const FallbackNameSheet: React.FC<{
  eventId: string;
  guestName: string;
  setGuestName: (n: string) => void;
  onSaved: () => void;
}> = ({ eventId, guestName, setGuestName, onSaved }) => {
  const { lang, t } = useI18n();
  const [saving, setSaving] = useState(false);

  const saveAndClose = async (nameVal: string) => {
    const clean = nameVal.trim() || (lang === 'ne' ? 'पाहुना' : 'Wedding Guest');
    const locked = lockDeviceIdentity(clean);
    setGuestName(locked.displayName);
    setSaving(true);
    const existing = getStoredSession(eventId);
    const activeToken = existing?.token || '';
    let finalToken = activeToken;
    let finalSessionId = existing?.sessionId && existing.sessionId !== 'local' ? existing.sessionId : locked.deviceId;

    if (activeToken) {
      try {
        const res = await fetch(`/api/events/${eventId}/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            display_name: locked.displayName,
            token: activeToken,
            consent_face: existing?.consentFace || false,
            device_id: locked.deviceId
          })
        });
        if (res.ok) {
          const data = (await res.json()) as { install_token?: string; session_id?: string };
          if (data.install_token) finalToken = data.install_token;
          if (data.session_id) finalSessionId = data.session_id;
        }
      } catch {
        // Offline fallback: save locally so guest can shoot immediately
      }
    }

    saveStoredSession({
      eventId,
      token: finalToken,
      displayName: locked.displayName,
      sessionId: finalSessionId,
      consentFace: existing?.consentFace || false
    });
    setSaving(false);
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-neutral-900 border border-white/15 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{t('yourNameLabel')}</h2>
          <button
            type="button"
            onClick={() => saveAndClose(guestName)}
            className="text-xs text-white/60 hover:text-white cursor-pointer"
          >
            {lang === 'ne' ? 'छोड्नुहोस् (Skip)' : 'Skip'}
          </button>
        </div>

        {/* 1-Tap Guest Group Chips so guests of all ages can tap instead of typing */}
        <div className="flex flex-wrap gap-1.5">
          {ELDER_KINSHIP_CHIPS.map((c) => {
            const val = lang === 'ne' ? c.valueNe : c.valueEn;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => saveAndClose(val)}
                className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-[#0071E3] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>{c.emoji}</span>
                <span>{lang === 'ne' ? c.ne : c.en}</span>
              </button>
            );
          })}
        </div>

        <input
          type="text"
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
          placeholder={t('yourNamePlaceholder')}
          data-testid="fallback-name-input"
          className="w-full min-h-[48px] px-4 rounded-xl bg-neutral-800 border border-white/15 text-white"
        />
        <button
          type="button"
          disabled={saving}
          onClick={() => saveAndClose(guestName)}
          data-testid="fallback-name-save-btn"
          className="w-full min-h-[48px] rounded-xl bg-[#0071E3] text-white font-semibold cursor-pointer disabled:opacity-60"
        >
          {saving ? '...' : t('continueToCamera')}
        </button>
      </div>
    </div>
  );
};

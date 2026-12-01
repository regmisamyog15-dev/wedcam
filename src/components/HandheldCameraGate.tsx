import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import { Smartphone, Tablet, Copy, Check, Images, Sparkles, Camera } from 'lucide-react';
import { GlassBar, GlassCard, AppleBackButton, LanguageToggle } from '../design/components';
import { useI18n } from '../lib/i18n';
import { absorbUrlTokens, getStoredSession } from '../lib/session';

export const HandheldCameraGate: React.FC<{
  eventId: string;
  onContinueDesktop?: () => void;
}> = ({ eventId, onContinueDesktop }) => {
  const navigate = useNavigate();
  const { lang } = useI18n();
  const isNe = lang === 'ne';

  const [coupleNames, setCoupleNames] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const { token: urlToken } = absorbUrlTokens(eventId);
  const stored = getStoredSession(eventId);
  const activeToken = urlToken || stored?.token || '';
  const phoneEntryUrl = `${window.location.origin}/e/${eventId}${activeToken ? `?t=${encodeURIComponent(activeToken)}` : ''}`;

  useEffect(() => {
    QRCode.toDataURL(phoneEntryUrl, {
      width: 260,
      margin: 2,
      color: { dark: '#1D1D1F', light: '#FFFFFF' }
    })
      .then(setQrDataUrl)
      .catch(() => {});

    fetch(`/api/events/${eventId}${activeToken ? `?t=${encodeURIComponent(activeToken)}` : ''}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ event?: { couple_names?: string } }>) : null))
      .then((data) => {
        if (data?.event?.couple_names) setCoupleNames(data.event.couple_names);
      })
      .catch(() => {});
  }, [eventId, activeToken, phoneEntryUrl]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(phoneEntryUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard restrictions
    }
  };

  return (
    <div
      className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7]"
      data-testid="handheld-camera-gate"
    >
      <GlassBar className="px-5 py-3 flex items-center justify-between sticky top-0 z-20">
        <AppleBackButton to={`/e/${eventId}`} label={isNe ? 'पछाडि' : 'Back'} />
        <span className="text-[14px] font-semibold tracking-[-0.01em] truncate max-w-[200px]">
          {coupleNames || (isNe ? 'डिजिटल फोटो हल' : 'Digital Photo Hall')}
        </span>
        <LanguageToggle />
      </GlassBar>

      <main className="flex-1 flex items-center justify-center p-5">
        <GlassCard className="w-full max-w-md p-7 text-center space-y-6">
          {/* Handheld Device Icon Pill */}
          <div className="flex flex-col items-center gap-3">
            <div className="w-16 h-16 rounded-[22px] bg-gradient-to-tr from-[#0071E3] via-[#5856D6] to-[#AF52DE] text-white flex items-center justify-center shadow-lg">
              <div className="flex items-end gap-0.5">
                <Smartphone className="w-6 h-6" />
                <Tablet className="w-5 h-5 opacity-90" />
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0071E3]/10 dark:bg-[#0071E3]/20 text-[#0071E3] dark:text-[#2997FF] text-[12px] font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              {isNe ? 'फोन र ट्याब्लेटको लागि मात्र' : 'Phones & Tablets Only'}
            </span>
          </div>

          {/* Polished Heading & Message */}
          <div className="space-y-2.5">
            <h1 className="text-[24px] font-bold tracking-[-0.025em] leading-tight">
              {isNe ? 'आफ्नो फोन वा ट्याब्लेटबाट फोटो खिच्नुहोस्' : 'Open on Your Phone or Tablet'}
            </h1>
            <p className="text-[14px] text-[#6E6E73] dark:text-[#A1A1A6] leading-relaxed">
              {isNe
                ? `यो विवाह क्यामेरा फोन र ट्याब्लेटको लागि उत्कृष्ट बनाइएको छ। तलको QR कोड स्क्यान गर्नुहोस् वा यो लिङ्क आफ्नो फोनमा खोलेर ${coupleNames ? `${coupleNames}को` : 'यो विवाहको'} डिजिटल फोटो हलमा प्रवेश गर्नुहोस्।`
                : `For the best wedding camera experience, continue on your phone or tablet. Scan the QR code below or open this link on your phone to enter ${coupleNames ? `${coupleNames}’s` : 'this wedding’s'} digital photo hall.`}
            </p>
          </div>

          {/* Scannable QR Code Card */}
          <div className="mx-auto w-fit p-4 rounded-[24px] bg-white border border-black/[0.08] shadow-sm space-y-2.5">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Scan to open wedding camera on phone or tablet"
                className="w-52 h-52 rounded-xl block"
                data-testid="handheld-gate-qr"
              />
            ) : (
              <div className="w-52 h-52 rounded-xl bg-neutral-100 animate-pulse" />
            )}
            <p className="text-[11px] font-semibold text-[#6E6E73] uppercase tracking-[0.05em]">
              {isNe ? 'फोनको क्यामेराले स्क्यान गर्नुहोस्' : 'Scan with Phone or Tablet Camera'}
            </p>
          </div>

          {/* Copy Link + Browse Gallery Actions */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handleCopyLink}
              data-testid="handheld-gate-copy-btn"
              className="w-full min-h-[48px] px-4 rounded-2xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>
                {copied
                  ? isNe
                    ? 'लिङ्क कपी भयो — फोनमा पठाउनुहोस्'
                    : 'Link Copied — Open on Your Phone'
                  : isNe
                    ? 'फोनको लागि लिङ्क कपी गर्नुहोस्'
                    : 'Copy Link for Your Phone'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate(`/e/${eventId}/gallery`)}
              data-testid="handheld-gate-open-gallery-btn"
              className="w-full min-h-[46px] px-4 rounded-2xl bg-black/[0.05] dark:bg-white/[0.1] hover:bg-black/[0.08] dark:hover:bg-white/[0.15] text-[14px] font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Images className="w-4 h-4" />
              <span>
                {isNe ? 'डिजिटल फोटो हल (ग्यालरी) हेर्नुहोस्' : 'View Digital Photo Hall Instead'}
              </span>
            </button>

            {onContinueDesktop && (
              <button
                type="button"
                onClick={onContinueDesktop}
                data-testid="handheld-gate-continue-desktop-btn"
                className="w-full min-h-[38px] text-[12px] font-medium text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-white flex items-center justify-center gap-1.5 cursor-pointer pt-1"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>
                  {isNe ? 'यही कम्प्युटर/म्याक क्यामेराबाट फोटो खिच्नुहोस्' : 'Continue with Mac / Laptop Camera'}
                </span>
              </button>
            )}
          </div>
        </GlassCard>
      </main>
    </div>
  );
};

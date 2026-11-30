import React, { useState, useEffect } from 'react';
import { GlassBar, GlassCard, PrimaryButton, AppleBackButton } from '../design/components';
import { isOpfsSupported, requestPersistentStorage } from '../lib/storage';
import { isStandaloneMode } from '../lib/session';

interface CapabilitiesReport {
  userAgent: string;
  standalone: boolean;
  maxResolution: string;
  imageCaptureSupported: boolean;
  torchSupported: boolean;
  zoomSupported: boolean;
  opfsSupported: boolean;
  persistedStorage: boolean;
  storageUsageMB: number;
  storageQuotaMB: number;
  wakeLockSupported: boolean;
  backgroundSyncSupported: boolean;
  connectionType: string;
  saveData: boolean;
}

export const DebugCapabilitiesPage: React.FC = () => {
  const [report, setReport] = useState<CapabilitiesReport | null>(null);
  const [probingCamera, setProbingCamera] = useState(false);

  const runProbe = async (includeCamera: boolean) => {
    if (includeCamera) setProbingCamera(true);
    const opfs = await isOpfsSupported();
    const storage = await requestPersistentStorage();
    const nav = navigator as Navigator & {
      connection?: { effectiveType?: string; saveData?: boolean };
    };

    let maxResolution = 'Not probed (tap Probe Camera)';
    let torchSupported = false;
    let zoomSupported = false;

    if (includeCamera && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment',
            width: { ideal: 4032 },
            height: { ideal: 3024 }
          }
        });
        const track = stream.getVideoTracks()[0];
        if (track) {
          const settings = track.getSettings();
          maxResolution = `${settings.width || 0}x${settings.height || 0}`;
          const caps = (track.getCapabilities ? track.getCapabilities() : {}) as Record<string, unknown>;
          torchSupported = !!caps.torch;
          zoomSupported = !!caps.zoom;
          track.stop();
        }
      } catch (err) {
        maxResolution = `Denied/Unavailable (${err instanceof Error ? err.message : 'err'})`;
      }
    }

    let bgSync = false;
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        bgSync = !!(reg && 'sync' in reg);
      }
    } catch {
      bgSync = false;
    }

    setReport({
      userAgent: navigator.userAgent,
      standalone: isStandaloneMode(),
      maxResolution,
      imageCaptureSupported: 'ImageCapture' in window,
      torchSupported,
      zoomSupported,
      opfsSupported: opfs,
      persistedStorage: storage.persisted,
      storageUsageMB: Math.round((storage.usageBytes / (1024 * 1024)) * 10) / 10,
      storageQuotaMB: Math.round((storage.quotaBytes / (1024 * 1024)) * 10) / 10,
      wakeLockSupported: 'wakeLock' in navigator,
      backgroundSyncSupported: bgSync,
      connectionType: nav.connection?.effectiveType || 'unknown',
      saveData: !!nav.connection?.saveData
    });
    setProbingCamera(false);
  };

  useEffect(() => {
    runProbe(false);
  }, []);

  return (
    <div className="min-h-dvh flex flex-col bg-[#F2F2F7] dark:bg-[#000000] text-[#1C1C1E] dark:text-white">
      <GlassBar className="px-4 py-2.5 flex items-center justify-between">
        <AppleBackButton to="/" label="Home" />
        <h1 className="font-semibold text-[16px] tracking-[-0.01em]">Device Capabilities</h1>
        <div className="w-12" />
      </GlassBar>

      <main className="flex-1 max-w-xl w-full mx-auto p-5 space-y-4">
        <GlassCard className="space-y-4" data-testid="capabilities-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold uppercase tracking-wider text-[#C97A63]">
              Hardware &amp; Web API Matrix
            </span>
            <PrimaryButton
              type="button"
              onClick={() => runProbe(true)}
              disabled={probingCamera}
              data-testid="probe-camera-btn"
            >
              {probingCamera ? 'Probing...' : 'Probe Camera Hardware'}
            </PrimaryButton>
          </div>

          {report && (
            <dl className="divide-y divide-black/8 dark:divide-white/10 text-sm" data-testid="capabilities-list">
              {[
                ['Standalone Mode (PWA)', String(report.standalone)],
                ['Max Camera Resolution', report.maxResolution],
                ['ImageCapture.takePhoto()', String(report.imageCaptureSupported)],
                ['Hardware Torch / Flash', String(report.torchSupported)],
                ['Hardware Optical Zoom', String(report.zoomSupported)],
                ['Origin Private File System (OPFS)', String(report.opfsSupported)],
                ['Persisted Storage Granted', String(report.persistedStorage)],
                ['Storage Usage / Quota', `${report.storageUsageMB} MB / ${report.storageQuotaMB} MB`],
                ['Screen Wake Lock API', String(report.wakeLockSupported)],
                ['Background Sync API', String(report.backgroundSyncSupported)],
                ['Network Connection Type', `${report.connectionType} (saveData: ${report.saveData})`]
              ].map(([label, val]) => (
                <div key={label} className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-neutral-600 dark:text-neutral-400">{label}</dt>
                  <dd className="font-mono font-medium text-right">{val}</dd>
                </div>
              ))}
            </dl>
          )}
        </GlassCard>
      </main>
    </div>
  );
};

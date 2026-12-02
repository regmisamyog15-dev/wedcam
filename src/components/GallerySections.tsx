import React from 'react';
import { Smile, Camera, UserPlus, X } from 'lucide-react';
import { GlassCard, PrimaryButton } from '../design/components';
import { useI18n } from '../lib/i18n';
import { FamilyProfile } from '../lib/faceEngine';
export { FullscreenPhotoViewer } from './FullscreenPhotoViewer';

export interface GalleryPhoto {
  id: string;
  event_id: string;
  client_id?: string;
  hd_status: 'none' | 'pending' | 'done';
  width: number;
  height: number;
  captured_at: string;
  created_at?: string;
  uploader_name: string;
  status: string;
  moment?: string;
  caption?: string;
  hearts?: number;
  is_mine?: boolean;
  can_delete?: boolean;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function canGuestDeletePhoto(photo: GalleryPhoto): boolean {
  if (typeof photo.can_delete === 'boolean') return photo.can_delete;
  if (!photo.is_mine) return false;
  const ts = Date.parse(photo.created_at || photo.captured_at || '');
  if (!Number.isFinite(ts)) return true;
  return Date.now() - ts <= SEVEN_DAYS_MS;
}

export const FaceConsentGateCard: React.FC<{
  onAccept: () => void;
  onDecline: () => void;
}> = ({ onAccept, onDecline }) => {
  const { t } = useI18n();
  return (
    <GlassCard className="space-y-4 text-center max-w-md mx-auto my-6" data-testid="face-consent-card">
      <Smile className="w-12 h-12 text-[#C97A63] mx-auto" />
      <h2 className="text-xl font-bold">{t('faceConsentTitle')}</h2>
      <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
        {t('faceConsentBody')}
      </p>
      <div className="flex flex-col gap-2.5">
        <PrimaryButton type="button" onClick={onAccept} data-testid="accept-face-consent-btn">
          {t('faceConsentAccept')}
        </PrimaryButton>
        <PrimaryButton type="button" variant="secondary" onClick={onDecline}>
          {t('faceConsentDecline')}
        </PrimaryButton>
      </div>
    </GlassCard>
  );
};

export const MyPhotosSelfieBar: React.FC<{
  selfieCount: number;
  matchCount: number;
  faceBusy: boolean;
  onUpload: (f: File | null) => void;
}> = ({ selfieCount, matchCount, faceBusy, onUpload }) => {
  const { t } = useI18n();
  return (
    <GlassCard className="flex flex-wrap items-center justify-between gap-3" data-testid="my-photos-controls">
      <div>
        <h2 className="font-bold text-base">{t('myPhotos')}</h2>
        <p className="text-xs text-neutral-500">
          {selfieCount === 0
            ? 'Add 1–3 selfies to match your face across all wedding photos.'
            : `Averaging ${selfieCount} selfie(s) • ${matchCount} matches`}
        </p>
      </div>
      <label className="min-h-[44px] px-4 rounded-xl bg-[#C97A63] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer">
        <Camera className="w-4 h-4" />
        <span>{faceBusy ? 'Matching...' : selfieCount === 0 ? t('takeSelfie') : t('addAnotherSelfie')}</span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          data-testid="my-selfie-input"
          onChange={(e) => onUpload(e.target.files?.[0] || null)}
        />
      </label>
    </GlassCard>
  );
};

export const FamilyProfilesBar: React.FC<{
  newPersonLabel: string;
  setNewPersonLabel: (v: string) => void;
  familyProfiles: FamilyProfile[];
  activeProfileId: string | null;
  setActiveProfileId: (id: string) => void;
  onRemoveProfile: (id: string) => void;
  onUpload: (f: File | null) => void;
}> = ({
  newPersonLabel,
  setNewPersonLabel,
  familyProfiles,
  activeProfileId,
  setActiveProfileId,
  onRemoveProfile,
  onUpload
}) => {
  const { t } = useI18n();
  return (
    <GlassCard className="space-y-3" data-testid="family-friends-controls">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold text-base">{t('familyFriends')}</h2>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newPersonLabel}
            onChange={(e) => setNewPersonLabel(e.target.value)}
            placeholder="e.g. Mom, Dad, Best Friend"
            data-testid="family-label-input"
            className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-neutral-800 border border-black/15 text-sm"
          />
          <label
            className={`min-h-[42px] px-3.5 rounded-xl bg-[#C97A63] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              !newPersonLabel.trim() ? 'opacity-50 pointer-events-none' : ''
            }`}
          >
            <UserPlus className="w-4 h-4" /> {t('addPerson')}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              data-testid="family-selfie-input"
              onChange={(e) => onUpload(e.target.files?.[0] || null)}
            />
          </label>
        </div>
      </div>
      {familyProfiles.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {familyProfiles.map((fp) => (
            <div
              key={fp.id}
              onClick={() => setActiveProfileId(fp.id)}
              data-testid={`family-chip-${fp.label}`}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                (activeProfileId || familyProfiles[0]?.id) === fp.id
                  ? 'bg-[#C97A63] text-white'
                  : 'bg-black/5 dark:bg-white/10'
              }`}
            >
              <span>{fp.label}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveProfile(fp.id);
                }}
                className="hover:opacity-75 cursor-pointer"
                aria-label={`Remove ${fp.label}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  );
};

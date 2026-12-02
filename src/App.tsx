import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
// Eagerly keep core guest entry + Instant Camera in the fast initial shell so camera loads in 0ms!
import { CreateEventPage } from './pages/CreateEventPage';
import { GuestInstallPage } from './pages/GuestInstallPage';
import { InstantCameraPage } from './pages/InstantCameraPage';

// Lazy-load secondary, admin, and SEO routes so guests never download unnecessary JS upfront!
const GuestGalleryPage = lazy(() =>
  import('./pages/GuestGalleryPage').then((m) => ({ default: m.GuestGalleryPage }))
);
const OwnerDashboardPage = lazy(() =>
  import('./pages/OwnerDashboardPage').then((m) => ({ default: m.OwnerDashboardPage }))
);
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const LiveProjectorPage = lazy(() =>
  import('./pages/LiveProjectorPage').then((m) => ({ default: m.LiveProjectorPage }))
);
const DebugCapabilitiesPage = lazy(() =>
  import('./pages/DebugCapabilitiesPage').then((m) => ({ default: m.DebugCapabilitiesPage }))
);
const WhyWedCamPage = lazy(() =>
  import('./pages/WhyWedCamPage').then((m) => ({ default: m.WhyWedCamPage }))
);
const AskAiPage = lazy(() => import('./pages/AskAiPage').then((m) => ({ default: m.AskAiPage })));
const PartyPalacePage = lazy(() =>
  import('./pages/PartyPalacePage').then((m) => ({ default: m.PartyPalacePage }))
);
const DistrictVenuePage = lazy(() =>
  import('./pages/DistrictVenuePage').then((m) => ({ default: m.DistrictVenuePage }))
);
const PhotographersPage = lazy(() =>
  import('./pages/PhotographersPage').then((m) => ({ default: m.PhotographersPage }))
);

export function preloadGalleryPage(): void {
  void import('./pages/GuestGalleryPage');
}

const PageLoader: React.FC = () => (
  <div className="min-h-dvh bg-[#F5F5F7] dark:bg-[#000000] flex items-center justify-center">
    <div className="w-7 h-7 rounded-full border-2 border-black/15 dark:border-white/20 border-t-[#C97A63] animate-spin" />
  </div>
);

export const App: React.FC = () => {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Core Marketing & AI Concierge */}
        <Route path="/" element={<CreateEventPage />} />
        <Route path="/why" element={<WhyWedCamPage />} />
        <Route path="/ask" element={<AskAiPage />} />

        {/* Nepal & Chitwan / Bharatpur Wedding SEO Engine */}
        <Route path="/party-palace-near-me" element={<PartyPalacePage />} />
        <Route path="/party-palaces" element={<PartyPalacePage />} />
        <Route path="/wedding-venues" element={<DistrictVenuePage />} />
        <Route path="/wedding-venues/:district" element={<DistrictVenuePage />} />
        <Route path="/wedding-photographers" element={<PhotographersPage />} />
        <Route path="/wedding-photographers/:district" element={<PhotographersPage />} />

        {/* Couple Wedding Studio (primary /couple + backwards-compatible /admin alias) */}
        <Route path="/couple" element={<AdminPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/debug/capabilities" element={<DebugCapabilitiesPage />} />

        {/* Ultra-Clean Top-Level Vanity Routes (Zero Digits / Zero IDs in URL!) */}
        <Route path="/join" element={<GuestInstallPage />} />
        <Route path="/camera" element={<InstantCameraPage />} />
        <Route path="/photo" element={<GuestGalleryPage />} />
        <Route path="/photos" element={<GuestGalleryPage />} />
        <Route path="/album" element={<GuestGalleryPage />} />
        <Route path="/live" element={<LiveProjectorPage />} />

        {/* Crisp Short Wedding Slug Routes (/w/:slug/...) */}
        <Route path="/w/:eventId" element={<GuestInstallPage />} />
        <Route path="/w/:eventId/camera" element={<InstantCameraPage />} />
        <Route path="/w/:eventId/photo" element={<GuestGalleryPage />} />
        <Route path="/w/:eventId/photos" element={<GuestGalleryPage />} />
        <Route path="/w/:eventId/album" element={<GuestGalleryPage />} />
        <Route path="/w/:eventId/gallery" element={<GuestGalleryPage />} />
        <Route path="/w/:eventId/live" element={<LiveProjectorPage />} />
        <Route path="/w/:eventId/manage" element={<OwnerDashboardPage />} />

        {/* Legacy UUID Routes (kept 100% intact for existing QR codes) */}
        <Route path="/e/:eventId" element={<GuestInstallPage />} />
        <Route path="/e/:eventId/camera" element={<InstantCameraPage />} />
        <Route path="/e/:eventId/gallery" element={<GuestGalleryPage />} />
        <Route path="/e/:eventId/live" element={<LiveProjectorPage />} />
        <Route path="/e/:eventId/owner" element={<OwnerDashboardPage />} />

        <Route path="*" element={<CreateEventPage />} />
      </Routes>
    </Suspense>
  );
};

export default App;

import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { CreateEventPage } from './pages/CreateEventPage';
import { GuestInstallPage } from './pages/GuestInstallPage';
import { InstantCameraPage } from './pages/InstantCameraPage';
import { DebugCapabilitiesPage } from './pages/DebugCapabilitiesPage';
import { OwnerDashboardPage } from './pages/OwnerDashboardPage';
import { GuestGalleryPage } from './pages/GuestGalleryPage';
import { AdminPage } from './pages/AdminPage';
import { LiveProjectorPage } from './pages/LiveProjectorPage';
import { WhyWedCamPage } from './pages/WhyWedCamPage';
import { AskAiPage } from './pages/AskAiPage';
import { PartyPalacePage } from './pages/PartyPalacePage';
import { DistrictVenuePage } from './pages/DistrictVenuePage';
import { PhotographersPage } from './pages/PhotographersPage';

export const App: React.FC = () => {
  return (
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

      {/* Crisp Short Wedding Slug Routes (/w/:slug/...) */}
      <Route path="/w/:eventId" element={<GuestInstallPage />} />
      <Route path="/w/:eventId/camera" element={<InstantCameraPage />} />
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
  );
};

export default App;

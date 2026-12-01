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

export const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<CreateEventPage />} />
      <Route path="/why" element={<WhyWedCamPage />} />
      <Route path="/ask" element={<AskAiPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="/debug/capabilities" element={<DebugCapabilitiesPage />} />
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

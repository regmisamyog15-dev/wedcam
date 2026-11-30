import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { CreateEventPage } from './pages/CreateEventPage';
import { GuestInstallPage } from './pages/GuestInstallPage';
import { InstantCameraPage } from './pages/InstantCameraPage';
import { DebugCapabilitiesPage } from './pages/DebugCapabilitiesPage';

export const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<CreateEventPage />} />
      <Route path="/debug/capabilities" element={<DebugCapabilitiesPage />} />
      <Route path="/e/:eventId" element={<GuestInstallPage />} />
      <Route path="/e/:eventId/camera" element={<InstantCameraPage />} />
      <Route path="*" element={<CreateEventPage />} />
    </Routes>
  );
};

export default App;

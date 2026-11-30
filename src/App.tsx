import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { CreateEventPage } from './pages/CreateEventPage';
import { GuestInstallPage } from './pages/GuestInstallPage';

export const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<CreateEventPage />} />
      <Route path="/e/:eventId" element={<GuestInstallPage />} />
      <Route path="/e/:eventId/camera" element={<GuestInstallPage />} />
      <Route path="*" element={<CreateEventPage />} />
    </Routes>
  );
};

export default App;

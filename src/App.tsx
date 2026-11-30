import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { GlassBar, LanguageToggle } from './design/components';

export const HomePlaceholder: React.FC = () => (
  <div className="min-h-dvh flex flex-col">
    <GlassBar className="px-4 py-3 flex items-center justify-between">
      <span className="font-semibold tracking-tight">Wedding Camera</span>
      <LanguageToggle />
    </GlassBar>
    <main className="flex-1 flex items-center justify-center p-6">
      <div className="max-w-md text-center">
        <h1 className="text-3xl font-bold tracking-tight">Every Guest Is a Photographer</h1>
        <p className="mt-2 text-neutral-600 dark:text-neutral-400">
          Installable wedding camera &amp; shared gallery for Nepal weddings.
        </p>
      </div>
    </main>
  </div>
);

export const App: React.FC = () => {
  return (
    <Routes>
      <Route path="*" element={<HomePlaceholder />} />
    </Routes>
  );
};

export default App;

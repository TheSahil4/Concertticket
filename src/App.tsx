import { useState } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { Dashboard } from '@/pages/Dashboard';
import { VenueExperience } from '@/pages/VenueExperience';
import { OnboardingWizard } from '@/components/auth/OnboardingWizard';
import type { ConcertEvent, Venue } from '@/types/database';

function AppContent() {
  const { loading, needsOnboarding } = useAuth();
  const [activeVenue, setActiveVenue] = useState<{ event: ConcertEvent; venue: Venue } | null>(null);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-obsidian-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-neon-violet to-neon-cyan flex items-center justify-center mb-4 animate-pulse-glow">
            <span className="text-2xl font-bold text-white">N</span>
          </div>
          <p className="text-gray-400 text-sm">Loading Neon Pulse...</p>
        </div>
      </div>
    );
  }

  if (needsOnboarding) {
    return <OnboardingWizard onComplete={() => undefined} />;
  }

  if (activeVenue) {
    return (
      <VenueExperience
        event={activeVenue.event}
        venue={activeVenue.venue}
        onExit={() => setActiveVenue(null)}
      />
    );
  }

  return <Dashboard onEnterVenue={(event, venue) => setActiveVenue({ event, venue })} />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

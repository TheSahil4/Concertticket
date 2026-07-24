import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Calendar, MapPin, DollarSign, Search, Music, ArrowRight, Star, Clock, Sparkles } from 'lucide-react';
import { loadCatalog } from '@/lib/dataService';
import { useAuth } from '@/context/AuthContext';
import type { ConcertEvent, Venue } from '@/types/database';
import { AuthModal } from '@/components/auth/AuthModal';

interface DashboardProps {
  onEnterVenue: (event: ConcertEvent, venue: Venue) => void;
}

const GENRE_FILTERS = ['All', 'Electronic', 'House', 'Indie Rock', 'Hip Hop', 'Pop', 'Techno'];

export function Dashboard({ onEnterVenue }: DashboardProps) {
  const { user, signOut, preferences } = useAuth();
  const [events, setEvents] = useState<ConcertEvent[]>([]);
  const [venues, setVenues] = useState<Record<string, Venue>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [genreFilter, setGenreFilter] = useState('All');
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { events: eventsData, venues: venuesData } = await loadCatalog();
        if (cancelled) return;
        setEvents(eventsData);
      const venueMap: Record<string, Venue> = {};
        venuesData.forEach((venue) => {
          venueMap[venue.id] = venue;
      });
      setVenues(venueMap);
      } catch (error) {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : 'Unable to load events.');
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (genreFilter !== 'All' && e.genre !== genreFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          e.title.toLowerCase().includes(q) ||
          e.artist.toLowerCase().includes(q) ||
          e.genre.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [events, genreFilter, search]);

  const featuredEvents = filtered.filter((e) => e.featured).slice(0, 2);
  const otherEvents = filtered.filter((e) => !e.featured || featuredEvents.indexOf(e) >= 2);

  return (
    <div className="min-h-screen bg-obsidian-900">
      {/* Animated background */}
      <div className="fixed inset-0 grid-bg opacity-30 pointer-events-none" />
      <div className="fixed inset-0 bg-gradient-to-b from-neon-violet/5 via-transparent to-obsidian-900 pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 border-b border-white/5 backdrop-blur-md bg-obsidian-900/50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neon-violet to-neon-cyan flex items-center justify-center">
              <Sparkles size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Neon Pulse</h1>
              <p className="text-xs text-gray-500">Immersive Concert Platform</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-lg glass">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-neon-violet to-neon-cyan flex items-center justify-center text-xs font-bold text-white">
                    {user.email?.[0]?.toUpperCase()}
                  </div>
                  <span className="text-sm text-gray-300 max-w-[180px] truncate">{user.email}</span>
                </div>
                <button
                  onClick={() => signOut()}
                  className="text-sm text-gray-400 hover:text-white px-3 py-2 rounded-lg hover:bg-white/5 transition-all"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => { setAuthMode('login'); setAuthOpen(true); }}
                  className="text-sm text-gray-300 hover:text-white px-4 py-2 rounded-lg hover:bg-white/5 transition-all"
                >
                  Sign In
                </button>
                <button
                  onClick={() => { setAuthMode('signup'); setAuthOpen(true); }}
                  className="text-sm font-medium px-4 py-2 rounded-lg bg-gradient-to-r from-neon-violet to-neon-cyan text-white hover:shadow-[0_0_15px_rgba(124,58,237,0.4)] transition-all"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <div className="flex items-center gap-2 mb-3">
            <div className="h-px w-12 bg-gradient-to-r from-neon-violet to-transparent" />
            <span className="text-xs text-neon-violet uppercase tracking-wider font-medium">
              {user ? `Welcome back` : 'Discover'}
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-3">
            Step inside the show <span className="gradient-text">before you buy</span>
          </h2>
          <p className="text-gray-400 max-w-2xl">
            Explore venues in immersive 3D, preview your exact seat view, navigate with AR wayfinding, and order food — all before the first beat drops.
          </p>
          {preferences && (
            <div className="flex flex-wrap items-center gap-2 mt-4">
              <span className="text-xs text-gray-500">Your taste:</span>
              {preferences.genres.slice(0, 4).map((g) => (
                <span key={g} className="px-2.5 py-1 rounded-full text-xs bg-neon-violet/20 text-neon-violet border border-neon-violet/30">
                  {g}
                </span>
              ))}
              <span className="px-2.5 py-1 rounded-full text-xs bg-neon-emerald/20 text-neon-emerald border border-neon-emerald/30">
                ${preferences.budget_min}–${preferences.budget_max}
              </span>
            </div>
          )}
        </motion.div>

        {/* Search + Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search artists, events, genres..."
              className="w-full pl-11 pr-4 py-3 glass rounded-xl text-white placeholder-gray-500 focus:border-neon-cyan outline-none transition-all"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {GENRE_FILTERS.map((g) => (
              <button
                key={g}
                onClick={() => setGenreFilter(g)}
                className={`px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                  genreFilter === g
                    ? 'bg-gradient-to-r from-neon-violet to-neon-cyan text-white'
                    : 'glass text-gray-400 hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="w-12 h-12 rounded-full border-2 border-neon-violet border-t-transparent animate-spin mx-auto mb-3" />
              <p className="text-gray-400">Loading events...</p>
            </div>
          </div>
        ) : loadError ? (
          <div className="glass rounded-2xl p-8 text-center">
            <p className="text-neon-rose font-medium">Could not load events</p>
            <p className="text-sm text-gray-400 mt-2">{loadError}</p>
          </div>
        ) : (
          <>
            {/* Featured */}
            {featuredEvents.length > 0 && (
              <section className="mb-10">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Star size={18} className="text-neon-amber fill-current" /> Featured
                </h3>
                <div className="grid md:grid-cols-2 gap-5">
                  {featuredEvents.map((event, i) => {
                    const venue = venues[event.venue_id];
                    if (!venue) return null;
                    return (
                      <FeaturedCard key={event.id} event={event} venue={venue} index={i} onEnter={() => onEnterVenue(event, venue)} />
                    );
                  })}
                </div>
              </section>
            )}

            {/* All events */}
            <section>
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Calendar size={18} className="text-neon-cyan" /> Upcoming Events
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {otherEvents.map((event, i) => {
                  const venue = venues[event.venue_id];
                  if (!venue) return null;
                  return (
                    <EventCard key={event.id} event={event} venue={venue} index={i} onEnter={() => onEnterVenue(event, venue)} />
                  );
                })}
              </div>
              {otherEvents.length === 0 && featuredEvents.length === 0 && (
                <div className="text-center py-20">
                  <Music size={48} className="text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-400">No events match your search</p>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} initialMode={authMode} />
    </div>
  );
}

function FeaturedCard({
  event,
  venue,
  index,
  onEnter,
}: {
  event: ConcertEvent;
  venue: Venue;
  index: number;
  onEnter: () => void;
}) {
  const eventDate = new Date(event.event_date);
  return (
    <motion.button
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      onClick={onEnter}
      className="group relative overflow-hidden rounded-3xl text-left h-80"
    >
      <img
        src={event.poster_url ?? ''}
        alt={event.title}
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-obsidian-900 via-obsidian-900/40 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-br from-neon-violet/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

      <div className="absolute top-4 left-4 flex items-center gap-2">
        <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-neon-amber/20 text-neon-amber backdrop-blur-md border border-neon-amber/30">
          FEATURED
        </span>
        <span className="px-3 py-1.5 rounded-full text-xs font-medium bg-obsidian-900/60 text-white backdrop-blur-md">
          {event.genre}
        </span>
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-6">
        <p className="text-sm text-neon-cyan font-medium mb-1">{event.artist}</p>
        <h4 className="text-2xl font-bold text-white mb-2">{event.title}</h4>
        <div className="flex items-center gap-4 text-sm text-gray-300 mb-4">
          <span className="flex items-center gap-1.5">
            <MapPin size={14} className="text-neon-violet" /> {venue.name}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock size={14} className="text-neon-cyan" />
            {eventDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-lg font-bold font-mono text-white">
            From ${event.price_from.toFixed(0)}
          </span>
          <span className="flex items-center gap-2 text-sm font-medium text-white bg-white/10 backdrop-blur-md px-4 py-2 rounded-xl group-hover:bg-gradient-to-r group-hover:from-neon-violet group-hover:to-neon-cyan transition-all">
            Enter 3D Venue <ArrowRight size={16} />
          </span>
        </div>
      </div>
    </motion.button>
  );
}

function EventCard({
  event,
  venue,
  index,
  onEnter,
}: {
  event: ConcertEvent;
  venue: Venue;
  index: number;
  onEnter: () => void;
}) {
  const eventDate = new Date(event.event_date);
  return (
    <motion.button
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      onClick={onEnter}
      className="group glass rounded-2xl overflow-hidden text-left hover:border-white/20 transition-all"
    >
      <div className="relative h-40 overflow-hidden">
        <img
          src={event.poster_url ?? ''}
          alt={event.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian-900/80 to-transparent" />
        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-medium bg-obsidian-900/70 text-white backdrop-blur-md">
          {event.genre}
        </span>
      </div>
      <div className="p-4">
        <p className="text-xs text-neon-cyan font-medium mb-1">{event.artist}</p>
        <h4 className="text-lg font-bold text-white mb-2 line-clamp-1">{event.title}</h4>
        <div className="flex items-center gap-3 text-xs text-gray-400 mb-3">
          <span className="flex items-center gap-1">
            <MapPin size={12} /> {venue.city}
          </span>
          <span className="flex items-center gap-1">
            <Calendar size={12} />
            {eventDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1 text-sm font-mono font-bold text-neon-emerald">
            <DollarSign size={14} />{event.price_from.toFixed(0)}
          </span>
          <span className="flex items-center gap-1 text-xs text-gray-400 group-hover:text-neon-cyan transition-colors">
            Explore <ArrowRight size={14} />
          </span>
        </div>
      </div>
    </motion.button>
  );
}

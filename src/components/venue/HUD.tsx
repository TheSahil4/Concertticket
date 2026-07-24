import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Box,
  Armchair,
  Calendar,
  Layers,
  Bell,
  ShoppingCart,
  X,
  Accessibility,
  Users,
  Map as MapIcon,
} from 'lucide-react';
import type { ConcertEvent, Venue } from '@/types/database';
import type { VenueMode } from './VenueScene';

interface HUDProps {
  event: ConcertEvent;
  venue: Venue;
  mode: VenueMode;
  setMode: (m: VenueMode) => void;
  layerFilters: Set<string>;
  toggleLayer: (layer: string) => void;
  accessibilityMode: boolean;
  setAccessibilityMode: (v: boolean) => void;
  crowdDensity: boolean;
  setCrowdDensity: (v: boolean) => void;
  cartCount: number;
  onOpenCart: () => void;
  onExit: () => void;
  stages: { id: string; name: string; color: string }[];
  activeStageId: string | null;
  setActiveStageId: (id: string) => void;
}

const MODE_ICONS: Record<VenueMode, typeof Box> = {
  view: Box,
  seats: Armchair,
  wayfinding: MapIcon,
};

const MODE_LABELS: Record<VenueMode, string> = {
  view: '3D View',
  seats: 'Seat Picker',
  wayfinding: 'Wayfinding',
};

const LAYER_TYPES = [
  { key: 'food', label: 'Food', color: '#F59E0B' },
  { key: 'restroom', label: 'Restrooms', color: '#06B6D4' },
  { key: 'merch', label: 'Merch', color: '#7C3AED' },
  { key: 'medical', label: 'Medical', color: '#EF4444' },
  { key: 'parking', label: 'Parking', color: '#3B82F6' },
  { key: 'exit', label: 'Exits', color: '#10B981' },
];

function useCountdown(targetDate: string) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });

  useEffect(() => {
    const update = () => {
      const diff = new Date(targetDate).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, mins: 0, secs: 0 });
        return;
      }
      setTimeLeft({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        mins: Math.floor((diff % 3600000) / 60000),
        secs: Math.floor((diff % 60000) / 1000),
      });
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  return timeLeft;
}

export function HUD({
  event,
  venue,
  mode,
  setMode,
  layerFilters,
  toggleLayer,
  accessibilityMode,
  setAccessibilityMode,
  crowdDensity,
  setCrowdDensity,
  cartCount,
  onOpenCart,
  onExit,
  stages,
  activeStageId,
  setActiveStageId,
}: HUDProps) {
  const [showFilters, setShowFilters] = useState(false);
  const [showStages, setShowStages] = useState(false);
  const { days, hours, mins, secs } = useCountdown(event.event_date);

  const modes: VenueMode[] = ['view', 'seats', 'wayfinding'];

  return (
    <div className="pointer-events-none fixed inset-0 z-30">
      {/* Top-left: Venue + Event + Countdown */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="absolute top-4 left-4 pointer-events-auto"
      >
        <div className="glass-strong rounded-2xl px-5 py-3 max-w-xs">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-neon-emerald animate-pulse" />
            <span className="text-xs text-gray-400 uppercase tracking-wider">{venue.name}</span>
          </div>
          <h2 className="text-lg font-bold text-white leading-tight">{event.title}</h2>
          <p className="text-sm text-neon-cyan">{event.artist} · {event.genre}</p>
          <div className="flex items-center gap-4 mt-3 font-mono">
            <div className="text-center">
              <div className="text-xl font-bold text-neon-violet">{String(days).padStart(2, '0')}</div>
              <div className="text-[10px] text-gray-500 uppercase">Days</div>
            </div>
            <span className="text-gray-600">:</span>
            <div className="text-center">
              <div className="text-xl font-bold text-neon-violet">{String(hours).padStart(2, '0')}</div>
              <div className="text-[10px] text-gray-500 uppercase">Hrs</div>
            </div>
            <span className="text-gray-600">:</span>
            <div className="text-center">
              <div className="text-xl font-bold text-neon-violet">{String(mins).padStart(2, '0')}</div>
              <div className="text-[10px] text-gray-500 uppercase">Min</div>
            </div>
            <span className="text-gray-600">:</span>
            <div className="text-center">
              <div className="text-xl font-bold text-neon-cyan">{String(secs).padStart(2, '0')}</div>
              <div className="text-[10px] text-gray-500 uppercase">Sec</div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Top-right: User + Notifications + Cart */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="absolute top-4 right-4 pointer-events-auto flex items-center gap-2"
      >
        <button
          onClick={() => setShowStages(!showStages)}
          className="glass-strong rounded-xl p-3 hover:bg-white/10 transition-colors"
          title="Stage Schedule"
        >
          <Calendar size={20} className="text-neon-cyan" />
        </button>
        <button
          className="glass-strong rounded-xl p-3 hover:bg-white/10 transition-colors relative"
          title="Notifications"
        >
          <Bell size={20} className="text-white" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-neon-rose" />
        </button>
        <button
          onClick={onOpenCart}
          className="glass-strong rounded-xl p-3 hover:bg-white/10 transition-colors relative"
          title="Open cart"
        >
          <ShoppingCart size={20} className="text-white" />
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-neon-amber text-obsidian-900 text-[10px] font-bold px-1">
              {cartCount}
            </span>
          )}
        </button>
        <button
          onClick={onExit}
          className="glass-strong rounded-xl p-3 hover:bg-neon-rose/20 transition-colors"
          title="Exit venue"
        >
          <X size={20} className="text-white" />
        </button>
      </motion.div>

      {/* Stage Schedule panel */}
      <AnimatePresence>
        {showStages && (
          <motion.div
            initial={{ opacity: 0, y: -10, x: 20 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: -10, x: 20 }}
            className="absolute top-20 right-4 pointer-events-auto glass-strong rounded-2xl p-4 w-72"
          >
            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <Calendar size={16} className="text-neon-cyan" /> Stage Schedule
            </h3>
            <div className="space-y-2">
              {stages.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setActiveStageId(s.id);
                    setShowStages(false);
                  }}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-lg transition-all text-left ${
                    activeStageId === s.id ? 'bg-white/10' : 'hover:bg-white/5'
                  }`}
                >
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: s.color, boxShadow: `0 0 8px ${s.color}` }}
                  />
                  <div className="flex-1">
                    <div className="text-sm text-white font-medium">{s.name}</div>
                    <div className="text-xs text-gray-500">
                      {['9:00 PM', '11:30 PM', '7:00 PM'][i] ?? 'TBD'} · {['Live', 'DJ Set', 'Acoustic'][i]}
                    </div>
                  </div>
                  {activeStageId === s.id && (
                    <span className="text-[10px] text-neon-emerald uppercase font-bold">Live</span>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-center: Command Dock */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="absolute bottom-5 left-1/2 -translate-x-1/2 pointer-events-auto"
      >
        <div className="glass-strong rounded-2xl p-2 flex items-center gap-1">
          {modes.map((m) => {
            const Icon = MODE_ICONS[m];
            return (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  mode === m
                    ? 'bg-gradient-to-r from-neon-violet to-neon-cyan text-white'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon size={18} />
                <span className="hidden sm:inline">{MODE_LABELS[m]}</span>
              </button>
            );
          })}
          <div className="w-px h-8 bg-white/10 mx-1" />
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
              showFilters ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers size={18} />
            <span className="hidden sm:inline">Layers</span>
          </button>
        </div>
      </motion.div>

      {/* Bottom-right: Filter toggles + minimap */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-24 right-4 pointer-events-auto glass-strong rounded-2xl p-4 w-64"
          >
            <h3 className="text-sm font-bold text-white mb-3">Layer Filters</h3>
            <div className="space-y-1.5">
              {LAYER_TYPES.map((l) => (
                <button
                  key={l.key}
                  onClick={() => toggleLayer(l.key)}
                  className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors"
                >
                  <div
                    className="w-4 h-4 rounded border-2 flex items-center justify-center transition-all"
                    style={{
                      borderColor: layerFilters.has(l.key) ? l.color : '#2A2A33',
                      backgroundColor: layerFilters.has(l.key) ? l.color : 'transparent',
                    }}
                  >
                    {layerFilters.has(l.key) && (
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#08080A" strokeWidth="4">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </div>
                  <span className="text-sm text-gray-300">{l.label}</span>
                </button>
              ))}
            </div>
            <div className="border-t border-white/10 mt-3 pt-3 space-y-2">
              <button
                onClick={() => setAccessibilityMode(!accessibilityMode)}
                className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors"
              >
                <Accessibility size={18} className={accessibilityMode ? 'text-neon-cyan' : 'text-gray-500'} />
                <span className="text-sm text-gray-300">Accessibility Mode</span>
                <div
                  className={`ml-auto w-9 h-5 rounded-full transition-all ${
                    accessibilityMode ? 'bg-neon-cyan' : 'bg-white/10'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white m-0.5 transition-all ${
                      accessibilityMode ? 'translate-x-4' : ''
                    }`}
                  />
                </div>
              </button>
              <button
                onClick={() => setCrowdDensity(!crowdDensity)}
                className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors"
              >
                <Users size={18} className={crowdDensity ? 'text-neon-amber' : 'text-gray-500'} />
                <span className="text-sm text-gray-300">Crowd Density</span>
                <div
                  className={`ml-auto w-9 h-5 rounded-full transition-all ${
                    crowdDensity ? 'bg-neon-amber' : 'bg-white/10'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white m-0.5 transition-all ${
                      crowdDensity ? 'translate-x-4' : ''
                    }`}
                  />
                </div>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-left: Legend / Instructions */}
      {mode === 'seats' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-5 left-4 pointer-events-auto glass rounded-xl p-3 hidden md:block"
        >
          <div className="text-xs text-gray-500 uppercase tracking-wider mb-2">Seat Legend</div>
          <div className="space-y-1.5">
            <LegendItem color="#10B981" label="Available" />
            <LegendItem color="#F59E0B" label="In Cart" />
            <LegendItem color="#3B82F6" label="VIP / Premium" />
            <LegendItem color="#4B5563" label="Sold Out" opacity={0.4} />
            <LegendItem color="#06B6D4" label="Accessible" />
          </div>
        </motion.div>
      )}

      {mode === 'view' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute bottom-5 left-4 pointer-events-auto glass rounded-xl px-4 py-2.5 hidden md:block"
        >
          <p className="text-xs text-gray-400">
            <span className="text-neon-cyan">Drag</span> to orbit · <span className="text-neon-cyan">Scroll</span> to zoom · <span className="text-neon-cyan">Switch modes</span> below
          </p>
        </motion.div>
      )}
    </div>
  );
}

function LegendItem({ color, label, opacity = 1 }: { color: string; label: string; opacity?: number }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="w-3 h-3 rounded"
        style={{ backgroundColor: color, opacity, boxShadow: opacity === 1 ? `0 0 6px ${color}` : 'none' }}
      />
      <span className="text-xs text-gray-300">{label}</span>
    </div>
  );
}

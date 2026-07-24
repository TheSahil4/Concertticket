import { useState, useEffect, useMemo, useCallback, Suspense } from 'react';
import { VenueScene, type VenueMode } from '@/components/venue/VenueScene';
import { HUD } from '@/components/venue/HUD';
import { SeatPreviewDrawer } from '@/components/venue/SeatPreviewDrawer';
import { CartDrawer } from '@/components/venue/CartDrawer';
import { FoodPanel } from '@/components/venue/FoodPanel';
import { loadVenue } from '@/lib/dataService';
import type { ConcertEvent, Venue, Seat, Amenity, FoodItem } from '@/types/database';
import { Loader2 } from 'lucide-react';

interface VenueExperienceProps {
  event: ConcertEvent;
  venue: Venue;
  onExit: () => void;
}

export function VenueExperience({ event, venue, onExit }: VenueExperienceProps) {
  const [seats, setSeats] = useState<Seat[]>([]);
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [mode, setMode] = useState<VenueMode>('view');
  const [selectedSeat, setSelectedSeat] = useState<Seat | null>(null);
  const [cartSeats, setCartSeats] = useState<Seat[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [foodOpen, setFoodOpen] = useState(false);
  const [foodAmenity, setFoodAmenity] = useState<Amenity | null>(null);
  const [layerFilters, setLayerFilters] = useState<Set<string>>(new Set(['food', 'restroom', 'exit']));
  const [accessibilityMode, setAccessibilityMode] = useState(false);
  const [crowdDensity, setCrowdDensity] = useState(false);
  const [activeStageId, setActiveStageId] = useState<string | null>(event.stages[0]?.id ?? null);
  const [wayfindingTarget, setWayfindingTarget] = useState<Amenity | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await loadVenue(event.id, venue.id);
        if (cancelled) return;
        setSeats(data.seats);
        setAmenities(data.amenities);
        setFoodItems(data.foodItems);
      } catch (error) {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : 'Unable to load this venue.');
        }
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [event.id, venue.id]);

  const cartSeatIds = useMemo(() => new Set(cartSeats.map((s) => s.id)), [cartSeats]);

  const handleSelectSeat = useCallback((seat: Seat) => {
    setSelectedSeat(seat);
  }, []);

  const handleAddToCart = useCallback((seat: Seat) => {
    setCartSeats((prev) => {
      if (prev.some((s) => s.id === seat.id)) return prev;
      return [...prev, seat];
    });
    setSelectedSeat(null);
  }, []);

  const handleRemoveSeat = useCallback((seatId: string) => {
    setCartSeats((prev) => prev.filter((s) => s.id !== seatId));
  }, []);

  const handleToggleLayer = useCallback((layer: string) => {
    setLayerFilters((prev) => {
      const next = new Set(prev);
      if (next.has(layer)) next.delete(layer);
      else next.add(layer);
      return next;
    });
  }, []);

  // In wayfinding mode, clicking an amenity in the 3D scene opens its panel
  const handleAmenityClick = useCallback(
    (amenity: Amenity) => {
      if (amenity.type === 'food') {
        setFoodAmenity(amenity);
        setFoodOpen(true);
      }
      setWayfindingTarget(amenity);
    },
    []
  );

  // Simulated amenity selection from 3D — we attach a click handler overlay
  // For now, provide a list-based fallback for wayfinding
  const visibleAmenities = useMemo(
    () => amenities.filter((a) => layerFilters.has(a.type)),
    [amenities, layerFilters]
  );

  if (loading) {
    return (
      <div className="fixed inset-0 bg-obsidian-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 size={40} className="animate-spin text-neon-violet mx-auto mb-4" />
          <p className="text-gray-400">Loading venue...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="fixed inset-0 bg-obsidian-900 flex items-center justify-center p-6">
        <div className="glass-strong rounded-2xl p-8 text-center max-w-md">
          <p className="text-neon-rose font-semibold">Venue unavailable</p>
          <p className="text-sm text-gray-400 mt-2 mb-6">{loadError}</p>
          <button onClick={onExit} className="px-5 py-2.5 rounded-xl bg-white/10 text-white">Back to events</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-obsidian-900">
      <Suspense fallback={<div className="flex items-center justify-center h-full"><Loader2 className="animate-spin text-neon-violet" /></div>}>
        <VenueScene
          seats={seats}
          amenities={amenities}
          stages={event.stages}
          mode={mode}
          selectedSeatId={selectedSeat?.id ?? null}
          cartSeatIds={cartSeatIds}
          layerFilters={layerFilters}
          accessibilityMode={accessibilityMode}
          crowdDensity={crowdDensity}
          activeStageId={activeStageId}
          wayfindingTarget={wayfindingTarget}
          userSeat={cartSeats[0] ?? null}
          onSelectSeat={handleSelectSeat}
        />
      </Suspense>

      <HUD
        event={event}
        venue={venue}
        mode={mode}
        setMode={setMode}
        layerFilters={layerFilters}
        toggleLayer={handleToggleLayer}
        accessibilityMode={accessibilityMode}
        setAccessibilityMode={setAccessibilityMode}
        crowdDensity={crowdDensity}
        setCrowdDensity={setCrowdDensity}
        cartCount={cartSeats.length}
        onOpenCart={() => setCartOpen(true)}
        onExit={onExit}
        stages={event.stages}
        activeStageId={activeStageId}
        setActiveStageId={setActiveStageId}
      />

      {/* Wayfinding amenity list (shown in wayfinding mode) */}
      {mode === 'wayfinding' && (
        <div className="absolute left-4 top-1/2 -translate-y-1/2 z-20 pointer-events-auto max-h-[60vh] overflow-y-auto">
          <div className="glass-strong rounded-2xl p-4 w-64">
            <h3 className="text-sm font-bold text-white mb-3">Find Your Way</h3>
            <div className="space-y-1.5">
              {visibleAmenities.map((a) => (
                <button
                  key={a.id}
                  onClick={() => handleAmenityClick(a)}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-lg text-left transition-all ${
                    wayfindingTarget?.id === a.id
                      ? 'bg-neon-cyan/20 border border-neon-cyan/40'
                      : 'hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <AmenityIcon type={a.type} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white font-medium truncate">{a.name}</p>
                    <p className="text-xs text-gray-500 capitalize">{a.type}</p>
                  </div>
                  {a.type === 'food' && (
                    <span className="text-xs text-neon-amber font-bold">Order</span>
                  )}
                </button>
              ))}
            </div>
            {wayfindingTarget && (
              <button
                onClick={() => setWayfindingTarget(null)}
                className="w-full mt-3 py-2 rounded-lg bg-white/5 text-xs text-gray-400 hover:text-white transition-colors"
              >
                Clear path
              </button>
            )}
          </div>
        </div>
      )}

      <SeatPreviewDrawer
        seat={selectedSeat}
        onClose={() => setSelectedSeat(null)}
        onAddToCart={handleAddToCart}
        inCart={selectedSeat ? cartSeatIds.has(selectedSeat.id) : false}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        seats={cartSeats}
        event={event}
        onRemove={handleRemoveSeat}
        onClear={() => setCartSeats([])}
      />

      <FoodPanel
        open={foodOpen}
        onClose={() => setFoodOpen(false)}
        amenity={foodAmenity}
        foodItems={foodItems.filter((f) => f.amenity_id === foodAmenity?.id)}
      />
    </div>
  );
}

function AmenityIcon({ type }: { type: string }) {
  const colors: Record<string, string> = {
    food: '#F59E0B',
    restroom: '#06B6D4',
    merch: '#7C3AED',
    medical: '#EF4444',
    parking: '#3B82F6',
    exit: '#10B981',
  };
  return (
    <div
      className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
      style={{ backgroundColor: `${colors[type]}20` }}
    >
      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: colors[type], boxShadow: `0 0 6px ${colors[type]}` }} />
    </div>
  );
}

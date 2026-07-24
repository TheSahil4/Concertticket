import { Fragment } from 'react';
import { motion } from 'framer-motion';
import { X, Star, Eye, Volume2, Ruler, AlertTriangle, Check, Plus, Accessibility, Camera } from 'lucide-react';
import type { Seat } from '@/types/database';

interface SeatPreviewDrawerProps {
  seat: Seat | null;
  onClose: () => void;
  onAddToCart: (seat: Seat) => void;
  inCart: boolean;
}

const TIER_LABELS: Record<string, string> = {
  floor: 'Floor',
  lower: 'Lower Bowl',
  upper: 'Upper Bowl',
  vip: 'VIP Suite',
};

const TIER_COLORS: Record<string, string> = {
  floor: '#10B981',
  lower: '#06B6D4',
  upper: '#3B82F6',
  vip: '#3B82F6',
};

export function SeatPreviewDrawer({ seat, onClose, onAddToCart, inCart }: SeatPreviewDrawerProps) {
  return (
    <>
      {seat && (
        <Fragment key={seat.id}>
          <motion.div
            className="fixed inset-0 bg-obsidian-900/40 backdrop-blur-sm z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed right-0 top-0 bottom-0 w-full max-w-md z-40 glass-strong border-l border-white/10 overflow-y-auto"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider">Seat Preview</p>
                  <h2 className="text-2xl font-bold text-white">
                    {seat.section} · Row {seat.row_label} · Seat {seat.number}
                  </h2>
                </div>
                <button onClick={onClose} className="text-gray-400 hover:text-white p-2">
                  <X size={22} />
                </button>
              </div>

              {/* View render preview */}
              <div className="relative rounded-2xl overflow-hidden mb-5 h-56 bg-gradient-to-b from-neon-violet/20 via-obsidian-700 to-obsidian-900">
                <div className="absolute inset-0 grid-bg opacity-30" />
                {/* Simulated stage view */}
                <div className="absolute inset-0 flex items-end justify-center pb-4">
                  <div className="w-3/4 h-1/3 bg-gradient-to-t from-neon-violet/40 to-neon-cyan/30 rounded-t-lg flex items-center justify-center">
                    <Camera size={32} className="text-white/60" />
                  </div>
                </div>
                <div className="absolute top-3 left-3 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-obsidian-900/60 backdrop-blur-md">
                  <div className="w-2 h-2 rounded-full bg-neon-emerald animate-pulse" />
                  <span className="text-xs text-white font-medium">Live Render Preview</span>
                </div>
                <div className="absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-obsidian-900/60 backdrop-blur-md">
                  <span className="text-xs text-gray-400">360° available</span>
                </div>
              </div>

              {/* Tier badge + price */}
              <div className="flex items-center gap-3 mb-5">
                <span
                  className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: `${TIER_COLORS[seat.tier]}20`,
                    color: TIER_COLORS[seat.tier],
                    border: `1px solid ${TIER_COLORS[seat.tier]}40`,
                  }}
                >
                  {TIER_LABELS[seat.tier]}
                </span>
                {seat.accessible && (
                  <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/40">
                    <Accessibility size={12} /> Accessible
                  </span>
                )}
                <span className="ml-auto text-3xl font-bold font-mono text-white">
                  ${seat.price.toFixed(0)}
                </span>
              </div>

              {/* View metrics */}
              <div className="grid grid-cols-2 gap-3 mb-5">
                <MetricCard
                  icon={Eye}
                  label="Stage Visibility"
                  value={`${seat.view_rating}/5`}
                  stars={seat.view_rating}
                  color="#7C3AED"
                />
                <MetricCard
                  icon={Volume2}
                  label="Sound Quality"
                  value={`${seat.sound_score}/5`}
                  stars={seat.sound_score}
                  color="#06B6D4"
                />
                <MetricCard
                  icon={Ruler}
                  label="Distance to Stage"
                  value={`${seat.distance_to_stage.toFixed(0)}m`}
                  color="#10B981"
                />
                <MetricCard
                  icon={Star}
                  label="Viewing Angle"
                  value={`${Math.round(90 - (seat.x / 30) * 25)}°`}
                  color="#F59E0B"
                />
              </div>

              {/* Obstruction warning */}
              {seat.obstruction_notes && (
                <div className="flex items-start gap-3 p-4 rounded-xl bg-neon-amber/10 border border-neon-amber/20 mb-5">
                  <AlertTriangle size={18} className="text-neon-amber flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-neon-amber">View Notice</p>
                    <p className="text-xs text-gray-400 mt-0.5">{seat.obstruction_notes}</p>
                  </div>
                </div>
              )}

              {/* Add to cart */}
              {seat.status === 'sold_out' ? (
                <div className="w-full py-4 rounded-xl bg-white/5 text-center text-gray-500 font-medium">
                  Sold Out
                </div>
              ) : inCart ? (
                <div className="w-full py-4 rounded-xl bg-neon-amber/20 border border-neon-amber/40 text-neon-amber font-semibold text-center flex items-center justify-center gap-2">
                  <Check size={20} /> Added to Cart
                </div>
              ) : (
                <button
                  onClick={() => onAddToCart(seat)}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-neon-violet to-neon-cyan text-white font-semibold flex items-center justify-center gap-2 hover:shadow-[0_0_20px_rgba(124,58,237,0.5)] transition-all"
                >
                  <Plus size={20} /> Add to Cart · ${seat.price.toFixed(0)}
                </button>
              )}
            </div>
          </motion.div>
        </Fragment>
      )}
    </>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  stars,
  color,
}: {
  icon: typeof Star;
  label: string;
  value: string;
  stars?: number;
  color: string;
}) {
  return (
    <div className="glass rounded-xl p-3.5">
      <div className="flex items-center gap-2 mb-1.5">
        <Icon size={14} style={{ color }} />
        <span className="text-xs text-gray-400">{label}</span>
      </div>
      <div className="text-lg font-bold font-mono text-white">{value}</div>
      {stars !== undefined && (
        <div className="flex gap-0.5 mt-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <Star
              key={i}
              size={10}
              className={i <= stars ? 'fill-current' : 'opacity-20'}
              style={{ color: stars >= 4 ? '#10B981' : stars >= 3 ? '#F59E0B' : '#EF4444' }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

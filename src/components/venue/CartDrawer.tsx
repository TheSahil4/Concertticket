import { Fragment, useState } from 'react';
import { motion } from 'framer-motion';
import { X, Trash2, ShoppingCart, CreditCard, Loader2, Check, Ticket, Download } from 'lucide-react';
import type { Seat, ConcertEvent } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { createTicketOrder } from '@/lib/dataService';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  seats: Seat[];
  event: ConcertEvent;
  onRemove: (seatId: string) => void;
  onClear: () => void;
}

export function CartDrawer({ open, onClose, seats, event, onRemove, onClear }: CartDrawerProps) {
  const { user } = useAuth();
  const [checkout, setCheckout] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [confirmed, setConfirmed] = useState<{ id: string; qr: string } | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const total = seats.reduce((sum, s) => sum + s.price, 0);
  const fees = total * 0.12;
  const grandTotal = total + fees;

  const handleCheckout = async () => {
    if (!user) return;
    setProcessing(true);
    setCheckoutError(null);

    const seatData = seats.map((s) => ({
      section: s.section,
      row: s.row_label,
      number: s.number,
      price: s.price,
    }));

    const qrPayload = `NEONPULSE|${event.id}|${user.id}|${Date.now()}|${seats.map((s) => s.id).join(',')}`;

    const result = await createTicketOrder({
      userId: user.id,
      eventId: event.id,
      seats: seatData,
      total: grandTotal,
      qrPayload,
    });

    setProcessing(false);

    if (!result.error && result.id) {
      setConfirmed({ id: result.id, qr: qrPayload });
      onClear();
    } else {
      setCheckoutError(result.error ?? 'Your order could not be completed.');
    }
  };

  const downloadTicket = () => {
    if (!confirmed) return;
    const content = `NEON PULSE — CONCERT TICKET\n\nEvent: ${event.title}\nArtist: ${event.artist}\nDate: ${new Date(event.event_date).toLocaleString()}\n\nSeats: ${seats.length > 0 ? 'See order details' : ''}\nOrder ID: ${confirmed.id}\n\nQR Data: ${confirmed.qr}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neon-pulse-ticket-${confirmed.id.slice(0, 8)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClose = () => {
    onClose();
    setTimeout(() => {
      setCheckout(false);
      setConfirmed(null);
    }, 300);
  };

  return (
    <>
      {open && (
        <Fragment key="cart-drawer">
          <motion.div
            className="fixed inset-0 bg-obsidian-900/40 backdrop-blur-sm z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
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
                <div className="flex items-center gap-3">
                  <ShoppingCart className="text-neon-amber" size={24} />
                  <h2 className="text-xl font-bold text-white">Your Cart</h2>
                </div>
                <button onClick={handleClose} className="text-gray-400 hover:text-white p-2">
                  <X size={22} />
                </button>
              </div>

              {confirmed ? (
                <div className="text-center py-8">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-neon-emerald/20 mb-4"
                  >
                    <Check size={40} className="text-neon-emerald" />
                  </motion.div>
                  <h3 className="text-2xl font-bold text-white mb-2">Tickets Confirmed!</h3>
                  <p className="text-sm text-gray-400 mb-6">Your secure QR tickets are ready</p>

                  <div className="glass rounded-2xl p-6 mb-4">
                    <div className="flex justify-center mb-4">
                      <QrTicket payload={confirmed.qr} />
                    </div>
                    <div className="text-left space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Event</span>
                        <span className="text-white font-medium">{event.title}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Order ID</span>
                        <span className="text-white font-mono text-xs">{confirmed.id.slice(0, 8)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Status</span>
                        <span className="text-neon-emerald font-medium">Confirmed</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={downloadTicket}
                    className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-white font-medium flex items-center justify-center gap-2 hover:bg-white/10 transition-all"
                  >
                    <Download size={18} /> Download Tickets
                  </button>
                  <button
                    onClick={handleClose}
                    className="w-full py-3 mt-2 rounded-xl text-gray-400 hover:text-white transition-colors"
                  >
                    Continue Exploring
                  </button>
                </div>
              ) : seats.length === 0 ? (
                <div className="text-center py-16">
                  <ShoppingCart size={48} className="text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-400">Your cart is empty</p>
                  <p className="text-sm text-gray-600 mt-1">Select seats to get started</p>
                </div>
              ) : (
                <>
                  {!checkout ? (
                    <>
                      <div className="space-y-3 mb-6">
                        {seats.map((seat) => (
                          <motion.div
                            key={seat.id}
                            layout
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="glass rounded-xl p-4 flex items-center gap-3"
                          >
                            <div className="w-10 h-10 rounded-lg bg-neon-amber/20 flex items-center justify-center flex-shrink-0">
                              <Ticket size={18} className="text-neon-amber" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-white truncate">
                                {seat.section} · Row {seat.row_label} · #{seat.number}
                              </p>
                              <p className="text-xs text-gray-500 capitalize">{seat.tier} tier</p>
                            </div>
                            <span className="font-mono font-bold text-white">${seat.price.toFixed(0)}</span>
                            <button
                              onClick={() => onRemove(seat.id)}
                              className="text-gray-500 hover:text-neon-rose p-1"
                            >
                              <Trash2 size={16} />
                            </button>
                          </motion.div>
                        ))}
                      </div>

                      <div className="glass rounded-xl p-4 space-y-2 mb-4">
                        <Row label="Subtotal" value={`$${total.toFixed(2)}`} />
                        <Row label="Service fees" value={`$${fees.toFixed(2)}`} />
                        <div className="border-t border-white/10 pt-2">
                          <Row label="Total" value={`$${grandTotal.toFixed(2)}`} bold />
                        </div>
                      </div>

                      <button
                        onClick={() => setCheckout(true)}
                        className="w-full py-4 rounded-xl bg-gradient-to-r from-neon-violet to-neon-cyan text-white font-semibold flex items-center justify-center gap-2 hover:shadow-[0_0_20px_rgba(124,58,237,0.5)] transition-all"
                      >
                        <CreditCard size={20} /> Proceed to Checkout
                      </button>
                    </>
                  ) : (
                    <CheckoutForm
                      total={grandTotal}
                      processing={processing}
                      onBack={() => setCheckout(false)}
                      onPay={handleCheckout}
                      needsAuth={!user}
                      error={checkoutError}
                    />
                  )}
                </>
              )}
            </div>
          </motion.div>
        </Fragment>
      )}
    </>
  );
}

function CheckoutForm({
  total,
  processing,
  onBack,
  onPay,
  needsAuth,
  error,
}: {
  total: number;
  processing: boolean;
  onBack: () => void;
  onPay: () => void;
  needsAuth: boolean;
  error: string | null;
}) {
  return (
    <div>
      <button onClick={onBack} className="text-sm text-gray-400 hover:text-white mb-4 flex items-center gap-1">
        ← Back to cart
      </button>

      {needsAuth && (
        <div className="p-4 rounded-xl bg-neon-amber/10 border border-neon-amber/20 mb-4 text-sm text-neon-amber">
          Please sign in to complete your purchase.
        </div>
      )}

      <h3 className="text-lg font-bold text-white mb-4">Payment Details</h3>
      <div className="space-y-3 mb-6">
        <input
          placeholder="Cardholder name"
          disabled={needsAuth}
          className="w-full px-4 py-3 bg-obsidian-800/60 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:border-neon-cyan outline-none transition-all"
        />
        <input
          placeholder="4242 4242 4242 4242"
          disabled={needsAuth}
          className="w-full px-4 py-3 bg-obsidian-800/60 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:border-neon-cyan outline-none transition-all font-mono"
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            placeholder="MM / YY"
            disabled={needsAuth}
            className="px-4 py-3 bg-obsidian-800/60 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:border-neon-cyan outline-none transition-all font-mono"
          />
          <input
            placeholder="CVC"
            disabled={needsAuth}
            className="px-4 py-3 bg-obsidian-800/60 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:border-neon-cyan outline-none transition-all font-mono"
          />
        </div>
      </div>

      <div className="glass rounded-xl p-4 mb-4">
        <Row label="Total due today" value={`$${total.toFixed(2)}`} bold />
      </div>
      {error && <p className="text-sm text-neon-rose mb-3">{error}</p>}

      <button
        onClick={onPay}
        disabled={processing || needsAuth}
        className="w-full py-4 rounded-xl bg-gradient-to-r from-neon-emerald to-neon-cyan text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50 hover:shadow-[0_0_20px_rgba(16,185,129,0.5)] transition-all"
      >
        {processing ? (
          <>
            <Loader2 size={20} className="animate-spin" /> Processing...
          </>
        ) : (
          <>
            <CreditCard size={20} /> Pay ${total.toFixed(2)}
          </>
        )}
      </button>
      <p className="text-xs text-gray-600 text-center mt-3">
        Secured payment · Demo mode (no real charge)
      </p>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={bold ? 'text-white font-semibold' : 'text-gray-400'}>{label}</span>
      <span className={`${bold ? 'text-white font-bold text-lg' : 'text-gray-300'} font-mono`}>{value}</span>
    </div>
  );
}

// Simple SVG QR-like visual (not a real QR code, but a visual representation)
function QrTicket({ payload }: { payload: string }) {
  const cells = 21;
  const grid: boolean[][] = [];
  let hash = 0;
  for (let i = 0; i < payload.length; i++) {
    hash = ((hash << 5) - hash) + payload.charCodeAt(i);
    hash |= 0;
  }
  let seed = Math.abs(hash);
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let r = 0; r < cells; r++) {
    grid[r] = [];
    for (let c = 0; c < cells; c++) {
      // Position detection squares
      const isCorner =
        (r < 7 && c < 7) || (r < 7 && c >= cells - 7) || (r >= cells - 7 && c < 7);
      if (isCorner) {
        const cr = r < 7 ? r : r - (cells - 7);
        const cc = c < 7 ? c : c - (cells - 7);
        grid[r][c] = cr === 0 || cr === 6 || cc === 0 || cc === 6 || (cr >= 2 && cr <= 4 && cc >= 2 && cc <= 4);
      } else {
        grid[r][c] = rand() > 0.5;
      }
    }
  }

  const size = 160;
  const cellSize = size / cells;

  return (
    <svg width={size} height={size} className="rounded-lg bg-white p-2">
      <rect width={size} height={size} fill="white" />
      {grid.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={c * cellSize}
              y={r * cellSize}
              width={cellSize}
              height={cellSize}
              fill="#08080A"
            />
          ) : null
        )
      )}
    </svg>
  );
}

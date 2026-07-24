import { Fragment, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, UtensilsCrossed, Plus, Minus, ShoppingCart, Check, Loader2, Clock, Package } from 'lucide-react';
import type { Amenity, FoodItem } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { createFoodOrder } from '@/lib/dataService';

interface FoodPanelProps {
  open: boolean;
  onClose: () => void;
  amenity: Amenity | null;
  foodItems: FoodItem[];
}

export function FoodPanel({ open, onClose, amenity, foodItems }: FoodPanelProps) {
  const { user } = useAuth();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [ordering, setOrdering] = useState(false);
  const [orderConfirmed, setOrderConfirmed] = useState<{ counter: string; minutes: number } | null>(null);

  useEffect(() => {
    if (!open) {
      setCart({});
      setOrderConfirmed(null);
    }
  }, [open]);

  const addToCart = (id: string) => setCart((c) => ({ ...c, [id]: (c[id] ?? 0) + 1 }));
  const removeFromCart = (id: string) =>
    setCart((c) => {
      const next = { ...c };
      if (next[id] > 1) next[id]--;
      else delete next[id];
      return next;
    });

  const cartItems = Object.entries(cart).map(([id, qty]) => ({
    item: foodItems.find((f) => f.id === id)!,
    qty,
  }));
  const total = cartItems.reduce((sum, { item, qty }) => sum + item.price * qty, 0);
  const maxPrep = Math.max(...cartItems.map(({ item }) => item.prep_minutes), 0);

  const placeOrder = async () => {
    if (!user || !amenity) return;
    setOrdering(true);
    const items = cartItems.map(({ item, qty }) => ({ name: item.name, price: item.price, qty }));
    const counter = `Counter ${Math.floor(Math.random() * 6) + 1}`;

    const { error } = await createFoodOrder({
      userId: user.id,
      amenityId: amenity.id,
      items,
      total,
      counter,
      prepMinutes: maxPrep,
    });

    setOrdering(false);
    if (!error) {
      setOrderConfirmed({ counter, minutes: maxPrep });
      setCart({});
    }
  };

  return (
    <>
      {open && amenity && (
        <Fragment key="food-panel">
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
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-neon-amber/20 flex items-center justify-center">
                    <UtensilsCrossed size={20} className="text-neon-amber" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">{amenity.name}</h2>
                    <p className="text-sm text-gray-400">{amenity.description}</p>
                  </div>
                </div>
                <button onClick={onClose} className="text-gray-400 hover:text-white p-2">
                  <X size={22} />
                </button>
              </div>

              {orderConfirmed ? (
                <div className="text-center py-8">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-neon-emerald/20 mb-4"
                  >
                    <Check size={40} className="text-neon-emerald" />
                  </motion.div>
                  <h3 className="text-2xl font-bold text-white mb-2">Order Placed!</h3>
                  <div className="glass rounded-2xl p-5 max-w-xs mx-auto text-left space-y-3 mt-4">
                    <div className="flex items-center gap-3">
                      <Clock size={18} className="text-neon-amber" />
                      <div>
                        <p className="text-xs text-gray-500">Estimated prep time</p>
                        <p className="text-white font-bold">Ready in {orderConfirmed.minutes} mins</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Package size={18} className="text-neon-cyan" />
                      <div>
                        <p className="text-xs text-gray-500">Pickup at</p>
                        <p className="text-white font-bold">{orderConfirmed.counter}</p>
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-gray-500 mt-4">You'll be notified when your order is ready for pickup.</p>
                  <button
                    onClick={onClose}
                    className="w-full py-3 mt-6 rounded-xl bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all"
                  >
                    Continue Exploring
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-3 mb-6">
                    {foodItems.length === 0 ? (
                      <p className="text-center text-gray-500 py-8">Loading menu...</p>
                    ) : (
                      foodItems.map((item) => (
                        <motion.div
                          key={item.id}
                          layout
                          className="glass rounded-xl p-3 flex items-center gap-3"
                        >
                          {item.image_url && (
                            <img
                              src={item.image_url}
                              alt={item.name}
                              className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-white truncate">{item.name}</p>
                            <p className="text-xs text-gray-500 line-clamp-1">{item.description}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="font-mono font-bold text-neon-emerald">${item.price.toFixed(0)}</span>
                              <span className="text-xs text-gray-600">· {item.prep_minutes} min</span>
                            </div>
                          </div>
                          {cart[item.id] ? (
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <button
                                onClick={() => removeFromCart(item.id)}
                                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                              >
                                <Minus size={14} className="text-white" />
                              </button>
                              <span className="w-6 text-center font-mono text-white font-bold">
                                {cart[item.id]}
                              </span>
                              <button
                                onClick={() => addToCart(item.id)}
                                className="w-7 h-7 rounded-lg bg-neon-amber/20 hover:bg-neon-amber/30 flex items-center justify-center transition-colors"
                              >
                                <Plus size={14} className="text-neon-amber" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => addToCart(item.id)}
                              className="w-8 h-8 rounded-lg bg-neon-amber/20 hover:bg-neon-amber/30 flex items-center justify-center transition-colors flex-shrink-0"
                            >
                              <Plus size={16} className="text-neon-amber" />
                            </button>
                          )}
                        </motion.div>
                      ))
                    )}
                  </div>

                  {cartItems.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="glass rounded-2xl p-4 sticky bottom-0"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm text-gray-400">{cartItems.length} item{cartItems.length > 1 ? 's' : ''}</span>
                        <span className="text-xl font-bold font-mono text-white">${total.toFixed(2)}</span>
                      </div>
                      <button
                        onClick={placeOrder}
                        disabled={ordering || !user}
                        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-neon-amber to-neon-rose text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50 hover:shadow-[0_0_15px_rgba(245,158,11,0.4)] transition-all"
                      >
                        {ordering ? (
                          <>
                            <Loader2 size={18} className="animate-spin" /> Placing order...
                          </>
                        ) : !user ? (
                          'Sign in to order'
                        ) : (
                          <>
                            <ShoppingCart size={18} /> Place Order
                          </>
                        )}
                      </button>
                    </motion.div>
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

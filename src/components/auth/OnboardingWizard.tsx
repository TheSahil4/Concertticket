import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, ChevronRight, ChevronLeft, Music, DollarSign, MapPin, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const GENRES = ['Electronic', 'House', 'Indie Rock', 'Hip Hop', 'Pop', 'R&B', 'Techno', 'Latin', 'K-Pop', 'Jazz', 'Country', 'Metal'];
const CITIES = ['Los Angeles', 'New York', 'Chicago', 'Miami', 'Austin', 'San Francisco', 'Seattle', 'Denver', 'Nashville', 'Boston'];

export function OnboardingWizard({ onComplete }: { onComplete: () => void }) {
  const { savePreferences } = useAuth();
  const [step, setStep] = useState(0);
  const [genres, setGenres] = useState<string[]>([]);
  const [budget, setBudget] = useState<[number, number]>([0, 200]);
  const [city, setCity] = useState('Los Angeles');
  const [saving, setSaving] = useState(false);

  const steps = [
    { title: 'Favorite Genres', desc: 'Pick the music you love — we\'ll tailor your concert feed.', icon: Music },
    { title: 'Budget Range', desc: 'Set your comfortable spending range per ticket.', icon: DollarSign },
    { title: 'Your City', desc: 'Where do you want to discover live events?', icon: MapPin },
  ];

  const toggleGenre = (g: string) => {
    setGenres((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  };

  const handleFinish = async () => {
    setSaving(true);
    await savePreferences({ genres, budget_min: budget[0], budget_max: budget[1], city });
    setSaving(false);
    onComplete();
  };

  const canProceed = step === 0 ? genres.length > 0 : step === 1 ? true : !!city;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian-900">
      <div className="w-full max-w-2xl">
        {/* Progress */}
        <div className="flex items-center gap-2 mb-8 justify-center">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                i <= step ? 'w-12 bg-gradient-to-r from-neon-violet to-neon-cyan' : 'w-8 bg-white/10'
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.3 }}
            className="glass-strong rounded-3xl p-10"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neon-violet to-neon-cyan flex items-center justify-center">
                {(() => {
                  const Icon = steps[step].icon;
                  return <Icon size={20} className="text-white" />;
                })()}
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider">Step {step + 1} of {steps.length}</p>
                <h2 className="text-xl font-bold text-white">{steps[step].title}</h2>
              </div>
            </div>
            <p className="text-gray-400 text-sm mb-6">{steps[step].desc}</p>

            {step === 0 && (
              <div className="grid grid-cols-3 gap-3">
                {GENRES.map((g) => (
                  <button
                    key={g}
                    onClick={() => toggleGenre(g)}
                    className={`relative py-3 px-4 rounded-xl border text-sm font-medium transition-all ${
                      genres.includes(g)
                        ? 'bg-neon-violet/20 border-neon-violet text-white'
                        : 'bg-white/5 border-white/10 text-gray-400 hover:border-white/20'
                    }`}
                  >
                    {g}
                    {genres.includes(g) && (
                      <Check size={14} className="absolute top-1.5 right-1.5 text-neon-violet" />
                    )}
                  </button>
                ))}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold font-mono text-neon-emerald">${budget[0]}</span>
                  <span className="text-2xl font-bold font-mono text-neon-cyan">${budget[1]}+</span>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-gray-400 mb-2 block">Minimum</label>
                    <input
                      type="range"
                      min={0}
                      max={500}
                      step={10}
                      value={budget[0]}
                      onChange={(e) => setBudget([Math.min(Number(e.target.value), budget[1]), budget[1]])}
                      className="w-full accent-neon-violet"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-2 block">Maximum</label>
                    <input
                      type="range"
                      min={0}
                      max={1000}
                      step={10}
                      value={budget[1]}
                      onChange={(e) => setBudget([budget[0], Math.max(Number(e.target.value), budget[0])])}
                      className="w-full accent-neon-cyan"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="grid grid-cols-2 gap-3">
                {CITIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCity(c)}
                    className={`py-3 px-4 rounded-xl border text-sm font-medium transition-all flex items-center gap-2 ${
                      city === c
                        ? 'bg-neon-cyan/20 border-neon-cyan text-white'
                        : 'bg-white/5 border-white/10 text-gray-400 hover:border-white/20'
                    }`}
                  >
                    <MapPin size={16} className={city === c ? 'text-neon-cyan' : 'text-gray-500'} />
                    {c}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between mt-8">
              <button
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0}
                className="flex items-center gap-1 text-sm text-gray-400 hover:text-white disabled:opacity-30 transition-colors"
              >
                <ChevronLeft size={18} /> Back
              </button>
              {step < steps.length - 1 ? (
                <button
                  onClick={() => setStep((s) => s + 1)}
                  disabled={!canProceed}
                  className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-neon-violet to-neon-cyan rounded-xl text-sm font-semibold text-white disabled:opacity-40 transition-all hover:shadow-[0_0_15px_rgba(124,58,237,0.4)]"
                >
                  Next <ChevronRight size={18} />
                </button>
              ) : (
                <button
                  onClick={handleFinish}
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-neon-emerald to-neon-cyan rounded-xl text-sm font-semibold text-white transition-all hover:shadow-[0_0_15px_rgba(16,185,129,0.4)]"
                >
                  {saving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
                  {saving ? 'Saving...' : 'Enter Platform'}
                </button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

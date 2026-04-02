import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useLocation, useSearch } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HeartPulse, ArrowLeft, Mic, MapPin, Navigation,
  Car, Bike, Zap, Volume2, ExternalLink, RotateCcw,
  Loader2, ChevronRight, CheckCircle2, X, Radio, MessageSquare
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

// ─── Types ───────────────────────────────────────────────────────────────────

interface GeoResult {
  lat: number;
  lon: number;
  display_name: string;
  short_name: string;
}

type Phase =
  | 'guided-pickup'      // conversational: asking for pickup
  | 'guided-destination' // conversational: asking for destination
  | 'ambient'            // always-on: listening for full "book a cab from X to Y"
  | 'geocoding'
  | 'prices'
  | 'done';

interface VehicleOption {
  type: 'bike' | 'auto' | 'car';
  label: string;
  icon: React.ReactNode;
  basefare: number;
  perKm: number;
  eta: string;
  color: string;
  borderColor: string;
}

// ─── Shared helpers ───────────────────────────────────────────────────────────

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function geocode(query: string): Promise<GeoResult | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`,
      { headers: { 'Accept-Language': 'en' } }
    );
    const data = await res.json();
    if (!data.length) return null;
    const item = data[0];
    const parts = (item.display_name as string).split(',');
    return {
      lat: parseFloat(item.lat),
      lon: parseFloat(item.lon),
      display_name: item.display_name,
      short_name: parts.slice(0, 2).join(',').trim(),
    };
  } catch {
    return null;
  }
}

function calcPrice(km: number, base: number, perKm: number) {
  return Math.round(base + km * perKm);
}

function speak(text: string): Promise<void> {
  return new Promise((res) => {
    if (!('speechSynthesis' in window)) { res(); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.88; u.pitch = 1.05; u.volume = 1;
    u.onend = () => res();
    u.onerror = () => res();
    window.speechSynthesis.speak(u);
  });
}

function buildUberUrl(pickup: GeoResult, dropoff: GeoResult): string {
  const p = new URLSearchParams({
    'pickup[latitude]': pickup.lat.toString(),
    'pickup[longitude]': pickup.lon.toString(),
    'pickup[formatted_address]': pickup.short_name,
    'dropoff[latitude]': dropoff.lat.toString(),
    'dropoff[longitude]': dropoff.lon.toString(),
    'dropoff[formatted_address]': dropoff.short_name,
  });
  return `https://m.uber.com/ul/?action=setPickup&${p}`;
}

function buildOlaUrl(pickup: GeoResult, dropoff: GeoResult): string {
  return `https://book.olacabs.com/?pickup_name=${encodeURIComponent(pickup.short_name)}&drop_name=${encodeURIComponent(dropoff.short_name)}&pickup_lat=${pickup.lat}&pickup_lng=${pickup.lon}&drop_lat=${dropoff.lat}&drop_lng=${dropoff.lon}`;
}

/** Parse "from X to Y" from ambient transcript */
function parseAmbientLocations(text: string): { pickup: string; destination: string } | null {
  const t = text.toLowerCase();
  const hasTrigger = /\b(book|get|need|want|order|call)\b/.test(t) &&
    /\b(cab|ride|taxi|auto|car|uber|ola)\b/.test(t);
  if (!hasTrigger) return null;
  const match = text.match(/\bfrom\s+(.+?)\s+to\s+(.+)/i);
  if (match) return { pickup: match[1].trim(), destination: match[2].trim() };
  return null;
}

// ─── Speech recognition hook ──────────────────────────────────────────────────

function useSR() {
  const recRef = useRef<any>(null);
  const restartTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = useCallback(() => {
    if (restartTimer.current) clearTimeout(restartTimer.current);
    try { recRef.current?.stop(); } catch { /* ignore */ }
    recRef.current = null;
  }, []);

  /** Listen once for a single result then stop */
  const listenOnce = useCallback((onResult: (text: string) => void, onError?: () => void) => {
    stop();
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { onError?.(); return; }
    const rec = new SR();
    recRef.current = rec;
    rec.lang = 'en-IN'; rec.continuous = false; rec.interimResults = false;
    rec.onresult = (e: any) => {
      const text = (e.results[0][0] as SpeechRecognitionAlternative).transcript;
      onResult(text);
    };
    rec.onerror = () => onError?.();
    rec.onend = () => {};
    try { rec.start(); } catch { onError?.(); }
  }, [stop]);

  /** Listen continuously, firing callback on each final result */
  const listenContinuous = useCallback((
    onFinal: (text: string) => void,
    onInterim?: (text: string) => void,
    onEnd?: () => void
  ) => {
    stop();
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    recRef.current = rec;
    rec.lang = 'en-IN'; rec.continuous = true; rec.interimResults = true;
    rec.onresult = (e: any) => {
      const results = Array.from(e.results as SpeechRecognitionResultList);
      const latest = results[results.length - 1];
      const text = (latest[0] as SpeechRecognitionAlternative).transcript;
      if (!(latest as SpeechRecognitionResult).isFinal) {
        onInterim?.(text);
      } else {
        onFinal(text);
      }
    };
    rec.onerror = (e: any) => {
      if (e.error === 'aborted') return;
      restartTimer.current = setTimeout(() => listenContinuous(onFinal, onInterim, onEnd), 1000);
    };
    rec.onend = () => {
      restartTimer.current = setTimeout(() => listenContinuous(onFinal, onInterim, onEnd), 300);
      onEnd?.();
    };
    try { rec.start(); } catch { /* ignore */ }
  }, [stop]);

  return { listenOnce, listenContinuous, stop };
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CabBooking() {
  const [, navigate] = useLocation();
  const search = useSearch();
  const isGuided = new URLSearchParams(search).get('guided') === 'true';

  const [phase, setPhase] = useState<Phase>(isGuided ? 'guided-pickup' : 'ambient');
  const [pickupText, setPickupText] = useState('');
  const [destText, setDestText] = useState('');
  const [liveText, setLiveText] = useState('');
  const [pickupGeo, setPickupGeo] = useState<GeoResult | null>(null);
  const [dropoffGeo, setDropoffGeo] = useState<GeoResult | null>(null);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const processingRef = useRef(false);
  const { listenOnce, listenContinuous, stop } = useSR();

  const vehicles: VehicleOption[] = [
    { type: 'bike', label: 'Bike (Moto)', icon: <Bike className="w-5 h-5" />, basefare: 20, perKm: 8, eta: '3–5 min', color: 'text-emerald-700', borderColor: 'border-emerald-200' },
    { type: 'auto', label: 'Auto Rickshaw', icon: <Zap className="w-5 h-5" />, basefare: 30, perKm: 12, eta: '5–8 min', color: 'text-amber-700', borderColor: 'border-amber-200' },
    { type: 'car', label: 'Car (Go)', icon: <Car className="w-5 h-5" />, basefare: 50, perKm: 15, eta: '6–10 min', color: 'text-primary', borderColor: 'border-primary/30' },
  ];

  const sayIt = useCallback(async (text: string) => {
    setSpeaking(true);
    await speak(text);
    setSpeaking(false);
  }, []);

  // ── Geocode + show prices ──────────────────────────────────────────────────
  const showPrices = useCallback(async (pText: string, dText: string) => {
    processingRef.current = true;
    stop();
    setPhase('geocoding');
    setErrorMsg(null);

    const [pg, dg] = await Promise.all([geocode(pText), geocode(dText)]);

    if (!pg || !dg) {
      const missing = !pg ? pText : dText;
      setErrorMsg(`Could not find "${missing}". Please try again.`);
      await sayIt(`Sorry, I could not find ${missing}. Let's start over.`);
      processingRef.current = false;
      handleReset();
      return;
    }

    const km = haversineKm(pg.lat, pg.lon, dg.lat, dg.lon);
    setPickupGeo(pg);
    setDropoffGeo(dg);
    setDistanceKm(km);
    setPhase('prices');

    const bp = calcPrice(km, 20, 8);
    const ap = calcPrice(km, 30, 12);
    const cp = calcPrice(km, 50, 15);
    const distLabel = km < 1 ? 'under 1 kilometre' : `${km.toFixed(1)} kilometres`;

    await sayIt(
      `Perfect! The distance is ${distLabel}. ` +
      `Estimated fares — Bike ₹${bp}, Auto ₹${ap}, Car ₹${cp}. ` +
      `Say bike, auto, or car to open the app and book.`
    );

    // Listen for vehicle choice
    processingRef.current = false;
    setListening(true);
    listenOnce(
      async (text) => {
        setListening(false);
        const t = text.toLowerCase();
        let v: VehicleOption | null = null;
        if (/\b(bike|moto|motor|cycle)\b/.test(t)) v = vehicles[0];
        else if (/\b(auto|rickshaw|tuk)\b/.test(t)) v = vehicles[1];
        else if (/\b(car|cab|go|sedan|taxi)\b/.test(t)) v = vehicles[2];

        if (v) {
          setSelectedVehicle(v.type);
          setPhase('done');
          await sayIt(`Opening Uber for a ${v.label}. Your pickup and drop are filled in. The live price is shown in the app.`);
          window.open(buildUberUrl(pg, dg), '_blank');
        } else {
          await sayIt('Please say bike, auto, or car, or tap one of the options.');
        }
      },
      () => setListening(false)
    );
  }, [sayIt, listenOnce, stop, vehicles]);

  // ── Guided flow (wake-word triggered) ─────────────────────────────────────
  const startGuidedFlow = useCallback(async () => {
    setPhase('guided-pickup');
    setLiveText('');
    await sayIt('Which location would you like to be picked up from?');
    setListening(true);
    listenOnce(
      async (text) => {
        setListening(false);
        setPickupText(text);
        setLiveText('');
        setPhase('guided-destination');
        await sayIt(`Got it — ${text}. Where would you like to go?`);
        setListening(true);
        listenOnce(
          async (dText) => {
            setListening(false);
            setDestText(dText);
            setLiveText('');
            await showPrices(text, dText);
          },
          () => {
            setListening(false);
            sayIt('I did not catch that. Please say your destination.');
          }
        );
      },
      () => {
        setListening(false);
        sayIt('I did not catch that. Please say your pickup location.');
      }
    );
  }, [sayIt, listenOnce, showPrices]);

  // ── Ambient flow (always-on "book a cab from X to Y") ─────────────────────
  const startAmbientFlow = useCallback(() => {
    setPhase('ambient');
    setListening(true);
    listenContinuous(
      (text) => {
        if (processingRef.current) return;
        const parsed = parseAmbientLocations(text);
        if (parsed) {
          processingRef.current = true;
          setPickupText(parsed.pickup);
          setDestText(parsed.destination);
          setListening(false);
          showPrices(parsed.pickup, parsed.destination);
        }
      },
      (interim) => setLiveText(interim),
      () => setListening(false)
    );
  }, [listenContinuous, showPrices]);

  // ── Boot ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => {
      if (isGuided) {
        startGuidedFlow();
      } else {
        sayIt('Cab booking is active. Just say book a cab from your location to your destination.').then(startAmbientFlow);
      }
    }, 600);
    return () => {
      clearTimeout(t);
      stop();
      window.speechSynthesis.cancel();
    };
  }, []);

  const handleReset = useCallback(() => {
    processingRef.current = false;
    stop();
    window.speechSynthesis.cancel();
    setPickupText(''); setDestText(''); setLiveText('');
    setPickupGeo(null); setDropoffGeo(null); setDistanceKm(null);
    setSelectedVehicle(null); setErrorMsg(null);
    navigate('/cab-booking');
    setTimeout(() => {
      setPhase('ambient');
      setListening(true);
      startAmbientFlow();
    }, 300);
  }, [stop, navigate, startAmbientFlow]);

  const prices = distanceKm
    ? vehicles.map((v) => ({ ...v, price: calcPrice(distanceKm, v.basefare, v.perKm) }))
    : [];

  // ─── Step label for guided mode ────────────────────────────────────────────
  const stepLabel: Record<Phase, string> = {
    'guided-pickup': 'Step 1 — Say your pickup location',
    'guided-destination': 'Step 2 — Say your destination',
    'ambient': 'Say "Book a cab from [place] to [place]"',
    'geocoding': 'Finding your locations…',
    'prices': 'Say bike, auto, or car to book',
    'done': 'Ride booked!',
  };

  const micColor: Record<Phase, string> = {
    'guided-pickup': 'bg-violet-500',
    'guided-destination': 'bg-violet-500',
    'ambient': 'bg-primary',
    'geocoding': 'bg-slate-400',
    'prices': 'bg-primary',
    'done': 'bg-emerald-500',
  };

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f2f6fa] to-white">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 w-full border-b border-white/20 bg-white/60 backdrop-blur-xl">
        <div className="container mx-auto px-4 md:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-primary/10 p-2 rounded-xl">
              <HeartPulse className="h-6 w-6 text-primary" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">CareAI</span>
          </div>
          <button onClick={() => navigate('/')} className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-primary transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Home
          </button>
        </div>
      </nav>

      <main className="container mx-auto px-4 md:px-8 py-12 max-w-2xl pb-24">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary font-medium text-sm mb-4">
            {isGuided ? <MessageSquare className="w-4 h-4" /> : <Car className="w-4 h-4" />}
            <span>{isGuided ? 'Voice Activated' : 'Voice Cab Booking'}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-2">Book a Ride, Hands-Free</h1>
          {isGuided ? (
            <p className="text-slate-600">Activated by your voice — follow the steps below.</p>
          ) : (
            <p className="text-slate-600">
              Just say <span className="font-semibold text-slate-800">"Book a cab from [place] to [place]"</span> — always listening.
              <br />
              <span className="text-xs text-slate-400">Tip: from any page, say "Book a cab" twice to activate instantly.</span>
            </p>
          )}
        </motion.div>

        {/* Error */}
        <AnimatePresence>
          {errorMsg && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mb-4 flex items-center gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
              <X className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
              <button onClick={() => setErrorMsg(null)} className="ml-auto"><X className="w-4 h-4" /></button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-5">
          {/* ── Mic / voice status card ── */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <Card className="p-8 border border-slate-100 shadow-sm rounded-2xl bg-white text-center">

              {/* Guided step indicators */}
              {isGuided && (phase === 'guided-pickup' || phase === 'guided-destination') && (
                <div className="flex items-center justify-center gap-2 mb-6">
                  {['guided-pickup', 'guided-destination'].map((s, i) => (
                    <React.Fragment key={s}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                        phase === s ? 'bg-violet-500 text-white scale-110 shadow-md shadow-violet-300' : 'bg-slate-100 text-slate-400'
                      }`}>{i + 1}</div>
                      {i < 1 && <div className="w-8 h-px bg-slate-200" />}
                    </React.Fragment>
                  ))}
                </div>
              )}

              {/* Mic orb */}
              <div className="relative flex items-center justify-center mb-5">
                {listening && phase !== 'geocoding' && (
                  <>
                    <motion.div className="absolute w-28 h-28 rounded-full bg-primary/8"
                      animate={{ scale: [1, 1.35, 1], opacity: [0.5, 0, 0.5] }}
                      transition={{ duration: 2.5, repeat: Infinity }} />
                    <motion.div className="absolute w-20 h-20 rounded-full bg-primary/12"
                      animate={{ scale: [1, 1.2, 1], opacity: [0.6, 0, 0.6] }}
                      transition={{ duration: 2.5, repeat: Infinity, delay: 0.5 }} />
                  </>
                )}
                <div className={`relative w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all ${micColor[phase]}`}>
                  {speaking ? <Volume2 className="w-7 h-7 text-white animate-pulse" />
                    : phase === 'geocoding' ? <Loader2 className="w-7 h-7 text-white animate-spin" />
                    : phase === 'done' ? <CheckCircle2 className="w-7 h-7 text-white" />
                    : <Mic className="w-7 h-7 text-white" />}
                </div>
              </div>

              {/* Waveform */}
              {listening && !speaking && (
                <div className="flex items-center justify-center gap-1 h-7 mb-3">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <motion.div key={i}
                      animate={{ height: ['20%', '80%', '40%', '100%', '30%'] }}
                      transition={{ duration: 1.4, repeat: Infinity, repeatType: 'mirror', delay: i * 0.1, ease: 'easeInOut' }}
                      className="w-1 bg-primary/40 rounded-full"
                    />
                  ))}
                </div>
              )}

              {/* Status */}
              <div className="flex items-center justify-center gap-2 mb-2">
                <Radio className={`w-3.5 h-3.5 ${listening && !speaking ? 'text-primary animate-pulse' : 'text-slate-300'}`} />
                <span className={`text-sm font-semibold ${speaking ? 'text-amber-600' : listening ? 'text-primary' : 'text-slate-400'}`}>
                  {speaking ? 'CareAI is speaking…' : listening ? 'Listening…' : stepLabel[phase]}
                </span>
              </div>

              {/* Prompt text */}
              <p className="text-xs text-slate-400 mt-1">{stepLabel[phase]}</p>

              {/* Live transcript */}
              <AnimatePresence>
                {liveText && (
                  <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="text-xs text-slate-400 italic mt-3 px-4 py-2 bg-slate-50 rounded-lg">
                    "{liveText}"
                  </motion.p>
                )}
              </AnimatePresence>
            </Card>
          </motion.div>

          {/* ── Confirmed locations ── */}
          <AnimatePresence>
            {(pickupText || destText) && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Card className="p-6 border border-slate-100 shadow-sm rounded-2xl bg-white">
                  <h2 className="text-sm font-semibold text-slate-700 mb-4">Your Route</h2>
                  <div className="space-y-1">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                        <MapPin className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">Pickup</p>
                        <p className="text-slate-800 font-medium mt-0.5">
                          {pickupGeo?.short_name || pickupText}
                          {phase === 'guided-destination' && !pickupGeo && (
                            <span className="ml-2 text-xs text-violet-500">✓ confirmed</span>
                          )}
                        </p>
                      </div>
                    </div>
                    {destText && (
                      <>
                        <div className="ml-[15px] border-l-2 border-dashed border-slate-200 h-5" />
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <Navigation className="w-4 h-4 text-primary" />
                          </div>
                          <div>
                            <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">Destination</p>
                            <p className="text-slate-800 font-medium mt-0.5">
                              {dropoffGeo?.short_name || destText}
                            </p>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                  {distanceKm !== null && (
                    <p className="mt-4 text-xs text-slate-400 text-center">Distance: ~{distanceKm < 1 ? '< 1' : distanceKm.toFixed(1)} km</p>
                  )}
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Price cards ── */}
          <AnimatePresence>
            {(phase === 'prices' || phase === 'done') && prices.length > 0 && pickupGeo && dropoffGeo && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Card className="p-6 border border-slate-100 shadow-sm rounded-2xl bg-white">
                  <div className="flex items-center justify-between mb-1">
                    <h2 className="text-sm font-semibold text-slate-700">Fare Estimates</h2>
                    <span className="text-xs text-slate-400 bg-slate-50 border border-slate-100 rounded-full px-2 py-0.5">Say or tap to book</span>
                  </div>
                  <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 mb-5">
                    Live prices are shown inside Uber / Ola after opening.
                  </p>

                  <div className="space-y-3">
                    {prices.map((v, i) => (
                      <motion.button key={v.type}
                        initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}
                        onClick={() => {
                          setSelectedVehicle(v.type);
                          setPhase('done');
                          sayIt(`Opening Uber for a ${v.label}. Live price is shown in the app.`);
                          window.open(buildUberUrl(pickupGeo, dropoffGeo), '_blank');
                        }}
                        disabled={phase === 'done'}
                        className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${
                          selectedVehicle === v.type
                            ? 'border-primary bg-primary/5 shadow-sm'
                            : `${v.borderColor} bg-white hover:bg-slate-50`
                        } disabled:cursor-not-allowed`}
                      >
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-sm ${selectedVehicle === v.type ? 'bg-primary text-white' : `bg-slate-50 ${v.color}`}`}>
                          {v.icon}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-slate-800 text-sm">{v.label}</p>
                          <p className="text-xs text-slate-500 mt-0.5">ETA: {v.eta}</p>
                        </div>
                        <div className="text-right">
                          <p className={`text-lg font-bold ${v.color}`}>~₹{v.price}</p>
                          <p className="text-xs text-slate-400">estimated</p>
                        </div>
                        {selectedVehicle === v.type
                          ? <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />
                          : <ChevronRight className="w-4 h-4 text-slate-300 flex-shrink-0" />}
                      </motion.button>
                    ))}
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <a href={buildUberUrl(pickupGeo, dropoffGeo)} target="_blank" rel="noopener noreferrer"
                      className="h-12 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-lg">
                      <ExternalLink className="w-4 h-4" /> Open Uber
                    </a>
                    <a href={buildOlaUrl(pickupGeo, dropoffGeo)} target="_blank" rel="noopener noreferrer"
                      className="h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-lg">
                      <ExternalLink className="w-4 h-4" /> Open Ola
                    </a>
                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Done ── */}
          <AnimatePresence>
            {phase === 'done' && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                <Card className="p-6 border border-emerald-200 bg-emerald-50 rounded-2xl text-center shadow-sm">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
                  <p className="font-bold text-emerald-800 text-lg">Uber has been opened!</p>
                  <p className="text-sm text-emerald-600 mt-1 mb-5">Your locations are pre-filled. Live fare is shown inside the app.</p>
                  <Button onClick={handleReset} variant="outline" className="rounded-xl border-emerald-300 text-emerald-700 hover:bg-emerald-100">
                    <RotateCcw className="w-4 h-4 mr-2" /> Book Another Ride
                  </Button>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Manual fallback ── */}
          {phase === 'ambient' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
              <Card className="p-6 border border-slate-100 shadow-sm rounded-2xl bg-white">
                <h2 className="text-sm font-semibold text-slate-700 mb-4">Or type your locations</h2>
                <ManualEntry onSubmit={(p, d) => { setPickupText(p); setDestText(d); showPrices(p, d); }} />
              </Card>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}

// ─── Manual entry sub-component ──────────────────────────────────────────────
function ManualEntry({ onSubmit }: { onSubmit: (p: string, d: string) => void }) {
  const [pickup, setPickup] = useState('');
  const [dest, setDest] = useState('');
  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs text-slate-500 font-medium mb-1 block">Pickup</label>
        <input value={pickup} onChange={(e) => setPickup(e.target.value)}
          placeholder="e.g. Connaught Place, Delhi"
          className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 transition text-sm" />
      </div>
      <div>
        <label className="text-xs text-slate-500 font-medium mb-1 block">Destination</label>
        <input value={dest} onChange={(e) => setDest(e.target.value)}
          placeholder="e.g. Saket, Delhi"
          className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 transition text-sm" />
      </div>
      <Button onClick={() => { if (pickup.trim() && dest.trim()) onSubmit(pickup.trim(), dest.trim()); }}
        disabled={!pickup.trim() || !dest.trim()}
        className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-sm shadow-lg shadow-primary/20 disabled:opacity-40">
        Get Fare Estimates
      </Button>
    </div>
  );
}

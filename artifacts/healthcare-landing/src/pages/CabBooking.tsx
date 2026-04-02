import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HeartPulse, ArrowLeft, Mic, MapPin, Navigation,
  Car, Bike, Zap, Volume2, ExternalLink, RotateCcw,
  Loader2, ChevronRight, CheckCircle2, X, Radio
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

type Phase = 'listening' | 'geocoding' | 'prices' | 'done';

interface VehicleOption {
  type: 'bike' | 'auto' | 'car';
  label: string;
  icon: React.ReactNode;
  basefare: number;
  perKm: number;
  eta: string;
  color: string;
  borderColor: string;
  uberPath: string;
  olaType: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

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

/** Try to extract "from <pickup> to <destination>" from a transcript */
function parseLocations(text: string): { pickup: string; destination: string } | null {
  const t = text.toLowerCase();
  // Broad trigger: must contain cab/ride/taxi/auto/car/uber/ola AND "to"
  const hasTrigger = /\b(book|get|need|want|order|call|arrange)\b/.test(t) &&
    /\b(cab|ride|taxi|auto|car|uber|ola)\b/.test(t);
  if (!hasTrigger) return null;

  // Pattern: "from X to Y"
  const match = text.match(/\bfrom\s+(.+?)\s+to\s+(.+)/i);
  if (match) {
    return { pickup: match[1].trim(), destination: match[2].trim() };
  }
  return null;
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
  return `https://book.olacabs.com/?pickup_name=${encodeURIComponent(pickup.short_name)}&drop_name=${encodeURIComponent(dropoff.short_name)}&pickup_lat=${pickup.lat}&pickup_lng=${pickup.lon}&drop_lat=${dropoff.lat}&drop_lng=${dropoff.lon}&utm_source=web`;
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CabBooking() {
  const [, navigate] = useLocation();

  const [phase, setPhase] = useState<Phase>('listening');
  const [liveText, setLiveText] = useState('');
  const [statusMsg, setStatusMsg] = useState('Listening for your request…');
  const [pickupGeo, setPickupGeo] = useState<GeoResult | null>(null);
  const [dropoffGeo, setDropoffGeo] = useState<GeoResult | null>(null);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const processingRef = useRef(false);

  const vehicles: VehicleOption[] = [
    {
      type: 'bike', label: 'Bike (Moto)', icon: <Bike className="w-5 h-5" />,
      basefare: 20, perKm: 8, eta: '3–5 min',
      color: 'text-emerald-700', borderColor: 'border-emerald-200',
      uberPath: 'uberMOTO', olaType: 'bike',
    },
    {
      type: 'auto', label: 'Auto Rickshaw', icon: <Zap className="w-5 h-5" />,
      basefare: 30, perKm: 12, eta: '5–8 min',
      color: 'text-amber-700', borderColor: 'border-amber-200',
      uberPath: 'uberAUTO', olaType: 'auto',
    },
    {
      type: 'car', label: 'Car (Go)', icon: <Car className="w-5 h-5" />,
      basefare: 50, perKm: 15, eta: '6–10 min',
      color: 'text-primary', borderColor: 'border-primary/30',
      uberPath: 'uberGo', olaType: 'mini',
    },
  ];

  // ── Speak helper that toggles speaking state ───────────────────────────────
  const sayIt = useCallback(async (text: string) => {
    setSpeaking(true);
    await speak(text);
    setSpeaking(false);
  }, []);

  // ── Geocode + display prices ──────────────────────────────────────────────
  const processLocations = useCallback(async (pickupText: string, destText: string) => {
    if (processingRef.current) return;
    processingRef.current = true;
    recognitionRef.current?.stop();

    setPhase('geocoding');
    setStatusMsg(`Finding "${pickupText}" and "${destText}"…`);
    setErrorMsg(null);

    const [pg, dg] = await Promise.all([geocode(pickupText), geocode(destText)]);

    if (!pg || !dg) {
      const err = !pg
        ? `Could not locate "${pickupText}". Please try again.`
        : `Could not locate "${destText}". Please try again.`;
      setErrorMsg(err);
      await sayIt(`Sorry, I could not find ${!pg ? pickupText : destText}. Please say the route again.`);
      setPhase('listening');
      setStatusMsg('Listening for your request…');
      setLiveText('');
      processingRef.current = false;
      startListening();
      return;
    }

    const km = haversineKm(pg.lat, pg.lon, dg.lat, dg.lon);
    setPickupGeo(pg);
    setDropoffGeo(dg);
    setDistanceKm(km);
    setPhase('prices');

    const bikePrice = calcPrice(km, 20, 8);
    const autoPrice = calcPrice(km, 30, 12);
    const carPrice = calcPrice(km, 50, 15);
    const distLabel = km < 1 ? 'under 1 kilometre' : `${km.toFixed(1)} kilometres`;

    await sayIt(
      `Found your route — ${distLabel}. ` +
      `Estimated fares: Bike ₹${bikePrice}, Auto ₹${autoPrice}, Car ₹${carPrice}. ` +
      `Say bike, auto, or car — or I'll open Uber to show the live price.`
    );

    // After speaking prices, listen for vehicle choice
    processingRef.current = false;
    startListeningForVehicle(pg, dg, km);
  }, [sayIt]);

  // ── Parse vehicle choice ──────────────────────────────────────────────────
  const handleVehicleChoice = useCallback(async (text: string, pg: GeoResult, dg: GeoResult) => {
    const t = text.toLowerCase();
    let vehicle: VehicleOption | null = null;
    if (/\b(bike|moto|motor|cycle)\b/.test(t)) vehicle = vehicles[0];
    else if (/\b(auto|rickshaw|tuk)\b/.test(t)) vehicle = vehicles[1];
    else if (/\b(car|cab|go|sedan|taxi)\b/.test(t)) vehicle = vehicles[2];

    if (!vehicle) return false;

    setSelectedVehicle(vehicle.type);
    setPhase('done');
    await sayIt(`Opening Uber for a ${vehicle.label}. Your pickup and destination are already filled in. Check the app for the exact live price.`);
    window.open(buildUberUrl(pg, dg), '_blank');
    return true;
  }, [sayIt, vehicles]);

  // ── Continuous recognition: main listener ──────────────────────────────────
  const startListening = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;

    recognitionRef.current?.stop();
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current);

    const rec = new SR();
    recognitionRef.current = rec;
    rec.lang = 'en-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (e: any) => {
      const results = Array.from(e.results as SpeechRecognitionResultList);
      // Show live interim text
      const latest = results[results.length - 1];
      const interim = (latest[0] as SpeechRecognitionAlternative).transcript;
      setLiveText(interim);

      // Check finalized results for booking trigger
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          const final = (e.results[i][0] as SpeechRecognitionAlternative).transcript;
          const parsed = parseLocations(final);
          if (parsed && !processingRef.current) {
            processLocations(parsed.pickup, parsed.destination);
          }
        }
      }
    };

    rec.onerror = (e: any) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      restartTimerRef.current = setTimeout(() => {
        if (!processingRef.current) startListening();
      }, 1000);
    };

    rec.onend = () => {
      restartTimerRef.current = setTimeout(() => {
        if (!processingRef.current) startListening();
      }, 300);
    };

    try { rec.start(); } catch { /* already started */ }
  }, [processLocations]);

  // ── Listen specifically for vehicle choice after prices are shown ──────────
  const startListeningForVehicle = useCallback((pg: GeoResult, dg: GeoResult, km: number) => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;

    recognitionRef.current?.stop();
    const rec = new SR();
    recognitionRef.current = rec;
    rec.lang = 'en-IN';
    rec.continuous = false;
    rec.interimResults = false;

    rec.onresult = async (e: any) => {
      const text = (e.results[0][0] as SpeechRecognitionAlternative).transcript;
      setLiveText(text);
      const handled = await handleVehicleChoice(text, pg, dg);
      if (!handled) {
        await sayIt('Please say bike, auto, or car.');
        startListeningForVehicle(pg, dg, km);
      }
    };

    rec.onerror = () => {
      restartTimerRef.current = setTimeout(() => startListeningForVehicle(pg, dg, km), 800);
    };
    rec.onend = () => {};

    try { rec.start(); } catch { /* already started */ }
  }, [handleVehicleChoice, sayIt]);

  // ── Boot: start always-on recognition on mount ────────────────────────────
  useEffect(() => {
    // Small delay so the page renders before mic starts
    const t = setTimeout(() => {
      startListening();
      sayIt('Cab booking is active. Just say: book a cab from your location to your destination.');
    }, 800);
    return () => {
      clearTimeout(t);
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      recognitionRef.current?.stop();
      window.speechSynthesis.cancel();
    };
  }, []);

  const handleReset = useCallback(async () => {
    processingRef.current = false;
    setPhase('listening');
    setPickupGeo(null);
    setDropoffGeo(null);
    setDistanceKm(null);
    setSelectedVehicle(null);
    setLiveText('');
    setErrorMsg(null);
    setStatusMsg('Listening for your request…');
    recognitionRef.current?.stop();
    await sayIt('Ready. Say book a cab from your location to your destination.');
    startListening();
  }, [sayIt, startListening]);

  const prices = distanceKm
    ? vehicles.map((v) => ({ ...v, price: calcPrice(distanceKm, v.basefare, v.perKm) }))
    : [];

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
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Home
          </button>
        </div>
      </nav>

      <main className="container mx-auto px-4 md:px-8 py-12 max-w-2xl pb-24">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary font-medium text-sm mb-4">
            <Car className="w-4 h-4" />
            <span>Voice Cab Booking</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-2">Book a Ride, Hands-Free</h1>
          <p className="text-slate-600">Just say <span className="font-semibold text-slate-800">"Book a cab from [place] to [place]"</span> — always listening, no buttons needed.</p>
        </motion.div>

        {/* Error */}
        <AnimatePresence>
          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mb-4 flex items-center gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm"
            >
              <X className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
              <button onClick={() => setErrorMsg(null)} className="ml-auto"><X className="w-4 h-4" /></button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-5">
          {/* ── Always-on listening indicator ── */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <Card className="p-8 border border-slate-100 shadow-sm rounded-2xl bg-white text-center">
              {/* Mic + waveform */}
              <div className="relative flex items-center justify-center mb-5">
                {/* Outer pulse rings */}
                {phase === 'listening' && !speaking && (
                  <>
                    <motion.div
                      className="absolute w-28 h-28 rounded-full bg-primary/8"
                      animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0, 0.5] }}
                      transition={{ duration: 2.5, repeat: Infinity }}
                    />
                    <motion.div
                      className="absolute w-20 h-20 rounded-full bg-primary/12"
                      animate={{ scale: [1, 1.2, 1], opacity: [0.6, 0, 0.6] }}
                      transition={{ duration: 2.5, repeat: Infinity, delay: 0.4 }}
                    />
                  </>
                )}
                <div className={`relative w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-colors ${
                  speaking ? 'bg-amber-500' : phase === 'geocoding' ? 'bg-slate-400' : 'bg-primary'
                }`}>
                  {speaking ? (
                    <Volume2 className="w-7 h-7 text-white animate-pulse" />
                  ) : phase === 'geocoding' ? (
                    <Loader2 className="w-7 h-7 text-white animate-spin" />
                  ) : (
                    <Mic className="w-7 h-7 text-white" />
                  )}
                </div>
              </div>

              {/* Live waveform bars */}
              {phase === 'listening' && !speaking && (
                <div className="flex items-center justify-center gap-1 h-8 mb-3">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                    <motion.div
                      key={i}
                      animate={{ height: ['20%', '80%', '40%', '100%', '30%'] }}
                      transition={{ duration: 1.4, repeat: Infinity, repeatType: 'mirror', delay: i * 0.1, ease: 'easeInOut' }}
                      className="w-1 bg-primary/40 rounded-full"
                    />
                  ))}
                </div>
              )}

              {/* Status label */}
              <div className="flex items-center justify-center gap-2 mb-2">
                <Radio className={`w-3.5 h-3.5 ${phase === 'listening' && !speaking ? 'text-primary animate-pulse' : 'text-slate-400'}`} />
                <span className={`text-sm font-semibold ${phase === 'listening' && !speaking ? 'text-primary' : 'text-slate-500'}`}>
                  {speaking ? 'Speaking…' : phase === 'geocoding' ? 'Finding locations…' : 'Always Listening'}
                </span>
              </div>

              {/* Live transcript */}
              <AnimatePresence>
                {liveText && (
                  <motion.p
                    initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="text-xs text-slate-400 italic mt-1"
                  >
                    "{liveText}"
                  </motion.p>
                )}
              </AnimatePresence>

              {phase === 'listening' && !liveText && (
                <p className="text-xs text-slate-400 mt-2">
                  Say: <span className="text-slate-600 font-medium">"Book a cab from [place] to [place]"</span>
                </p>
              )}
            </Card>
          </motion.div>

          {/* ── Route display ── */}
          <AnimatePresence>
            {(pickupGeo || dropoffGeo) && (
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
                        <p className="text-slate-800 font-medium mt-0.5">{pickupGeo?.short_name}</p>
                      </div>
                    </div>
                    <div className="ml-4 border-l-2 border-dashed border-slate-200 h-5 ml-[15px]" />
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Navigation className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">Destination</p>
                        <p className="text-slate-800 font-medium mt-0.5">{dropoffGeo?.short_name}</p>
                      </div>
                    </div>
                  </div>
                  {distanceKm !== null && (
                    <p className="mt-4 text-xs text-slate-400 text-center">
                      Distance: ~{distanceKm < 1 ? '< 1' : distanceKm.toFixed(1)} km
                    </p>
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
                  <div className="flex items-start justify-between mb-1">
                    <h2 className="text-sm font-semibold text-slate-700">Fare Estimates</h2>
                    <span className="text-xs text-slate-400 bg-slate-50 border border-slate-100 rounded-full px-2 py-0.5">
                      Tap or say "bike / auto / car"
                    </span>
                  </div>
                  <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 mb-5">
                    Estimates shown here. Live prices appear in Uber / Ola after opening.
                  </p>

                  <div className="space-y-3">
                    {prices.map((v, i) => (
                      <motion.button
                        key={v.type}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.08 }}
                        onClick={() => {
                          setSelectedVehicle(v.type);
                          setPhase('done');
                          sayIt(`Opening Uber for a ${v.label}. Check the app for the exact live price.`);
                          window.open(buildUberUrl(pickupGeo, dropoffGeo), '_blank');
                        }}
                        disabled={phase === 'done'}
                        className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${
                          selectedVehicle === v.type
                            ? 'border-primary bg-primary/5 shadow-sm'
                            : `${v.borderColor} bg-white hover:bg-slate-50`
                        } disabled:cursor-not-allowed`}
                      >
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-sm ${
                          selectedVehicle === v.type ? 'bg-primary text-white' : `bg-slate-50 ${v.color}`
                        }`}>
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
                          : <ChevronRight className="w-4 h-4 text-slate-300 flex-shrink-0" />
                        }
                      </motion.button>
                    ))}
                  </div>

                  {/* Open buttons */}
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <a
                      href={buildUberUrl(pickupGeo, dropoffGeo)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-12 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-lg"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open Uber
                    </a>
                    <a
                      href={buildOlaUrl(pickupGeo, dropoffGeo)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-lg"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open Ola
                    </a>
                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Done state ── */}
          <AnimatePresence>
            {phase === 'done' && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                <Card className="p-6 border border-emerald-200 bg-emerald-50 rounded-2xl text-center shadow-sm">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
                  <p className="font-bold text-emerald-800 text-lg">Uber has been opened!</p>
                  <p className="text-sm text-emerald-600 mt-1 mb-5">
                    Your pickup and destination are pre-filled. The live price is shown inside the app.
                  </p>
                  <Button
                    onClick={handleReset}
                    variant="outline"
                    className="rounded-xl border-emerald-300 text-emerald-700 hover:bg-emerald-100"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Book Another Ride
                  </Button>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Manual text fallback ── */}
          {(phase === 'listening' || phase === 'done') && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
              <Card className="p-6 border border-slate-100 shadow-sm rounded-2xl bg-white">
                <h2 className="text-sm font-semibold text-slate-700 mb-4">Or type your locations</h2>
                <ManualEntry onSubmit={processLocations} disabled={phase !== 'listening'} />
              </Card>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}

// ─── Manual Entry sub-component ───────────────────────────────────────────────
function ManualEntry({ onSubmit, disabled }: { onSubmit: (p: string, d: string) => void; disabled: boolean }) {
  const [pickup, setPickup] = useState('');
  const [dest, setDest] = useState('');
  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs text-slate-500 font-medium mb-1 block">Pickup</label>
        <input
          value={pickup}
          onChange={(e) => setPickup(e.target.value)}
          placeholder="e.g. Connaught Place, Delhi"
          disabled={disabled}
          className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition text-sm disabled:opacity-40"
        />
      </div>
      <div>
        <label className="text-xs text-slate-500 font-medium mb-1 block">Destination</label>
        <input
          value={dest}
          onChange={(e) => setDest(e.target.value)}
          placeholder="e.g. Saket, Delhi"
          disabled={disabled}
          className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition text-sm disabled:opacity-40"
        />
      </div>
      <Button
        onClick={() => { if (pickup.trim() && dest.trim()) onSubmit(pickup.trim(), dest.trim()); }}
        disabled={!pickup.trim() || !dest.trim() || disabled}
        className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-sm shadow-lg shadow-primary/20 disabled:opacity-40"
      >
        Get Fare Estimates
      </Button>
    </div>
  );
}

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HeartPulse, ArrowLeft, Mic, MicOff, MapPin, Navigation,
  Car, Bike, Zap, Volume2, ExternalLink, RotateCcw, CheckCircle2,
  Loader2, ChevronRight, X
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

interface PriceEstimate {
  type: 'bike' | 'auto' | 'car';
  label: string;
  icon: React.ReactNode;
  basefare: number;
  perKm: number;
  eta: string;
  color: string;
  bgColor: string;
  uberProduct: string;
}

type Step =
  | 'idle'
  | 'listening-pickup'
  | 'listening-destination'
  | 'geocoding'
  | 'prices'
  | 'booking'
  | 'done';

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
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
    const data = await res.json();
    if (!data.length) return null;
    const item = data[0];
    const parts = item.display_name.split(',');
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

function estimatePrice(km: number, base: number, perKm: number): number {
  return Math.round(base + km * perKm);
}

function speak(text: string, rate = 0.9, pitch = 1.05): Promise<void> {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) { resolve(); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = rate;
    u.pitch = pitch;
    u.volume = 1;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

function buildUberUrl(pickup: GeoResult, dropoff: GeoResult): string {
  const params = new URLSearchParams({
    'pickup[latitude]': pickup.lat.toString(),
    'pickup[longitude]': pickup.lon.toString(),
    'pickup[formatted_address]': pickup.short_name,
    'dropoff[latitude]': dropoff.lat.toString(),
    'dropoff[longitude]': dropoff.lon.toString(),
    'dropoff[formatted_address]': dropoff.short_name,
  });
  return `https://m.uber.com/ul/?action=setPickup&${params.toString()}`;
}

// ─── Voice hook ───────────────────────────────────────────────────────────────

function useSpeechRecognition() {
  const recRef = useRef<any>(null);
  const [listening, setListening] = useState(false);

  const startListening = useCallback((onResult: (text: string) => void, onError?: () => void) => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { onError?.(); return; }
    const rec = new SR();
    recRef.current = rec;
    rec.lang = 'en-IN';
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setListening(true);
    rec.onresult = (e: any) => {
      const text = e.results[0][0].transcript;
      setListening(false);
      onResult(text);
    };
    rec.onerror = () => { setListening(false); onError?.(); };
    rec.onend = () => setListening(false);
    try { rec.start(); } catch { setListening(false); }
  }, []);

  const stopListening = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
  }, []);

  return { listening, startListening, stopListening };
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CabBooking() {
  const [, navigate] = useLocation();
  const { listening, startListening, stopListening } = useSpeechRecognition();

  const [step, setStep] = useState<Step>('idle');
  const [pickupText, setPickupText] = useState('');
  const [destinationText, setDestinationText] = useState('');
  const [pickupGeo, setPickupGeo] = useState<GeoResult | null>(null);
  const [dropoffGeo, setDropoffGeo] = useState<GeoResult | null>(null);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<'bike' | 'auto' | 'car' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [speaking, setSpeaking] = useState(false);

  const vehicles: PriceEstimate[] = [
    {
      type: 'bike', label: 'Bike', icon: <Bike className="w-5 h-5" />,
      basefare: 20, perKm: 8, eta: '3-5 min',
      color: 'text-emerald-700', bgColor: 'bg-emerald-50 border-emerald-200',
      uberProduct: 'uberMOTO',
    },
    {
      type: 'auto', label: 'Auto', icon: <Zap className="w-5 h-5" />,
      basefare: 30, perKm: 12, eta: '5-8 min',
      color: 'text-amber-700', bgColor: 'bg-amber-50 border-amber-200',
      uberProduct: 'uberAUTO',
    },
    {
      type: 'car', label: 'Car', icon: <Car className="w-5 h-5" />,
      basefare: 50, perKm: 15, eta: '6-10 min',
      color: 'text-primary', bgColor: 'bg-primary/5 border-primary/20',
      uberProduct: 'uberX',
    },
  ];

  const speakAsync = useCallback(async (text: string) => {
    setSpeaking(true);
    await speak(text);
    setSpeaking(false);
  }, []);

  // ── Step handlers ──────────────────────────────────────────────────────────

  const startVoicePickup = useCallback(async () => {
    setError(null);
    setStep('listening-pickup');
    setTranscript('');
    await speakAsync('Please tell me your pickup location.');
    startListening(
      (text) => {
        setPickupText(text);
        setTranscript(text);
      },
      () => setError('Could not hear you. Please try again.')
    );
  }, [speakAsync, startListening]);

  const startVoiceDestination = useCallback(async () => {
    setError(null);
    setStep('listening-destination');
    setTranscript('');
    await speakAsync('Where would you like to go?');
    startListening(
      (text) => {
        setDestinationText(text);
        setTranscript(text);
      },
      () => setError('Could not hear you. Please try again.')
    );
  }, [speakAsync, startListening]);

  // Auto-advance when pickup text is captured
  useEffect(() => {
    if (step === 'listening-pickup' && pickupText && !listening) {
      setTimeout(() => startVoiceDestination(), 400);
    }
  }, [pickupText, listening, step]);

  // Auto-geocode when destination text is captured
  useEffect(() => {
    if (step === 'listening-destination' && destinationText && !listening) {
      handleGeocode();
    }
  }, [destinationText, listening, step]);

  const handleGeocode = useCallback(async () => {
    setStep('geocoding');
    setError(null);
    const [pg, dg] = await Promise.all([
      geocode(pickupText),
      geocode(destinationText),
    ]);

    if (!pg) { setError(`Could not find "${pickupText}". Please try again.`); setStep('idle'); return; }
    if (!dg) { setError(`Could not find "${destinationText}". Please try again.`); setStep('idle'); return; }

    const km = haversineKm(pg.lat, pg.lon, dg.lat, dg.lon);
    setPickupGeo(pg);
    setDropoffGeo(dg);
    setDistanceKm(km);
    setStep('prices');

    // Speak prices
    const bikePrice = estimatePrice(km, 20, 8);
    const autoPrice = estimatePrice(km, 30, 12);
    const carPrice = estimatePrice(km, 50, 15);
    const distText = km < 1 ? 'less than 1 kilometre' : `about ${km.toFixed(1)} kilometres`;

    await speakAsync(
      `I found your route. The distance is ${distText}. ` +
      `For a bike, the fare is approximately ${bikePrice} rupees. ` +
      `For an auto, it's ${autoPrice} rupees. ` +
      `For a car, it's ${carPrice} rupees. ` +
      `Please say bike, auto, or car to book your ride.`
    );

    // Listen for vehicle choice
    startListening(
      (text) => {
        const t = text.toLowerCase();
        if (t.includes('bike') || t.includes('moto') || t.includes('motor')) handleBook('bike', pg, dg);
        else if (t.includes('auto') || t.includes('rickshaw') || t.includes('tuk')) handleBook('auto', pg, dg);
        else if (t.includes('car') || t.includes('cab') || t.includes('go') || t.includes('sedan')) handleBook('car', pg, dg);
        else speakAsync('Sorry, I did not understand. Please say bike, auto, or car, or tap below.');
      },
      () => {}
    );
  }, [pickupText, destinationText, speakAsync, startListening]);

  const handleBook = useCallback(async (vehicle: 'bike' | 'auto' | 'car', pg?: GeoResult | null, dg?: GeoResult | null) => {
    const pickup = pg ?? pickupGeo;
    const dropoff = dg ?? dropoffGeo;
    if (!pickup || !dropoff) return;
    setSelectedVehicle(vehicle);
    setStep('booking');
    const label = vehicle === 'bike' ? 'bike' : vehicle === 'auto' ? 'auto' : 'car';
    await speakAsync(`Booking a ${label} from ${pickup.short_name} to ${dropoff.short_name}. Opening Uber now.`);
    const url = buildUberUrl(pickup, dropoff);
    window.open(url, '_blank');
    setStep('done');
  }, [pickupGeo, dropoffGeo, speakAsync]);

  const reset = useCallback(() => {
    window.speechSynthesis.cancel();
    setStep('idle');
    setPickupText('');
    setDestinationText('');
    setPickupGeo(null);
    setDropoffGeo(null);
    setDistanceKm(null);
    setSelectedVehicle(null);
    setError(null);
    setTranscript('');
  }, []);

  const handleVoiceStart = useCallback(async () => {
    reset();
    await speakAsync('Welcome to CareAI cab booking. I will help you book a ride.');
    await startVoicePickup();
  }, [reset, speakAsync, startVoicePickup]);

  // ─── Render ────────────────────────────────────────────────────────────────

  const prices = distanceKm
    ? vehicles.map((v) => ({ ...v, price: estimatePrice(distanceKm, v.basefare, v.perKm) }))
    : [];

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
          <p className="text-slate-600">Just speak your pickup and destination. CareAI will find fares and open Uber automatically.</p>
        </motion.div>

        {/* Error banner */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-4 flex items-center gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm"
            >
              <X className="w-4 h-4 flex-shrink-0" />
              {error}
              <button onClick={() => setError(null)} className="ml-auto"><X className="w-4 h-4" /></button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-5">
          {/* ── Big voice button ── */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <Card className="p-8 border border-slate-100 shadow-sm rounded-2xl bg-white text-center">
              <p className="text-slate-500 text-sm mb-6">
                Tap the mic and say something like:<br />
                <span className="font-semibold text-slate-700">"Book a cab from Connaught Place to Saket"</span>
              </p>

              <motion.button
                onClick={step === 'idle' || step === 'done' ? handleVoiceStart : stopListening}
                whileTap={{ scale: 0.93 }}
                className={`relative mx-auto w-24 h-24 rounded-full flex items-center justify-center shadow-xl transition-colors ${
                  listening
                    ? 'bg-red-500 shadow-red-500/30'
                    : speaking
                    ? 'bg-primary shadow-primary/30'
                    : 'bg-slate-900 shadow-slate-900/25 hover:bg-slate-800'
                }`}
              >
                {listening && (
                  <motion.div
                    className="absolute inset-0 rounded-full bg-red-400 opacity-40"
                    animate={{ scale: [1, 1.4, 1] }}
                    transition={{ duration: 1.2, repeat: Infinity }}
                  />
                )}
                {listening ? (
                  <MicOff className="w-8 h-8 text-white" />
                ) : speaking ? (
                  <Volume2 className="w-8 h-8 text-white animate-pulse" />
                ) : (
                  <Mic className="w-8 h-8 text-white" />
                )}
              </motion.button>

              <p className="mt-4 text-sm font-medium text-slate-500">
                {listening
                  ? 'Listening…'
                  : speaking
                  ? 'Speaking…'
                  : step === 'geocoding'
                  ? 'Finding your locations…'
                  : step === 'booking'
                  ? 'Opening Uber…'
                  : step === 'done'
                  ? 'Ride booked!'
                  : 'Tap to start'}
              </p>

              {transcript && step !== 'idle' && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-2 text-xs text-slate-400 italic"
                >
                  Heard: "{transcript}"
                </motion.p>
              )}
            </Card>
          </motion.div>

          {/* ── Location fields ── */}
          <AnimatePresence>
            {(pickupText || destinationText || step === 'geocoding') && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <Card className="p-6 border border-slate-100 shadow-sm rounded-2xl bg-white">
                  <h2 className="text-sm font-semibold text-slate-700 mb-4">Your Route</h2>
                  <div className="space-y-3">
                    {/* Pickup */}
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                        <MapPin className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Pickup</p>
                        <p className="text-slate-800 font-medium mt-0.5">
                          {pickupGeo ? pickupGeo.short_name : pickupText || '…'}
                        </p>
                      </div>
                    </div>
                    {/* Connector */}
                    <div className="ml-4 w-px h-5 bg-slate-200 ml-[15px]" />
                    {/* Destination */}
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Navigation className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Destination</p>
                        <p className="text-slate-800 font-medium mt-0.5">
                          {dropoffGeo
                            ? dropoffGeo.short_name
                            : destinationText
                            ? destinationText
                            : step === 'listening-destination'
                            ? 'Listening…'
                            : '…'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {distanceKm !== null && (
                    <p className="mt-4 text-xs text-slate-400 text-center">
                      Distance: ~{distanceKm < 1 ? '< 1' : distanceKm.toFixed(1)} km
                    </p>
                  )}

                  {step === 'geocoding' && (
                    <div className="mt-4 flex items-center justify-center gap-2 text-sm text-slate-500">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Looking up locations…
                    </div>
                  )}
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Price cards ── */}
          <AnimatePresence>
            {(step === 'prices' || step === 'booking' || step === 'done') && prices.length > 0 && pickupGeo && dropoffGeo && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Card className="p-6 border border-slate-100 shadow-sm rounded-2xl bg-white">
                  <h2 className="text-sm font-semibold text-slate-700 mb-1">Fare Estimates</h2>
                  <p className="text-xs text-slate-400 mb-5">Tap a vehicle or say "bike", "auto", or "car"</p>

                  <div className="space-y-3">
                    {prices.map((v, i) => (
                      <motion.button
                        key={v.type}
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.08 }}
                        onClick={() => handleBook(v.type)}
                        disabled={step === 'booking' || step === 'done'}
                        className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${
                          selectedVehicle === v.type
                            ? 'border-primary bg-primary/5 shadow-md shadow-primary/10'
                            : `${v.bgColor} hover:border-slate-300`
                        } disabled:opacity-60 disabled:cursor-not-allowed`}
                      >
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                          selectedVehicle === v.type ? 'bg-primary text-white' : `bg-white ${v.color} shadow-sm`
                        }`}>
                          {v.icon}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-slate-800">{v.label}</p>
                          <p className="text-xs text-slate-500 mt-0.5">ETA: {v.eta}</p>
                        </div>
                        <div className="text-right">
                          <p className={`text-lg font-bold ${v.color}`}>₹{v.price}</p>
                          <p className="text-xs text-slate-400">estimate</p>
                        </div>
                        {selectedVehicle === v.type && step === 'done' && (
                          <CheckCircle2 className="w-5 h-5 text-primary ml-1 flex-shrink-0" />
                        )}
                        {selectedVehicle !== v.type && (
                          <ChevronRight className="w-4 h-4 text-slate-300 flex-shrink-0" />
                        )}
                      </motion.button>
                    ))}
                  </div>

                  {/* Open Uber link */}
                  <a
                    href={buildUberUrl(pickupGeo, dropoffGeo)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 w-full h-12 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-lg shadow-slate-900/20"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Open in Uber
                  </a>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Done / Reset ── */}
          <AnimatePresence>
            {step === 'done' && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                <Card className="p-6 border border-emerald-200 bg-emerald-50 rounded-2xl text-center shadow-sm">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
                  <p className="font-bold text-emerald-800 text-lg">Uber has been opened!</p>
                  <p className="text-sm text-emerald-600 mt-1 mb-5">
                    Your pickup and destination have been pre-filled. Confirm your ride in the Uber app.
                  </p>
                  <Button
                    onClick={reset}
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

          {/* ── Manual text input fallback ── */}
          {(step === 'idle' || step === 'done') && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
              <Card className="p-6 border border-slate-100 shadow-sm rounded-2xl bg-white">
                <h2 className="text-sm font-semibold text-slate-700 mb-4">Or type your locations</h2>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-slate-500 font-medium mb-1 block">Pickup</label>
                    <input
                      type="text"
                      value={pickupText}
                      onChange={(e) => setPickupText(e.target.value)}
                      placeholder="e.g. Connaught Place, Delhi"
                      className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 font-medium mb-1 block">Destination</label>
                    <input
                      type="text"
                      value={destinationText}
                      onChange={(e) => setDestinationText(e.target.value)}
                      placeholder="e.g. Saket, Delhi"
                      className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition text-sm"
                    />
                  </div>
                  <Button
                    onClick={() => { setStep('geocoding'); handleGeocode(); }}
                    disabled={!pickupText.trim() || !destinationText.trim()}
                    className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-sm shadow-lg shadow-primary/20 disabled:opacity-40"
                  >
                    Get Fare Estimates
                  </Button>
                </div>
              </Card>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}

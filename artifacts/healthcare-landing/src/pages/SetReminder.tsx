import React, { useState, useCallback } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HeartPulse, ArrowLeft, Clock, Mic, Bell, Check,
  Plus, Trash2, Volume2, Calendar, ListChecks, Play
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useReminders, ReminderTime } from '@/context/ReminderContext';

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

const DAYS = [
  { label: 'S', full: 'Sunday', idx: 0 },
  { label: 'M', full: 'Monday', idx: 1 },
  { label: 'T', full: 'Tuesday', idx: 2 },
  { label: 'W', full: 'Wednesday', idx: 3 },
  { label: 'T', full: 'Thursday', idx: 4 },
  { label: 'F', full: 'Friday', idx: 5 },
  { label: 'S', full: 'Saturday', idx: 6 },
];

type RepeatMode = 'everyday' | 'weekdays' | 'weekends' | 'custom';

export default function SetReminder() {
  const [, navigate] = useLocation();
  const { addReminder } = useReminders();

  const [medicineName, setMedicineName] = useState('');
  const [notes, setNotes] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [saved, setSaved] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('everyday');
  const [customDays, setCustomDays] = useState<number[]>([]);

  const [times, setTimes] = useState<ReminderTime[]>([
    { id: 1, hour: '08', minute: '00', period: 'AM' }
  ]);

  const resolvedDays = (): number[] => {
    if (repeatMode === 'everyday') return [];
    if (repeatMode === 'weekdays') return [1, 2, 3, 4, 5];
    if (repeatMode === 'weekends') return [0, 6];
    return customDays;
  };

  const toggleCustomDay = (idx: number) => {
    setCustomDays(prev =>
      prev.includes(idx) ? prev.filter(d => d !== idx) : [...prev, idx]
    );
  };

  const addTime = () => {
    setTimes(prev => [...prev, { id: Date.now(), hour: '12', minute: '00', period: 'PM' }]);
  };

  const removeTime = (id: number) => {
    if (times.length === 1) return;
    setTimes(prev => prev.filter(t => t.id !== id));
  };

  const updateTime = (id: number, field: keyof ReminderTime, value: string) => {
    setTimes(prev => prev.map(t => (t.id === id ? { ...t, [field]: value } : t)));
  };

  const [previewing, setPreviewing] = useState(false);

  const previewVoice = useCallback(() => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const now = new Date();
    const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';
    const name = medicineName.trim() || 'your medicine';
    const t = times[0];
    const noteText = notes.trim() ? ' ' + notes.trim() + '.' : '';
    const utterance = new SpeechSynthesisUtterance(
      `${greeting}! It's time for your medicine. Please take your ${name} now.${noteText} Have you taken your medicine?`
    );
    utterance.rate = 0.85;
    utterance.pitch = 1.05;
    utterance.volume = 1.0;
    setPreviewing(true);
    utterance.onend = () => setPreviewing(false);
    utterance.onerror = () => setPreviewing(false);
    window.speechSynthesis.speak(utterance);
  }, [medicineName, notes, times]);

  const canSave = medicineName.trim() && (repeatMode !== 'custom' || customDays.length > 0);

  const handleSave = () => {
    if (!canSave) return;
    addReminder({
      medicineName: medicineName.trim(),
      notes: notes.trim(),
      times: times.map(({ hour, minute, period }) => ({ hour, minute, period })),
      days: resolvedDays(),
      voiceEnabled,
      pushEnabled,
      active: true,
    });
    setSaved(true);
    setTimeout(() => navigate('/reminders'), 1600);
  };

  const repeatOptions: { label: string; value: RepeatMode; desc: string }[] = [
    { label: 'Every Day', value: 'everyday', desc: 'Daily, 7 days a week' },
    { label: 'Weekdays', value: 'weekdays', desc: 'Mon – Fri only' },
    { label: 'Weekends', value: 'weekends', desc: 'Sat & Sun only' },
    { label: 'Custom', value: 'custom', desc: 'Pick specific days' },
  ];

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
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/reminders')}
              className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              <ListChecks className="w-4 h-4" />
              My Reminders
            </button>
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-primary transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Home
            </button>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-4 md:px-8 py-12 max-w-2xl pb-20">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary font-medium text-sm mb-4">
            <Bell className="w-4 h-4" />
            <span>New Reminder</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-2">Set Your Medicine Reminder</h1>
          <p className="text-slate-600">CareAI will read your reminder aloud and listen for your confirmation at the scheduled time.</p>
        </motion.div>

        <div className="space-y-6">
          {/* Step 1 – Medicine Name */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 }}>
            <Card className="p-6 border border-slate-100 shadow-sm rounded-2xl bg-white">
              <h2 className="text-base font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">1</div>
                Medicine Name
              </h2>
              <input
                type="text"
                value={medicineName}
                onChange={e => setMedicineName(e.target.value)}
                placeholder="e.g. Metformin, Aspirin, Vitamin D..."
                className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition text-base"
              />
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Optional notes (e.g. take with food, 1 tablet)"
                rows={2}
                className="mt-3 w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition text-sm resize-none"
              />
            </Card>
          </motion.div>

          {/* Step 2 – Time Picker */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}>
            <Card className="p-6 border border-slate-100 shadow-sm rounded-2xl bg-white">
              <h2 className="text-base font-semibold text-slate-800 mb-1 flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">2</div>
                Reminder Times
              </h2>
              <p className="text-xs text-slate-500 mb-5 ml-8">All times are synced to your system clock.</p>

              <div className="space-y-4">
                {times.map((t) => (
                  <motion.div
                    key={t.id}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100"
                  >
                    <Clock className="w-5 h-5 text-primary flex-shrink-0" />
                    <div className="flex items-center gap-1 flex-1 flex-wrap">
                      <select
                        value={t.hour}
                        onChange={e => updateTime(t.id, 'hour', e.target.value)}
                        className="h-11 w-20 rounded-lg border border-slate-200 bg-white text-slate-900 text-lg font-semibold text-center focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                      >
                        {HOURS.map(h => <option key={h} value={h}>{h}</option>)}
                      </select>
                      <span className="text-2xl font-bold text-slate-400">:</span>
                      <select
                        value={t.minute}
                        onChange={e => updateTime(t.id, 'minute', e.target.value)}
                        className="h-11 w-20 rounded-lg border border-slate-200 bg-white text-slate-900 text-lg font-semibold text-center focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                      >
                        {MINUTES.map(m => <option key={m} value={m}>{m}</option>)}
                      </select>
                      <div className="flex rounded-lg overflow-hidden border border-slate-200 ml-1">
                        {(['AM', 'PM'] as const).map(p => (
                          <button
                            key={p}
                            onClick={() => updateTime(t.id, 'period', p)}
                            className={`px-4 h-11 text-sm font-semibold transition-colors ${t.period === p ? 'bg-primary text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => removeTime(t.id)}
                      disabled={times.length === 1}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </motion.div>
                ))}
              </div>

              <button
                onClick={addTime}
                className="mt-4 w-full h-11 rounded-xl border-2 border-dashed border-slate-200 text-slate-500 hover:border-primary hover:text-primary transition flex items-center justify-center gap-2 text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
                Add Another Time
              </button>
            </Card>
          </motion.div>

          {/* Step 3 – Repeat / Days */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }}>
            <Card className="p-6 border border-slate-100 shadow-sm rounded-2xl bg-white">
              <h2 className="text-base font-semibold text-slate-800 mb-5 flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">3</div>
                Repeat Schedule
              </h2>

              <div className="grid grid-cols-2 gap-3 mb-4">
                {repeatOptions.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setRepeatMode(opt.value)}
                    className={`p-3.5 rounded-xl border-2 text-left transition-all ${repeatMode === opt.value ? 'border-primary bg-primary/5' : 'border-slate-200 bg-white hover:border-slate-300'}`}
                  >
                    <p className={`font-semibold text-sm ${repeatMode === opt.value ? 'text-primary' : 'text-slate-700'}`}>{opt.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{opt.desc}</p>
                  </button>
                ))}
              </div>

              <AnimatePresence>
                {repeatMode === 'custom' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="pt-2">
                      <p className="text-xs text-slate-500 mb-3 font-medium">Select days:</p>
                      <div className="flex gap-2 flex-wrap">
                        {DAYS.map(day => (
                          <button
                            key={day.idx}
                            onClick={() => toggleCustomDay(day.idx)}
                            title={day.full}
                            className={`w-10 h-10 rounded-full text-sm font-semibold transition-all border-2 ${
                              customDays.includes(day.idx)
                                ? 'bg-primary text-white border-primary shadow-md shadow-primary/20'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-primary hover:text-primary'
                            }`}
                          >
                            {day.label}
                          </button>
                        ))}
                      </div>
                      {customDays.length === 0 && (
                        <p className="text-xs text-red-400 mt-2">Please select at least one day.</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          </motion.div>

          {/* Step 4 – Notification Method */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
            <Card className="p-6 border border-slate-100 shadow-sm rounded-2xl bg-white">
              <h2 className="text-base font-semibold text-slate-800 mb-5 flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">4</div>
                Notification Method
              </h2>
              <div className="space-y-3">
                <button
                  onClick={() => setVoiceEnabled(v => !v)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${voiceEnabled ? 'border-primary bg-primary/5' : 'border-slate-200 bg-white'}`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${voiceEnabled ? 'bg-primary text-white' : 'bg-slate-100 text-slate-400'}`}>
                    <Mic className="w-5 h-5" />
                  </div>
                  <div className="text-left flex-1">
                    <p className={`font-semibold text-sm ${voiceEnabled ? 'text-primary' : 'text-slate-700'}`}>Voice Reminder</p>
                    <p className="text-xs text-slate-500 mt-0.5">CareAI speaks the time and asks if you've taken your medicine</p>
                  </div>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${voiceEnabled ? 'border-primary bg-primary' : 'border-slate-300'}`}>
                    {voiceEnabled && <Check className="w-3 h-3 text-white" />}
                  </div>
                </button>

                <button
                  onClick={() => setPushEnabled(v => !v)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${pushEnabled ? 'border-primary bg-primary/5' : 'border-slate-200 bg-white'}`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${pushEnabled ? 'bg-primary text-white' : 'bg-slate-100 text-slate-400'}`}>
                    <Bell className="w-5 h-5" />
                  </div>
                  <div className="text-left flex-1">
                    <p className={`font-semibold text-sm ${pushEnabled ? 'text-primary' : 'text-slate-700'}`}>Push Notifications</p>
                    <p className="text-xs text-slate-500 mt-0.5">Escalating alerts until you confirm — no missed dose</p>
                  </div>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${pushEnabled ? 'border-primary bg-primary' : 'border-slate-300'}`}>
                    {pushEnabled && <Check className="w-3 h-3 text-white" />}
                  </div>
                </button>

                {voiceEnabled && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="px-4 py-3 bg-slate-50 rounded-xl border border-slate-100 space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <Volume2 className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-slate-500 italic leading-relaxed">
                        CareAI will say: "Good morning! It's time for your medicine. Please take your {medicineName.trim() || 'medicine'} now. Have you taken your medicine?"
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={previewVoice}
                      disabled={previewing}
                      className="w-full flex items-center justify-center gap-2 h-9 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-xs font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {previewing ? (
                        <>
                          <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                          Speaking...
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          Preview Voice Alert
                        </>
                      )}
                    </button>
                  </motion.div>
                )}
              </div>
            </Card>
          </motion.div>

          {/* Save */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.25 }} className="pb-12">
            {saved ? (
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center justify-center gap-3 py-8 rounded-2xl bg-emerald-50 border border-emerald-200"
              >
                <div className="w-14 h-14 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                  <Check className="w-7 h-7 text-white" />
                </div>
                <p className="font-bold text-emerald-800 text-lg">Reminder Saved!</p>
                <p className="text-sm text-emerald-600">Taking you to your reminders...</p>
              </motion.div>
            ) : (
              <>
                <Button
                  onClick={handleSave}
                  disabled={!canSave}
                  className="w-full h-14 rounded-2xl bg-primary hover:bg-primary/90 text-white font-bold text-base shadow-xl shadow-primary/25 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  Save Reminder
                </Button>
                {!canSave && (
                  <p className="text-center text-xs text-slate-400 mt-3">
                    {!medicineName.trim()
                      ? 'Enter a medicine name to continue'
                      : 'Select at least one day'}
                  </p>
                )}
              </>
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
}

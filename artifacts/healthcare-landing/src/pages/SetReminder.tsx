import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  HeartPulse,
  ArrowLeft,
  Clock,
  Mic,
  Bell,
  Check,
  Plus,
  Trash2,
  Volume2,
  Repeat
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface ReminderTime {
  id: number;
  hour: string;
  minute: string;
  period: 'AM' | 'PM';
}

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

export default function SetReminder() {
  const [, navigate] = useLocation();

  const [medicineName, setMedicineName] = useState('');
  const [notes, setNotes] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [saved, setSaved] = useState(false);

  const [times, setTimes] = useState<ReminderTime[]>([
    { id: 1, hour: '08', minute: '00', period: 'AM' }
  ]);

  const addTime = () => {
    setTimes(prev => [
      ...prev,
      { id: Date.now(), hour: '12', minute: '00', period: 'PM' }
    ]);
  };

  const removeTime = (id: number) => {
    if (times.length === 1) return;
    setTimes(prev => prev.filter(t => t.id !== id));
  };

  const updateTime = (id: number, field: keyof ReminderTime, value: string) => {
    setTimes(prev =>
      prev.map(t => (t.id === id ? { ...t, [field]: value } : t))
    );
  };

  const handleSave = () => {
    if (!medicineName.trim()) return;
    setSaved(true);
    setTimeout(() => {
      navigate('/');
    }, 1800);
  };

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
            Back to Home
          </button>
        </div>
      </nav>

      <main className="container mx-auto px-4 md:px-8 py-12 max-w-2xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary font-medium text-sm mb-4">
            <Bell className="w-4 h-4" />
            <span>Daily Reminder Setup</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-2">
            Set Your Medicine Reminder
          </h1>
          <p className="text-slate-600">
            Your reminder will repeat every day at the times you choose. CareAI will read it aloud and listen for your confirmation.
          </p>
        </motion.div>

        <div className="space-y-6">
          {/* Medicine Name */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
          >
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

          {/* Time Picker */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Card className="p-6 border border-slate-100 shadow-sm rounded-2xl bg-white">
              <h2 className="text-base font-semibold text-slate-800 mb-1 flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">2</div>
                Reminder Times
              </h2>
              <p className="text-xs text-slate-500 mb-5 ml-8">Add one or more times. All times repeat daily.</p>

              <div className="space-y-4">
                {times.map((t, idx) => (
                  <motion.div
                    key={t.id}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100"
                  >
                    <Clock className="w-5 h-5 text-primary flex-shrink-0" />

                    <div className="flex items-center gap-1 flex-1">
                      {/* Hour */}
                      <select
                        value={t.hour}
                        onChange={e => updateTime(t.id, 'hour', e.target.value)}
                        className="h-11 w-20 rounded-lg border border-slate-200 bg-white text-slate-900 text-lg font-semibold text-center focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                      >
                        {HOURS.map(h => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>

                      <span className="text-2xl font-bold text-slate-400 select-none">:</span>

                      {/* Minute */}
                      <select
                        value={t.minute}
                        onChange={e => updateTime(t.id, 'minute', e.target.value)}
                        className="h-11 w-20 rounded-lg border border-slate-200 bg-white text-slate-900 text-lg font-semibold text-center focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                      >
                        {MINUTES.map(m => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>

                      {/* AM / PM Toggle */}
                      <div className="flex rounded-lg overflow-hidden border border-slate-200 ml-1">
                        {(['AM', 'PM'] as const).map(p => (
                          <button
                            key={p}
                            onClick={() => updateTime(t.id, 'period', p)}
                            className={`px-4 h-11 text-sm font-semibold transition-colors ${
                              t.period === p
                                ? 'bg-primary text-white'
                                : 'bg-white text-slate-600 hover:bg-slate-50'
                            }`}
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

              {/* Daily badge */}
              <div className="mt-5 flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-100">
                <Repeat className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-emerald-800">Repeats Every Day</p>
                  <p className="text-xs text-emerald-600">This reminder is automatically set to daily frequency</p>
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Notification Options */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            <Card className="p-6 border border-slate-100 shadow-sm rounded-2xl bg-white">
              <h2 className="text-base font-semibold text-slate-800 mb-5 flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">3</div>
                Notification Method
              </h2>

              <div className="space-y-3">
                {/* Voice */}
                <button
                  onClick={() => setVoiceEnabled(v => !v)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${
                    voiceEnabled
                      ? 'border-primary bg-primary/5'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${voiceEnabled ? 'bg-primary text-white' : 'bg-slate-100 text-slate-400'}`}>
                    <Mic className="w-5 h-5" />
                  </div>
                  <div className="text-left flex-1">
                    <p className={`font-semibold text-sm ${voiceEnabled ? 'text-primary' : 'text-slate-700'}`}>Voice Reminder</p>
                    <p className="text-xs text-slate-500 mt-0.5">CareAI will speak the time and ask if you've taken your medicine</p>
                  </div>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${voiceEnabled ? 'border-primary bg-primary' : 'border-slate-300'}`}>
                    {voiceEnabled && <Check className="w-3 h-3 text-white" />}
                  </div>
                </button>

                {/* Push */}
                <button
                  onClick={() => setPushEnabled(v => !v)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${
                    pushEnabled
                      ? 'border-primary bg-primary/5'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${pushEnabled ? 'bg-primary text-white' : 'bg-slate-100 text-slate-400'}`}>
                    <Bell className="w-5 h-5" />
                  </div>
                  <div className="text-left flex-1">
                    <p className={`font-semibold text-sm ${pushEnabled ? 'text-primary' : 'text-slate-700'}`}>Push Notifications</p>
                    <p className="text-xs text-slate-500 mt-0.5">Escalating push alerts until you confirm — no response left unnoticed</p>
                  </div>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${pushEnabled ? 'border-primary bg-primary' : 'border-slate-300'}`}>
                    {pushEnabled && <Check className="w-3 h-3 text-white" />}
                  </div>
                </button>

                {/* Voice read-out preview */}
                {voiceEnabled && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="px-4 py-3 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-3"
                  >
                    <Volume2 className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-slate-500 italic leading-relaxed">
                      {medicineName
                        ? `CareAI will say: "Good morning, it is ${times[0].hour}:${times[0].minute} ${times[0].period}. Time to take your ${medicineName}. Have you taken your medicine?"`
                        : 'Enter a medicine name above to preview the voice message.'}
                    </p>
                  </motion.div>
                )}
              </div>
            </Card>
          </motion.div>

          {/* Save Button */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="pb-12"
          >
            {saved ? (
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center justify-center gap-3 py-6 rounded-2xl bg-emerald-50 border border-emerald-200"
              >
                <div className="w-14 h-14 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                  <Check className="w-7 h-7 text-white" />
                </div>
                <p className="font-bold text-emerald-800 text-lg">Reminder Saved!</p>
                <p className="text-sm text-emerald-600">Redirecting you back to home...</p>
              </motion.div>
            ) : (
              <Button
                onClick={handleSave}
                disabled={!medicineName.trim()}
                className="w-full h-14 rounded-2xl bg-primary hover:bg-primary/90 text-white font-bold text-base shadow-xl shadow-primary/25 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Save Daily Reminder
              </Button>
            )}

            {!medicineName.trim() && !saved && (
              <p className="text-center text-xs text-slate-400 mt-3">Please enter a medicine name to continue</p>
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
}

import React from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HeartPulse, ArrowLeft, Plus, Trash2, ToggleLeft, ToggleRight,
  Clock, Bell, Mic, Calendar, BellOff, ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useReminders, SavedReminder } from '@/context/ReminderContext';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatTime(hour: string, minute: string, period: 'AM' | 'PM') {
  return `${hour}:${minute} ${period}`;
}

function formatDays(days: number[]): string {
  if (days.length === 0) return 'Every day';
  if (days.length === 7) return 'Every day';
  const sorted = [...days].sort();
  if (JSON.stringify(sorted) === JSON.stringify([1,2,3,4,5])) return 'Weekdays';
  if (JSON.stringify(sorted) === JSON.stringify([0,6])) return 'Weekends';
  return sorted.map(d => DAY_LABELS[d]).join(', ');
}

function ReminderCard({ reminder }: { reminder: SavedReminder }) {
  const { deleteReminder, toggleReminder } = useReminders();
  const now = new Date();
  const todayDay = now.getDay();
  const activeToday = reminder.days.length === 0 || reminder.days.includes(todayDay);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20, scale: 0.97 }}
      layout
    >
      <Card className={`p-5 rounded-2xl border transition-all ${reminder.active ? 'border-slate-100 shadow-sm bg-white' : 'border-slate-100 bg-slate-50 opacity-60'}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-bold text-slate-900 text-base truncate">{reminder.medicineName}</h3>
              {activeToday && reminder.active && (
                <span className="flex-shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">Today</span>
              )}
              {!reminder.active && (
                <span className="flex-shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-500">Paused</span>
              )}
            </div>
            {reminder.notes && (
              <p className="text-xs text-slate-500 mb-3 truncate">{reminder.notes}</p>
            )}

            {/* Times */}
            <div className="flex flex-wrap gap-2 mb-3">
              {reminder.times.map((t, i) => (
                <div key={i} className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                  <Clock className="w-3 h-3" />
                  {formatTime(t.hour, t.minute, t.period)}
                </div>
              ))}
            </div>

            {/* Days & Options row */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <div className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {formatDays(reminder.days)}
              </div>
              {reminder.voiceEnabled && (
                <div className="flex items-center gap-1">
                  <Mic className="w-3.5 h-3.5" />
                  Voice
                </div>
              )}
              {reminder.pushEnabled && (
                <div className="flex items-center gap-1">
                  <Bell className="w-3.5 h-3.5" />
                  Push
                </div>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col items-end gap-2 flex-shrink-0">
            <button
              onClick={() => toggleReminder(reminder.id)}
              className="text-slate-400 hover:text-primary transition"
              title={reminder.active ? 'Pause reminder' : 'Activate reminder'}
            >
              {reminder.active
                ? <ToggleRight className="w-7 h-7 text-primary" />
                : <ToggleLeft className="w-7 h-7 text-slate-300" />}
            </button>
            <button
              onClick={() => deleteReminder(reminder.id)}
              className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

export default function Reminders() {
  const [, navigate] = useLocation();
  const { reminders, currentTime } = useReminders();

  const active = reminders.filter(r => r.active);
  const paused = reminders.filter(r => !r.active);

  const timeStr = currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateStr = currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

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

      <main className="container mx-auto px-4 md:px-8 py-10 max-w-2xl">
        {/* Live Clock */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 p-5 rounded-2xl bg-gradient-to-r from-primary to-blue-500 text-white shadow-lg shadow-primary/20"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-xs font-medium uppercase tracking-widest mb-0.5">System Time</p>
              <p className="text-3xl font-extrabold tracking-tight">{timeStr}</p>
              <p className="text-white/70 text-sm mt-0.5">{dateStr}</p>
            </div>
            <div className="text-right">
              <p className="text-white/70 text-xs font-medium">Active reminders</p>
              <p className="text-4xl font-extrabold">{active.length}</p>
            </div>
          </div>
        </motion.div>

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">My Reminders</h1>
            <p className="text-sm text-slate-500 mt-0.5">{reminders.length} reminder{reminders.length !== 1 ? 's' : ''} saved</p>
          </div>
          <Button
            onClick={() => navigate('/set-reminder')}
            className="rounded-xl bg-primary text-white hover:bg-primary/90 shadow-md shadow-primary/20 flex items-center gap-2 h-10 px-4"
          >
            <Plus className="w-4 h-4" />
            New
          </Button>
        </div>

        {reminders.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-20"
          >
            <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
              <BellOff className="w-9 h-9 text-slate-300" />
            </div>
            <h3 className="text-lg font-semibold text-slate-700 mb-2">No reminders yet</h3>
            <p className="text-slate-500 text-sm mb-6">Set your first medicine reminder to get started.</p>
            <Button
              onClick={() => navigate('/set-reminder')}
              className="rounded-xl bg-primary text-white hover:bg-primary/90 h-12 px-6"
            >
              <Plus className="w-4 h-4 mr-2" />
              Set First Reminder
            </Button>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {active.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Active</p>
                <div className="space-y-3">
                  <AnimatePresence>
                    {active.map(r => <ReminderCard key={r.id} reminder={r} />)}
                  </AnimatePresence>
                </div>
              </div>
            )}

            {paused.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Paused</p>
                <div className="space-y-3">
                  <AnimatePresence>
                    {paused.map(r => <ReminderCard key={r.id} reminder={r} />)}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

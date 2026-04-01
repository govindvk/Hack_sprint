import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

export interface ReminderTime {
  id: number;
  hour: string;
  minute: string;
  period: 'AM' | 'PM';
}

export interface SavedReminder {
  id: string;
  medicineName: string;
  notes: string;
  times: Omit<ReminderTime, 'id'>[];
  days: number[]; // 0=Sun,1=Mon,...6=Sat. Empty array = every day
  voiceEnabled: boolean;
  pushEnabled: boolean;
  createdAt: string;
  active: boolean;
}

export interface FiredReminder {
  reminder: SavedReminder;
  time: Omit<ReminderTime, 'id'>;
  firedAt: string;
}

interface ReminderContextType {
  reminders: SavedReminder[];
  addReminder: (r: Omit<SavedReminder, 'id' | 'createdAt'>) => void;
  deleteReminder: (id: string) => void;
  toggleReminder: (id: string) => void;
  firedReminder: FiredReminder | null;
  dismissFiredReminder: (confirmed: boolean) => void;
  currentTime: Date;
}

const STORAGE_KEY = 'careai_reminders';
const FIRED_KEY = 'careai_fired';

function toMinutes24(hour: string, minute: string, period: 'AM' | 'PM'): number {
  let h = parseInt(hour, 10);
  if (period === 'AM' && h === 12) h = 0;
  if (period === 'PM' && h !== 12) h += 12;
  return h * 60 + parseInt(minute, 10);
}

const ReminderContext = createContext<ReminderContextType | null>(null);

export function ReminderProvider({ children }: { children: React.ReactNode }) {
  const [reminders, setReminders] = useState<SavedReminder[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [firedReminder, setFiredReminder] = useState<FiredReminder | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const firedSetRef = useRef<Set<string>>(new Set());

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reminders));
  }, [reminders]);

  // Load already-fired keys (reset daily)
  useEffect(() => {
    const today = new Date().toDateString();
    const raw = localStorage.getItem(FIRED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.date === today) {
        firedSetRef.current = new Set(parsed.keys);
      } else {
        // New day — reset
        localStorage.removeItem(FIRED_KEY);
      }
    }
  }, []);

  // Clock tick + reminder check every 15 seconds
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setCurrentTime(new Date(now));

      const dayOfWeek = now.getDay();
      const nowMinutes = now.getHours() * 60 + now.getMinutes();

      for (const rem of reminders) {
        if (!rem.active) continue;
        // Check day
        const dayMatch = rem.days.length === 0 || rem.days.includes(dayOfWeek);
        if (!dayMatch) continue;

        for (const t of rem.times) {
          const remMinutes = toMinutes24(t.hour, t.minute, t.period);
          const firedKey = `${rem.id}_${t.hour}_${t.minute}_${t.period}_${now.toDateString()}`;

          if (remMinutes === nowMinutes && !firedSetRef.current.has(firedKey)) {
            firedSetRef.current.add(firedKey);
            // Persist fired keys
            const today = now.toDateString();
            localStorage.setItem(FIRED_KEY, JSON.stringify({
              date: today,
              keys: Array.from(firedSetRef.current)
            }));
            setFiredReminder({ reminder: rem, time: t, firedAt: now.toISOString() });
            // Voice readout
            if (rem.voiceEnabled && 'speechSynthesis' in window) {
              const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';
              const msg = new SpeechSynthesisUtterance(
                `${greeting}. It is ${t.hour}:${t.minute} ${t.period}. Time to take your ${rem.medicineName}. Have you taken your medicine?`
              );
              msg.rate = 0.9;
              msg.pitch = 1.0;
              window.speechSynthesis.speak(msg);
            }
            break;
          }
        }
        if (firedReminder) break;
      }
    };

    tick();
    const interval = setInterval(tick, 15000);
    return () => clearInterval(interval);
  }, [reminders]);

  const addReminder = useCallback((data: Omit<SavedReminder, 'id' | 'createdAt'>) => {
    const newReminder: SavedReminder = {
      ...data,
      id: `rem_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setReminders(prev => [newReminder, ...prev]);
  }, []);

  const deleteReminder = useCallback((id: string) => {
    setReminders(prev => prev.filter(r => r.id !== id));
  }, []);

  const toggleReminder = useCallback((id: string) => {
    setReminders(prev => prev.map(r => r.id === id ? { ...r, active: !r.active } : r));
  }, []);

  const dismissFiredReminder = useCallback((confirmed: boolean) => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setFiredReminder(null);
  }, []);

  return (
    <ReminderContext.Provider value={{
      reminders, addReminder, deleteReminder, toggleReminder,
      firedReminder, dismissFiredReminder, currentTime
    }}>
      {children}
    </ReminderContext.Provider>
  );
}

export function useReminders() {
  const ctx = useContext(ReminderContext);
  if (!ctx) throw new Error('useReminders must be used within ReminderProvider');
  return ctx;
}

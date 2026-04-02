/**
 * WakeWordListener — runs silently on every page.
 * When the user says "book a cab" twice within 6 seconds,
 * it navigates to /cab-booking?guided=true and speaks a confirmation.
 */
import { useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'wouter';

const WAKE_PHRASES = [
  'book a cab', 'book cab', 'book a ride', 'book ride',
  'need a cab', 'need cab', 'call a cab', 'get me a cab',
  'order a cab', 'book taxi', 'book a taxi',
];
const DOUBLE_WINDOW_MS = 6000; // 6-second window for the second trigger

function matchesWake(text: string): boolean {
  const t = text.toLowerCase().trim();
  return WAKE_PHRASES.some((p) => t.includes(p));
}

function speak(text: string) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.88;
  u.pitch = 1.05;
  u.volume = 1;
  window.speechSynthesis.speak(u);
}

export default function WakeWordListener() {
  const [location, navigate] = useLocation();
  const recRef = useRef<any>(null);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstTriggerRef = useRef<number | null>(null); // timestamp of 1st wake
  const activeRef = useRef(false);

  const isCabPage = location.startsWith('/cab-booking');

  const stopRecognition = useCallback(() => {
    activeRef.current = false;
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
    try { recRef.current?.stop(); } catch { /* ignore */ }
    recRef.current = null;
  }, []);

  const startRecognition = useCallback(() => {
    if (activeRef.current) return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;

    activeRef.current = true;
    const rec = new SR();
    recRef.current = rec;
    rec.lang = 'en-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (e: any) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const transcript = (e.results[i][0] as SpeechRecognitionAlternative).transcript;
        if (!matchesWake(transcript)) continue;

        const now = Date.now();
        if (firstTriggerRef.current === null) {
          // First trigger — remember timestamp, give subtle audio cue
          firstTriggerRef.current = now;
          speak('Say it again to confirm.');
        } else if (now - firstTriggerRef.current <= DOUBLE_WINDOW_MS) {
          // Second trigger within window — activate!
          firstTriggerRef.current = null;
          stopRecognition();
          speak('Sure! Booking a cab for you.');
          setTimeout(() => navigate('/cab-booking?guided=true'), 600);
        } else {
          // Window expired, treat as new first trigger
          firstTriggerRef.current = now;
          speak('Say it again to confirm.');
        }
      }
    };

    rec.onerror = (e: any) => {
      if (e.error === 'aborted') return;
      activeRef.current = false;
      restartTimerRef.current = setTimeout(() => {
        if (!isCabPage) startRecognition();
      }, 1500);
    };

    rec.onend = () => {
      activeRef.current = false;
      restartTimerRef.current = setTimeout(() => {
        if (!isCabPage) startRecognition();
      }, 400);
    };

    try { rec.start(); } catch { activeRef.current = false; }
  }, [isCabPage, navigate, stopRecognition]);

  // Start/stop based on whether we're on the cab page
  useEffect(() => {
    if (isCabPage) {
      stopRecognition();
    } else {
      const t = setTimeout(() => startRecognition(), 1200);
      return () => {
        clearTimeout(t);
        stopRecognition();
      };
    }
  }, [isCabPage, startRecognition, stopRecognition]);

  return null; // invisible component
}

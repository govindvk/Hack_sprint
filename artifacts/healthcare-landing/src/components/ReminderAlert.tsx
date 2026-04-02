import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, Check, X, BellRing, Volume2 } from 'lucide-react';
import { useReminders } from '@/context/ReminderContext';
import { Button } from '@/components/ui/button';

export default function ReminderAlert() {
  const { firedReminder, dismissFiredReminder } = useReminders();
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [confirmed, setConfirmed] = useState<boolean | null>(null);

  useEffect(() => {
    if (firedReminder) {
      setListening(false);
      setTranscript('');
      setConfirmed(null);

      // Automatically speak and then listen
      const { reminder, time } = firedReminder;
      if (reminder.voiceEnabled && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel(); // Stop any current speech
        const now = new Date();
        const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';
        const msg = new SpeechSynthesisUtterance(
          `${greeting}! It's time for your medicine. Please take your ${reminder.medicineName} now.${reminder.notes ? ' ' + reminder.notes + '.' : ''} Have you taken your medicine?`
        );
        msg.rate = 0.85;
        msg.pitch = 1.05;
        msg.volume = 1.0;
        
        msg.onend = () => {
          // Small delay before listening to avoid hearing the system's own voice
          setTimeout(() => {
            startListening();
          }, 300);
        };
        
        window.speechSynthesis.speak(msg);
      }
    }
  }, [firedReminder]);

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn('Voice recognition is not supported in this browser.');
      return;
    }
    
    // Check if we are already listening
    if (listening) return;

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    
    setListening(true);
    
    try {
      recognition.start();
    } catch (e) {
      console.error('Speech recognition error:', e);
      setListening(false);
      return;
    }

    recognition.onresult = (event: any) => {
      const result = event.results[0][0].transcript.toLowerCase();
      setTranscript(result);
      setListening(false);
      
      if (result.includes('yes') || result.includes('took') || result.includes('taken') || result.includes('done') || result.includes('of course') || result.includes('yeah')) {
        handleConfirm(true);
      } else if (result.includes('no') || result.includes('not') || result.includes('haven') || result.includes('wait') || result.includes('later')) {
        handleConfirm(false);
      }
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error event:', event.error);
      setListening(false);
    };
    
    recognition.onend = () => {
      setListening(false);
    };
  };

  const handleConfirm = (yes: boolean) => {
    // Prevent multiple calls
    if (confirmed !== null) return;
    
    setConfirmed(yes);
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const msg = new SpeechSynthesisUtterance(
        yes
          ? 'Great! I have recorded that you have taken your medicine. Take care!'
          : 'Okay. Please remember to take your medicine soon. I will remind you again.'
      );
      window.speechSynthesis.speak(msg);
    }
    setTimeout(() => dismissFiredReminder(yes), 3000);
  };

  if (!firedReminder) return null;

  const { reminder, time } = firedReminder;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
        {/* Overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        />

        {/* Alert Card */}
        <motion.div
          initial={{ scale: 0.85, opacity: 0, y: 30 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="relative z-10 w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden"
        >
          {/* Top bar */}
          <div className="bg-gradient-to-r from-primary to-blue-500 px-6 pt-6 pb-8 text-white text-center">
            <motion.div
              animate={{ scale: [1, 1.12, 1] }}
              transition={{ duration: 1.2, repeat: Infinity }}
              className="w-16 h-16 mx-auto mb-3 rounded-full bg-white/20 flex items-center justify-center"
            >
              <BellRing className="w-8 h-8 text-white" />
            </motion.div>
            <p className="text-white/80 text-sm font-medium uppercase tracking-widest mb-1">Medicine Reminder</p>
            <h2 className="text-2xl font-extrabold">{time.hour}:{time.minute} {time.period}</h2>
          </div>

          <div className="px-6 py-6 space-y-5">
            {confirmed === null ? (
              <>
                <div className="text-center">
                  <p className="text-lg font-bold text-slate-900 mb-1">Time for your {reminder.medicineName}</p>
                  {reminder.notes && (
                    <p className="text-sm text-slate-500">{reminder.notes}</p>
                  )}
                </div>

                <div className="bg-slate-50 rounded-2xl p-4 text-center border border-slate-100">
                  <p className="text-slate-700 font-medium mb-3 text-sm">
                    "Have you taken your medicine?"
                  </p>

                  {/* Waveform */}
                  <div className="flex items-center justify-center gap-1 h-8 mb-2">
                    {[1,2,3,4,5,6,7].map((i) => (
                      <motion.div
                        key={i}
                        animate={listening ? { height: ['20%','80%','30%','100%','40%'] } : { height: '30%' }}
                        transition={{ duration: 1.2, repeat: Infinity, repeatType: 'mirror', delay: i * 0.1 }}
                        className={`w-1.5 rounded-full ${listening ? 'bg-primary' : 'bg-slate-300'}`}
                      />
                    ))}
                  </div>
                  {transcript && (
                    <p className="text-xs text-slate-500 italic">Heard: "{transcript}"</p>
                  )}
                  <button
                    onClick={startListening}
                    disabled={listening}
                    className={`mt-2 flex items-center gap-2 mx-auto text-xs font-medium px-3 py-1.5 rounded-full transition ${listening ? 'bg-primary/10 text-primary' : 'text-slate-400 hover:text-primary hover:bg-primary/10'}`}
                  >
                    <Mic className="w-3.5 h-3.5" />
                    {listening ? 'Listening...' : 'Tap to respond by voice'}
                  </button>
                </div>

                {/* Manual buttons */}
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    onClick={() => handleConfirm(true)}
                    className="h-14 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold shadow-lg shadow-emerald-500/20 flex flex-col gap-0.5"
                  >
                    <Check className="w-5 h-5" />
                    <span className="text-xs">Yes, I have</span>
                  </Button>
                  <Button
                    onClick={() => handleConfirm(false)}
                    variant="outline"
                    className="h-14 rounded-xl border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100 font-semibold flex flex-col gap-0.5"
                  >
                    <X className="w-5 h-5" />
                    <span className="text-xs">Not yet</span>
                  </Button>
                </div>

                <p className="text-center text-xs text-slate-400">
                  You can respond by voice or use the buttons above
                </p>
              </>
            ) : (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-center py-4 space-y-3"
              >
                <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ${confirmed ? 'bg-emerald-500' : 'bg-amber-400'}`}>
                  {confirmed ? <Check className="w-8 h-8 text-white" /> : <Volume2 className="w-8 h-8 text-white" />}
                </div>
                <p className="text-lg font-bold text-slate-900">
                  {confirmed ? 'Recorded! Well done.' : 'Noted — take it soon!'}
                </p>
                <p className="text-sm text-slate-500">
                  {confirmed
                    ? 'Keep up the good work with your health routine.'
                    : 'I will remind you again shortly.'}
                </p>
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

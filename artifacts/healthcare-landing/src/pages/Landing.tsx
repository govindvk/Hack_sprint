import React, { useState, useEffect } from 'react';
import { Link, useLocation, useRoute } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { useReminders } from '@/context/ReminderContext';
import { 
  HeartPulse, 
  Clock, 
  ShieldCheck, 
  Activity, 
  BellRing, 
  PhoneCall, 
  Check, 
  ChevronRight, 
  Star,
  PlayCircle,
  Plus,
  Dumbbell
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

// --- Components ---

const Navbar = () => {
  const { reminders } = useReminders();
  const activeCount = reminders.filter(r => r.active).length;

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-white/20 bg-white/60 backdrop-blur-xl transition-all">
      <div className="container mx-auto px-4 md:px-8 h-20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-primary/10 p-2 rounded-xl">
            <HeartPulse className="h-6 w-6 text-primary" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900">CareAI</span>
        </div>
        
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
          <a href="#features" className="hover:text-primary transition-colors">Features</a>
          <a href="#how-it-works" className="hover:text-primary transition-colors">How It Works</a>
          <a href="#families" className="hover:text-primary transition-colors">For Families</a>
          <a href="#caregivers" className="hover:text-primary transition-colors">For Caregivers</a>
          <Link href="/reminders" className="relative hover:text-primary transition-colors flex items-center gap-1">
            My Reminders
            {activeCount > 0 && (
              <span className="absolute -top-2 -right-4 min-w-[18px] h-[18px] rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center px-1">
                {activeCount}
              </span>
            )}
          </Link>
          <Link href="/workout" className="hover:text-emerald-600 transition-colors flex items-center gap-1 font-medium text-emerald-700">
            <Dumbbell className="w-4 h-4" />
            Basic Workout
          </Link>
        </div>

        <div className="flex items-center gap-4">
          <Link href="/reminders">
            <Button variant="ghost" className="hidden sm:inline-flex text-slate-600 hover:text-slate-900 relative">
              <BellRing className="w-4 h-4 mr-2" />
              Reminders
              {activeCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-primary" />
              )}
            </Button>
          </Link>
          <Button className="rounded-full px-6 bg-slate-900 text-white hover:bg-slate-800 shadow-lg shadow-slate-900/20">
            Get Started Free
          </Button>
        </div>
      </div>
    </nav>
  );
};

const HeroSection = () => {
  return (
    <section className="relative pt-24 pb-32 overflow-hidden">
      <div className="container mx-auto px-4 md:px-8 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-200 shadow-sm mb-8"
          >
            <div className="flex -space-x-1.5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="w-6 h-6 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-[10px] font-medium text-slate-600">
                  {String.fromCharCode(64 + i)}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-1 ml-2 text-sm font-medium text-slate-700">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span>Trusted by 10,000+ families</span>
            </div>
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
            className="text-5xl md:text-7xl font-extrabold tracking-tight text-slate-900 mb-8 leading-[1.1]"
          >
            Empowering independence with <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-600">compassionate AI.</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
            className="text-lg md:text-xl text-slate-600 mb-10 max-w-2xl mx-auto leading-relaxed"
          >
            CareAI is the 24/7 smart health companion that helps elderly loved ones stay safe, remember medications, and live confidently on their own.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Button size="lg" className="rounded-full px-8 h-14 text-base bg-slate-900 text-white hover:bg-slate-800 shadow-xl shadow-slate-900/20 w-full sm:w-auto">
              Get Started Free
            </Button>
            <Button size="lg" variant="outline" className="rounded-full px-8 h-14 text-base border-slate-300 text-slate-700 hover:bg-slate-50 w-full sm:w-auto">
              <PlayCircle className="w-5 h-5 mr-2" />
              Watch Demo
            </Button>
          </motion.div>
        </div>
      </div>

      {/* Decorative background elements */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-3xl -z-10" />
    </section>
  );
};

const SmartReminderSection = () => {
  return (
    <section id="features" className="py-24 bg-white relative">
      <div className="container mx-auto px-4 md:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          
          {/* Left: Text & Features */}
          <div className="space-y-8">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary font-medium text-sm mb-6">
                <Clock className="w-4 h-4" />
                <span>Smart Medicine Reminders</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
                The most reliable way to stay on track.
              </h2>
              <p className="text-lg text-slate-600 leading-relaxed">
                Our AI doesn't just send a beep. It gently speaks, listens for confirmation, and escalates to family members only if needed. It's like having a caring nurse gently reminding them.
              </p>
            </div>

            <div className="space-y-6">
              {[
                { title: "Custom Schedules", desc: "Easily set up complex medication routines." },
                { title: "Voice Interaction", desc: "Responds to natural voice answers like 'Yes, I took it'." },
                { title: "Smart Escalation", desc: "Alerts family members if a dose is repeatedly missed." }
              ].map((feature, i) => (
                <div key={i} className="flex gap-4">
                  <div className="mt-1 bg-primary/10 p-1.5 rounded-full h-fit">
                    <Check className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">{feature.title}</h4>
                    <p className="text-slate-600 mt-1">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Interactive UI Mockup */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-100 to-sky-50 rounded-[2.5rem] transform rotate-3 scale-105 shadow-inner" />
            <Card className="relative bg-white/80 backdrop-blur-sm border border-white/40 shadow-2xl rounded-[2rem] p-8 overflow-hidden z-10">
              <div className="space-y-8">
                <div className="text-center space-y-2">
                  <span className="text-sm font-medium text-slate-500 uppercase tracking-wider">Morning Medication</span>
                  <h3 className="text-2xl font-bold text-slate-800">8:00 AM</h3>
                </div>

                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 text-center">
                  <p className="text-lg font-medium text-slate-800 mb-6">
                    "Have you taken your medicine, Margaret?"
                  </p>
                  
                  {/* Waveform Animation */}
                  <div className="flex items-center justify-center gap-1.5 h-12 mb-4">
                    {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                      <motion.div
                        key={i}
                        animate={{
                          height: ["20%", "80%", "30%", "100%", "40%"],
                        }}
                        transition={{
                          duration: 1.5,
                          repeat: Infinity,
                          repeatType: "mirror",
                          ease: "easeInOut",
                          delay: i * 0.1,
                        }}
                        className="w-1.5 bg-primary rounded-full"
                      />
                    ))}
                  </div>
                  <p className="text-xs font-medium text-slate-400">Listening for response...</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Button className="h-14 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-medium shadow-lg shadow-emerald-500/20">
                    Yes, I have
                  </Button>
                  <Button variant="outline" className="h-14 rounded-xl border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100 font-medium">
                    Not yet
                  </Button>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <Link href="/set-reminder">
                    <Button className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold shadow-lg shadow-primary/20 flex items-center gap-2">
                      <Plus className="w-4 h-4" />
                      Set a Reminder
                    </Button>
                  </Link>
                  <p className="text-xs text-center text-slate-400 mt-2">Schedule daily voice reminders with custom timing</p>
                </div>
              </div>
            </Card>
          </div>

        </div>
      </div>
    </section>
  );
};

const FeaturesGrid = () => {
  const features = [
    { icon: <ShieldCheck className="w-6 h-6" />, title: "Safety Monitoring", desc: "Passive monitoring that respects privacy while ensuring safety." },
    { icon: <Activity className="w-6 h-6" />, title: "Wellness Check-ins", desc: "Daily conversational check-ins to monitor mood and well-being." },
    { icon: <BellRing className="w-6 h-6" />, title: "Fall Detection", desc: "Integration with smart devices to instantly detect and alert for falls." },
    { icon: <PhoneCall className="w-6 h-6" />, title: "Emergency SOS", desc: "One-command emergency escalation to family and services." }
  ];

  return (
    <section className="py-24 bg-slate-50/50">
      <div className="container mx-auto px-4 md:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">Complete peace of mind</h2>
          <p className="text-lg text-slate-600">A comprehensive suite of tools designed to support independent living safely.</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
            >
              <Card className="p-6 h-full border-none shadow-sm hover:shadow-md transition-shadow bg-white">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-6">
                  {f.icon}
                </div>
                <h3 className="font-semibold text-lg text-slate-900 mb-2">{f.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{f.desc}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

const HowItWorks = () => {
  return (
    <section id="how-it-works" className="py-24 bg-white">
      <div className="container mx-auto px-4 md:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">How CareAI Works</h2>
          <p className="text-lg text-slate-600">Simple to set up, effortless to use.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 relative">
          <div className="hidden md:block absolute top-12 left-[20%] right-[20%] h-0.5 bg-slate-100 z-0" />
          
          {[
            { step: "1", title: "Set Up Reminders", desc: "Family members easily configure medication schedules and preferences via the app." },
            { step: "2", title: "AI Monitors & Cares", desc: "CareAI gently interacts with your loved one daily, ensuring routines are met." },
            { step: "3", title: "Stay Informed", desc: "Receive reassuring updates and instant alerts only when necessary." }
          ].map((item, i) => (
            <div key={i} className="relative z-10 flex flex-col items-center text-center">
              <div className="w-24 h-24 rounded-full bg-white border-4 border-slate-50 flex items-center justify-center shadow-sm mb-6">
                <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xl font-bold">
                  {item.step}
                </div>
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-3">{item.title}</h3>
              <p className="text-slate-600 max-w-xs">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const Testimonials = () => {
  return (
    <section className="py-24 bg-slate-900 text-white rounded-3xl mx-4 md:mx-8 my-12 overflow-hidden relative">
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-primary/20 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/3" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-blue-500/20 rounded-full blur-[80px] translate-y-1/3 -translate-x-1/3" />
      
      <div className="container mx-auto px-4 md:px-8 relative z-10">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-16">Trusted by families everywhere</h2>
        
        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          <Card className="bg-white/10 border-none text-white backdrop-blur-md p-8 rounded-2xl">
            <div className="flex gap-1 mb-6">
              {[1,2,3,4,5].map(i => <Star key={i} className="w-5 h-5 fill-amber-400 text-amber-400" />)}
            </div>
            <p className="text-lg leading-relaxed mb-8">
              "It's given me my independence back. I don't feel like a burden to my daughter anymore because CareAI helps me manage my own schedule perfectly."
            </p>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center font-bold text-lg">M</div>
              <div>
                <p className="font-semibold">Margaret T.</p>
                <p className="text-white/60 text-sm">User, 82 years old</p>
              </div>
            </div>
          </Card>

          <Card className="bg-white/10 border-none text-white backdrop-blur-md p-8 rounded-2xl">
            <div className="flex gap-1 mb-6">
              {[1,2,3,4,5].map(i => <Star key={i} className="w-5 h-5 fill-amber-400 text-amber-400" />)}
            </div>
            <p className="text-lg leading-relaxed mb-8">
              "The peace of mind is priceless. knowing that if dad misses his meds, I'll know immediately. It's reduced our daily stress tremendously."
            </p>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center font-bold text-lg">D</div>
              <div>
                <p className="font-semibold">David R.</p>
                <p className="text-white/60 text-sm">Son & Caregiver</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
};

const Stats = () => {
  return (
    <section className="py-16 border-y border-slate-100">
      <div className="container mx-auto px-4 md:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 divide-x divide-slate-100">
          <div className="text-center px-4">
            <div className="text-4xl font-bold text-slate-900 mb-2">10K+</div>
            <div className="text-sm font-medium text-slate-500 uppercase tracking-wider">Active Families</div>
          </div>
          <div className="text-center px-4">
            <div className="text-4xl font-bold text-slate-900 mb-2">99.9%</div>
            <div className="text-sm font-medium text-slate-500 uppercase tracking-wider">Uptime Reliability</div>
          </div>
          <div className="text-center px-4">
            <div className="text-4xl font-bold text-slate-900 mb-2">2M+</div>
            <div className="text-sm font-medium text-slate-500 uppercase tracking-wider">Reminders Sent</div>
          </div>
          <div className="text-center px-4">
            <div className="text-4xl font-bold text-slate-900 mb-2">4.9/5</div>
            <div className="text-sm font-medium text-slate-500 uppercase tracking-wider">App Store Rating</div>
          </div>
        </div>
      </div>
    </section>
  );
};

const Footer = () => {
  return (
    <footer className="bg-slate-50 pt-24 pb-12">
      <div className="container mx-auto px-4 md:px-8">
        <div className="max-w-3xl mx-auto text-center mb-20">
          <h2 className="text-3xl md:text-5xl font-bold text-slate-900 mb-6">Start caring smarter today.</h2>
          <p className="text-lg text-slate-600 mb-8">Join thousands of families who have found peace of mind with CareAI.</p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <Button size="lg" className="rounded-full px-8 h-14 text-base bg-slate-900 text-white hover:bg-slate-800 w-full sm:w-auto">
              Get Started Free
            </Button>
            <Button size="lg" variant="outline" className="rounded-full px-8 h-14 text-base border-slate-300 w-full sm:w-auto">
              Contact Sales
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 pt-12 border-t border-slate-200">
          <div className="col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="bg-primary/10 p-1.5 rounded-lg">
                <HeartPulse className="h-5 w-5 text-primary" />
              </div>
              <span className="text-xl font-bold text-slate-900">CareAI</span>
            </div>
            <p className="text-slate-500 text-sm max-w-xs">
              Compassionate AI technology empowering elderly independence and providing peace of mind for families.
            </p>
          </div>
          
          <div>
            <h4 className="font-semibold text-slate-900 mb-4">Product</h4>
            <ul className="space-y-3 text-sm text-slate-500">
              <li><a href="#" className="hover:text-primary transition-colors">Features</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Pricing</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Security</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold text-slate-900 mb-4">Resources</h4>
            <ul className="space-y-3 text-sm text-slate-500">
              <li><a href="#" className="hover:text-primary transition-colors">Help Center</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Caregiver Guide</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Blog</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold text-slate-900 mb-4">Company</h4>
            <ul className="space-y-3 text-sm text-slate-500">
              <li><a href="#" className="hover:text-primary transition-colors">About Us</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Careers</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Privacy Policy</a></li>
            </ul>
          </div>
        </div>
        
        <div className="mt-16 pt-8 border-t border-slate-200 text-center text-sm text-slate-400">
          <p>© {new Date().getFullYear()} CareAI Inc. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

// --- Workout Banner Section ---

const WorkoutBanner = () => {
  const [, navigate] = useLocation();

  const highlights = [
    { label: 'Yoga & Poses', icon: '🧘', desc: '5 senior-friendly asanas' },
    { label: 'Pranayama', icon: '🌬', desc: '4 breathing techniques' },
    { label: 'Stretching', icon: '🤸', desc: '4 full-body stretches' },
    { label: 'Light Movement', icon: '🚶', desc: 'Low-impact daily movement' },
  ];

  return (
    <section className="py-24 px-4 bg-gradient-to-br from-emerald-50 to-teal-50">
      <div className="container mx-auto max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-sm mb-5">
            <Dumbbell className="w-4 h-4" />
            No equipment needed
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4">
            Basic Workout for 60+
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            A gentle daily routine of yoga, breathing exercises, stretching, and light movement — designed to improve strength, balance, and mental calm from the comfort of your home.
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {highlights.map((h, i) => (
            <motion.div
              key={h.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08, duration: 0.4 }}
            >
              <Card className="p-5 text-center border border-emerald-100 bg-white shadow-sm rounded-2xl">
                <div className="text-3xl mb-2">{h.icon}</div>
                <p className="font-bold text-slate-900 text-sm">{h.label}</p>
                <p className="text-xs text-slate-500 mt-1">{h.desc}</p>
              </Card>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-center"
        >
          <Button
            onClick={() => navigate('/workout')}
            className="h-14 px-10 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-base font-semibold shadow-lg shadow-emerald-200 transition-all"
          >
            View Full Workout Guide
            <ChevronRight className="w-5 h-5 ml-1" />
          </Button>
          <p className="text-xs text-slate-400 mt-3">Step-by-step instructions with AI-generated shadow illustrations</p>
        </motion.div>
      </div>
    </section>
  );
};

// --- Page ---

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f2f6fa] to-white selection:bg-primary/20">
      <Navbar />
      <main>
        <HeroSection />
        <SmartReminderSection />
        <Stats />
        <FeaturesGrid />
        <HowItWorks />
        <Testimonials />
        <WorkoutBanner />
      </main>
      <Footer />
    </div>
  );
}

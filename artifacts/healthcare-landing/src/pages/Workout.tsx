import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HeartPulse, ArrowLeft, ChevronDown, ChevronUp,
  Wind, Flame, Leaf, PersonStanding, Timer, Info
} from 'lucide-react';
import { Card } from '@/components/ui/card';

// ─── Types ──────────────────────────────────────────────────────────────────

interface Step {
  text: string;
}

interface Exercise {
  id: string;
  name: string;
  sanskrit?: string;
  duration: string;
  benefit: string;
  image: string;
  steps: Step[];
  tip?: string;
}

interface Category {
  id: string;
  label: string;
  icon: React.ReactNode;
  color: string;
  bg: string;
  description: string;
  exercises: Exercise[];
}

// ─── Data ────────────────────────────────────────────────────────────────────

const categories: Category[] = [
  {
    id: 'light-movement',
    label: 'Light Movement',
    icon: <Flame className="w-5 h-5" />,
    color: 'text-orange-600',
    bg: 'bg-orange-50 border-orange-100',
    description: 'Gentle full-body movements to warm up your joints and get circulation going — no equipment needed.',
    exercises: [
      {
        id: 'marching',
        name: 'Seated Marching',
        duration: '2–3 minutes',
        benefit: 'Improves leg strength and balance while being very low impact.',
        image: '/workout/mountain-pose.png',
        steps: [
          { text: 'Sit upright on a sturdy chair with feet flat on the floor, hip-width apart.' },
          { text: 'Place your hands lightly on your thighs or the sides of the chair.' },
          { text: 'Slowly lift your right knee upward as if marching, then lower it back down.' },
          { text: 'Repeat with your left knee. This is one repetition.' },
          { text: 'Keep your back straight throughout — do not slouch forward.' },
          { text: 'Continue alternating at a comfortable slow pace for 2–3 minutes.' },
        ],
        tip: 'Breathe naturally throughout. If you feel any joint pain, stop immediately.',
      },
      {
        id: 'wall-pushup',
        name: 'Wall Push-Up',
        duration: '8–10 repetitions, 2 sets',
        benefit: 'Strengthens chest, arms, and shoulders without floor work.',
        image: '/workout/wall-pushup.png',
        steps: [
          { text: 'Stand facing a clear wall, about arm\'s length away.' },
          { text: 'Place both palms flat on the wall at shoulder height and shoulder width apart.' },
          { text: 'Keep your feet together and body in a straight diagonal line — like a standing plank.' },
          { text: 'Slowly bend your elbows and lean your chest toward the wall.' },
          { text: 'Pause when your nose almost touches the wall — hold for 1 second.' },
          { text: 'Push back to the starting position by straightening your arms.' },
          { text: 'Repeat 8–10 times, rest 30 seconds, then do a second set.' },
        ],
        tip: 'Keep your core engaged. Do not let your hips sag or stick out.',
      },
      {
        id: 'ankle-circles',
        name: 'Ankle Circles & Heel Raises',
        duration: '10 circles each direction, 10 raises',
        benefit: 'Reduces ankle stiffness, improves circulation, and helps with balance.',
        image: '/workout/mountain-pose.png',
        steps: [
          { text: 'Sit on a chair or stand holding the back of a chair for support.' },
          { text: 'Lift your right foot slightly off the floor.' },
          { text: 'Slowly rotate your ankle in large circles — 10 times clockwise, 10 times counter-clockwise.' },
          { text: 'Lower and repeat with the left foot.' },
          { text: 'For heel raises: stand behind a chair and hold the back lightly for balance.' },
          { text: 'Slowly rise up onto your tiptoes, hold for 2 seconds, then lower your heels back down.' },
          { text: 'Repeat 10 times at a slow, controlled pace.' },
        ],
        tip: 'Best done in the morning to ease morning stiffness in ankles and calves.',
      },
      {
        id: 'slow-jog',
        name: 'Gentle Walk / Very Slow Jog (Indoors)',
        duration: '5–10 minutes',
        benefit: 'Keeps cardiovascular health active and improves lung capacity.',
        image: '/workout/mountain-pose.png',
        steps: [
          { text: 'Begin with a 2–3 minute slow walk around your room or hallway.' },
          { text: 'Swing your arms gently at your sides as you walk.' },
          { text: 'Gradually transition to a very gentle jog — just slightly faster than walking pace.' },
          { text: 'Take small, soft steps landing gently on your heels then rolling to toes.' },
          { text: 'Keep your back upright and look forward, not down.' },
          { text: 'If you feel short of breath, slow back to a walk immediately.' },
          { text: 'Cool down by walking slowly for 2 minutes.' },
        ],
        tip: 'Wear comfortable, supportive footwear. Never push to the point of breathlessness.',
      },
    ],
  },
  {
    id: 'stretching',
    label: 'Stretching',
    icon: <PersonStanding className="w-5 h-5" />,
    color: 'text-teal-600',
    bg: 'bg-teal-50 border-teal-100',
    description: 'These gentle stretches increase flexibility, reduce stiffness, and relieve tension. Hold each stretch comfortably — never force it.',
    exercises: [
      {
        id: 'neck-stretch',
        name: 'Neck Side Stretch',
        duration: '20–30 seconds each side',
        benefit: 'Relieves neck and shoulder tension, common in seniors who sit for long periods.',
        image: '/workout/side-stretch.png',
        steps: [
          { text: 'Sit or stand tall with your spine straight and shoulders relaxed.' },
          { text: 'Slowly tilt your head to the right — bring your right ear toward your right shoulder.' },
          { text: 'Do NOT raise your shoulder to meet your ear — let it stay down.' },
          { text: 'You will feel a gentle stretch along the left side of your neck.' },
          { text: 'Hold this position for 20–30 seconds while breathing steadily.' },
          { text: 'Slowly return your head to center.' },
          { text: 'Repeat on the left side.' },
        ],
        tip: 'For a deeper stretch, place your right hand gently on top of your head (do not pull).',
      },
      {
        id: 'shoulder-roll',
        name: 'Shoulder Rolls',
        duration: '10 circles forward, 10 backward',
        benefit: 'Loosens tight shoulder muscles and improves upper body mobility.',
        image: '/workout/side-stretch.png',
        steps: [
          { text: 'Sit or stand comfortably with arms hanging relaxed at your sides.' },
          { text: 'Slowly roll both shoulders forward in a smooth, circular motion.' },
          { text: 'Lift them toward your ears, then roll them back and down.' },
          { text: 'Complete 10 slow, large circles in the forward direction.' },
          { text: 'Reverse: roll shoulders backward — back, up, forward, and down.' },
          { text: 'Complete 10 circles in the backward direction.' },
          { text: 'Finish by letting your shoulders drop and relax completely.' },
        ],
        tip: 'Make the circles as large and slow as comfortable. Think "draw big circles with your shoulders."',
      },
      {
        id: 'hamstring-stretch',
        name: 'Seated Hamstring Stretch',
        duration: '30 seconds each leg',
        benefit: 'Reduces lower back pain and improves flexibility in the back of the legs.',
        image: '/workout/side-stretch.png',
        steps: [
          { text: 'Sit at the edge of a sturdy chair with your right leg extended straight in front of you.' },
          { text: 'Keep your left foot flat on the floor for stability.' },
          { text: 'Flex your right foot — toes pointing up toward the ceiling.' },
          { text: 'Sit tall, then hinge forward slowly from your hips (not your waist).' },
          { text: 'Reach your hands toward your right shin or ankle — go only as far as comfortable.' },
          { text: 'You will feel a stretch along the back of your right leg.' },
          { text: 'Hold for 30 seconds, breathing deeply. Slowly sit upright and switch legs.' },
        ],
        tip: 'Never bend from the back. The forward lean should come from the hips only.',
      },
      {
        id: 'calf-stretch',
        name: 'Standing Calf Stretch',
        duration: '30 seconds each leg',
        benefit: 'Prevents leg cramps, reduces calf tightness, and supports better balance.',
        image: '/workout/side-stretch.png',
        steps: [
          { text: 'Stand facing a wall or sturdy chair. Place your hands on it for support.' },
          { text: 'Step your right foot back about 1–2 feet behind your left foot.' },
          { text: 'Keep your right heel flat on the floor and right leg straight.' },
          { text: 'Gently lean forward toward the wall, bending your front knee slightly.' },
          { text: 'You should feel a stretch in the calf of your back (right) leg.' },
          { text: 'Hold for 30 seconds. Breathe slowly and let the muscle relax into the stretch.' },
          { text: 'Switch legs and repeat on the left side.' },
        ],
        tip: 'If you feel any pain in the foot or ankle, ease off. The stretch should be mild and pleasant.',
      },
    ],
  },
  {
    id: 'yoga',
    label: 'Yoga',
    icon: <Leaf className="w-5 h-5" />,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50 border-emerald-100',
    description: 'These yoga poses are adapted for seniors. They improve balance, posture, and mind-body awareness. Use a wall or chair for support when needed.',
    exercises: [
      {
        id: 'tadasana',
        name: 'Mountain Pose',
        sanskrit: 'Tadasana',
        duration: '30–60 seconds',
        benefit: 'Improves posture, body awareness, and stability. The foundation of all standing yoga poses.',
        image: '/workout/mountain-pose.png',
        steps: [
          { text: 'Stand with your feet together or hip-width apart on a flat surface.' },
          { text: 'Distribute your weight evenly across both feet — feel all four corners of each foot on the ground.' },
          { text: 'Let your arms hang naturally at your sides with palms facing forward.' },
          { text: 'Gently engage your thigh muscles and lift your kneecaps slightly.' },
          { text: 'Lengthen your spine — imagine a string pulling the crown of your head upward.' },
          { text: 'Roll your shoulders back and down, opening your chest.' },
          { text: 'Tuck your chin very slightly so the back of your neck is long.' },
          { text: 'Close your eyes gently and take 5–10 slow, deep breaths.' },
        ],
        tip: 'Stand near a wall for safety. This pose teaches you your natural upright alignment.',
      },
      {
        id: 'vrikshasana',
        name: 'Tree Pose (Modified)',
        sanskrit: 'Vrikshasana',
        duration: '20–30 seconds each side',
        benefit: 'Builds balance, focus, and hip strength. The modification makes it safe for seniors.',
        image: '/workout/tree-pose.png',
        steps: [
          { text: 'Stand in Mountain Pose next to a wall or chair for optional support.' },
          { text: 'Shift your weight slowly onto your left foot.' },
          { text: 'Lift your right foot and place the sole on your left inner calf — do NOT place it on the knee.' },
          { text: 'If lifting the foot is difficult, rest the toes of your right foot on the floor, heel on ankle.' },
          { text: 'Bring your palms together at your chest in a prayer position, or rest one hand on the wall.' },
          { text: 'Fix your gaze on a still point ahead to maintain balance (this is called "drishti").' },
          { text: 'Hold for 20–30 seconds breathing calmly. Release and switch to the right foot.' },
        ],
        tip: 'Balance is a skill that improves with practice. Use the wall freely — there is no shame in it.',
      },
      {
        id: 'marjaryasana',
        name: 'Cat-Cow Pose',
        sanskrit: 'Marjaryasana-Bitilasana',
        duration: '8–10 slow rounds',
        benefit: 'Gently stretches the entire spine, reduces back stiffness, and massages abdominal organs.',
        image: '/workout/cat-cow-pose.png',
        steps: [
          { text: 'Come onto your hands and knees on a yoga mat or soft carpet.' },
          { text: 'Wrists should be directly under your shoulders; knees directly under your hips.' },
          { text: 'Begin in a neutral spine — back flat like a table top.' },
          { text: 'Inhale: Let your belly drop toward the floor, lift your head and tailbone up (COW — back arches downward).' },
          { text: 'Exhale: Round your entire back toward the ceiling, tuck your chin to your chest and your tailbone under (CAT — back arches upward like a scared cat).' },
          { text: 'Flow smoothly between these two positions, following your breath.' },
          { text: 'Complete 8–10 slow rounds. End in the neutral position.' },
        ],
        tip: 'If kneeling is uncomfortable, sit in a chair and do the spinal motion seated instead.',
      },
      {
        id: 'balasana',
        name: "Child's Pose",
        sanskrit: 'Balasana',
        duration: '1–2 minutes',
        benefit: 'A deep resting pose that gently stretches the lower back, hips, and thighs.',
        image: '/workout/childs-pose.png',
        steps: [
          { text: 'Begin on your hands and knees on a soft mat.' },
          { text: 'Bring your big toes together and widen your knees about hip-width apart.' },
          { text: 'Slowly sit your hips back toward your heels.' },
          { text: 'Walk your hands forward along the floor, lowering your chest toward the ground.' },
          { text: 'Rest your forehead on the mat — or on a folded blanket if the floor feels too far.' },
          { text: 'Let your arms stretch forward or rest alongside your body, whichever feels better.' },
          { text: 'Breathe deeply. With each exhale, let your hips sink a little more. Rest here for 1–2 minutes.' },
        ],
        tip: 'Place a rolled blanket between your thighs and calves if sitting back on your heels is uncomfortable.',
      },
      {
        id: 'twist',
        name: 'Seated Spinal Twist',
        sanskrit: 'Ardha Matsyendrasana (modified)',
        duration: '30 seconds each side',
        benefit: 'Keeps the spine mobile and flexible, aids digestion, and relieves back tension.',
        image: '/workout/seated-twist.png',
        steps: [
          { text: 'Sit on the floor with both legs extended in front of you. If the floor is uncomfortable, sit on a chair.' },
          { text: 'Bend your right knee and cross your right foot over the left leg, placing it flat on the floor outside your left knee.' },
          { text: 'Sit tall — lengthen your spine upward on an inhale.' },
          { text: 'On an exhale, gently rotate your torso to the right, twisting from the waist.' },
          { text: 'Place your right hand behind you for support, and rest your left elbow on the outside of your right knee.' },
          { text: 'Look gently over your right shoulder. Hold for 30 seconds with steady breaths.' },
          { text: 'Inhale to unwind, return to center, and repeat on the left side.' },
        ],
        tip: 'Always twist gently. The motion should come from the upper spine, not the lower back.',
      },
    ],
  },
  {
    id: 'pranayama',
    label: 'Pranayama & Breathing',
    icon: <Wind className="w-5 h-5" />,
    color: 'text-violet-600',
    bg: 'bg-violet-50 border-violet-100',
    description: 'Pranayama is the ancient yogic art of breath control. These exercises calm the nervous system, increase lung capacity, and reduce stress and anxiety.',
    exercises: [
      {
        id: 'belly-breathing',
        name: 'Deep Belly Breathing',
        sanskrit: 'Diaphragmatic Breathing',
        duration: '5 minutes',
        benefit: 'Activates the parasympathetic nervous system ("rest and digest"), lowers blood pressure, and reduces anxiety.',
        image: '/workout/pranayama.png',
        steps: [
          { text: 'Sit comfortably in a chair with your spine straight, or lie on your back.' },
          { text: 'Place one hand on your chest and the other on your belly.' },
          { text: 'Inhale slowly through your nose for 4 counts. Feel your belly RISE — the hand on your belly should move outward.' },
          { text: 'The hand on your chest should remain relatively still.' },
          { text: 'Exhale slowly through your nose (or mouth) for 6 counts. Feel your belly FALL.' },
          { text: 'Pause briefly at the end of the exhale before the next breath.' },
          { text: 'Continue for 5 minutes. Try to make each exhale longer than the inhale.' },
        ],
        tip: 'This is the most fundamental breathing exercise. Practice it anytime you feel anxious or tired.',
      },
      {
        id: 'nadi-shodhana',
        name: 'Alternate Nostril Breathing',
        sanskrit: 'Nadi Shodhana Pranayama',
        duration: '5–10 minutes (5–10 cycles)',
        benefit: 'Balances the left and right hemispheres of the brain, calms the mind, and is excellent for managing stress and blood pressure.',
        image: '/workout/pranayama.png',
        steps: [
          { text: 'Sit comfortably with your spine tall. Rest your left hand on your knee, palm facing up.' },
          { text: 'Bring your right hand up and fold your index and middle fingers toward your palm.' },
          { text: 'You will use your right thumb to close the right nostril, and your ring finger to close the left.' },
          { text: 'Close your right nostril with your right thumb. Inhale slowly and fully through your LEFT nostril (4 counts).' },
          { text: 'Close BOTH nostrils gently. Hold the breath for 4 counts.' },
          { text: 'Release your right thumb and exhale slowly through your RIGHT nostril (8 counts).' },
          { text: 'Now inhale through your RIGHT nostril (4 counts), hold both (4 counts), then exhale through LEFT (8 counts). This is one cycle. Repeat 5–10 times.' },
        ],
        tip: 'Never force the breath. If holding feels uncomfortable, simply skip the retention and breathe freely.',
      },
      {
        id: 'box-breathing',
        name: 'Box Breathing',
        sanskrit: 'Sama Vritti Pranayama',
        duration: '4–5 minutes',
        benefit: 'Rapidly reduces stress and anxiety. Used by doctors and therapists to calm the nervous system.',
        image: '/workout/pranayama.png',
        steps: [
          { text: 'Sit comfortably with your back straight. Close your eyes gently.' },
          { text: 'Exhale completely through your mouth to begin.' },
          { text: 'Inhale through your nose to a count of 4 seconds.' },
          { text: 'Hold your breath at the top for 4 seconds (do not strain).' },
          { text: 'Exhale slowly through your nose for 4 seconds.' },
          { text: 'Hold at the bottom for 4 seconds.' },
          { text: 'This completes one "box." Repeat 4–6 times, then return to normal breathing and sit quietly for a moment.' },
        ],
        tip: 'Visualize a square as you breathe — each side of the square is one 4-count phase. Very effective before bed.',
      },
      {
        id: 'humming-bee',
        name: 'Humming Bee Breath',
        sanskrit: 'Bhramari Pranayama',
        duration: '5–7 rounds',
        benefit: 'Instantly calms anxiety, relieves frustration, and has been shown to lower blood pressure.',
        image: '/workout/pranayama.png',
        steps: [
          { text: 'Sit comfortably and close your eyes.' },
          { text: 'Place your index fingers gently over your ear cartilage (the small flap inside the outer ear).' },
          { text: 'Inhale fully and deeply through your nose.' },
          { text: 'As you exhale, gently press the ear flap and make a smooth, steady humming sound — like a bee buzzing — "Hmmmmm."' },
          { text: 'Keep your mouth closed throughout. Feel the vibration in your face and skull.' },
          { text: 'When the exhale is complete, release your fingers, inhale, and repeat.' },
          { text: 'Complete 5–7 rounds. Sit quietly afterward for 1–2 minutes and observe the calm.' },
        ],
        tip: 'The humming should be gentle and pleasant — not loud or strained. This is one of the most powerful calming techniques in yoga.',
      },
    ],
  },
];

// ─── Components ──────────────────────────────────────────────────────────────

function ExerciseCard({ exercise, categoryColor, categoryBg }: {
  exercise: Exercise;
  categoryColor: string;
  categoryBg: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="overflow-hidden border border-slate-100 shadow-sm rounded-2xl bg-white">
        {/* Header / Preview row */}
        <button
          onClick={() => setOpen(o => !o)}
          className="w-full text-left"
        >
          <div className="flex items-center gap-4 p-5">
            {/* Thumbnail */}
            <div className="w-16 h-16 flex-shrink-0 rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center">
              <img
                src={exercise.image}
                alt={exercise.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-tight">{exercise.name}</h3>
                  {exercise.sanskrit && (
                    <p className="text-xs text-slate-400 italic mt-0.5">{exercise.sanskrit}</p>
                  )}
                </div>
                <motion.div
                  animate={{ rotate: open ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  className="flex-shrink-0 mt-1"
                >
                  <ChevronDown className="w-5 h-5 text-slate-400" />
                </motion.div>
              </div>
              <div className="flex items-center gap-3 mt-2">
                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${categoryBg} ${categoryColor}`}>
                  <Timer className="w-3 h-3" />
                  {exercise.duration}
                </span>
              </div>
            </div>
          </div>

          <div className="px-5 pb-4">
            <p className="text-sm text-slate-600 leading-relaxed">{exercise.benefit}</p>
          </div>
        </button>

        {/* Expanded steps */}
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="border-t border-slate-100">
                {/* Full image */}
                <div className="relative bg-slate-50 flex items-center justify-center py-6">
                  <img
                    src={exercise.image}
                    alt={`${exercise.name} illustration`}
                    className="max-h-52 object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).parentElement!.style.display = 'none';
                    }}
                  />
                  <div className="absolute bottom-2 right-3 text-[10px] text-slate-400 italic">AI-generated shadow illustration</div>
                </div>

                <div className="p-5 space-y-4">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Step-by-Step Guide</p>
                  <ol className="space-y-3">
                    {exercise.steps.map((step, i) => (
                      <li key={i} className="flex gap-3">
                        <span className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mt-0.5 ${categoryBg} ${categoryColor}`}>
                          {i + 1}
                        </span>
                        <p className="text-sm text-slate-700 leading-relaxed">{step.text}</p>
                      </li>
                    ))}
                  </ol>

                  {exercise.tip && (
                    <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-100">
                      <Info className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-amber-800 leading-relaxed">
                        <span className="font-semibold">Tip: </span>{exercise.tip}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function Workout() {
  const [, navigate] = useLocation();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const displayed = activeCategory
    ? categories.filter(c => c.id === activeCategory)
    : categories;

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

      <main className="container mx-auto px-4 md:px-8 py-10 max-w-3xl">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-medium text-sm mb-4">
            <Leaf className="w-4 h-4" />
            <span>Designed for 60+ Years</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 mb-3 leading-tight">
            Basic Workout
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed max-w-2xl">
            A safe, gentle daily routine combining light movement, full-body stretching, yoga poses, and breathing exercises — all at home, with no equipment needed.
          </p>

          {/* Safety note */}
          <div className="mt-6 flex items-start gap-3 p-4 rounded-2xl bg-blue-50 border border-blue-100">
            <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-blue-800 leading-relaxed">
              <strong>Before you begin:</strong> Consult your doctor before starting any new exercise routine. Stop immediately if you feel pain, dizziness, or shortness of breath. Always exercise near a wall or chair you can hold for support.
            </p>
          </div>
        </motion.div>

        {/* Category Filter */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="flex flex-wrap gap-2 mb-8"
        >
          <button
            onClick={() => setActiveCategory(null)}
            className={`px-4 h-9 rounded-full text-sm font-semibold transition-all border ${
              activeCategory === null
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
            }`}
          >
            All Sections
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(activeCategory === cat.id ? null : cat.id)}
              className={`px-4 h-9 rounded-full text-sm font-semibold transition-all border flex items-center gap-1.5 ${
                activeCategory === cat.id
                  ? `${cat.bg} ${cat.color} border-current`
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
              }`}
            >
              {cat.icon}
              {cat.label}
            </button>
          ))}
        </motion.div>

        {/* Categories & Exercises */}
        <div className="space-y-12 pb-20">
          {displayed.map((cat, ci) => (
            <motion.section
              key={cat.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: ci * 0.08 }}
            >
              {/* Category header */}
              <div className={`flex items-center gap-3 p-4 rounded-2xl mb-5 ${cat.bg} border`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${cat.color} bg-white shadow-sm`}>
                  {cat.icon}
                </div>
                <div>
                  <h2 className={`text-xl font-extrabold ${cat.color}`}>{cat.label}</h2>
                  <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">{cat.description}</p>
                </div>
              </div>

              {/* Exercise cards */}
              <div className="space-y-4">
                {cat.exercises.map(ex => (
                  <ExerciseCard
                    key={ex.id}
                    exercise={ex}
                    categoryColor={cat.color}
                    categoryBg={cat.bg}
                  />
                ))}
              </div>
            </motion.section>
          ))}
        </div>
      </main>
    </div>
  );
}

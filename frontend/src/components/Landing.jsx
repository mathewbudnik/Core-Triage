import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import Logo from './Logo'
import CoachingModal from './CoachingModal'
import Photo from './ui/Photo'
import { EASE, TIMING } from '../lib/motion'

const TOOLS = [
  {
    title: 'Injury check',
    body: 'Point to where it hurts on a body map of 17 areas, neck to calves. Answer five questions. You get warning signs, the likely injury, and a rehab plan in three phases with exercises to check off each day.',
    tab: 'triage',
    cta: 'Start an injury check',
  },
  {
    title: 'Training plan',
    body: 'A four-week plan built from your grades, the days you can climb, and anything you are rehabbing. It changes as you log sessions.',
    tab: 'train',
    cta: 'Build a plan',
  },
  {
    title: 'Progress',
    body: 'Log a session in a few taps. See your hardest send, your grade pyramid, and which of five skills is holding you back.',
    tab: 'progress',
    cta: 'Log a session',
  },
]

const COACHING = [
  'Send video of your project. I reply with beta and the technique fixes I see.',
  'Your training plan rewritten around that project and your weak spots.',
  'Direct messages for load, rest, and getting back on the wall after an injury.',
]

/**
 * A sample of what the injury check returns, set like a guidebook entry.
 * Static copy, shown so a first-time visitor sees the output before they
 * answer anything.
 */
function SampleResult() {
  return (
    <figure className="bg-card border border-line-strong rounded-lg p-6 md:p-7 text-ink">
      <figcaption className="text-[13px] text-ink-muted">Sample result</figcaption>
      <p className="mt-3 text-[15px] text-ink-soft">Ring finger, sharp pain at the base after a hard crimp.</p>
      <p className="mt-4 text-[28px] font-bold leading-tight">Likely an A2 pulley strain</p>

      <div className="mt-5 pt-4 border-t border-line">
        <p className="text-[14px] font-semibold text-danger">See a hand specialist if</p>
        <p className="text-[14px] text-ink-soft mt-1 leading-relaxed">
          the tendon lifts away from the bone when you bend the finger, you can&apos;t make a fist, or the finger goes numb.
        </p>
      </div>

      <div className="mt-4 pt-4 border-t border-line">
        <p className="text-[14px] font-semibold text-sage-deep">Days 1 to 14</p>
        <ul className="mt-1 text-[14px] text-ink-soft leading-relaxed">
          <li>Tendon glides, 3 sets of 10 in each position.</li>
          <li>Finger extension stretch, 3 holds of 30 seconds.</li>
          <li>Open-hand putty squeezes, 3 sets of 15.</li>
        </ul>
      </div>
    </figure>
  )
}

export default function Landing({ onEnter }) {
  const [showCoaching, setShowCoaching] = useState(false)
  // The landing's one moment: the headline rises in, then the photo is
  // uncovered top to bottom and the sample result settles over it.
  const reduce = useReducedMotion()
  const rise = reduce ? {} : {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0, transition: TIMING.standard },
  }
  // The photo sits below the fold on phones, so its half plays when the
  // (unclipped) wrapper comes into view and hands the state to its children.
  const reveal = reduce ? {} : { initial: 'hidden', whileInView: 'shown', viewport: { once: true, amount: 0.3 } }
  const wipe = {
    hidden: { clipPath: 'inset(0 0 100% 0 round 20px)' },
    shown: { clipPath: 'inset(0 0 0% 0 round 20px)', transition: { duration: 0.7, ease: EASE.out, delay: 0.15 } },
  }
  const settle = {
    hidden: { opacity: 0, y: 8 },
    shown: { opacity: 1, y: 0, transition: { ...TIMING.standard, delay: 0.45 } },
  }

  return (
    <div className="min-h-screen text-ink flex flex-col">
      <nav className="px-5 md:px-12 h-16 flex items-center justify-between border-b border-line-strong">
        <div className="flex items-center gap-2">
          <Logo size={28} dark />
          <span className="text-[21px] font-bold">CoreTriage</span>
        </div>
        <button type="button" onClick={() => onEnter()} className="btn-secondary">Open the app</button>
      </nav>

      <main className="flex-1 px-5 md:px-12">
        <section className="max-w-6xl mx-auto py-14 md:py-24 grid lg:grid-cols-[1.1fr,1fr] gap-12 lg:gap-16 items-center">
          <motion.div {...rise}>
            <h1 className="font-bold text-[44px] sm:text-[56px] md:text-[68px] leading-[1.02] tracking-[-0.03em]"
                style={{ fontVariationSettings: "'opsz' 144" }}>
              Something hurt on the wall. Find out what it is.
            </h1>
            <p className="ct-body text-[17px] mt-6 max-w-lg">
              Five questions about where it hurts and how it happened. You get the likely injury, the signs that mean
              stop and see someone, and a rehab plan you can start today. Free, and no account needed.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => onEnter('triage')} className="btn-primary px-6 py-3 text-[15px]">
                Start an injury check
              </button>
              <button type="button" onClick={() => onEnter()} className="btn-secondary px-6 py-3 text-[15px]">
                Track my climbing
              </button>
            </div>
          </motion.div>
          <motion.div {...reveal}>
            <motion.div variants={wipe}>
              <Photo name="landing-hero" shape="hero" />
            </motion.div>
            <motion.div variants={settle} className="-mt-16 mx-4 md:mx-8 relative">
              <SampleResult />
            </motion.div>
          </motion.div>
        </section>

        <section className="max-w-6xl mx-auto border-t border-line-strong py-12 md:py-16">
          <h2 className="text-[28px] font-bold">What&apos;s in the app</h2>
          <ul className="mt-6 grid md:grid-cols-3 gap-x-10">
            {TOOLS.map((t) => (
              <li key={t.title} className="py-5 border-t border-line">
                <h3 className="text-[17px] font-semibold">{t.title}</h3>
                <p className="ct-body-soft mt-2">{t.body}</p>
                <button
                  type="button"
                  onClick={() => onEnter(t.tab)}
                  className="mt-3 text-[14px] font-medium text-accent underline underline-offset-4 hover:text-accent-deep"
                >
                  {t.cta}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="max-w-6xl mx-auto border-t border-line-strong py-12 md:py-16 grid md:grid-cols-[1fr,1.2fr] gap-10">
          <div>
            <h2 className="text-[28px] font-bold">Coaching with me</h2>
            <p className="text-[15px] text-ink-muted mt-1">One on one, by email</p>
          </div>
          <div>
            <p className="ct-body max-w-xl">
              I&apos;m Mathew. I&apos;ve been climbing for nearly a decade, I&apos;ve climbed up to V13 outside, and I set
              routes at Momentum Houston. Helping people work out their projects is my favourite part of climbing, so if
              you want a second pair of eyes on yours, send it my way.
            </p>
            <ul className="mt-5 max-w-xl">
              {COACHING.map((line) => (
                <li key={line} className="py-2.5 border-t border-line text-[15px] text-ink-soft">{line}</li>
              ))}
            </ul>
            <button type="button" onClick={() => setShowCoaching(true)} className="btn-primary mt-6">
              Get in touch
            </button>
          </div>
        </section>
      </main>

      <footer className="px-5 md:px-12 py-6 border-t border-line-strong">
        <p className="max-w-6xl mx-auto ct-meta">
          CoreTriage gives general guidance. It is not a medical diagnosis or treatment.
        </p>
      </footer>

      <AnimatePresence>
        {showCoaching && <CoachingModal onClose={() => setShowCoaching(false)} />}
      </AnimatePresence>
    </div>
  )
}

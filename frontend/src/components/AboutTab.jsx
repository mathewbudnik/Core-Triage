import Logo from './Logo'
import { SUPPORT_URL } from '../lib/support'

const TOOLS = [
  ['Injury check', 'Point to where it hurts, answer five questions, and get warning signs, the likely injury, and a plan to get back on the wall. It is tuned to climbing loads like crimping, heel hooks, and catching a dyno.'],
  ['Rehab plans', 'Exercises for every area the check covers, in three phases. All three phases are free.'],
  ['Training plans', 'Four weeks built from your goals, grades, the days you can climb, and any injury you are rehabbing.'],
  ['The assistant', 'Ask about training, injuries, load, or rehab. Answers draw on a climbing-specific knowledge base and stay cautious.'],
  ['Coaching with me', 'Direct messages with a person, not an AI. Send video of your project and I reply within two days.'],
]

const AREAS = 'Fingers, wrist, elbow, triceps, shoulder, chest, abs, upper back, lats, lower back, hip, glutes, hamstrings, knee, calves, ankle, and neck.'

// [photographer, Unsplash photo id] for every photo in public/photos.
const PHOTO_CREDITS = [
  ['Steve Bruce', 'FQFHQMkzWG0'],
  ['Yns Plt', 'NY1D4Zni7fc'],
  ['Nathan Cima', 'TDhpTIK-neM'],
  ['Vitaly Gariev', 'Km9cnXC7Jcc'],
  ['Brook Anderson', 'E8E49136fas'],
  ['Iori Ikeda', '-EMLyS1qQmM'],
  ['Chaewool Kim', 'eg11e3Sf9uA'],
  ['Madeline Liu', '8pYVLSL9c5Q'],
]

export default function AboutTab() {
  return (
    <div className="px-4 md:px-8 py-6 md:py-10 max-w-3xl mx-auto text-ink">
      <div className="flex items-center gap-3">
        <Logo size={36} dark />
        <h1 className="ct-display">CoreTriage</h1>
      </div>
      <p className="ct-body mt-4 max-w-2xl">
        An injury check, rehab plans, training plans, and coaching, all built around the way climbing loads the body.
        I built it because I wanted something like it during my own rehabs.
      </p>

      <section className="ct-section mt-10">
        <h2 className="text-[21px] font-bold mb-2">What&apos;s in it</h2>
        <dl>
          {TOOLS.map(([title, body]) => (
            <div key={title} className="grid sm:grid-cols-[180px,1fr] gap-1 sm:gap-6 py-3 border-b border-line last:border-b-0">
              <dt className="text-[15px] font-semibold">{title}</dt>
              <dd className="ct-body-soft">{body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="ct-section mt-10">
        <h2 className="text-[21px] font-bold mb-2">Areas the injury check covers</h2>
        <p className="ct-body-soft">{AREAS}</p>
      </section>

      <section className="ct-section mt-10">
        <h2 className="text-[21px] font-bold mb-2">About me</h2>
        <div className="space-y-3 ct-body-soft max-w-2xl">
          <p>
            I&apos;m Mathew. I climb V13 outside and have climbed for nearly a decade across bouldering, sport, and
            competition. I&apos;ve set routes at Momentum Houston for five years, hold USAC L1 and L2 setting
            certifications, and have coached climbers from first-timers to regional competitors. Climbing hard and setting
            at volume shows you movement from both sides of the wall: how holds load the body, where positions force a
            compromise, and which habits keep hurting people.
          </p>
          <p>
            I&apos;ve also had the injuries most climbers get on the way up: the slow comeback from a pulley, an elbow that
            won&apos;t settle, a wrist that flares whenever volume creeps up.
          </p>
        </div>
      </section>

      {SUPPORT_URL && (
        <section className="ct-section mt-10">
          <h2 className="text-[21px] font-bold mb-2">Keeping it free</h2>
          <div className="space-y-3 ct-body-soft max-w-2xl">
            <p>
              CoreTriage is free, with no ads and no paid tier, and I want to keep it that way. I build it on my own,
              and the servers and the assistant&apos;s answers cost me a bit each month.
            </p>
            <p>
              If it helped you through an injury or a training block, you can{' '}
              <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer"
                 className="text-accent underline underline-offset-4 hover:text-accent-deep">leave a tip</a>.
              It goes straight into running the app. If not, no worries. Use it as much as you like.
            </p>
          </div>
        </section>
      )}

      <section className="ct-section mt-10">
        <h2 className="text-[21px] font-bold mb-2">Photo credits</h2>
        <p className="ct-body-soft max-w-2xl mb-3">
          The photos are from Unsplash, used under the Unsplash License and printed in the app&apos;s own ink.
        </p>
        <ul className="ct-body-soft space-y-1">
          {PHOTO_CREDITS.map(([name, slug]) => (
            <li key={slug}>
              <a href={`https://unsplash.com/photos/${slug}`} target="_blank" rel="noopener noreferrer"
                 className="text-accent underline underline-offset-4 hover:text-accent-deep">{name}</a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10 pl-4 border-l-4 border-danger">
        <p className="text-[15px] font-semibold text-danger">This is not medical care</p>
        <p className="ct-body-soft mt-1 max-w-2xl">
          CoreTriage gives general guidance and errs on the side of sending you to a professional. If pain is severe or
          getting worse, you have numbness or tingling, or it followed a fall or a pop, see a professional now. Don&apos;t
          put off medical care because of anything in this app.
        </p>
      </section>
    </div>
  )
}

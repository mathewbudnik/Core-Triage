import Photo from './ui/Photo'

/**
 * Coach tab landing: three ways to get help, as ruled rows.
 *
 * Button labels follow the user's state:
 *   coaching:  subscriber "Open chat", everyone else "Get in touch"
 *   analyzer:  anonymous "Log in to analyze", else "Analyze a clip"
 * The parent decides what each click does (auth modal, coaching modal, or view switch).
 */
export default function ChatPicker({ user, onSelectCoach, onSelectAI, onSelectAnalyzer }) {
  const isAnon = !user
  const isCoachingSub = user?.tier === 'coaching'

  const options = [
    {
      key: 'coach',
      title: 'Work with me 1:1',
      price: 'By email',
      body: 'I\'ve climbed for nearly a decade, up to V13 outside, and I set routes for a living. Send me a clip of your project and where you get stuck, and I\'ll write back with what I\'d try, what to train, and when it\'s safe to pull hard again if you\'re hurt. Usually within two days.',
      cta: isCoachingSub ? 'Open chat' : 'Get in touch',
      onClick: onSelectCoach,
      primary: true,
    },
    {
      key: 'ai',
      title: 'Ask the assistant',
      price: 'Free',
      body: 'Questions about technique, training, or a sore finger, answered right away.',
      cta: 'Ask a question',
      onClick: onSelectAI,
    },
    {
      key: 'analyzer',
      title: 'Analyze a climbing clip',
      price: 'Beta',
      body: 'Upload a video and see your body position drawn frame by frame. The video stays on your device.',
      cta: isAnon ? 'Log in to analyze' : 'Analyze a clip',
      onClick: onSelectAnalyzer,
    },
  ]

  return (
    <div className="px-4 md:px-8 py-6 md:py-10 max-w-5xl mx-auto text-ink">
      <Photo name="coach" className="mb-8" />
      <h1 className="ct-display">Get help with your climbing.</h1>
      <p className="ct-body mt-3 max-w-xl">Pick one. You can come back and switch any time.</p>

      <ul className="mt-8 grid gap-3 max-w-3xl">
        {options.map((o) => (
          <li key={o.key} className="ct-surface p-5 grid sm:grid-cols-[1fr,auto] gap-4 sm:gap-8 items-start">
            <div>
              <h2 className="text-[21px] font-bold leading-tight text-ink">
                {o.title}
                <span className="ml-2 font-sans text-[13px] font-medium text-ink-muted">{o.price}</span>
              </h2>
              <p className="ct-body-soft mt-2 max-w-lg">{o.body}</p>
            </div>
            <button
              type="button"
              onClick={o.onClick}
              className={`${o.primary ? 'btn-primary' : 'btn-secondary'} justify-self-start sm:mt-1 whitespace-nowrap`}
            >
              {o.cta}
            </button>
          </li>
        ))}
      </ul>

      <p className="ct-meta mt-6 max-w-lg">
        This is general guidance, not a medical diagnosis. If pain is severe or getting worse, see a professional.
      </p>
    </div>
  )
}

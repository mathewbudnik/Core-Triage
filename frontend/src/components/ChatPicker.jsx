/**
 * Coach tab landing: three ways to get help, as ruled rows.
 *
 * Button labels follow the user's state:
 *   coaching:  anonymous "Log in to apply", free/pro "Apply", subscriber "Open chat"
 *   analyzer:  anonymous "Log in to analyze", expired trial "Upgrade to analyze", else "Analyze a clip"
 * The parent decides what each click does (auth modal, upgrade modal, or view switch).
 */
export default function ChatPicker({ user, onSelectCoach, onSelectAI, onSelectAnalyzer }) {
  const isAnon = !user
  const isCoachingSub = user?.tier === 'coaching'
  const expired = user?.subscription_state?.state === 'expired'

  const options = [
    {
      key: 'coach',
      title: 'Work with me 1:1',
      price: '$89 a month',
      body: 'Send video of your project and I reply with beta, training changes, and return-to-climbing calls after an injury. I climb V13 outside and set routes with a USAC certification. Replies within two days.',
      cta: isAnon ? 'Log in to apply' : isCoachingSub ? 'Open chat' : 'Apply',
      onClick: onSelectCoach,
      primary: true,
    },
    {
      key: 'ai',
      title: 'Ask the assistant',
      price: '5 free answers',
      body: 'Questions about technique, training, or a sore finger, answered right away. Unlimited during the 14-day trial and with a subscription.',
      cta: 'Ask a question',
      onClick: onSelectAI,
    },
    {
      key: 'analyzer',
      title: 'Analyze a climbing clip',
      price: 'Beta',
      body: 'Upload a video and see your body position drawn frame by frame. The video stays on your device.',
      cta: isAnon ? 'Log in to analyze' : expired ? 'Upgrade to analyze' : 'Analyze a clip',
      onClick: onSelectAnalyzer,
    },
  ]

  return (
    <div className="px-4 md:px-8 py-6 md:py-10 max-w-5xl mx-auto text-ink">
      <h1 className="ct-display">Get help with your climbing.</h1>
      <p className="ct-body mt-3 max-w-xl">Pick one. You can come back and switch any time.</p>

      <ul className="mt-10 border-t border-line-strong max-w-3xl">
        {options.map((o) => (
          <li key={o.key} className="py-6 border-b border-line grid sm:grid-cols-[1fr,auto] gap-4 sm:gap-8 items-start">
            <div>
              <h2 className="font-serif text-[21px] font-semibold leading-tight text-ink">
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

import { memo, useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, Send } from '../../icons'
import { TIMING, useReducedTransition } from '../../lib/motion'

const STARTERS = [
  'My ring finger hurts after crimping',
  'How do I get better at slopers?',
  'Is it OK to climb with a sore elbow?',
]

function Markdown({ children }) {
  return (
    <ReactMarkdown
      className="ct-answer text-[14px] leading-relaxed"
      allowedElements={['p', 'strong', 'em', 'code', 'pre', 'a', 'ul', 'ol', 'li', 'br', 'h3', 'h4', 'blockquote']}
      unwrapDisallowed
      skipHtml
      components={{
        a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
      }}
    >
      {children}
    </ReactMarkdown>
  )
}

const Bubble = memo(function Bubble({ msg, animate }) {
  const transition = useReducedTransition(TIMING.standard)
  if (msg.role === 'user') {
    return (
      <div data-msg className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-[14px] font-medium text-on-primary">
          {msg.content}
        </p>
      </div>
    )
  }
  return (
    <motion.div
      data-msg
      initial={animate ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={transition}
      className="flex justify-start"
    >
      <div className={`max-w-[90%] rounded-2xl rounded-bl-md bg-tile px-3.5 py-2.5 ${msg.isError ? 'text-danger' : 'text-ink'}`}>
        <Markdown>{msg.content}</Markdown>
      </div>
    </motion.div>
  )
})

function TypingDots() {
  const reduce = useReducedMotion()
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-tile px-4 py-3.5">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-ink-soft"
            style={reduce ? { opacity: 0.6 } : undefined}
            animate={reduce ? undefined : { opacity: [0.3, 1, 0.3] }}
            transition={reduce ? undefined : { duration: 0.9, repeat: Infinity, ease: 'easeInOut', delay: i * 0.15 }}
          />
        ))}
        <span className="sr-only">Writing an answer</span>
      </div>
    </div>
  )
}

/** The assistant chat: header, starter chips or conversation, and a pill input. State lives in `chat`. */
export default function AssistantPanel({ chat, user, onLoginClick, onBack, backRef, inputRef, className = '', style }) {
  const { messages, input, setInput, waiting, send, ctxSummary, maxChars } = chat
  const needsLogin = !user
  const listRef = useRef(null)
  const reduce = useReducedMotion()
  // Messages already there at mount (phone back-and-reopen, crossing 1024px) skip the enter animation.
  const mountedCount = useRef(messages.length)
  const prevCount = useRef(messages.length)
  const prevWaiting = useRef(waiting)

  // Scroll only the list, and only when something new arrives. A question or the
  // dots go to the bottom; an answer scrolls to its first line.
  useEffect(() => {
    const grew = messages.length > prevCount.current
    const dotsAppeared = waiting && !prevWaiting.current
    prevCount.current = messages.length
    prevWaiting.current = waiting
    if (messages.length === 0) {
      mountedCount.current = 0
      return
    }
    const list = listRef.current
    if (!list || (!grew && !dotsAppeared)) return
    const behavior = reduce ? 'auto' : 'smooth'
    const newest = messages[messages.length - 1]
    if (grew && newest.role === 'assistant') {
      const bubbles = list.querySelectorAll('[data-msg]')
      const bubble = bubbles[bubbles.length - 1]
      if (bubble) list.scrollTo?.({ top: bubble.offsetTop - 16, behavior })
    } else {
      list.scrollTo?.({ top: list.scrollHeight, behavior })
    }
  }, [messages, waiting, reduce])

  const count = input.length
  const overLimit = count > maxChars
  const sendDisabled = !input.trim() || overLimit || waiting
  const lastAssistant = messages.reduce((acc, m, i) => (m.role === 'assistant' ? i : acc), -1)
  const empty = messages.length === 0 && !waiting

  return (
    <section aria-label="Assistant" className={`card flex min-h-0 flex-col overflow-hidden ${className}`} style={style}>
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        {onBack && (
          <button
            ref={backRef}
            type="button"
            onClick={onBack}
            aria-label="Back to the coach page"
            className="-ml-1 flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-tile focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
        )}
        <span className="relative shrink-0">
          <img src="/logo.png" alt="" className="h-8 w-8 rounded-[10px]" />
          <span aria-hidden="true" className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[rgb(var(--ct-card))] bg-primary" />
        </span>
        <div>
          <p className="text-[14px] font-semibold leading-tight text-ink">Assistant</p>
          <p className="text-[12px] leading-tight text-ink-muted">Answers right away</p>
        </div>
      </header>

      <div ref={listRef} className="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-4">
        {empty && (
          <div className="mt-auto">
            <h2 className="text-[20px] font-bold text-ink">Ask about your climbing.</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {STARTERS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => send(q)}
                  className="rounded-full border border-line bg-tile px-3.5 py-2 text-left text-[13px] text-ink-soft transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {q}
                </button>
              ))}
            </div>
            {ctxSummary && (
              <p className="mt-3 text-[12px] text-ink-muted">Your profile is included: {ctxSummary}.</p>
            )}
          </div>
        )}
        <div
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label="Conversation"
          className={empty ? undefined : 'mt-auto space-y-3'}
        >
          {messages.map((m, i) => (
            <Bubble key={i} msg={m} animate={i === lastAssistant && i >= mountedCount.current} />
          ))}
          {waiting && <TypingDots />}
        </div>
      </div>

      <div className="border-t border-line px-4 pb-3 pt-3">
        {needsLogin && (
          <p className="mb-2 text-[13px] text-ink-soft">
            <button type="button" onClick={onLoginClick} className="font-semibold text-primary underline underline-offset-2">
              Log in
            </button>
            {' to ask a question. Accounts are free, or try the demo.'}
          </p>
        )}
        <form
          onSubmit={(e) => { e.preventDefault(); send() }}
          className="flex items-center gap-2 rounded-full border border-line bg-tile py-1.5 pl-4 pr-1.5 focus-within:border-primary"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={needsLogin ? 'Log in to ask' : 'Ask about technique, training or an injury'}
            aria-label="Your question"
            disabled={waiting || needsLogin}
            maxLength={maxChars + 50}
            className="min-w-0 flex-1 bg-transparent text-[14px] text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={sendDisabled}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send size={16} aria-hidden="true" />
          </button>
        </form>
        <div className="mt-2 flex items-start justify-between gap-3">
          <p className="text-[12px] text-ink-muted">
            General guidance, not a diagnosis. For severe pain, numbness, or a pop, see a professional. In an emergency, call 911.
          </p>
          {count > maxChars * 0.8 && (
            <span className={`ct-tnum shrink-0 text-[12px] ${overLimit ? 'font-semibold text-danger' : 'text-ink-muted'}`}>
              {count}/{maxChars}
            </span>
          )}
        </div>
      </div>
    </section>
  )
}

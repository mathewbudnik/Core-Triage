import { useState, useEffect, useRef, useCallback, useMemo, memo } from 'react'
import { Loader2, ArrowLeft } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { sendChat, getChatContext } from '../api'

// Format the structured context dict from /api/chat/context into a single
// short summary line shown under the chat heading. Returns '' when the user
// has no usable data yet (brand-new account).
function summarizeContext(ctx) {
  if (!ctx) return ''
  const parts = []
  const hardest = ctx.recent_hardest || ctx.alltime_hardest || {}
  if (hardest.boulder) parts.push(`${hardest.boulder} climber`)
  else if (hardest.route) parts.push(`${hardest.route} climber`)
  if (ctx.active_rehab) {
    const { injury_area, days_since } = ctx.active_rehab
    const when = days_since === 0 ? 'today' : `day ${days_since + 1}`
    parts.push(`${injury_area.toLowerCase()} rehab, ${when}`)
  }
  return parts.join('; ')
}

const FREE_CHAT_LIMIT = 5

function getLocalChatUsed() {
  return parseInt(localStorage.getItem('ct_chat_used') || '0', 10)
}
function incrementLocalChatUsed() {
  const n = getLocalChatUsed() + 1
  localStorage.setItem('ct_chat_used', String(n))
  return n
}

// One turn of the conversation. Questions sit in a quiet box on the right;
// answers read as plain text across the column, like a page of the guide.
const MessageItem = memo(function MessageItem({ msg }) {
  if (msg.role === 'user') {
    return (
      <div className="flex justify-end">
        <p className="max-w-[80%] bg-card border border-line rounded-md px-4 py-2.5 text-[15px] text-ink">
          {msg.content}
        </p>
      </div>
    )
  }
  return (
    <div className={`border-b border-line pb-6 ${msg.isError ? 'text-danger' : 'text-ink-soft'}`}>
      <ReactMarkdown
        className="ct-answer text-[15px] leading-relaxed"
        allowedElements={['p', 'strong', 'em', 'code', 'pre', 'a', 'ul', 'ol', 'li', 'br', 'h3', 'h4', 'blockquote']}
        unwrapDisallowed
        skipHtml
        components={{
          a: ({ node, ...props }) => (
            <a {...props} target="_blank" rel="noopener noreferrer" />
          ),
        }}
      >
        {msg.content}
      </ReactMarkdown>
    </div>
  )
})

const STARTER_QUESTIONS = [
  'Why does my foot keep cutting on overhangs?',
  'How do I get better at slopers?',
  'What does an A2 pulley injury feel like?',
  'How should I structure a hangboard session?',
]

// ── Main view ─────────────────────────────────────────────────────────────────

export default function AIChatView({ k, user, onBack, onLoginClick }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [chatUsed, setChatUsed] = useState(() => getLocalChatUsed())
  const [userCtx, setUserCtx] = useState(null)
  const bottomRef = useRef(null)

  // Fetch the user's chat context on mount (and whenever the auth user
  // changes) so the transparency chip can show what's being personalized.
  // Anonymous users get null — chip stays hidden.
  useEffect(() => {
    if (!user) { setUserCtx(null); return }
    let cancelled = false
    getChatContext()
      .then((r) => { if (!cancelled) setUserCtx(r?.context || null) })
      .catch(() => { if (!cancelled) setUserCtx(null) })
    return () => { cancelled = true }
  }, [user])

  const ctxSummary = useMemo(() => summarizeContext(userCtx), [userCtx])

  // Accounts are free and unlimited; only logged-out visitors get a few answers.
  const chatUnlimited = Boolean(user)
  const limitExceeded = !chatUnlimited && chatUsed >= FREE_CHAT_LIMIT

  const inputRef = useRef('')
  useEffect(() => { inputRef.current = input }, [input])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleSend = useCallback(async (e) => {
    e.preventDefault()
    const text = inputRef.current.trim()
    if (!text || loading) return

    // Logged-out limit reached → ask them to log in, don't send
    if (limitExceeded) {
      onLoginClick?.()
      return
    }

    const userMsg = { role: 'user', content: text }
    const updated = [...messages, userMsg]
    setMessages(updated)
    setInput('')
    setLoading(true)

    try {
      const trimmedHistory = messages.slice(-20)
      const data = await sendChat({ message: text, history: trimmedHistory, k })
      setMessages([...updated, { role: 'assistant', content: data.response }])
      // Track usage locally for free / anonymous users
      if (!chatUnlimited) {
        const n = incrementLocalChatUsed()
        setChatUsed(n)
      }
    } catch (err) {
      if (err.message?.includes('chat_limit_reached')) {
        setChatUsed(FREE_CHAT_LIMIT)
        localStorage.setItem('ct_chat_used', String(FREE_CHAT_LIMIT))
        setMessages(updated) // rollback optimistic user message
        onLoginClick?.()
      } else {
        setMessages([
          ...updated,
          {
            role: 'assistant',
            content: "The answer didn't come through. Check your connection and ask again.",
            isError: true,
          },
        ])
      }
    } finally {
      setLoading(false)
    }
  }, [messages, loading, k, limitExceeded, chatUnlimited]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleInputChange = useCallback((e) => setInput(e.target.value), [])

  const MAX_CHARS = 1000
  const charCount = input.length
  const overLimit = charCount > MAX_CHARS
  const hasInput = useMemo(() => input.trim().length > 0 && !overLimit, [input, overLimit])

  const sendDisabled = loading || !hasInput || limitExceeded

  const freeLeft = Math.max(0, FREE_CHAT_LIMIT - chatUsed)

  return (
    <div className="h-full flex flex-col">
      <div className="border-b border-line px-4 md:px-6 py-3 flex items-center gap-3 bg-paper">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-[14px] font-medium text-ink-soft hover:text-ink transition-colors"
          aria-label="Back to the coach page"
        >
          <ArrowLeft size={14} />
          Back
        </button>
        {!chatUnlimited && (
          <span className="ml-auto text-[13px] text-ink-muted ct-tnum">
            {freeLeft} of {FREE_CHAT_LIMIT} free answers left
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-8">
        <div className="max-w-2xl mx-auto space-y-6">
          {messages.length === 0 && (
            <div>
              <h2 className="font-serif text-[28px] font-semibold leading-tight text-ink">Ask about your climbing.</h2>
              <p className="ct-body-soft mt-3 max-w-xl">
                Answers come from the CoreTriage guide to climbing injuries and training, and say which
                articles they used.
              </p>
              {ctxSummary && (
                <p className="ct-meta mt-2">Your profile is included: {ctxSummary}.</p>
              )}
              <p className="text-[14px] font-semibold text-ink mt-8">Things people ask</p>
              <ul className="mt-2 border-t border-line">
                {STARTER_QUESTIONS.map((q) => (
                  <li key={q} className="border-b border-line">
                    <button
                      type="button"
                      onClick={() => setInput(q)}
                      className="w-full text-left py-3 text-[15px] text-ink-soft hover:text-accent-deep transition-colors"
                    >
                      {q}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {messages.map((msg, i) => (
            <MessageItem key={i} msg={msg} />
          ))}

          {loading && (
            <p className="flex items-center gap-2 text-[14px] text-ink-muted">
              <Loader2 size={14} className="animate-spin" />
              Reading the guide
            </p>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      <div className="border-t border-line px-4 md:px-6 py-4 bg-paper">
        <div className="max-w-2xl mx-auto">
          {limitExceeded && (
            <p className="mb-3 text-[14px] text-ink-soft">
              That was your last free answer.{' '}
              <button type="button" onClick={() => onLoginClick?.()} className="text-accent underline underline-offset-4">
                Log in
              </button>{' '}
              to keep asking. Accounts are free.
            </p>
          )}

          <form onSubmit={handleSend} className="flex gap-3">
            <input
              type="text"
              value={input}
              onChange={handleInputChange}
              placeholder={limitExceeded ? 'Log in to keep asking' : 'Ask about technique, training, or an injury'}
              aria-label="Your question"
              className="flex-1 bg-card border border-line-strong rounded-md px-3 py-2 text-ink text-base sm:text-[15px] placeholder:text-ink-muted focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent"
              disabled={loading || limitExceeded}
              maxLength={MAX_CHARS + 50}
            />
            <button type="submit" disabled={sendDisabled} className="btn-primary shrink-0 disabled:opacity-40 disabled:cursor-not-allowed">
              Ask
            </button>
          </form>
          <div className="flex items-start justify-between gap-3 mt-2">
            <p className="text-[13px] text-ink-muted">
              General guidance, not a diagnosis. For severe pain, numbness, or a pop, see a professional. In an emergency, call 911.
            </p>
            {charCount > MAX_CHARS * 0.8 && (
              <span className={`text-[13px] shrink-0 ct-tnum ${overLimit ? 'text-danger font-semibold' : 'text-ink-muted'}`}>
                {charCount}/{MAX_CHARS}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

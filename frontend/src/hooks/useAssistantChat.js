import { useState, useLayoutEffect, useRef, useCallback, useMemo } from 'react'
import { sendChat, getChatContext } from '../api'

const MAX_CHARS = 1000

// Format the structured context dict from /api/chat/context into a single
// short summary line shown under the chat heading. Returns '' when the user
// has no usable data yet (brand-new account).
export function summarizeContext(ctx) {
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

// Shown under a passages-only answer when the app-wide AI budget for the
// day is used up.
const AI_RESTING_NOTE =
  "\n\n*The AI is resting until tomorrow, so this answer comes straight from the guide.*"

const CONNECTION_COPY = "The answer didn't come through. Check your connection and ask again."

export function useAssistantChat({ user, k, onLoginClick }) {
  const userId = user?.id ?? null
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [userCtx, setUserCtx] = useState(null)

  const messagesRef = useRef([])
  const waitingRef = useRef(false)
  const requestRef = useRef(0)
  const prevUserIdRef = useRef(userId)

  const commitMessages = useCallback((next) => {
    messagesRef.current = next
    setMessages(next)
  }, [])

  // A new person (or a log-out) starts a fresh conversation; any request still
  // in flight for the old one is dropped. Context is fetched once per user id.
  // A layout effect, so the old conversation never paints for the new user.
  useLayoutEffect(() => {
    requestRef.current += 1
    waitingRef.current = false
    commitMessages([])
    // Logging in keeps a question typed (or tapped) while logged out.
    if (prevUserIdRef.current != null) setInput('')
    prevUserIdRef.current = userId
    setWaiting(false)
    setUserCtx(null)
    if (userId == null) return undefined
    let cancelled = false
    getChatContext()
      .then((r) => { if (!cancelled) setUserCtx(r?.context || null) })
      .catch(() => { if (!cancelled) setUserCtx(null) })
    return () => { cancelled = true }
  }, [userId, commitMessages])

  const ctxSummary = useMemo(() => summarizeContext(userCtx), [userCtx])

  const send = useCallback(async (text) => {
    const raw = typeof text === 'string' ? text : input
    if (waitingRef.current) return
    const trimmed = raw.trim()
    if (!trimmed || trimmed.length > MAX_CHARS) return

    if (userId == null) {
      if (typeof text === 'string') setInput(raw)
      onLoginClick?.()
      return
    }

    const requestId = ++requestRef.current
    const prior = messagesRef.current
    // Only the user's own earlier questions: the server ignores answers
    // sent back from the browser, and long ones would hit the size cap.
    const history = prior.filter((m) => m.role === 'user').slice(-10)
    const withQuestion = [...prior, { role: 'user', content: trimmed }]
    commitMessages(withQuestion)
    setInput('')
    waitingRef.current = true
    setWaiting(true)

    let reply
    try {
      const data = await sendChat({ message: trimmed, history, k })
      const content = data.ai_resting ? data.response + AI_RESTING_NOTE : data.response
      reply = { role: 'assistant', content }
    } catch (err) {
      reply = err?.status === 429 && err.message
        ? { role: 'assistant', content: err.message, isError: true }
        : { role: 'assistant', content: CONNECTION_COPY, isError: true }
    }
    if (requestId !== requestRef.current) return
    commitMessages([...withQuestion, reply])
    waitingRef.current = false
    setWaiting(false)
  }, [input, userId, k, onLoginClick, commitMessages])

  return { messages, input, setInput, waiting, send, ctxSummary, maxChars: MAX_CHARS }
}

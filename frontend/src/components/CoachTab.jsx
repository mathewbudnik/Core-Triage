import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import CoachChatView from './CoachChatView'
import CoachInboxView from './CoachInboxView'
import CoachingModal from './CoachingModal'
import AssistantPanel from './coach/AssistantPanel'
import CoachingCard from './coach/CoachingCard'
import CoachOptionRow from './coach/CoachOptionRow'
import { useAssistantChat } from '../hooks/useAssistantChat'
import { useMediaQuery } from '../hooks/useIsDesktop'
import { MessageCircle, PlayCircle } from '../icons'
import { TIMING, useReducedTransition } from '../lib/motion'

// Heavy: includes a MediaPipe Worker + the pose model. Lazy-loaded so the
// Coach tab's first paint stays fast for users who never open it.
const MovementAnalyzerView = lazy(() => import('./MovementAnalyzerView'))

const DESKTOP_PANEL_HEIGHT = 'min(640px, calc(100vh - 200px))'
const PHONE_PANEL_HEIGHT = 'max(420px, calc(100dvh - 260px))'

/**
 * Coach tab router.
 *
 * Views: 'main' (card, option rows, assistant on desktop), 'assistant' (phone
 * only), 'coach' (1:1 chat), 'inbox', 'analyzer'. The coach role starts on the
 * inbox, a coaching subscriber on the coach chat, everyone else on 'main'.
 * Each sub-view's `onBack` returns to 'main'. The assistant conversation lives
 * here, so it survives the phone swap and crossing the desktop breakpoint.
 */
export default function CoachTab({ k, user, onLoginClick }) {
  const isCoach = user?.is_coach === true
  const tier = user?.tier ?? 'free'
  const isCoachingSub = tier === 'coaching'
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const [showUpgrade, setShowUpgrade] = useState(false)
  const [view, setView] = useState(() => initialView({ isCoach, isCoachingSub }))
  const chat = useAssistantChat({ user, k, onLoginClick })
  const inputRef = useRef(null)
  // Where focus goes once the next phone view has mounted: 'back' or 'ask'.
  const pendingFocus = useRef(null)
  const swap = useReducedTransition(TIMING.quick)

  // If the user logs in / out / changes tier mid-session, recompute the default view.
  useEffect(() => {
    setView(initialView({ isCoach, isCoachingSub }))
  }, [isCoach, isCoachingSub])

  // The panel is already open beside the card from 1024px up.
  useEffect(() => {
    if (isDesktop) setView((v) => (v === 'assistant' ? 'main' : v))
  }, [isDesktop])

  const handleBack = useCallback(() => setView('main'), [])

  const handleCard = useCallback(() => {
    if (isCoach) setView('inbox')
    else if (isCoachingSub) setView('coach')
    else setShowUpgrade(true)
  }, [isCoach, isCoachingSub])

  const handleAsk = useCallback(() => {
    if (isDesktop) {
      // A disabled input cannot take focus, so a logged-out tap goes to log in.
      if (!user) onLoginClick && onLoginClick()
      else inputRef.current?.focus()
      return
    }
    pendingFocus.current = 'back'
    window.scrollTo({ top: 0 })
    setView('assistant')
  }, [isDesktop, user, onLoginClick])

  const handleAssistantBack = useCallback(() => {
    pendingFocus.current = 'ask'
    window.scrollTo({ top: 0 })
    setView('main')
  }, [])

  // Callback refs run when the new view mounts, after AnimatePresence lets it in.
  const focusOnMount = useCallback((target) => (el) => {
    if (!el || pendingFocus.current !== target) return
    pendingFocus.current = null
    el.focus({ preventScroll: true })
  }, [])
  const backRef = useMemo(() => focusOnMount('back'), [focusOnMount])
  const askRowRef = useMemo(() => focusOnMount('ask'), [focusOnMount])

  const handleAnalyzer = useCallback(() => {
    if (!user) {
      onLoginClick && onLoginClick()
      return
    }
    setView('analyzer')
  }, [user, onLoginClick])

  const role = isCoach ? 'coach' : isCoachingSub ? 'subscriber' : 'other'
  const onMainOrAssistant = view === 'main' || view === 'assistant'

  return (
    <>
      {onMainOrAssistant && (
        <div className="mx-auto w-full max-w-5xl space-y-5 px-4 md:px-8 py-6 md:py-10">
          <header>
            <p className="ct-label">COACH</p>
            <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-[-0.03em] text-ink md:text-[34px]">
              Get help with your climbing
            </h1>
          </header>
          <AnimatePresence mode="wait" initial={false}>
            {view === 'assistant' ? (
              <motion.div
                key="assistant"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={swap}
              >
                <AssistantPanel
                  chat={chat}
                  user={user}
                  onLoginClick={onLoginClick}
                  onBack={handleAssistantBack}
                  backRef={backRef}
                  inputRef={inputRef}
                  className="w-full"
                  style={{ height: PHONE_PANEL_HEIGHT }}
                />
              </motion.div>
            ) : (
              <motion.div
                key="main"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={swap}
                className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1fr]"
              >
                <div className="space-y-3">
                  <CoachingCard role={role} onClick={handleCard} />
                  <CoachOptionRow
                    ref={askRowRef}
                    icon={MessageCircle}
                    iconTone="green"
                    title="Ask the assistant"
                    tag="Free"
                    tagTone="green"
                    body="Technique, training or a sore finger, answered right away."
                    onClick={handleAsk}
                  />
                  <CoachOptionRow
                    icon={PlayCircle}
                    title="Analyze a clip"
                    tag="Beta"
                    tagTone="orange"
                    body="See your body position drawn frame by frame. The video stays on your device."
                    onClick={handleAnalyzer}
                  />
                </div>
                {isDesktop && (
                  <AssistantPanel
                    chat={chat}
                    user={user}
                    onLoginClick={onLoginClick}
                    inputRef={inputRef}
                    style={{ height: DESKTOP_PANEL_HEIGHT }}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      {view === 'coach' && (
        <CoachChatView user={user} onLoginClick={onLoginClick} onBack={handleBack} />
      )}
      {view === 'inbox' && isCoach && (
        <CoachInboxView onBack={handleBack} />
      )}
      {view === 'analyzer' && (
        <Suspense
          fallback={(
            <div className="h-full flex flex-col items-center justify-center gap-1">
              <h1 className="text-[15px] font-semibold text-ink">Analyze a clip</h1>
              <p className="text-ink-soft text-xs">Loading Movement Analyzer…</p>
            </div>
          )}
        >
          <MovementAnalyzerView onBack={handleBack} />
        </Suspense>
      )}

      <AnimatePresence>
        {showUpgrade && (
          <CoachingModal user={user} onClose={() => setShowUpgrade(false)} />
        )}
      </AnimatePresence>
    </>
  )
}

function initialView({ isCoach, isCoachingSub }) {
  if (isCoach) return 'inbox'
  if (isCoachingSub) return 'coach'
  return 'main'
}

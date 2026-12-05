import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import ChatPicker from './ChatPicker'
import AIChatView from './AIChatView'
import CoachChatView from './CoachChatView'
import CoachInboxView from './CoachInboxView'
import CoachingModal from './CoachingModal'

// Heavy: includes a MediaPipe Worker + the pose model. Lazy-loaded so the
// Coach tab's first paint stays fast for users who never open it.
const MovementAnalyzerView = lazy(() => import('./MovementAnalyzerView'))

/**
 * Coach tab router.
 *
 * Decides which sub-view to render based on user state + persisted preference:
 *   - Budnik (coach role)         → Inbox by default
 *   - Coaching subscriber         → Coach chat by default
 *   - Everyone else               → Picker, so the tab always opens on the
 *                                   three choices rather than a remembered view
 *
 * Each sub-view receives an `onBack` callback that returns the user to the
 * picker, clears the persisted choice, and lets them re-pick.
 */
export default function CoachTab({ k, user, onLoginClick }) {
  const isCoach = user?.is_coach === true
  const tier = user?.tier ?? 'free'
  const isCoachingSub = tier === 'coaching'
  const [showUpgrade, setShowUpgrade] = useState(false)

  // Compute initial view once. Re-runs on user change via the effect below.
  const [view, setView] = useState(() => initialView({ isCoach, isCoachingSub }))

  // If the user logs in / out / changes tier mid-session, recompute the
  // default view. Don't override if they've already explicitly picked one
  // this session — the persisted key takes precedence.
  useEffect(() => {
    setView(initialView({ isCoach, isCoachingSub }))
  }, [isCoach, isCoachingSub])

  const persistView = useCallback((next) => setView(next), [])

  const handleBack = useCallback(() => persistView('picker'), [persistView])

  const handleSelectCoach = useCallback(() => {
    if (!user) {
      onLoginClick && onLoginClick()
      return
    }
    if (isCoachingSub || isCoach) {
      persistView('coach')
      return
    }
    // Everyone else → coaching pitch (applying opens an email)
    setShowUpgrade(true)
  }, [user, isCoach, isCoachingSub, onLoginClick, persistView])

  const handleSelectAI = useCallback(() => persistView('ai'), [persistView])

  const handleSelectAnalyzer = useCallback(() => {
    if (!user) {
      onLoginClick && onLoginClick()
      return
    }
    persistView('analyzer')
  }, [user, onLoginClick, persistView])

  return (
    <>
      {view === 'picker' && (
        <ChatPicker
          user={user}
          onSelectCoach={handleSelectCoach}
          onSelectAI={handleSelectAI}
          onSelectAnalyzer={handleSelectAnalyzer}
        />
      )}
      {view === 'coach' && (
        <CoachChatView user={user} onLoginClick={onLoginClick} onBack={handleBack} />
      )}
      {view === 'inbox' && isCoach && (
        <CoachInboxView onBack={handleBack} />
      )}
      {view === 'ai' && (
        <AIChatView k={k} user={user} onBack={handleBack} onLoginClick={onLoginClick} />
      )}
      {view === 'analyzer' && (
        <Suspense fallback={<div className="h-full flex items-center justify-center text-ink-soft text-xs">Loading Movement Analyzer…</div>}>
          <MovementAnalyzerView onBack={handleBack} />
        </Suspense>
      )}

      <AnimatePresence>
        {showUpgrade && (
          <CoachingModal onClose={() => setShowUpgrade(false)} />
        )}
      </AnimatePresence>
    </>
  )
}

function initialView({ isCoach, isCoachingSub }) {
  if (isCoach) return 'inbox'
  if (isCoachingSub) return 'coach'
  return 'picker'
}

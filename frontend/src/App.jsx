import { useEffect, useState, useCallback, useMemo, useRef, lazy, Suspense } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom'
import { X, LogIn, Loader2 } from 'lucide-react'
import * as Sentry from '@sentry/react'
import { getMe, acceptDisclaimer } from './api'
import useBackendHealth from './hooks/useBackendHealth'
import ServerWakeBanner from './components/ServerWakeBanner'
import { clearAll as clearDataCache } from './lib/dataCache'
import Landing from './components/Landing'
import AuthModal from './components/AuthModal'
import RequireUser from './components/shell/RequireUser'
import DisclaimerModal from './components/DisclaimerModal'
import LegalModal from './components/LegalModal'
import EmailVerificationBanner from './components/EmailVerificationBanner'
import TrialStatusBanner from './components/TrialStatusBanner'
import AccountMenu from './components/AccountMenu'
import AppShell from './components/shell/AppShell'
import LogDrawer from './components/log/LogDrawer'
import { PRIVACY_POLICY, TERMS_OF_SERVICE } from './data/legal'
import UpgradeModal from './components/UpgradeModal'
import TextureDefs from './components/ui/TextureDefs'

// Load each workflow on demand so landing and triage visitors do not pay for
// unrelated training, coaching, and progress code up front.
const HubTab               = lazy(() => import('./components/HubTab'))
const RecoverTab           = lazy(() => import('./components/RecoverTab'))
const TrainTab             = lazy(() => import('./components/TrainTab'))
const ProgressTab          = lazy(() => import('./components/ProgressTab'))
const CoachTab             = lazy(() => import('./components/CoachTab'))
const TriageTab            = lazy(() => import('./components/TriageTab'))
const RehabRegionRedirect  = lazy(() => import('./components/RehabRegionRedirect'))
const HistoryTab           = lazy(() => import('./components/HistoryTab'))
const AboutTab             = lazy(() => import('./components/AboutTab'))
const VerifyEmailPage      = lazy(() => import('./components/VerifyEmailPage'))
const BillingReturnPage    = lazy(() => import('./components/BillingReturnPage'))
const ForgotPasswordPage   = lazy(() => import('./components/auth/ForgotPasswordPage'))
const ResetPasswordPage    = lazy(() => import('./components/auth/ResetPasswordPage'))
const SettingsPage         = lazy(() => import('./components/settings/SettingsPage'))
// Tiny full-screen loader used as the Suspense fallback while a route chunk
// is fetched. Sized to match the visual weight of a real tab so the layout
// doesn't pop.
function RouteLoading() {
  return (
    <div className="flex items-center justify-center h-[60vh]">
      <Loader2 size={20} className="text-accent animate-spin" />
    </div>
  )
}

// Header title per route, keyed by the first path segment. Unknown
// segments fall back to Home.
const TAB_META = {
  home:     { title: 'Home' },
  train:    { title: 'Train' },
  progress: { title: 'Progress' },
  coach:    { title: 'Coach' },
  recover:  { title: 'Recover' },
  triage:   { title: 'Injury check' },
  history:  { title: 'History' },
  settings: { title: 'Settings' },
  about:    { title: 'About' },
}
const DEFAULT_TAB_META = TAB_META.home

const SESSION_TIMEOUT_MS = 30 * 60 * 1000 // 30 minutes

export default function App() {
  const navigate = useNavigate()
  const location = useLocation()

  const k = 4
  const { dbReady, demoEnabled, waking: serverWaking } = useBackendHealth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [user, setUser] = useState(null)
  const [showAuth, setShowAuth] = useState(false)
  // Where to send the user after they log in from a signed-in-only page.
  const returnToRef = useRef(null)
  // Set on logout so leaving a signed-in-only page doesn't pop the login dialog.
  const justLoggedOutRef = useRef(false)

  // Disclaimer state
  const [disclaimerState, setDisclaimerState] = useState('checking') // 'checking' | 'required' | 'accepted'
  const [showTerms, setShowTerms] = useState(false) // read-only re-open
  const [legalDoc, setLegalDoc] = useState(null)    // PRIVACY_POLICY | TERMS_OF_SERVICE | null
  const [bannerDismissed, setBannerDismissed] = useState(false)
  const [showUpgrade, setShowUpgrade] = useState(false)
  const [upgradeTrigger, setUpgradeTrigger] = useState('coaching')
  const [logOpen, setLogOpen] = useState(false)
  const [toast, setToast] = useState(null) // { kind: 'error'|'info', message: string, link?: string }
  // Derive "is on landing?" and "is on a special standalone page?" from URL
  // — landing has its own full-bleed layout; verify-email + billing/* are
  // standalone pages that bypass the sidebar/header chrome.
  const isLandingRoute  = location.pathname === '/'
  const isStandalonePage = location.pathname === '/verify-email'
                        || location.pathname === '/billing/success'
                        || location.pathname === '/billing/cancel'
                        || location.pathname === '/forgot-password'
                        || location.pathname === '/reset-password'

  // Active tab id = first path segment. Drives AppShell's activeTabId prop and
  // the per-route header copy lookup.
  const activeTabId = useMemo(
    () => location.pathname.split('/')[1] || 'home',
    [location.pathname],
  )
  const tabMeta = TAB_META[activeTabId] || DEFAULT_TAB_META

  // Session timeout
  const timeoutRef = useRef(null)

  const clearSession = useCallback(() => {
    sessionStorage.removeItem('ct_token')
    localStorage.removeItem('ct_token')
    setUser(null)
    // Drop the in-memory API cache so the next user doesn't see the
    // previous user's data on first paint.
    clearDataCache()
  }, [])

  const resetTimeout = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(clearSession, SESSION_TIMEOUT_MS)
  }, [clearSession])

  // Track activity to reset the inactivity timeout
  useEffect(() => {
    const events = ['mousemove', 'keydown', 'click', 'touchstart']
    events.forEach((e) => window.addEventListener(e, resetTimeout, { passive: true }))
    resetTimeout()
    return () => {
      events.forEach((e) => window.removeEventListener(e, resetTimeout))
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [resetTimeout])

  // Server-side token expiry: api.js dispatches this when any request returns 401.
  useEffect(() => {
    const handler = () => {
      setUser(null)
      setToast({ kind: 'info', message: 'Your session expired. Please sign in again.' })
      setShowAuth(true)
    }
    window.addEventListener('ct:auth-expired', handler)
    return () => window.removeEventListener('ct:auth-expired', handler)
  }, [])

  // Generic toast channel — any deep child can dispatch
  // `new CustomEvent('ct:toast', { detail: { kind, message } })` to surface
  // a toast without prop-drilling a callback through. Used for optimistic-
  // UI failure paths where the originating component may already be unmounted.
  useEffect(() => {
    const handler = (ev) => {
      const { kind = 'info', message } = ev.detail || {}
      if (message) setToast({ kind, message })
    }
    window.addEventListener('ct:toast', handler)
    return () => window.removeEventListener('ct:toast', handler)
  }, [])

  // Toast on a new hardest send, dispatched by useSessionLog after a save.
  useEffect(() => {
    const handler = (ev) => {
      const { boulder, route } = ev.detail || {}
      const parts = []
      if (boulder) parts.push(`${boulder} boulder`)
      if (route)   parts.push(`${route} route`)
      if (parts.length === 0) return
      setToast({
        kind: 'info',
        message: `New hardest send: ${parts.join(' and ')}.`,
        link: '/progress',
      })
    }
    window.addEventListener('ct:new-pr', handler)
    return () => window.removeEventListener('ct:new-pr', handler)
  }, [])

  // Auto-dismiss toast after 5s
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    // Restore session — sessionStorage first (current tab), fall back to legacy localStorage
    const token = sessionStorage.getItem('ct_token') ?? localStorage.getItem('ct_token')
    if (token) {
      getMe()
        .then((u) => {
          setUser(u)
          // Migrate localStorage token to sessionStorage
          if (localStorage.getItem('ct_token')) {
            sessionStorage.setItem('ct_token', localStorage.getItem('ct_token'))
            localStorage.removeItem('ct_token')
          }
          // If DB says disclaimer not accepted, force modal even if localStorage flag set
          if (!u.disclaimer_accepted) {
            setDisclaimerState('required')
          } else {
            setDisclaimerState('accepted')
          }
        })
        .catch(() => {
          sessionStorage.removeItem('ct_token')
          localStorage.removeItem('ct_token')
          checkDisclaimerLocally()
        })
    } else {
      checkDisclaimerLocally()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function checkDisclaimerLocally() {
    const accepted = localStorage.getItem('ct_disclaimer_accepted')
    setDisclaimerState(accepted ? 'accepted' : 'required')
  }

  const handleDisclaimerAccept = useCallback(() => {
    localStorage.setItem('ct_disclaimer_accepted', JSON.stringify({ accepted: true, ts: Date.now() }))
    setDisclaimerState('accepted')
    if (user) {
      acceptDisclaimer().catch(() => {}) // best-effort; don't block UI
    }
  }, [user])

  const handleDisclaimerExit = useCallback(() => {
    // Close the tab / navigate away — best we can do in a browser
    window.close()
    // Fallback: clear everything and show a blank state
    window.location.href = 'about:blank'
  }, [])

  const handleAuth = useCallback((_token, userData) => {
    setUser(userData)
    setShowAuth(false)
    justLoggedOutRef.current = false
    if (returnToRef.current) {
      navigate(returnToRef.current, { replace: true })
      returnToRef.current = null
    }
    // After login, check if user has accepted disclaimer in DB
    if (!userData.disclaimer_accepted) {
      setDisclaimerState('required')
    }
  }, [navigate])

  const handleLogout = useCallback(() => {
    sessionStorage.removeItem('ct_token')
    localStorage.removeItem('ct_token')
    justLoggedOutRef.current = true
    setUser(null)
    clearDataCache()
  }, [])

  const requireLogin = useCallback((path) => {
    // Skip once: the logout itself is what sent the user away.
    if (justLoggedOutRef.current) { justLoggedOutRef.current = false; return }
    returnToRef.current = path
    setShowAuth(true)
  }, [])

  // Standalone routes (verify-email, billing/*) bypass sidebar/disclaimer chrome
  // entirely — user got here from an external link and shouldn't see the rest.
  if (location.pathname === '/verify-email') {
    return (
      <Suspense fallback={<RouteLoading />}>
        <VerifyEmailPage onDone={() => navigate('/')} />
      </Suspense>
    )
  }
  if (location.pathname === '/billing/success') {
    return (
      <Suspense fallback={<RouteLoading />}>
        <BillingReturnPage outcome="success" onDone={() => navigate('/')} />
      </Suspense>
    )
  }
  if (location.pathname === '/billing/cancel') {
    return (
      <Suspense fallback={<RouteLoading />}>
        <BillingReturnPage outcome="cancel" onDone={() => navigate('/')} />
      </Suspense>
    )
  }
  if (location.pathname === '/forgot-password') {
    return (
      <Suspense fallback={<RouteLoading />}>
        <ForgotPasswordPage />
      </Suspense>
    )
  }
  if (location.pathname === '/reset-password') {
    return (
      <Suspense fallback={<RouteLoading />}>
        <ResetPasswordPage />
      </Suspense>
    )
  }

  // Show disclaimer before anything else.
  // While checking, render the route-loading spinner so users on slow
  // connections see feedback rather than a blank white screen.
  if (disclaimerState === 'checking') return <RouteLoading />

  if (disclaimerState === 'required') {
    return <DisclaimerModal onAccept={handleDisclaimerAccept} onExit={handleDisclaimerExit} />
  }

  // Landing has its own full-bleed layout — no sidebar.
  if (isLandingRoute) {
    // Signed-in users land on Home, not the marketing page.
    if (user) {
      return <Navigate to="/home" replace />
    }
    return (
      <>
        <Landing onEnter={(tab) => navigate(tab ? `/${tab}` : '/home')} />
        {showTerms && (
          <DisclaimerModal readOnly onExit={() => setShowTerms(false)} />
        )}
      </>
    )
  }

  return (
    <div>
      {/* Off-screen SVG defs (hatch patterns, foil gradient, ink-blot symbol)
          mounted once so any descendant can reference via fill="url(#ct-foil)"
          etc. */}
      <TextureDefs />

      {/* Disclaimer (read-only terms view) */}
      {showTerms && (
        <DisclaimerModal readOnly onExit={() => setShowTerms(false)} />
      )}

      {/* Privacy Policy / Terms of Service */}
      {legalDoc && (
        <LegalModal document={legalDoc} onClose={() => setLegalDoc(null)} />
      )}

      {/* Plans / upgrade modal */}
      <AnimatePresence>
        {showUpgrade && (
          <UpgradeModal onClose={() => setShowUpgrade(false)} trigger={upgradeTrigger} user={user} onSignInClick={() => { setShowUpgrade(false); setShowAuth(true) }} />
        )}
      </AnimatePresence>

      {/* Toast (errors, session-expired notices, new hardest send) */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.12 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[200] max-w-sm w-[calc(100%-2rem)]"
          >
            <div
              role="alert"
              className={`rounded-md border px-4 py-3 text-sm shadow-lg flex items-start gap-3 ${
                toast.kind === 'error'
                  ? 'bg-accent3/10 border-accent3/30 text-accent3'
                  : 'bg-ink border-ink text-paper'
              } ${toast.link ? 'cursor-pointer' : ''}`}
              onClick={() => {
                if (toast.link) {
                  navigate(toast.link)
                  setToast(null)
                }
              }}
            >
              <span className="flex-1 leading-snug">
                {toast.message}
                {toast.link && <span className="ml-2 font-semibold underline underline-offset-2">View</span>}
              </span>
              <button
                onClick={(e) => { e.stopPropagation(); setToast(null) }}
                className="opacity-70 hover:opacity-100 shrink-0"
                aria-label="Dismiss"
              >
                <X size={14} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {user && (
        <LogDrawer
          open={logOpen}
          onOpenChange={setLogOpen}
          user={user}
          onLogged={() => setLogOpen(false)}
        />
      )}

      {/* Auth modal */}
      <AnimatePresence>
        {showAuth && (
          <AuthModal
            onClose={() => { setShowAuth(false); returnToRef.current = null }}
            onAuth={handleAuth}
            demoEnabled={demoEnabled}
          />
        )}
      </AnimatePresence>

      {/* Almanac shell — sidebar + header + bottom nav. The routed page
          content (Routes, wrapped in the global fade-rise
          motion div) is passed as children. The banners ride at the top of
          the content area, above the page, exactly as before. */}
      <AppShell
        user={user}
        activeTabId={activeTabId}
        pageTitle={tabMeta.title}
        onLogClick={() => (user ? setLogOpen(true) : setShowAuth(true))}
        accountSlot={
          user ? (
            <AccountMenu
              user={user}
              onUserChange={setUser}
              onLogout={handleLogout}
              onUpgradeClick={() => { setUpgradeTrigger('feature'); setShowUpgrade(true) }}
              onToast={setToast}
            />
          ) : (
            <button
              onClick={() => setShowAuth(true)}
              className="flex items-center gap-1.5 text-xs btn-secondary"
            >
              <LogIn size={13} />
              Log in
            </button>
          )
        }
        sidebarOpen={sidebarOpen}
        onSidebarToggle={setSidebarOpen}
        onCoachingClick={() => { setUpgradeTrigger('coaching'); setShowUpgrade(true) }}
        onFooterClick={(key) => {
          if (key === 'about') navigate('/about')
          else if (key === 'privacy') setLegalDoc(PRIVACY_POLICY)
          else if (key === 'terms') setLegalDoc(TERMS_OF_SERVICE)
          else if (key === 'disclaimer') setShowTerms(true)
          else if (key === 'bug') {
            const feedback = Sentry.getFeedback?.()
            if (feedback) feedback.createForm().then((form) => form.appendToDom() && form.open())
            else window.location.href = 'mailto:mathewbudnik@gmail.com?subject=CoreTriage%20bug%20report'
          }
        }}
      >
        {serverWaking && <ServerWakeBanner />}
        {/* Email verification banner — shown when user is signed in but unverified */}
        {user && user.email_verified === false && !bannerDismissed && (
          <EmailVerificationBanner user={user} onDismiss={() => setBannerDismissed(true)} />
        )}
        {/* Trial countdown / post-trial paywall banner — only renders in the
            last 5 days of trial or after expiry, otherwise null. */}
        {user && (
          <TrialStatusBanner
            user={user}
            onUpgradeClick={() => { setUpgradeTrigger('feature'); setShowUpgrade(true) }}
          />
        )}

        {/* Tab content — driven by URL routes. Each tab handles its own
            internal navigation (e.g. /triage/onset). The Suspense wrapper
            covers the lazy-load gap as a route's chunk downloads on first
            navigation to it.

            AnimatePresence (mode="wait") gives every route change a soft
            fade-rise — the global "Apple-flow" transition. Keyed on the
            URL's first segment so it fires on tab switches AND cross-tab
            navigations (e.g. Body's Screen CTA → /triage) but NOT on
            in-tab navigation between sub-routes (e.g. /triage → /triage/card)
            where the route component owns its own internal motion.

            initial={false} suppresses the animation on first paint so app
            load doesn't feel artificially slow. */}
        <div className="flex-1">
          <Suspense fallback={<RouteLoading />}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname.split('/')[1] || 'root'}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
              >
                <Routes location={location}>
                  <Route path="/home/*"        element={<HubTab user={user} onLoginClick={() => setShowAuth(true)} />} />
                  {/* Back-compat: old /hub links redirect to /home. */}
                  <Route path="/hub/*"         element={<Navigate to="/home" replace />} />
                  <Route path="/recover/*"     element={<RecoverTab user={user} onLoginClick={() => setShowAuth(true)} />} />
                  {/* Legacy /body links — bookmarks, old emails, in-app cache —
                      redirect to /recover so the old path keeps working. */}
                  <Route path="/body/*"        element={<Navigate to="/recover" replace />} />
                  {/* Back-compat: old /rehab links redirect to /recover; /rehab/:region keeps the region. */}
                  <Route path="/rehab"         element={<Navigate to="/recover" replace />} />
                  <Route path="/rehab/:region" element={<RehabRegionRedirect />} />
                  <Route path="/triage/*"      element={<TriageTab k={k} user={user} />} />
                  <Route path="/train"         element={<TrainTab user={user} dbReady={dbReady} onLoginClick={() => setShowAuth(true)} />} />
                  <Route path="/progress"        element={<ProgressTab user={user} onUserChange={setUser} onLoginClick={() => setShowAuth(true)} />} />
                  <Route path="/progress/awards" element={<Navigate to="/progress" replace />} />
                  <Route path="/settings" element={
                    <RequireUser user={user} onLoginRequired={requireLogin}>
                      <SettingsPage user={user} onUserChange={setUser} onLogout={handleLogout} onToast={setToast} onUpgradeClick={() => { setUpgradeTrigger('feature'); setShowUpgrade(true) }} />
                    </RequireUser>
                  } />
                  <Route path="/coach"         element={<CoachTab k={k} user={user} onLoginClick={() => setShowAuth(true)} />} />
                  {/* Back-compat: old /chat links redirect to /coach. */}
                  <Route path="/chat"          element={<Navigate to="/coach" replace />} />
                  <Route path="/history/*"     element={<HistoryTab dbReady={dbReady} user={user} onLoginClick={() => setShowAuth(true)} />} />
                  <Route path="/about"         element={<AboutTab />} />
                  {/* Any unknown path lands the user on Home. */}
                  <Route path="*"              element={<Navigate to="/home" replace />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </Suspense>
        </div>
      </AppShell>
    </div>
  )
}

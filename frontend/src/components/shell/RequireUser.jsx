import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

/**
 * Route guard for pages that only make sense signed in. A logged-out visitor
 * is sent to /home and `onLoginRequired(path)` is called so the app can open
 * the login dialog and return them here afterwards.
 */
export default function RequireUser({ user, onLoginRequired, children }) {
  const { pathname } = useLocation()

  useEffect(() => {
    if (!user) onLoginRequired?.(pathname)
  }, [user]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!user) return <Navigate to="/home" replace />
  return children
}

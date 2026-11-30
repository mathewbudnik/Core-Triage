import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import RequireUser from './RequireUser'

function renderAt(user, onLoginRequired) {
  return render(
    <MemoryRouter initialEntries={['/settings']}>
      <Routes>
        <Route path="/home" element={<p>Home page</p>} />
        <Route
          path="/settings"
          element={
            <RequireUser user={user} onLoginRequired={onLoginRequired}>
              <p>Settings page</p>
            </RequireUser>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequireUser', () => {
  it('renders the page for a signed-in user', () => {
    const onLoginRequired = vi.fn()
    renderAt({ id: 1 }, onLoginRequired)
    expect(screen.getByText('Settings page')).toBeInTheDocument()
    expect(onLoginRequired).not.toHaveBeenCalled()
  })

  it('sends a logged-out visitor home and asks for login with the return path', () => {
    const onLoginRequired = vi.fn()
    renderAt(null, onLoginRequired)
    expect(screen.getByText('Home page')).toBeInTheDocument()
    expect(screen.queryByText('Settings page')).not.toBeInTheDocument()
    expect(onLoginRequired).toHaveBeenCalledWith('/settings')
  })
})

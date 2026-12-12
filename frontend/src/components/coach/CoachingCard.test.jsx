import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import CoachingCard from './CoachingCard'

describe('CoachingCard', () => {
  it.each([
    ['coach', 'Open inbox'],
    ['subscriber', 'Open chat'],
    ['other', 'Get in touch'],
  ])('role %s shows %s', (role, label) => {
    render(<CoachingCard role={role} onClick={() => {}} />)
    expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
  })

  it('shows the offer copy and reply badge', () => {
    render(<CoachingCard role="other" onClick={() => {}} />)
    expect(screen.getByText("Send me your project. I'll write back with what I'd try.")).toBeInTheDocument()
    expect(screen.getByText('Replies within two days')).toBeInTheDocument()
  })

  it('calls onClick', () => {
    const onClick = vi.fn()
    render(<CoachingCard role="other" onClick={onClick} />)
    fireEvent.click(screen.getByRole('button', { name: 'Get in touch' }))
    expect(onClick).toHaveBeenCalled()
  })
})

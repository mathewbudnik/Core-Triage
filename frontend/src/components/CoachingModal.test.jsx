import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import CoachingModal from './CoachingModal'
import { sendCoachingInquiry } from '../api'

vi.mock('../api', () => ({ sendCoachingInquiry: vi.fn() }))
vi.mock('framer-motion', () => ({
  motion: { div: ({ children, ...props }) => <div {...props}>{children}</div> },
  useIsPresent: () => true,
}))

const fill = () => {
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Alex Climber' } })
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'alex@example.com' } })
  fireEvent.change(screen.getByLabelText('About you'), { target: { value: 'Projecting V8' } })
  fireEvent.click(screen.getByRole('button', { name: 'Send to Mathew' }))
}

describe('CoachingModal', () => {
  it('shows no price', () => {
    render(<CoachingModal onClose={() => {}} />)
    expect(screen.queryByText(/\$\d/)).toBeNull()
  })

  it('sends the note and confirms', async () => {
    sendCoachingInquiry.mockResolvedValueOnce({ ok: true })
    render(<CoachingModal onClose={() => {}} />)
    fill()
    expect(await screen.findByText(/reply to alex@example.com/)).toBeInTheDocument()
    expect(sendCoachingInquiry).toHaveBeenCalledWith(
      { name: 'Alex Climber', email: 'alex@example.com', message: 'Projecting V8', honeypot: '' },
    )
  })

  it('offers the email address when sending fails', async () => {
    sendCoachingInquiry.mockRejectedValueOnce(new Error("Your note didn't send."))
    render(<CoachingModal onClose={() => {}} />)
    fill()
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('mathewbudnik@gmail.com'))
  })
})

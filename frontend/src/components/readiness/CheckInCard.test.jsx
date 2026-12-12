import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import CheckInCard from './CheckInCard'
import { postCheckin } from '../../api'

vi.mock('../../api', () => ({ postCheckin: vi.fn() }))

const injury = { region: 'Finger', phase: 2 }
beforeEach(() => vi.clearAllMocks())

describe('CheckInCard', () => {
  it('hides the pain slider without an injury', () => {
    render(<CheckInCard today="2026-12-11" injury={null} onSaved={() => {}} />)
    expect(screen.queryByRole('slider')).toBeNull()
  })

  it('shows the pain prompt with an injury', () => {
    render(<CheckInCard today="2026-12-11" injury={injury} onSaved={() => {}} />)
    expect(screen.getByText('Pain in your finger today, 0–10')).toBeInTheDocument()
    expect(screen.getByRole('slider')).toBeInTheDocument()
  })

  it('keeps Save disabled until a feel is picked', () => {
    render(<CheckInCard today="2026-12-11" injury={null} onSaved={() => {}} />)
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    fireEvent.click(screen.getByRole('tab', { name: 'Good' }))
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  })

  it('keeps Save disabled until the slider is touched when injured', () => {
    render(<CheckInCard today="2026-12-11" injury={injury} onSaved={() => {}} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Good' }))
    expect(screen.getByText('Tap to set')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' })
    expect(screen.queryByText('Tap to set')).toBeNull()
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  })

  it('posts the check-in and hands the response to onSaved', async () => {
    const resp = { checked_in: true, score: 72 }
    postCheckin.mockResolvedValue(resp)
    const onSaved = vi.fn()
    render(<CheckInCard today="2026-12-11" injury={injury} onSaved={onSaved} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Fresh' }))
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(resp))
    expect(postCheckin).toHaveBeenCalledWith({ date: '2026-12-11', feel: 5, pain: 1 })
  })

  it('posts null pain with no injury', async () => {
    postCheckin.mockResolvedValue({})
    render(<CheckInCard today="2026-12-11" injury={null} onSaved={() => {}} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Okay' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(postCheckin).toHaveBeenCalledWith({ date: '2026-12-11', feel: 3, pain: null }))
  })

  it('exposes an unset slider value until touched', () => {
    render(<CheckInCard today="2026-12-11" injury={injury} onSaved={() => {}} />)
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'Not set')
    expect(screen.queryByText('0/10')).toBeNull()
  })

  it('registers pain 0 from a tap at the left end of the track', async () => {
    postCheckin.mockResolvedValue({})
    render(<CheckInCard today="2026-12-11" injury={injury} onSaved={() => {}} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Good' }))
    const slider = screen.getByRole('slider')
    slider.setPointerCapture = vi.fn()
    slider.releasePointerCapture = vi.fn()
    slider.getBoundingClientRect = () => ({ left: 0, width: 200, right: 200, top: 0, bottom: 44, height: 44 })
    fireEvent.pointerDown(slider, { clientX: 0, pointerId: 1 })
    fireEvent.pointerUp(slider, { clientX: 0, pointerId: 1 })
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(postCheckin).toHaveBeenCalledWith({ date: '2026-12-11', feel: 4, pain: 0 }))
  })

  it('lets the user register pain 0 by committing without a change', async () => {
    postCheckin.mockResolvedValue({})
    render(<CheckInCard today="2026-12-11" injury={injury} onSaved={() => {}} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Good' }))
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowLeft' })
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(postCheckin).toHaveBeenCalledWith({ date: '2026-12-11', feel: 4, pain: 0 }))
  })
})

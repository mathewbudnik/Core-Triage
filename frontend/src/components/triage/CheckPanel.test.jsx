import { render, screen, fireEvent, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import CheckPanel from './CheckPanel'
import { ZONE_TEXT, HEAD_TEXT } from '../../data/triageZones'

const BICEPS = { id: 'biceps', label: 'Biceps', zone: 'Elbow' }
const HEAD = { id: 'head', label: 'Head', zone: null }

function setup(props = {}) {
  const fns = { onChange: vi.fn(), onStep: vi.fn(), onSubmit: vi.fn(), onClose: vi.fn() }
  const utils = render(
    <CheckPanel
      picked={BICEPS}
      form={{ region: 'Elbow', onset: '', mechanism: '', severity: 4, signal_chips: [] }}
      step="area"
      loading={false}
      error=""
      inSheet={false}
      {...fns}
      {...props}
    />
  )
  return { ...fns, ...utils }
}

const segments = (c) => c.querySelectorAll('[data-filled]')

describe('CheckPanel', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('with no pick shows the prompt and no Next', () => {
    setup({ picked: null, form: { region: '' } })
    expect(screen.getByText('Tap where it hurts', { selector: 'h2' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull()
    expect(screen.getByText('STEP 1 OF 5')).toBeTruthy()
  })

  it('with a Biceps pick shows zone label, title, sentence and a working Next', () => {
    const { onStep } = setup()
    expect(screen.getByText('ELBOW')).toBeTruthy()
    expect(screen.getByText('Biceps', { selector: 'h2' })).toBeTruthy()
    expect(screen.getByText(ZONE_TEXT.Elbow)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(onStep).toHaveBeenCalledWith('onset')
  })

  it('with a Head pick shows the head text, no Next, and keeps 5 segments', () => {
    const { container } = setup({ picked: HEAD })
    expect(screen.getByText(HEAD_TEXT)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull()
    expect(segments(container).length).toBe(5)
  })

  it('fills segments up to and including the current step', () => {
    const { container } = setup({ step: 'mechanism' })
    const filled = [...segments(container)].map((s) => s.getAttribute('data-filled'))
    expect(filled).toEqual(['true', 'true', 'true', 'false', 'false'])
  })

  it('a new onset pick calls onChange then onStep after 180ms', () => {
    const { onChange, onStep } = setup({ step: 'onset' })
    fireEvent.click(screen.getByRole('button', { name: 'Sudden' }))
    expect(onChange).toHaveBeenCalledWith('onset', 'Sudden')
    expect(onStep).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(180) })
    expect(onStep).toHaveBeenCalledWith('mechanism')
  })

  it('moves focus to the new step title after Next, not on first mount', async () => {
    vi.useRealTimers()
    const form = { region: 'Elbow', onset: '', mechanism: '', severity: 4, signal_chips: [] }
    const base = { picked: BICEPS, form, loading: false, error: '', inSheet: false,
      onChange: vi.fn(), onStep: vi.fn(), onSubmit: vi.fn(), onClose: vi.fn() }
    const { rerender } = render(<CheckPanel {...base} step="area" />)
    expect(document.activeElement).toBe(document.body)
    rerender(<CheckPanel {...base} step="onset" />)
    const title = await screen.findByRole('heading', { name: 'When did it start?' })
    await vi.waitFor(() => expect(document.activeElement).toBe(title))
    expect(title).toHaveAttribute('tabindex', '-1')
    vi.useFakeTimers()
  })

  it('with onset set shows Next, and re-clicking the selected chip does not advance', () => {
    const { onStep } = setup({
      step: 'onset',
      form: { region: 'Elbow', onset: 'Sudden', mechanism: '', severity: 4, signal_chips: [] },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Sudden' }))
    act(() => { vi.advanceTimersByTime(500) })
    expect(onStep).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(onStep).toHaveBeenCalledWith('mechanism')
  })

  it('Finger has 6 segments and Skip on Finger details goes to pain', () => {
    const { container, onStep } = setup({
      picked: { id: 'fingers', label: 'Fingers', zone: 'Finger' },
      step: 'fingerDetails',
      form: { region: 'Finger', onset: 'Sudden', mechanism: 'x', severity: 4, signal_chips: [] },
    })
    expect(segments(container).length).toBe(6)
    fireEvent.click(screen.getByRole('button', { name: /skip/i }))
    expect(onStep).toHaveBeenCalledWith('pain')
  })

  it('pain Next goes to anythingElse', () => {
    const { onStep } = setup({ step: 'pain' })
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(onStep).toHaveBeenCalledWith('anythingElse')
  })

  it('Back on mechanism goes to onset', () => {
    const { onStep } = setup({ step: 'mechanism' })
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(onStep).toHaveBeenCalledWith('onset')
  })

  it('Area has no Back', () => {
    setup()
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull()
  })

  it('anythingElse shows Get my guidance, which submits, and the error', () => {
    const { onSubmit } = setup({
      step: 'anythingElse',
      error: 'Something broke',
      form: { region: 'Elbow', onset: 'Sudden', mechanism: 'Hard crimp', severity: 4, signal_chips: [] },
    })
    expect(screen.getByText('Something broke')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Get my guidance' }))
    expect(onSubmit).toHaveBeenCalled()
  })

  it('while loading shows the skeleton instead of the body', () => {
    setup({ step: 'anythingElse', loading: true })
    expect(screen.getByRole('status')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Get my guidance' })).toBeNull()
  })

  it('inSheet adds Pick a different area on Area, which calls onClose', () => {
    const { onClose } = setup({ inSheet: true })
    fireEvent.click(screen.getByRole('button', { name: 'Pick a different area' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('with no pick the body text does not repeat the title', () => {
    setup({ picked: null, form: { region: '' } })
    expect(screen.getByText('Use Back for your back, glutes and hamstrings.')).toBeTruthy()
    expect(screen.queryByText(/Tap where it hurts\. Use Back/)).toBeNull()
  })

  it('inSheet drops the card chrome and puts Close in the top row', () => {
    const { container, onClose } = setup({ inSheet: true, step: 'onset' })
    expect(container.firstChild.className).not.toMatch(/\bcard\b/)
    const close = screen.getByRole('button', { name: 'Close' })
    expect(close.parentElement).toBe(screen.getByRole('button', { name: 'Back' }).parentElement)
    fireEvent.click(close)
    expect(onClose).toHaveBeenCalled()
  })

  it('outside a sheet keeps the card and has no Close', () => {
    const { container } = setup()
    expect(container.firstChild.className).toMatch(/\bcard\b/)
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
  })

  it('a Head pick shows Area mid-check without moving the step', () => {
    const { onStep } = setup({ picked: HEAD, step: 'mechanism' })
    expect(screen.getByRole('heading', { name: 'Head' })).toBeTruthy()
    expect(screen.getByText('STEP 1 OF 5')).toBeTruthy()
    expect(onStep).not.toHaveBeenCalled()
  })

  it('does not show Pick a different area outside a sheet', () => {
    setup()
    expect(screen.queryByRole('button', { name: 'Pick a different area' })).toBeNull()
  })

  it('cancels a pending auto-advance when the step changes', () => {
    const { onStep, rerender, onChange } = setup({ step: 'onset' })
    fireEvent.click(screen.getByRole('button', { name: 'Sudden' }))
    rerender(
      <CheckPanel
        picked={BICEPS}
        form={{ region: 'Elbow', onset: 'Sudden', mechanism: '', severity: 4, signal_chips: [] }}
        step="area" loading={false} error="" inSheet={false}
        onChange={onChange} onStep={onStep} onSubmit={() => {}} onClose={() => {}}
      />
    )
    act(() => { vi.advanceTimersByTime(500) })
    expect(onStep).not.toHaveBeenCalled()
  })

  it('hides Back while loading', () => {
    setup({ step: 'anythingElse', loading: true })
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull()
  })

  it('disables Get my guidance when mechanism is missing', () => {
    setup({ step: 'anythingElse', form: { region: 'Elbow', onset: 'Sudden', mechanism: '', severity: 4, signal_chips: [] } })
    expect(screen.getByRole('button', { name: 'Get my guidance' }).disabled).toBe(true)
  })
})

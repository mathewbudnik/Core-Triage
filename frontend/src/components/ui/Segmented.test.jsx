import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import Segmented from './Segmented'

const options = [{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]

describe('Segmented', () => {
  it('marks the selected tab', () => {
    render(<Segmented id="range" value="week" options={options} onChange={() => {}} />)
    expect(screen.getAllByRole('tab')).toHaveLength(2)
    expect(screen.getByRole('tab', { name: 'Week' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Month' })).toHaveAttribute('aria-selected', 'false')
  })
  it('reports the clicked value', () => {
    const onChange = vi.fn()
    render(<Segmented id="range" value="week" options={options} onChange={onChange} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Month' }))
    expect(onChange).toHaveBeenCalledWith('month')
  })
  it('compact mode renders every option in a grid', () => {
    const five = ['a', 'b', 'c', 'd', 'e'].map((v) => ({ value: v, label: v }))
    render(<Segmented id="c" value={null} options={five} onChange={() => {}} compact />)
    expect(screen.getAllByRole('tab')).toHaveLength(5)
    expect(screen.getByRole('tablist').className).toContain('auto-cols-fr')
  })
  it('compact keeps the roomy padding and no-wrap; dense tightens it', () => {
    const { rerender } = render(<Segmented id="c" value="week" options={options} onChange={() => {}} compact />)
    let cls = screen.getByRole('tab', { name: 'Week' }).className
    expect(cls).toContain('px-1')
    expect(cls).toContain('text-[13px]')
    expect(cls).toContain('whitespace-nowrap')
    rerender(<Segmented id="c" value="week" options={options} onChange={() => {}} compact dense />)
    cls = screen.getByRole('tab', { name: 'Week' }).className
    expect(cls).toContain('px-0.5')
    expect(cls).toContain('text-[12px]')
    expect(cls).toContain('whitespace-nowrap')
  })
})

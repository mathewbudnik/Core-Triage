import { render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { MotionGlobalConfig } from 'framer-motion'
import CountUp from './CountUp'

let prev
beforeAll(() => { prev = MotionGlobalConfig.skipAnimations; MotionGlobalConfig.skipAnimations = true })
afterAll(() => { MotionGlobalConfig.skipAnimations = prev })

describe('CountUp', () => {
  it('lands on its value', async () => {
    render(<CountUp to={82} />)
    await waitFor(() => expect(screen.getByText('82')).toBeInTheDocument())
  })
})

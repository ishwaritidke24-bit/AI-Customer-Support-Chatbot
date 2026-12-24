import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'

describe('usePrefersReducedMotion', () => {
  it('reacts to runtime media query changes', () => {
    let matches = false
    let listener: (() => void) | null = null

    const matchMediaMock = vi.fn().mockImplementation(() => ({
      get matches() {
        return matches
      },
      addEventListener: (_event: string, cb: () => void) => {
        listener = cb
      },
      removeEventListener: () => {
        listener = null
      },
    }))

    vi.stubGlobal('matchMedia', matchMediaMock)

    const { result } = renderHook(() => usePrefersReducedMotion())
    expect(result.current).toBe(false)

    act(() => {
      matches = true
      listener?.()
    })

    expect(result.current).toBe(true)
    vi.unstubAllGlobals()
  })
})

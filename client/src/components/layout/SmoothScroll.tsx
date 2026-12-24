import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react'
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from '../../lib/gsap'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

interface SmoothScrollContextValue {
  scrollTo: (target: string | number | HTMLElement, offset?: number) => void
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollTo: () => {},
})

export function useSmoothScroll() {
  return useContext(SmoothScrollContext)
}

export function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    if (reducedMotion) {
      lenisRef.current = null
      return
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    })

    lenisRef.current = lenis

    const onScroll = () => {
      ScrollTrigger.update()
    }
    lenis.on('scroll', onScroll)

    const update = (time: number) => {
      lenis.raf(time * 1000)
    }

    gsap.ticker.add(update)
    gsap.ticker.lagSmoothing(0)

    return () => {
      lenis.off('scroll', onScroll)
      gsap.ticker.remove(update)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [reducedMotion])

  const scrollTo = useCallback(
    (target: string | number | HTMLElement, offset = 0) => {
      if (lenisRef.current && !reducedMotion) {
        lenisRef.current.scrollTo(target, { offset })
        return
      }

      if (typeof target === 'string') {
        const el = document.querySelector<HTMLElement>(target)
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY + offset
          window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' })
        }
      } else if (typeof target === 'number') {
        window.scrollTo({ top: target + offset, behavior: reducedMotion ? 'auto' : 'smooth' })
      } else {
        const top = target.getBoundingClientRect().top + window.scrollY + offset
        window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' })
      }
    },
    [reducedMotion]
  )

  const value = useMemo(() => ({ scrollTo }), [scrollTo])

  return (
    <SmoothScrollContext.Provider value={value}>
      {children}
    </SmoothScrollContext.Provider>
  )
}

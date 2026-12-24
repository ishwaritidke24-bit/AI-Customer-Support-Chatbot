import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { gsap, ScrollTrigger } from '../../lib/gsap'
import { useSmoothScroll } from '../layout/SmoothScroll'
import { SectionIndex } from '../ui/SectionIndex'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

const HeroCore = lazy(() => import('../canvas/HeroCore'))

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const canvasWrapRef = useRef<HTMLDivElement>(null)
  const scrollProgressRef = useRef(0)
  const [isVisible, setIsVisible] = useState(true)
  const reducedMotion = usePrefersReducedMotion()
  const { scrollTo } = useSmoothScroll()

  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting && !document.hidden)
      },
      { threshold: 0.05 }
    )
    observer.observe(el)

    const onVisibilityChange = () => {
      setIsVisible(!document.hidden)
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  useEffect(() => {
    if (reducedMotion) return

    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 36,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform',
      })

      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress
        },
      })

      gsap.to(contentRef.current, {
        y: -80,
        opacity: 0.15,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      })

      gsap.to(canvasWrapRef.current, {
        y: 60,
        scale: 1.15,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [reducedMotion])

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative min-h-screen w-full overflow-hidden bg-[#09090B] bg-grid-dark pt-24 pb-16 flex flex-col justify-between"
    >
      {/* Lazy-loaded 3D Kinetic Core */}
      <div
        ref={canvasWrapRef}
        className="absolute inset-0 md:left-[32%] opacity-85 pointer-events-none md:pointer-events-auto"
      >
        <Suspense fallback={null}>
          <HeroCore
            scrollProgressRef={scrollProgressRef}
            isVisible={isVisible}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      </div>

      {/* Subtle radial vignette so typography stays razor-sharp */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/85 to-[#09090B]/40 md:bg-gradient-to-r md:from-[#09090B] md:via-[#09090B]/80 md:to-transparent"
        aria-hidden="true"
      />

      <div
        ref={contentRef}
        className="relative z-10 mx-auto w-full max-w-[1440px] px-6 md:px-12 my-auto pt-8"
      >
        <div className="hero-reveal mb-8">
          <SectionIndex index="01" label="Autonomous Support Architecture" theme="dark" />
        </div>

        <h1 className="hero-reveal max-w-4xl text-5xl sm:text-7xl lg:text-[5.5rem] font-semibold tracking-[-0.035em] leading-[0.95] text-[#F4F3EF]">
          Support that{' '}
          <span className="font-serif italic font-normal text-[#FF4D1C]">resolves</span>
          <br />
          before the queue forms.
        </h1>

        <p className="hero-reveal mt-8 max-w-xl text-base sm:text-lg text-[#A1A1AA] leading-relaxed">
          Kairo is an architectural AI customer operations engine. It ingests unstructured
          requests, grounds every reply in your live documentation, structures tickets, and
          escalates to humans with zero context lost.
        </p>

        <div className="hero-reveal mt-10 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-4">
          <button
            type="button"
            onClick={() => scrollTo('#demo', -48)}
            className="inline-flex items-center justify-center gap-3 bg-[#FF4D1C] px-7 py-4 font-mono text-xs uppercase tracking-[0.16em] text-[#09090B] font-semibold hover:bg-[#F4F3EF] transition-colors cursor-pointer"
          >
            <span>Open Support Workbench</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => scrollTo('#problem', -48)}
            className="inline-flex items-center justify-center gap-3 border border-[#27272A] bg-[#141418]/80 px-7 py-4 font-mono text-xs uppercase tracking-[0.16em] text-[#F4F3EF] hover:border-[#F4F3EF] transition-colors cursor-pointer"
          >
            <span>Inspect the System</span>
            <ArrowDown className="h-4 w-4 text-[#FF4D1C]" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom telemetry bar */}
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 md:px-12 pt-12">
        <div className="hero-reveal grid grid-cols-2 md:grid-cols-4 gap-6 border-t border-[#27272A] pt-6 font-mono text-xs">
          <div>
            <div className="text-[#71717A] uppercase tracking-[0.15em]">Architecture</div>
            <div className="mt-1 text-[#F4F3EF]">MERN + Grounded RAG</div>
          </div>
          <div>
            <div className="text-[#71717A] uppercase tracking-[0.15em]">Triage Mode</div>
            <div className="mt-1 text-[#F4F3EF]">Intent + Ticket Schema</div>
          </div>
          <div>
            <div className="text-[#71717A] uppercase tracking-[0.15em]">Handoff</div>
            <div className="mt-1 text-[#F4F3EF]">Zero-Loss Escalation</div>
          </div>
          <div className="flex items-end justify-start md:justify-end text-[#A1A1AA]">
            <span className="inline-flex items-center gap-2">
              <span
                className={`h-1.5 w-1.5 rounded-full bg-[#FF4D1C] ${
                  reducedMotion ? '' : 'animate-pulse'
                }`}
                aria-hidden="true"
              />
              SCROLL TO STORYBOARD
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

import { useEffect, useRef } from 'react'
import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { gsap } from '../../lib/gsap'
import { useSmoothScroll } from '../layout/SmoothScroll'
import { SectionIndex } from '../ui/SectionIndex'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

export function FinalCTASection() {
  const sectionRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const reducedMotion = usePrefersReducedMotion()
  const { scrollTo } = useSmoothScroll()

  useEffect(() => {
    if (reducedMotion) return

    const ctx = gsap.context(() => {
      gsap.from(headingRef.current, {
        y: 50,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 75%',
        },
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [reducedMotion])

  return (
    <section
      id="cta"
      ref={sectionRef}
      className="relative bg-[#09090B] text-[#F4F3EF] bg-grid-dark border-t border-[#27272A] py-32 sm:py-44"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        <SectionIndex index="07" label="Next Step" theme="dark" />

        <h2
          ref={headingRef}
          className="mt-10 max-w-5xl text-5xl sm:text-7xl lg:text-[5.5rem] font-semibold tracking-[-0.035em] leading-[0.95]"
        >
          Ready to replace{' '}
          <span className="font-serif italic font-normal text-[#FF4D1C]">
            ticket queues
          </span>{' '}
          with resolution?
        </h2>

        <p className="mt-8 max-w-xl text-base sm:text-lg text-[#A1A1AA] leading-relaxed">
          Explore the interactive prototype above or review the system workflow as we prepare
          the Express, MongoDB, and Gemini API backend integration.
        </p>

        <div className="mt-12 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => scrollTo('#demo', -48)}
            className="inline-flex items-center gap-3 bg-[#FF4D1C] px-8 py-4 font-mono text-xs uppercase tracking-[0.16em] text-[#09090B] font-semibold hover:bg-[#F4F3EF] transition-colors cursor-pointer"
          >
            <span>Open Prototype Workbench</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => scrollTo('#hero', 0)}
            className="inline-flex items-center gap-3 border border-[#27272A] px-8 py-4 font-mono text-xs uppercase tracking-[0.16em] text-[#F4F3EF] hover:border-[#F4F3EF] transition-colors cursor-pointer"
          >
            <span>Back to Top</span>
            <ArrowUp className="h-4 w-4 text-[#FF4D1C]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  )
}

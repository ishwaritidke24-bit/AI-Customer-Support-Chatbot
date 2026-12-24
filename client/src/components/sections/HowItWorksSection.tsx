import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger } from '../../lib/gsap'
import { SectionIndex } from '../ui/SectionIndex'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

const WORKFLOW_STAGES = [
  {
    step: '01',
    name: 'Open the Chat',
    tag: 'STEP 1',
    summary:
      'Sign in and open the support chat. Type your question just like you would message a friend.',
    payload: 'Example: "How do I update my billing details?"',
  },
  {
    step: '02',
    name: 'Find Helpful Info',
    tag: 'STEP 2',
    summary:
      'Our assistant checks available help articles to find verified information that matches your question.',
    payload: 'Checks our Help Articles automatically',
  },
  {
    step: '03',
    name: 'Get a Clear Answer',
    tag: 'STEP 3',
    summary:
      'You receive an easy-to-read reply along with links to the help articles used to answer you.',
    payload: 'Includes the source article so you can double-check',
  },
  {
    step: '04',
    name: 'Raise a Request',
    tag: 'STEP 4',
    summary:
      'Still need help? Create a support request with one click so our team can follow up on your issue.',
    payload: 'Tracks your request number & current status',
  },
]

export function HowItWorksSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const pinRef = useRef<HTMLDivElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const lastStageRef = useRef(0)
  const [activeStage, setActiveStage] = useState(0)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    if (reducedMotion) return

    const mm = gsap.matchMedia()

    const ctx = gsap.context(() => {
      mm.add('(min-width: 1024px)', () => {
        ScrollTrigger.create({
          trigger: pinRef.current,
          start: 'top top',
          end: '+=2000',
          pin: true,
          scrub: 0.35,
          onUpdate: (self) => {
            const idx = Math.min(
              WORKFLOW_STAGES.length - 1,
              Math.floor(self.progress * WORKFLOW_STAGES.length)
            )
            if (lastStageRef.current !== idx) {
              lastStageRef.current = idx
              setActiveStage(idx)
            }
            if (progressBarRef.current) {
              progressBarRef.current.style.width = `${Math.max(8, self.progress * 100)}%`
            }
          },
        })
      })
    }, sectionRef)

    return () => {
      mm.revert()
      ctx.revert()
    }
  }, [reducedMotion])

  const selectStage = (index: number) => {
    lastStageRef.current = index
    setActiveStage(index)
  }

  return (
    <section
      id="workflow"
      ref={sectionRef}
      className="relative bg-[#F4F3EF] text-[#09090B] bg-grid-light border-t border-[#D4D3CE]"
    >
      <div
        ref={pinRef}
        className="mx-auto max-w-[1440px] px-6 md:px-12 py-24 lg:py-0 lg:min-h-screen flex flex-col justify-center"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div>
            <SectionIndex index="04" label="How It Works" theme="light" />
            <h2 className="mt-8 text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] leading-[1.02]">
              Four simple{' '}
              <span className="font-serif italic font-normal text-[#FF4D1C]">steps</span>
              <br />
              to get help.
            </h2>
          </div>

          <p className="max-w-md text-sm sm:text-base text-[#52525B] leading-relaxed">
            From asking your first question to getting a follow-up request, here is how
            Kairo helps you solve problems faster.
          </p>
        </div>

        {/* Animated Progress Rail */}
        <div className="mt-12 h-[2px] w-full bg-[#D4D3CE] relative overflow-hidden" aria-hidden="true">
          <div
            ref={progressBarRef}
            className="h-full bg-[#FF4D1C] transition-[width] duration-100"
            style={{ width: `${((activeStage + 1) / WORKFLOW_STAGES.length) * 100}%` }}
          />
        </div>

        {/* 4-Stage Grid */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {WORKFLOW_STAGES.map((stage, i) => {
            const isActive = i === activeStage
            const isPassed = i < activeStage

            return (
              <button
                key={stage.step}
                type="button"
                aria-pressed={isActive}
                onClick={() => selectStage(i)}
                className={`border p-6 text-left transition-all duration-300 cursor-pointer flex flex-col justify-between min-h-[260px] ${
                  isActive
                    ? 'border-[#09090B] bg-[#09090B] text-[#F4F3EF] -translate-y-1 shadow-[6px_6px_0px_#FF4D1C]'
                    : isPassed
                    ? 'border-[#09090B]/40 bg-[#E6E4DD]/60 text-[#09090B]'
                    : 'border-[#D4D3CE] bg-white/60 text-[#09090B] opacity-75 hover:opacity-100'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-[#FF4D1C] font-semibold">{stage.tag}</span>
                    <span className={isActive ? 'text-[#71717A]' : 'text-[#52525B]'}>
                      {stage.step} / 04
                    </span>
                  </div>

                  <h3 className="mt-5 text-xl font-semibold tracking-tight">{stage.name}</h3>
                  <p
                    className={`mt-3 text-base leading-relaxed ${
                      isActive ? 'text-[#D4D4D8]' : 'text-[#52525B]'
                    }`}
                  >
                    {stage.summary}
                  </p>
                </div>

                <div
                  className={`mt-6 border-t pt-3 font-mono text-[13px] ${
                    isActive
                      ? 'border-[#27272A] text-[#00E5FF]'
                      : 'border-[#D4D3CE] text-[#52525B]'
                  }`}
                >
                  {stage.payload}
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}

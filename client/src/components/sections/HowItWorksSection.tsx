import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger } from '../../lib/gsap'
import { SectionIndex } from '../ui/SectionIndex'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

const WORKFLOW_STAGES = [
  {
    step: '01',
    name: 'Ingest & Normalize',
    tag: 'CHANNEL_INGEST',
    summary:
      'Captures customer messages, account metadata, and session context into a unified conversation thread.',
    payload: '{ channel: "web_widget", locale: "en-US", sentiment: "urgent" }',
  },
  {
    step: '02',
    name: 'Knowledge Retrieval',
    tag: 'RAG_GROUNDING',
    summary:
      'Queries your indexed product docs, release notes, and billing policies to prevent hallucinated answers.',
    payload: 'matched_docs: ["kb/sso-saml-setup.md", "kb/api-quotas.md"] (score: 0.94)',
  },
  {
    step: '03',
    name: 'Policy & Action Reasoner',
    tag: 'INTENT_ROUTER',
    summary:
      'Determines whether the query can be resolved autonomously, requires a support ticket, or triggers escalation.',
    payload: 'decision: "RESPOND_AND_TICKET" | confidence: 0.91 | pii_redacted: true',
  },
  {
    step: '04',
    name: 'Resolve or Escalate',
    tag: 'EXECUTION_LOOP',
    summary:
      'Delivers a cited reply to the customer or hands off a structured diagnostic brief to an on-call specialist.',
    payload: 'ticket_id: "#KAI-4092" | escalated_to: "tier2-billing" | sla: "15m"',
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
              Four deterministic{' '}
              <span className="font-serif italic font-normal text-[#FF4D1C]">stages</span>
              <br />
              per conversation.
            </h2>
          </div>

          <p className="max-w-md text-sm sm:text-base text-[#52525B] leading-relaxed">
            Scroll through the pipeline to inspect how Kairo transforms raw customer
            messages into grounded answers and structured tickets.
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
                className={`border p-6 text-left transition-all duration-300 cursor-pointer flex flex-col justify-between min-h-[270px] ${
                  isActive
                    ? 'border-[#09090B] bg-[#09090B] text-[#F4F3EF] -translate-y-1 shadow-[6px_6px_0px_#FF4D1C]'
                    : isPassed
                    ? 'border-[#09090B]/40 bg-[#E6E4DD]/60 text-[#09090B]'
                    : 'border-[#D4D3CE] bg-white/60 text-[#09090B] opacity-75 hover:opacity-100'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-[#FF4D1C] font-semibold">STAGE {stage.step}</span>
                    <span className={isActive ? 'text-[#71717A]' : 'text-[#52525B]'}>
                      {stage.tag}
                    </span>
                  </div>

                  <h3 className="mt-5 text-xl font-semibold tracking-tight">{stage.name}</h3>
                  <p
                    className={`mt-3 text-sm leading-relaxed ${
                      isActive ? 'text-[#D4D4D8]' : 'text-[#52525B]'
                    }`}
                  >
                    {stage.summary}
                  </p>
                </div>

                <div
                  className={`mt-6 border-t pt-3 font-mono text-[11px] break-all ${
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

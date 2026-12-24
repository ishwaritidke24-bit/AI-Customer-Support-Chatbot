import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Clock, Repeat, Terminal } from 'lucide-react'
import { gsap, ScrollTrigger } from '../../lib/gsap'
import { SectionIndex } from '../ui/SectionIndex'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

const FAILURE_MODES = [
  {
    id: 'entropy',
    code: 'ERR_01',
    title: 'Queue Entropy',
    metric: '48h+',
    metricLabel: 'Median First Response',
    description:
      'Support tickets arrive across email, chat, and web forms without semantic triage. Urgent billing failures sit behind routine password questions.',
    icon: Clock,
    fragment: 'Ticket #88412 • Status: Unassigned • Priority: Unknown • Wait: 19h 42m',
  },
  {
    id: 'amnesia',
    code: 'ERR_02',
    title: 'Context Amnesia',
    metric: '3.4x',
    metricLabel: 'Repeated Explanations',
    description:
      'Every handoff strips away diagnostic history. Customers are forced to re-paste account IDs, screenshots, and error traces to each new agent.',
    icon: Repeat,
    fragment: 'Agent_03: "Could you please share your workspace ID and invoice number again?"',
  },
  {
    id: 'deadend',
    code: 'ERR_03',
    title: 'Scripted Dead-Ends',
    metric: '67%',
    metricLabel: 'Bot Abandonment Rate',
    description:
      'Legacy decision-tree chatbots match rigid keywords instead of intent. When a question falls outside the script, they loop or drop the session.',
    icon: AlertTriangle,
    fragment: 'LegacyBot: "I didn’t understand that. Select [1] Billing [2] Account [3] Main Menu"',
  },
]

export function ProblemSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const triggerRef = useRef<HTMLDivElement>(null)
  const lastIndexRef = useRef(0)
  const [activeIndex, setActiveIndex] = useState(0)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    if (reducedMotion) return

    const mm = gsap.matchMedia()

    const ctx = gsap.context(() => {
      mm.add('(min-width: 1024px)', () => {
        ScrollTrigger.create({
          trigger: triggerRef.current,
          start: 'top top',
          end: '+=1800',
          pin: true,
          scrub: 0.4,
          onUpdate: (self) => {
            const idx = Math.min(
              FAILURE_MODES.length - 1,
              Math.floor(self.progress * FAILURE_MODES.length)
            )
            if (lastIndexRef.current !== idx) {
              lastIndexRef.current = idx
              setActiveIndex(idx)
            }
          },
        })
      })

      gsap.from('.problem-card', {
        y: 30,
        opacity: 0,
        stagger: 0.12,
        duration: 0.7,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 75%',
        },
      })
    }, sectionRef)

    return () => {
      mm.revert()
      ctx.revert()
    }
  }, [reducedMotion])

  const selectIndex = (index: number) => {
    lastIndexRef.current = index
    setActiveIndex(index)
  }

  return (
    <section
      id="problem"
      ref={sectionRef}
      className="relative bg-[#F4F3EF] text-[#09090B] bg-grid-light border-t border-[#D4D3CE]"
    >
      <div
        ref={triggerRef}
        className="mx-auto max-w-[1440px] px-6 md:px-12 py-24 lg:py-0 lg:min-h-screen flex flex-col justify-center"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left editorial narrative */}
          <div className="lg:col-span-5">
            <SectionIndex index="02" label="The Friction" theme="light" />

            <h2 className="mt-8 text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] leading-[1.02]">
              Traditional support{' '}
              <span className="font-serif italic font-normal text-[#FF4D1C]">breaks</span>{' '}
              at scale.
            </h2>

            <p className="mt-6 text-base sm:text-lg text-[#52525B] leading-relaxed">
              Most support stacks were built as passive inboxes, not resolution engines.
              As ticket volume grows, latency compounds and customer trust erodes.
            </p>

            {/* Desktop scroll indicator steps */}
            <div className="mt-10 hidden lg:flex flex-col gap-3 border-l border-[#D4D3CE] pl-5">
              {FAILURE_MODES.map((mode, i) => {
                const isActive = i === activeIndex
                return (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => selectIndex(i)}
                    className={`text-left transition-all duration-300 cursor-pointer ${
                      isActive ? 'opacity-100 translate-x-1' : 'opacity-40 hover:opacity-75'
                    }`}
                  >
                    <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#FF4D1C]">
                      {mode.code} — {mode.title}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right stacked architectural failure cards */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {FAILURE_MODES.map((mode, i) => {
              const Icon = mode.icon
              const isActive = i === activeIndex
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => selectIndex(i)}
                  className={`problem-card w-full text-left border transition-all duration-500 p-5 sm:p-6 cursor-pointer ${
                    isActive
                      ? 'border-[#09090B] bg-[#09090B] text-[#F4F3EF] shadow-[8px_8px_0px_#FF4D1C]'
                      : 'border-[#D4D3CE] bg-[#E6E4DD]/50 text-[#09090B] lg:opacity-60 hover:opacity-100'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center border ${
                          isActive
                            ? 'border-[#FF4D1C] text-[#FF4D1C]'
                            : 'border-[#D4D3CE] text-[#52525B]'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF4D1C]">
                          {mode.code}
                        </div>
                        <h3 className="text-xl sm:text-2xl font-semibold tracking-tight">
                          {mode.title}
                        </h3>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight">
                        {mode.metric}
                      </div>
                      <div
                        className={`font-mono text-[10px] uppercase tracking-[0.15em] ${
                          isActive ? 'text-[#A1A1AA]' : 'text-[#52525B]'
                        }`}
                      >
                        {mode.metricLabel}
                      </div>
                    </div>
                  </div>

                  <p
                    className={`mt-4 text-sm sm:text-base leading-relaxed ${
                      isActive ? 'text-[#D4D4D8]' : 'text-[#52525B]'
                    }`}
                  >
                    {mode.description}
                  </p>

                  <div
                    className={`mt-5 flex items-center gap-2.5 border-t pt-3 font-mono text-xs ${
                      isActive
                        ? 'border-[#27272A] text-[#A1A1AA]'
                        : 'border-[#D4D3CE] text-[#52525B]'
                    }`}
                  >
                    <Terminal className="h-3.5 w-3.5 shrink-0 text-[#FF4D1C]" aria-hidden="true" />
                    <span className="truncate">{mode.fragment}</span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

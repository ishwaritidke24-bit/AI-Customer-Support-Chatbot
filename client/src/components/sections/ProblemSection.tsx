import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  CheckCircle2,
  Clock,
  Inbox,
  MessageSquare,
  Repeat,
  Search,
} from 'lucide-react'
import { gsap, ScrollTrigger } from '../../lib/gsap'
import { SectionIndex } from '../ui/SectionIndex'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

const PAIN_POINTS = [
  {
    id: 'entropy',
    code: '01',
    title: 'Long Wait Times',
    metric: '48h+',
    metricLabel: 'Typical Email Wait',
    description:
      'Messages pile up in a slow inbox. Simple questions wait days behind complex requests.',
    icon: Clock,
  },
  {
    id: 'amnesia',
    code: '02',
    title: 'Repeating Yourself',
    metric: '3x',
    metricLabel: 'Same Details Repeated',
    description:
      'Every time your ticket moves to a new person, you have to explain the same problem all over again.',
    icon: Repeat,
  },
  {
    id: 'deadend',
    code: '03',
    title: 'Searching Long Pages',
    metric: '24+',
    metricLabel: 'Pages to Read',
    description:
      'Digging through dozens of long help articles just to find one answer wastes your time.',
    icon: AlertTriangle,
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
          end: '+=1600',
          pin: true,
          scrub: 0.4,
          onUpdate: (self) => {
            const idx = Math.min(
              PAIN_POINTS.length - 1,
              Math.floor(self.progress * PAIN_POINTS.length)
            )
            if (lastIndexRef.current !== idx) {
              lastIndexRef.current = idx
              setActiveIndex(idx)
            }
          },
        })

        gsap.to('.chaos-layer-1', {
          y: -14,
          x: -8,
          ease: 'none',
          scrollTrigger: {
            trigger: triggerRef.current,
            start: 'top top',
            end: '+=1600',
            scrub: true,
          },
        })

        gsap.to('.chaos-layer-2', {
          y: -8,
          x: 10,
          ease: 'none',
          scrollTrigger: {
            trigger: triggerRef.current,
            start: 'top top',
            end: '+=1600',
            scrub: true,
          },
        })
      })

      gsap.from('.problem-visual-el', {
        y: 18,
        stagger: 0.06,
        duration: 0.5,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 85%',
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
      className="relative bg-[#F4F3EF] text-[#09090B] bg-grid-light border-t border-[#D4D3CE] overflow-hidden"
    >
      <div
        ref={triggerRef}
        className="mx-auto max-w-[1440px] px-5 sm:px-8 md:px-12 py-20 lg:py-0 lg:min-h-screen flex flex-col justify-center"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Narrative + Interactive Pain-Point Selectors */}
          <div className="lg:col-span-5">
            <SectionIndex index="02" label="Why Support Feels Hard" theme="light" />

            <h2 className="mt-6 text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-[-0.03em] leading-[1.03]">
              Support shouldn&apos;t be{' '}
              <span className="font-serif italic font-normal text-[#FF4D1C]">
                complicated.
              </span>
            </h2>

            <p className="mt-5 text-base sm:text-lg text-[#52525B] leading-relaxed">
              Getting help with your account, billing, or app shouldn&apos;t mean waiting
              days for a reply or repeating yourself.
            </p>

            <div className="mt-8 space-y-3">
              {PAIN_POINTS.map((item, i) => {
                const Icon = item.icon
                const isActive = i === activeIndex
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => selectIndex(i)}
                    className={`w-full text-left border p-4 transition-all duration-300 cursor-pointer flex items-start gap-3.5 ${
                      isActive
                        ? 'border-[#09090B] bg-[#09090B] text-[#F4F3EF] shadow-[5px_5px_0px_#FF4D1C]'
                        : 'border-[#D4D3CE] bg-white/75 text-[#09090B] hover:border-[#09090B]/50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center border ${
                        isActive
                          ? 'border-[#FF4D1C] text-[#FF4D1C]'
                          : 'border-[#D4D3CE] text-[#52525B]'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-base font-semibold">{item.title}</span>
                        <span className="font-mono text-sm font-semibold text-[#FF4D1C]">
                          {item.metric}
                        </span>
                      </div>
                      <p
                        className={`mt-1 text-[15px] leading-snug ${
                          isActive ? 'text-[#D4D4D8]' : 'text-[#52525B]'
                        }`}
                      >
                        {item.description}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right Visual Composition: From Scattered Support to Simple Answers */}
          <div className="lg:col-span-7">
            <div className="border border-[#09090B] bg-[#E6E4DD]/70 p-5 sm:p-7 space-y-5 shadow-[8px_8px_0px_#09090B]">
              {/* Top Bar: Traditional Support Inbox Chaos */}
              <div className="problem-visual-el flex flex-wrap items-center justify-between gap-3 border-b border-[#D4D3CE] pb-4">
                <div className="flex items-center gap-2.5">
                  <Inbox className="h-5 w-5 text-[#FF4D1C]" aria-hidden="true" />
                  <span className="font-mono text-sm font-semibold uppercase tracking-[0.08em] text-[#09090B]">
                    Traditional Support Inbox
                  </span>
                </div>
                <span className="bg-[#FF4D1C] px-3 py-1 font-mono text-[13px] font-semibold text-[#09090B]">
                  142 PENDING REPLIES
                </span>
              </div>

              {/* Layered Scattered UI Fragments */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div
                  className={`problem-visual-el chaos-layer-1 border p-4 bg-white transition-all duration-300 ${
                    activeIndex === 0
                      ? 'border-[#FF4D1C] shadow-[4px_4px_0px_#FF4D1C]'
                      : 'border-[#D4D3CE]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[13px] font-mono text-[#52525B]">
                    <span>TICKET #88412</span>
                    <span className="text-[#FF4D1C] font-semibold">48h WAIT</span>
                  </div>
                  <p className="mt-2 text-[15px] font-medium text-[#09090B]">
                    &ldquo;Still waiting for a reply about my billing issue...&rdquo;
                  </p>
                  <div className="mt-3 text-[13px] text-[#52525B]">
                    Status: Unassigned in queue
                  </div>
                </div>

                <div
                  className={`problem-visual-el chaos-layer-2 border p-4 bg-white transition-all duration-300 ${
                    activeIndex === 1
                      ? 'border-[#FF4D1C] shadow-[4px_4px_0px_#FF4D1C]'
                      : 'border-[#D4D3CE]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[13px] font-mono text-[#52525B]">
                    <span>HANDOFF #3</span>
                    <span className="text-[#FF4D1C] font-semibold">REPEATED</span>
                  </div>
                  <p className="mt-2 text-[15px] font-medium text-[#09090B]">
                    &ldquo;Could you please explain your account problem again?&rdquo;
                  </p>
                  <div className="mt-3 text-[13px] text-[#52525B]">
                    Previous chat details lost
                  </div>
                </div>

                <div
                  className={`problem-visual-el sm:col-span-2 border p-4 bg-white transition-all duration-300 flex flex-wrap items-center justify-between gap-3 ${
                    activeIndex === 2
                      ? 'border-[#FF4D1C] shadow-[4px_4px_0px_#FF4D1C]'
                      : 'border-[#D4D3CE]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Search className="h-5 w-5 text-[#FF4D1C] shrink-0" aria-hidden="true" />
                    <div>
                      <div className="text-[15px] font-semibold text-[#09090B]">
                        Confusing Help Pages
                      </div>
                      <div className="text-sm text-[#52525B]">
                        24 articles searched • Still no clear answer
                      </div>
                    </div>
                  </div>
                  <span className="border border-[#D4D3CE] px-3 py-1 font-mono text-[13px] text-[#52525B]">
                    NO DIRECT ANSWER
                  </span>
                </div>
              </div>

              {/* Transition Arrow */}
              <div className="problem-visual-el flex items-center justify-center gap-2 py-1 font-mono text-sm uppercase tracking-[0.12em] text-[#09090B]">
                <ArrowDown className="h-4 w-4 text-[#FF4D1C]" aria-hidden="true" />
                <span>From scattered support to one simple answer</span>
                <ArrowDown className="h-4 w-4 text-[#FF4D1C]" aria-hidden="true" />
              </div>

              {/* Foreground Contrast: Kairo Cloud Simple Experience */}
              <div className="problem-visual-el border border-[#09090B] bg-[#09090B] text-[#F4F3EF] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] pb-3">
                  <div className="flex items-center gap-2 font-mono text-sm text-[#00E5FF]">
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    <span>KAIRO CLOUD SUPPORT</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[13px] text-[#00E5FF]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Instant Answer + Ticket Ready</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[15px]">
                  <div className="border border-[#27272A] bg-[#141418] p-3.5">
                    <div className="text-[13px] text-[#A1A1AA] mb-1">You ask:</div>
                    <div className="text-[#F4F3EF]">
                      &ldquo;I was charged twice. What should I do?&rdquo;
                    </div>
                  </div>
                  <div className="border border-[#FF4D1C]/50 bg-[#141418] p-3.5">
                    <div className="text-[13px] text-[#FF4D1C] mb-1">Kairo answers:</div>
                    <div className="text-[#F4F3EF]">
                      Clear billing steps + source article + option to raise ticket #KAI-1001.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

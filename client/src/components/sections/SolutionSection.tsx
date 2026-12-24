import { useEffect, useRef } from 'react'
import { ArrowRight, CheckCircle2, FileText, GitBranch, ShieldAlert } from 'lucide-react'
import { gsap } from '../../lib/gsap'
import { SectionIndex } from '../ui/SectionIndex'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

export function SolutionSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const coreRingRef = useRef<HTMLDivElement>(null)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    if (reducedMotion) return

    const ctx = gsap.context(() => {
      gsap.to(coreRingRef.current, {
        rotate: 180,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      })

      gsap.from('.solution-col', {
        y: 40,
        opacity: 0,
        duration: 0.85,
        stagger: 0.16,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.solution-grid',
          start: 'top 75%',
        },
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [reducedMotion])

  return (
    <section
      id="solution"
      ref={sectionRef}
      className="relative bg-[#09090B] text-[#F4F3EF] bg-grid-dark border-t border-[#27272A] py-28 sm:py-36 overflow-hidden"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="max-w-3xl">
          <SectionIndex index="03" label="A Simpler Way" theme="dark" />
          <h2 className="mt-8 text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] leading-[1.02]">
            Stop searching. Start{' '}
            <span className="font-serif italic font-normal text-[#FF4D1C]">
              asking.
            </span>
          </h2>
          <p className="mt-6 text-base sm:text-lg text-[#A1A1AA] leading-relaxed">
            Ask our AI assistant in your own words. It searches available support
            information, gives you a clear answer, and helps you raise a support request
            whenever you need follow-up.
          </p>
        </div>

        {/* 3-Column Visual Explanation */}
        <div className="solution-grid mt-16 grid grid-cols-1 lg:grid-cols-11 gap-6 items-stretch">
          {/* Column 1: You Ask */}
          <div className="solution-col lg:col-span-4 border border-[#27272A] bg-[#141418] p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-[#27272A] pb-4 font-mono text-xs uppercase tracking-[0.16em]">
                <span className="text-[#71717A]">01 / You Ask</span>
                <span className="text-[#FF4D1C]">PLAIN ENGLISH</span>
              </div>

              <div className="mt-6 space-y-4 text-sm text-[#D4D4D8]">
                <div className="border border-[#27272A] bg-[#09090B] p-4 leading-relaxed">
                  &ldquo;Hi, I need help with my account. Why was I billed twice on my latest
                  invoice?&rdquo;
                </div>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                  No forms or menus required—just type what happened.
                </p>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-[#27272A] font-mono text-[11px] text-[#71717A]">
              STEP 1 • ASK ANY QUESTION
            </div>
          </div>

          {/* Column 2: Kairo Assistant */}
          <div className="solution-col lg:col-span-3 border border-[#FF4D1C]/50 bg-[#09090B] p-7 flex flex-col items-center justify-center text-center relative overflow-hidden">
            <div
              ref={coreRingRef}
              className="relative h-36 w-36 border border-dashed border-[#FF4D1C]/60 rounded-full flex items-center justify-center"
              aria-hidden="true"
            >
              <div className="h-24 w-24 border border-[#F4F3EF]/30 rotate-45 flex items-center justify-center">
                <div className="h-4 w-4 bg-[#FF4D1C] -rotate-45" />
              </div>
            </div>

            <div className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-[#FF4D1C]">
              Kairo Assistant
            </div>
            <p className="mt-2 text-xs text-[#A1A1AA] max-w-[22ch]">
              Checks our help articles to find the most accurate answer for you.
            </p>

            <div className="mt-6 hidden lg:flex items-center gap-2 font-mono text-[11px] text-[#71717A]">
              <span>READ</span>
              <ArrowRight className="h-3 w-3 text-[#FF4D1C]" aria-hidden="true" />
              <span>CHECK</span>
              <ArrowRight className="h-3 w-3 text-[#FF4D1C]" aria-hidden="true" />
              <span>ANSWER</span>
            </div>
          </div>

          {/* Column 3: Clear Answer & Follow-up */}
          <div className="solution-col lg:col-span-4 border border-[#27272A] bg-[#141418] p-7 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between border-b border-[#27272A] pb-4 font-mono text-xs uppercase tracking-[0.16em]">
              <span className="text-[#71717A]">02 / You Get Help</span>
              <span className="text-[#00E5FF]">CLEAR &amp; SIMPLE</span>
            </div>

            <div className="space-y-3">
              <div className="border border-[#27272A] bg-[#09090B] p-4">
                <div className="flex items-center gap-2 font-mono text-xs text-[#F4F3EF]">
                  <FileText className="h-3.5 w-3.5 text-[#FF4D1C]" aria-hidden="true" />
                  <span>Clear Answer</span>
                </div>
                <p className="mt-1.5 text-xs text-[#A1A1AA] leading-relaxed">
                  Explains what to do next and shows the exact help article used.
                </p>
              </div>

              <div className="border border-[#27272A] bg-[#09090B] p-4">
                <div className="flex items-center gap-2 font-mono text-xs text-[#F4F3EF]">
                  <GitBranch className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden="true" />
                  <span>Support Request</span>
                </div>
                <p className="mt-1.5 text-xs text-[#A1A1AA]">
                  Need someone to look into your account? Raise a support request in one click.
                </p>
              </div>

              <div className="border border-[#27272A] bg-[#09090B] p-4">
                <div className="flex items-center gap-2 font-mono text-xs text-[#F4F3EF]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#FF4D1C]" aria-hidden="true" />
                  <span>Saved History</span>
                </div>
                <p className="mt-1.5 text-xs text-[#A1A1AA]">
                  Your chats and requests stay saved so you never lose track.
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2 font-mono text-[11px] text-[#00E5FF]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>YOUR QUESTIONS. CLEAR ANSWERS.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

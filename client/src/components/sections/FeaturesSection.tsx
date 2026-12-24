import { useEffect, useRef, useState } from 'react'
import { BookOpen, Layers, Ticket, UserCheck } from 'lucide-react'
import { gsap } from '../../lib/gsap'
import { SectionIndex } from '../ui/SectionIndex'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

const FEATURES = [
  {
    id: 'knowledge',
    index: '01',
    title: 'Answers from Help Articles',
    subtitle: 'See the exact info used to answer you',
    icon: BookOpen,
    description:
      'Instead of guessing, the assistant checks real help articles and shows you the exact source it used so you can read more anytime.',
    previewTitle: 'HOW AN ANSWER LOOKS',
    previewHeadline: 'Clear answer + clickable source',
    previewBody:
      'Your reply includes a button linking straight to the help article used, so you never have to wonder where the information came from.',
    previewHighlight: 'Source: How to Update Your Account Settings',
  },
  {
    id: 'conversations',
    index: '02',
    title: 'Saved Chat History',
    subtitle: 'Pick up right where you left off',
    icon: Layers,
    description:
      'Start different chats for different questions. Your past messages stay saved in your account even if you refresh or come back later.',
    previewTitle: 'YOUR CHATS STAY SAVED',
    previewHeadline: 'Switch between topics anytime',
    previewBody:
      'Have a billing question and an account question? Keep them in separate chats and revisit them whenever you need.',
    previewHighlight: 'Chat #1: Billing Question • Chat #2: Account Setup',
  },
  {
    id: 'tickets',
    index: '03',
    title: 'Raise a Support Request',
    subtitle: 'Follow-up when you need extra help',
    icon: Ticket,
    description:
      'When an issue needs someone to look into your account, you can raise a support request with a tracking number and status.',
    previewTitle: 'TRACK YOUR REQUEST',
    previewHeadline: 'Every request gets a number',
    previewBody:
      'Give your request a short title and description, then check whether it is open, in progress, or resolved.',
    previewHighlight: 'Request #KAI-1042 • Status: Open',
  },
  {
    id: 'escalation',
    index: '04',
    title: 'Get More Help Anytime',
    subtitle: 'Honest answers when info is missing',
    icon: UserCheck,
    description:
      'If our help articles do not cover your question, the assistant tells you honestly and invites you to raise a support request.',
    previewTitle: 'NO GUESSWORK',
    previewHeadline: 'Honest fallback when unsure',
    previewBody:
      'You will never be given made-up policies or promises. If the answer is not in our help articles, we help you reach a person.',
    previewHighlight: 'Suggested Action: Raise a Support Request',
  },
]

export function FeaturesSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const [selectedId, setSelectedId] = useState(FEATURES[0].id)
  const reducedMotion = usePrefersReducedMotion()

  const selectedFeature = FEATURES.find((f) => f.id === selectedId) ?? FEATURES[0]

  useEffect(() => {
    if (reducedMotion) return

    const ctx = gsap.context(() => {
      gsap.from('.feature-row', {
        y: 28,
        opacity: 0,
        stagger: 0.1,
        duration: 0.7,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '.features-list',
          start: 'top 78%',
        },
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [reducedMotion])

  return (
    <section
      id="features"
      ref={sectionRef}
      className="relative bg-[#09090B] text-[#F4F3EF] bg-grid-dark border-t border-[#27272A] py-28 sm:py-36"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="max-w-3xl">
          <SectionIndex index="05" label="What You Can Do" theme="dark" />
          <h2 className="mt-8 text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] leading-[1.02]">
            Everything you need in{' '}
            <span className="font-serif italic font-normal text-[#FF4D1C]">
              one
            </span>{' '}
            place.
          </h2>
        </div>

        <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Interactive Feature Selector */}
          <div className="features-list lg:col-span-7 border-t border-[#27272A]">
            {FEATURES.map((feature) => {
              const Icon = feature.icon
              const isSelected = feature.id === selectedId
              return (
                <button
                  key={feature.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(feature.id)}
                  className={`feature-row w-full text-left border-b border-[#27272A] py-7 px-4 sm:px-6 transition-colors flex items-start gap-5 cursor-pointer ${
                    isSelected ? 'bg-[#141418]' : 'hover:bg-[#141418]/50'
                  }`}
                >
                  <span
                    className={`mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center border ${
                      isSelected
                        ? 'border-[#FF4D1C] bg-[#FF4D1C] text-[#09090B]'
                        : 'border-[#27272A] text-[#A1A1AA]'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>

                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="text-xl sm:text-2xl font-semibold tracking-tight">
                        {feature.title}
                      </h3>
                      <span className="font-mono text-xs text-[#FF4D1C]">
                        {feature.index}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-xs uppercase tracking-[0.14em] text-[#71717A]">
                      {feature.subtitle}
                    </div>
                    <p className="mt-3 text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Right Plain-English Preview */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 border border-[#27272A] bg-[#141418]">
            <div className="flex items-center justify-between border-b border-[#27272A] px-6 py-4 font-mono text-xs">
              <span className="text-[#FF4D1C] uppercase tracking-[0.18em]">
                {selectedFeature.previewTitle}
              </span>
              <span className="text-[#71717A]">{selectedFeature.index} / 04</span>
            </div>

            <div className="p-6 space-y-4">
              <h3 className="text-xl font-semibold text-[#F4F3EF]">
                {selectedFeature.previewHeadline}
              </h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                {selectedFeature.previewBody}
              </p>
              <div className="border border-[#27272A] bg-[#09090B] p-4 font-mono text-xs text-[#00E5FF]">
                {selectedFeature.previewHighlight}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

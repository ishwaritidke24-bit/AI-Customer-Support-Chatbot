import { useEffect, useRef, useState } from 'react'
import {
  CreditCard,
  KeyRound,
  Layers,
  Sparkles,
  Ticket,
  Wrench,
} from 'lucide-react'
import { gsap } from '../../lib/gsap'
import { SectionIndex } from '../ui/SectionIndex'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

const SUPPORT_CATEGORIES = [
  {
    id: 'account',
    index: '01',
    title: 'Account & Login',
    subtitle: 'Login problems, password resets, account access',
    icon: KeyRound,
    description:
      'Get step-by-step help when you cannot sign in, need to reset your password, or are locked out of your Kairo Cloud account.',
    exampleLabel: 'EXAMPLE QUESTION',
    exampleQuestion: "I can't log in to my account. How can I fix it?",
  },
  {
    id: 'billing',
    index: '02',
    title: 'Payments & Billing',
    subtitle: 'Failed payments, duplicate charges, invoices',
    icon: CreditCard,
    description:
      'Understand invoice charges, resolve failed card payments, or flag a duplicate charge for review by our billing team.',
    exampleLabel: 'EXAMPLE QUESTION',
    exampleQuestion: 'I was charged twice. What should I do?',
  },
  {
    id: 'subscriptions',
    index: '03',
    title: 'Subscriptions & Plans',
    subtitle: 'Upgrading, downgrading, cancellations, plan limits',
    icon: Layers,
    description:
      'Learn how plan changes work, when upgrades or cancellations take effect, and how workspace limits apply to your team.',
    exampleLabel: 'EXAMPLE QUESTION',
    exampleQuestion: 'How can I upgrade or cancel my subscription?',
  },
  {
    id: 'features',
    index: '04',
    title: 'Product Features',
    subtitle: 'Understanding features and learning the software',
    icon: Sparkles,
    description:
      'Explore Kairo Cloud workspaces, project boards, reporting tools, and team role settings in simple, clear steps.',
    exampleLabel: 'EXAMPLE QUESTION',
    exampleQuestion: 'How do I use the features in my plan?',
  },
  {
    id: 'technical',
    index: '05',
    title: 'Technical Issues',
    subtitle: 'Troubleshooting errors, bugs, and app problems',
    icon: Wrench,
    description:
      'Follow quick troubleshooting steps if the app is loading slowly, showing an error, or not working as expected.',
    exampleLabel: 'EXAMPLE QUESTION',
    exampleQuestion: 'The application is not working properly. Can you help?',
  },
  {
    id: 'tickets',
    index: '06',
    title: 'Support Requests',
    subtitle: 'Creating tickets and tracking unresolved issues',
    icon: Ticket,
    description:
      'Raise a support ticket with a unique tracking number whenever you need follow-up from a human specialist.',
    exampleLabel: 'EXAMPLE QUESTION',
    exampleQuestion: 'How can I create and track a support ticket?',
  },
]

export function FeaturesSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const [selectedId, setSelectedId] = useState(SUPPORT_CATEGORIES[0].id)
  const reducedMotion = usePrefersReducedMotion()

  const selectedCategory =
    SUPPORT_CATEGORIES.find((c) => c.id === selectedId) ?? SUPPORT_CATEGORIES[0]

  useEffect(() => {
    if (reducedMotion) return

    const ctx = gsap.context(() => {
      gsap.from('.feature-row', {
        y: 24,
        opacity: 0,
        stagger: 0.08,
        duration: 0.65,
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
      className="relative bg-[#09090B] text-[#F4F3EF] bg-grid-dark border-t border-[#27272A] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="max-w-3xl">
          <SectionIndex index="05" label="What We Help With" theme="dark" />
          <h2 className="mt-8 text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] leading-[1.04]">
            Support for every part of{' '}
            <span className="font-serif italic font-normal text-[#FF4D1C]">
              Kairo Cloud.
            </span>
          </h2>
        </div>

        <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* 6 Support Categories */}
          <div className="features-list lg:col-span-7 border-t border-[#27272A]">
            {SUPPORT_CATEGORIES.map((cat) => {
              const Icon = cat.icon
              const isSelected = cat.id === selectedId
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(cat.id)}
                  className={`feature-row w-full text-left border-b border-[#27272A] py-6 px-4 sm:px-6 transition-colors flex items-start gap-5 cursor-pointer ${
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
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>

                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="text-xl sm:text-2xl font-semibold tracking-tight">
                        {cat.title}
                      </h3>
                      <span className="font-mono text-sm text-[#FF4D1C]">{cat.index}</span>
                    </div>
                    <div className="mt-1 text-sm text-[#A1A1AA]">{cat.subtitle}</div>
                    <p className="mt-2.5 text-base text-[#D4D4D8] leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Right Category Example Card */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 border border-[#27272A] bg-[#141418]">
            <div className="flex items-center justify-between border-b border-[#27272A] px-6 py-4 font-mono text-sm">
              <span className="text-[#FF4D1C] uppercase tracking-[0.12em]">
                {selectedCategory.title}
              </span>
              <span className="text-[#71717A]">{selectedCategory.index} / 06</span>
            </div>

            <div className="p-6 space-y-4">
              <div className="font-mono text-xs uppercase tracking-[0.14em] text-[#A1A1AA]">
                {selectedCategory.exampleLabel}
              </div>
              <div className="border border-[#27272A] bg-[#09090B] p-4 text-base text-[#F4F3EF]">
                &ldquo;{selectedCategory.exampleQuestion}&rdquo;
              </div>
              <p className="text-base text-[#A1A1AA] leading-relaxed">
                {selectedCategory.description}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

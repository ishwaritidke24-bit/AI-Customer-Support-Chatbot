import { useEffect, useRef, useState } from 'react'
import { BookOpen, Layers, Ticket, UserCheck } from 'lucide-react'
import { gsap } from '../../lib/gsap'
import { SectionIndex } from '../ui/SectionIndex'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

const FEATURES = [
  {
    id: 'knowledge',
    index: '01',
    title: 'Knowledge-Based Responses',
    subtitle: 'Grounded in your actual documentation',
    icon: BookOpen,
    description:
      'Every AI reply is anchored to versioned help articles, API specs, and policy documents with inline source citations—never unverified guesswork.',
    schemaTitle: 'RETRIEVAL_CONTEXT',
    schema: `{
  "query": "Configure SAML SSO for Okta",
  "citations": [
    { "doc": "docs/security/saml-okta.md", "relevance": 0.96 },
    { "doc": "docs/roles/rbac-mapping.md", "relevance": 0.88 }
  ],
  "grounding_verified": true
}`,
  },
  {
    id: 'conversations',
    index: '02',
    title: 'Conversation Management',
    subtitle: 'Stateful threads across every session',
    icon: Layers,
    description:
      'Maintains full multi-turn memory, customer metadata, and sentiment signals in MongoDB so returning users never start from scratch.',
    schemaTitle: 'THREAD_STATE',
    schema: `{
  "thread_id": "thr_9f2a8c10",
  "status": "ACTIVE_AI",
  "turns": 4,
  "detected_intents": ["billing_invoice", "plan_upgrade"],
  "sentiment_score": "neutral_urgent"
}`,
  },
  {
    id: 'tickets',
    index: '03',
    title: 'Structured Ticket Creation',
    subtitle: 'Automatic schema extraction',
    icon: Ticket,
    description:
      'When an issue requires engineering or billing action, Kairo extracts environment details, severity, and reproduction steps into a clean ticket.',
    schemaTitle: 'TICKET_PAYLOAD',
    schema: `{
  "ticket_id": "KAI-4092",
  "priority": "P1_HIGH",
  "category": "billing.duplicate_charge",
  "entities": { "invoice": "INV-902", "amount": "$299.00" },
  "owner_queue": "finance-ops"
}`,
  },
  {
    id: 'escalation',
    index: '04',
    title: 'Human Escalation',
    subtitle: 'Zero-loss specialist handoff',
    icon: UserCheck,
    description:
      'Detects low-confidence edge cases or explicit user requests for a human, transferring the full transcript and an executive summary.',
    schemaTitle: 'HANDOFF_BRIEF',
    schema: `{
  "escalated": true,
  "reason": "USER_REQUESTED_SPECIALIST",
  "summary": "Customer verified workspace ID ws_881; needs manual refund on INV-902.",
  "assigned_agent": "Tier-2 Billing Desk"
}`,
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
          <SectionIndex index="05" label="Core Capabilities" theme="dark" />
          <h2 className="mt-8 text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] leading-[1.02]">
            Engineered for{' '}
            <span className="font-serif italic font-normal text-[#FF4D1C]">
              operational
            </span>{' '}
            precision.
          </h2>
        </div>

        <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Interactive Capability Selector */}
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

          {/* Right Live Schema Inspector */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 border border-[#27272A] bg-[#141418]">
            <div className="flex items-center justify-between border-b border-[#27272A] px-6 py-4 font-mono text-xs">
              <span className="text-[#FF4D1C] uppercase tracking-[0.18em]">
                {selectedFeature.schemaTitle}
              </span>
              <span className="text-[#71717A]">JSON / SCHEMA</span>
            </div>

            <div className="p-6">
              <div className="text-sm text-[#A1A1AA] mb-4">
                Inspecting live data structure emitted by{' '}
                <span className="text-[#F4F3EF] font-medium">
                  {selectedFeature.title}
                </span>
                :
              </div>
              <pre className="overflow-x-auto border border-[#27272A] bg-[#09090B] p-5 font-mono text-xs leading-relaxed text-[#00E5FF]">
                <code>{selectedFeature.schema}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

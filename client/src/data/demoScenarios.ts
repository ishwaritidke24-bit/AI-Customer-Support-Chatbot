export interface DemoScenario {
  id: string
  label: string
  prompt: string
  intent: string
  citation: string
  replyTemplate: string
  createsTicket: boolean
  ticketCategory?: string
  ticketPriority?: 'P1_HIGH' | 'P2_MEDIUM' | 'P3_LOW'
  escalated?: boolean
}

export interface ResolvedPrototypeTurn {
  reply: string
  citation: string
  intent: string
  ticketId: string
  ticketCategory: string
  ticketPriority: string
  ticketStatus: 'NONE' | 'OPEN' | 'ESCALATED'
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'billing-duplicate',
    label: 'Duplicate Invoice Charge',
    prompt: 'We were charged twice on invoice #INV-902 after upgrading to Scale.',
    intent: 'billing.duplicate_charge',
    citation: 'kb/billing/refund-policy.md',
    replyTemplate:
      'I see two authorization events on invoice #INV-902. I have opened a P1 billing ticket ({ticketId}) and flagged it for our finance team to void the duplicate charge within 2 hours.',
    createsTicket: true,
    ticketCategory: 'Billing / Duplicate Charge',
    ticketPriority: 'P1_HIGH',
    escalated: true,
  },
  {
    id: 'api-rate-limit',
    label: 'API 429 Rate Limit',
    prompt: 'Our webhook endpoint is hitting 429 errors even after upgrading.',
    intent: 'technical.rate_limit',
    citation: 'kb/api/rate-limits-scale.md',
    replyTemplate:
      'Plan upgrades propagate to edge rate-limiters within 5 minutes. If 429s persist after 5 minutes, rotate your workspace API key or check the `X-RateLimit-Reset` header.',
    createsTicket: false,
    ticketCategory: 'API / Quotas',
    ticketPriority: 'P2_MEDIUM',
  },
  {
    id: 'sso-setup',
    label: 'Okta SAML SSO',
    prompt: 'How do I map Okta user groups to Admin roles in Kairo?',
    intent: 'security.sso_mapping',
    citation: 'kb/security/saml-okta.md',
    replyTemplate:
      'In your Okta SAML app, add a Group Attribute Statement named `kairo_role` and map your Okta group to `admin` or `agent`. Role sync takes effect on the user’s next sign-in.',
    createsTicket: false,
    ticketCategory: 'Security / SSO',
    ticketPriority: 'P3_LOW',
  },
]

export function matchPrototypeResponse(input: string): DemoScenario {
  const lower = input.toLowerCase()

  if (lower.includes('human') || lower.includes('agent') || lower.includes('person')) {
    return {
      id: 'human-handoff',
      label: 'Human Escalation',
      prompt: input,
      intent: 'escalation.user_requested',
      citation: 'kb/ops/human-handoff.md',
      replyTemplate:
        'Understood. I have packaged your conversation transcript and account context into ticket {ticketId} and routed it directly to an on-call support specialist.',
      createsTicket: true,
      ticketCategory: 'Escalation / Specialist',
      ticketPriority: 'P1_HIGH',
      escalated: true,
    }
  }

  if (
    lower.includes('bill') ||
    lower.includes('invoice') ||
    lower.includes('refund') ||
    lower.includes('charge')
  ) {
    return { ...DEMO_SCENARIOS[0], prompt: input }
  }

  if (
    lower.includes('429') ||
    lower.includes('rate') ||
    lower.includes('api') ||
    lower.includes('limit')
  ) {
    return { ...DEMO_SCENARIOS[1], prompt: input }
  }

  if (
    lower.includes('sso') ||
    lower.includes('okta') ||
    lower.includes('saml') ||
    lower.includes('role')
  ) {
    return { ...DEMO_SCENARIOS[2], prompt: input }
  }

  return {
    id: 'general-kb',
    label: 'General Inquiry',
    prompt: input,
    intent: 'support.general_query',
    citation: 'kb/getting-started/overview.md',
    replyTemplate:
      'I searched our prototype knowledge index for your request and logged ticket {ticketId} for follow-up. In the full MERN + Gemini deployment, this query is grounded against your live MongoDB knowledge base.',
    createsTicket: true,
    ticketCategory: 'General Support',
    ticketPriority: 'P3_LOW',
  }
}

export function resolvePrototypeTurn(
  scenario: DemoScenario,
  ticketNumber: number
): ResolvedPrototypeTurn {
  const ticketId = scenario.createsTicket ? `#KAI-${ticketNumber}` : 'Not required'
  const ticketStatus: ResolvedPrototypeTurn['ticketStatus'] = !scenario.createsTicket
    ? 'NONE'
    : scenario.escalated
    ? 'ESCALATED'
    : 'OPEN'

  return {
    reply: scenario.replyTemplate.replace('{ticketId}', ticketId),
    citation: scenario.citation,
    intent: scenario.intent,
    ticketId,
    ticketCategory: scenario.ticketCategory ?? 'General',
    ticketPriority: scenario.createsTicket ? scenario.ticketPriority ?? 'P3_LOW' : '—',
    ticketStatus,
  }
}

import { describe, expect, it } from 'vitest'
import { DEMO_SCENARIOS, matchPrototypeResponse, resolvePrototypeTurn } from './demoScenarios'

describe('demoScenarios', () => {
  it('injects the exact same ticket ID into the reply and inspector state', () => {
    const billing = DEMO_SCENARIOS[0]
    const resolved = resolvePrototypeTurn(billing, 4092)

    expect(resolved.ticketId).toBe('#KAI-4092')
    expect(resolved.reply).toContain('#KAI-4092')
    expect(resolved.ticketStatus).toBe('ESCALATED')
    expect(resolved.ticketPriority).toBe('P1_HIGH')
  })

  it('returns Not required and NONE status when no ticket is created', () => {
    const rateLimit = DEMO_SCENARIOS[1]
    const resolved = resolvePrototypeTurn(rateLimit, 4099)

    expect(resolved.ticketId).toBe('Not required')
    expect(resolved.ticketStatus).toBe('NONE')
    expect(resolved.ticketPriority).toBe('—')
  })

  it('routes escalation requests to human handoff', () => {
    const matched = matchPrototypeResponse('Please connect me to a human agent')
    const resolved = resolvePrototypeTurn(matched, 5001)

    expect(matched.id).toBe('human-handoff')
    expect(resolved.ticketId).toBe('#KAI-5001')
    expect(resolved.reply).toContain('#KAI-5001')
    expect(resolved.ticketStatus).toBe('ESCALATED')
  })
})

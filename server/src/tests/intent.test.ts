import { describe, expect, it, vi } from 'vitest'
import { detectConversationalIntent, normalizeConversationalText } from '../services/intent.service.js'
import { generateGroundedSupportReply } from '../services/ai.service.js'

describe('Conversational Intent Detection', () => {
  it('normalizes casing, extra spaces, punctuation, and repeated letters', () => {
    expect(normalizeConversationalText('  HIIII!!!  ')).toBe('hi')
    expect(normalizeConversationalText('Heyyyy   there??')).toBe('hey there')
    expect(normalizeConversationalText('HOW   ARE YOU?')).toBe('how are you')
  })

  it('recognizes greetings, about-bot, and casual conversation variations', () => {
    expect(detectConversationalIntent('HIIII')?.intent).toBe('greeting')
    expect(detectConversationalIntent('Good morning!')?.intent).toBe('greeting')
    expect(detectConversationalIntent('HOW ARE YOU?')?.intent).toBe('how_are_you')
    expect(detectConversationalIntent('what do you do')?.intent).toBe('about_bot')
    expect(detectConversationalIntent('How can you help me?')?.intent).toBe('about_bot')
    expect(detectConversationalIntent('thank you!!')?.intent).toBe('thanks')
    expect(detectConversationalIntent('okaaay')?.intent).toBe('acknowledgement')
    expect(detectConversationalIntent('Bye!')?.intent).toBe('farewell')
  })

  it('does NOT intercept mixed greeting + support questions', () => {
    expect(detectConversationalIntent('Hi, what is your refund policy?')).toBeNull()
    expect(detectConversationalIntent('Hello, my webhook is returning 429 errors')).toBeNull()
    expect(detectConversationalIntent('Thanks, how do I reset my password?')).toBeNull()
  })

  it('handles conversational messages without calling Gemini', async () => {
    const geminiSpy = vi.fn()
    const result = await generateGroundedSupportReply({
      customerMessage: 'HIIII',
      geminiClientOverride: { generateGroundedJson: geminiSpy },
    })

    expect(geminiSpy).not.toHaveBeenCalled()
    expect(result.retrievalMethod).toBe('conversational-intent')
    expect(result.recommendEscalation).toBe(false)
    expect(result.answer).toContain('What can I help you with today?')
  })
})

export type ConversationalIntentType =
  | 'greeting'
  | 'about_bot'
  | 'how_are_you'
  | 'thanks'
  | 'acknowledgement'
  | 'farewell'

export interface ConversationalIntentMatch {
  intent: ConversationalIntentType
  reply: string
}

/**
 * Normalizes casual user text:
 * - lowercases and trims
 * - strips punctuation
 * - collapses 3+ repeated letters (e.g. "helloooo" -> "hello", "hiiii" -> "hi")
 * - collapses common 2-letter greeting repeats ("hii" -> "hi", "heyy" -> "hey")
 * - collapses multiple spaces
 */
export function normalizeConversationalText(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/([a-z])\1{2,}/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()

  return cleaned
    .replace(/\bhii\b/g, 'hi')
    .replace(/\bheyy\b/g, 'hey')
    .replace(/\byoo\b/g, 'yo')
    .replace(/\bthxx\b/g, 'thx')
    .replace(/\bokk\b/g, 'ok')
}

const INTENT_RULES: Array<{
  intent: ConversationalIntentType
  phrases: Set<string>
  reply: string
}> = [
  {
    intent: 'greeting',
    phrases: new Set([
      'hi',
      'hello',
      'hey',
      'yo',
      'howdy',
      'good morning',
      'good afternoon',
      'good evening',
      'whats up',
      'what is up',
      'sup',
      'hi there',
      'hello there',
      'hey there',
    ]),
    reply: 'Hey! 👋 Welcome! What can I help you with today?',
  },
  {
    intent: 'about_bot',
    phrases: new Set([
      'who are you',
      'what are you',
      'what do you do',
      'what can you do',
      'what can you help me with',
      'how can you help',
      'how can you help me',
      'how does this work',
    ]),
    reply:
      "I'm your AI support assistant. I can help answer questions, solve common issues, and create a support request if you need more help.",
  },
  {
    intent: 'how_are_you',
    phrases: new Set([
      'how are you',
      'how are u',
      'how are you doing',
      'hows it going',
      'how is it going',
      'how do you do',
    ]),
    reply: "I'm doing great, thanks for asking! 😊 What can I help you with?",
  },
  {
    intent: 'thanks',
    phrases: new Set(['thank you', 'thanks', 'thanks a lot', 'thank you so much', 'thx', 'ty']),
    reply: "You're welcome! Happy to help.",
  },
  {
    intent: 'acknowledgement',
    phrases: new Set(['ok', 'okay', 'cool', 'got it', 'alright', 'sounds good', 'great', 'nice']),
    reply: "Sounds good! Let me know if there's anything else I can help you with.",
  },
  {
    intent: 'farewell',
    phrases: new Set(['bye', 'goodbye', 'see you', 'see ya', 'talk to you later', 'cya']),
    reply: 'Goodbye! Feel free to come back anytime you need help.',
  },
]

/**
 * Matches pure conversational messages (greetings, small talk, about-bot).
 * Mixed messages like "Hi, what is your refund policy?" return null so they
 * continue to the grounded Gemini + RAG pipeline.
 */
export function detectConversationalIntent(input: string): ConversationalIntentMatch | null {
  const normalized = normalizeConversationalText(input)
  if (!normalized) return null

  for (const rule of INTENT_RULES) {
    if (rule.phrases.has(normalized)) {
      return { intent: rule.intent, reply: rule.reply }
    }
  }

  return null
}

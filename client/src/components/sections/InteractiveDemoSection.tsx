import { useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Bot,
  FileCode2,
  Send,
  Ticket,
  User,
  UserCheck,
} from 'lucide-react'
import {
  DEMO_SCENARIOS,
  matchPrototypeResponse,
  resolvePrototypeTurn,
  type DemoScenario,
} from '../../data/demoScenarios'
import { SectionIndex } from '../ui/SectionIndex'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  text: string
  citation?: string
}

interface TicketState {
  id: string
  category: string
  priority: string
  status: 'NONE' | 'OPEN' | 'ESCALATED'
  intent: string
}

export function InteractiveDemoSection() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'assistant',
      text: 'Kairo Prototype Ready. Select a customer scenario below or type a support question to inspect grounded replies, ticket creation, and escalation.',
      citation: 'kb/system/prototype-mode.md',
    },
  ])
  const [inputValue, setInputValue] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [ticket, setTicket] = useState<TicketState>({
    id: '—',
    category: 'Awaiting input',
    priority: '—',
    status: 'NONE',
    intent: 'idle',
  })

  const timeoutRef = useRef<number | null>(null)
  const nextTicketSeqRef = useRef(4092)
  const messageSeqRef = useRef(1)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  const runScenario = (scenario: DemoScenario) => {
    if (isProcessing) return

    const userMsgId = `u-${++messageSeqRef.current}`
    const userMsg: ChatMessage = {
      id: userMsgId,
      role: 'user',
      text: scenario.prompt,
    }
    setMessages((prev) => [...prev, userMsg])
    setIsProcessing(true)

    const currentTicketSeq = scenario.createsTicket
      ? nextTicketSeqRef.current++
      : nextTicketSeqRef.current

    const resolved = resolvePrototypeTurn(scenario, currentTicketSeq)
    const delay = reducedMotion ? 80 : 420

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current)
    }

    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = null
      const assistantMsg: ChatMessage = {
        id: `a-${++messageSeqRef.current}`,
        role: 'assistant',
        text: resolved.reply,
        citation: resolved.citation,
      }
      setMessages((prev) => [...prev, assistantMsg])
      setTicket({
        id: resolved.ticketId,
        category: resolved.ticketCategory,
        priority: resolved.ticketPriority,
        status: resolved.ticketStatus,
        intent: resolved.intent,
      })
      setIsProcessing(false)
    }, delay)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = inputValue.trim()
    if (!trimmed || isProcessing) return
    setInputValue('')
    runScenario(matchPrototypeResponse(trimmed))
  }

  const handleManualEscalate = () => {
    if (isProcessing) return
    runScenario(
      matchPrototypeResponse('Please escalate this conversation to a human specialist')
    )
  }

  return (
    <section
      id="demo"
      className="relative bg-[#F4F3EF] text-[#09090B] bg-grid-light border-t border-[#D4D3CE] py-28 sm:py-36"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <SectionIndex index="06" label="Interactive Prototype" theme="light" />
            <h2 className="mt-8 text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] leading-[1.02]">
              Test the triage{' '}
              <span className="font-serif italic font-normal text-[#FF4D1C]">
                workbench
              </span>
              .
            </h2>
          </div>

          <div className="border border-[#09090B] bg-[#09090B] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#F4F3EF]">
            FRONTEND PROTOTYPE • SIMULATED KNOWLEDGE INDEX
          </div>
        </div>

        {/* Scenario Quick Triggers */}
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#52525B] mr-2">
            Presets:
          </span>
          {DEMO_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => runScenario(sc)}
              disabled={isProcessing}
              className="inline-flex items-center gap-2 border border-[#09090B] bg-white px-4 py-2 font-mono text-xs text-[#09090B] hover:bg-[#09090B] hover:text-[#F4F3EF] transition-colors cursor-pointer disabled:opacity-50"
            >
              <span>{sc.label}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#FF4D1C]" aria-hidden="true" />
            </button>
          ))}
        </div>

        {/* Split-Pane Workbench */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 border border-[#09090B] bg-[#09090B] text-[#F4F3EF] shadow-[10px_10px_0px_#FF4D1C]">
          {/* Left: Conversation Thread */}
          <div className="lg:col-span-7 flex flex-col border-b lg:border-b-0 lg:border-r border-[#27272A] min-h-[460px] max-h-[540px]">
            <div className="flex items-center justify-between border-b border-[#27272A] px-6 py-4 font-mono text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#00E5FF]" aria-hidden="true" />
                <span className="uppercase tracking-[0.16em]">Live Session</span>
              </div>
              <button
                type="button"
                onClick={handleManualEscalate}
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 border border-[#FF4D1C]/60 px-3 py-1 text-[11px] uppercase tracking-[0.12em] text-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#09090B] transition-colors cursor-pointer disabled:opacity-50"
              >
                <UserCheck className="h-3 w-3" aria-hidden="true" />
                <span>Escalate to Human</span>
              </button>
            </div>

            {/* Messages */}
            <div
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              aria-busy={isProcessing}
              aria-label="Prototype conversation transcript"
              className="flex-1 overflow-y-auto p-6 space-y-5"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role !== 'user' && (
                    <div
                      className="h-8 w-8 shrink-0 border border-[#FF4D1C] bg-[#FF4D1C]/10 flex items-center justify-center text-[#FF4D1C]"
                      aria-hidden="true"
                    >
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] border p-4 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'border-[#F4F3EF] bg-[#F4F3EF] text-[#09090B]'
                        : 'border-[#27272A] bg-[#141418] text-[#F4F3EF]'
                    }`}
                  >
                    <p>{msg.text}</p>
                    {msg.citation && (
                      <div className="mt-3 flex items-center gap-1.5 font-mono text-[11px] text-[#00E5FF]">
                        <FileCode2 className="h-3 w-3" aria-hidden="true" />
                        <span>SOURCE: {msg.citation}</span>
                      </div>
                    )}
                  </div>

                  {msg.role === 'user' && (
                    <div
                      className="h-8 w-8 shrink-0 border border-[#27272A] bg-[#141418] flex items-center justify-center text-[#F4F3EF]"
                      aria-hidden="true"
                    >
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))}

              {isProcessing && (
                <div className="flex items-center gap-2 font-mono text-xs text-[#A1A1AA]">
                  <span
                    className={`h-2 w-2 bg-[#FF4D1C] ${reducedMotion ? '' : 'animate-ping'}`}
                    aria-hidden="true"
                  />
                  <span>Grounding against knowledge index...</span>
                </div>
              )}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-[#27272A] p-4 flex items-center gap-3 bg-[#09090B]"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask about billing, API 429s, SAML SSO, or request a human..."
                aria-label="Ask the Kairo prototype a support question"
                className="flex-1 bg-[#141418] border border-[#27272A] px-4 py-3 text-sm text-[#F4F3EF] placeholder:text-[#71717A] focus:outline-none focus:border-[#FF4D1C]"
              />
              <button
                type="submit"
                disabled={isProcessing || !inputValue.trim()}
                className="inline-flex items-center gap-2 bg-[#FF4D1C] px-5 py-3 font-mono text-xs uppercase tracking-[0.14em] text-[#09090B] font-semibold hover:bg-[#F4F3EF] transition-colors disabled:opacity-40 cursor-pointer"
              >
                <span>Send</span>
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
          </div>

          {/* Right: Live Triage & Ticket Inspector */}
          <div
            className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-[#141418]"
            aria-live="polite"
            aria-label="Triage and Ticket Inspector"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#27272A] pb-4 font-mono text-xs">
                <span className="uppercase tracking-[0.16em] text-[#FF4D1C]">
                  Triage &amp; Ticket Inspector
                </span>
                <Ticket className="h-4 w-4 text-[#A1A1AA]" aria-hidden="true" />
              </div>

              <dl className="mt-6 space-y-5 font-mono text-xs">
                <div className="border-b border-[#27272A] pb-3 flex justify-between gap-4">
                  <dt className="text-[#71717A] uppercase">Detected Intent</dt>
                  <dd className="text-[#00E5FF] text-right">{ticket.intent}</dd>
                </div>

                <div className="border-b border-[#27272A] pb-3 flex justify-between gap-4">
                  <dt className="text-[#71717A] uppercase">Ticket ID</dt>
                  <dd className="text-[#F4F3EF] text-right">{ticket.id}</dd>
                </div>

                <div className="border-b border-[#27272A] pb-3 flex justify-between gap-4">
                  <dt className="text-[#71717A] uppercase">Category</dt>
                  <dd className="text-[#F4F3EF] text-right">{ticket.category}</dd>
                </div>

                <div className="border-b border-[#27272A] pb-3 flex justify-between gap-4">
                  <dt className="text-[#71717A] uppercase">Priority</dt>
                  <dd className="text-[#F4F3EF] text-right">{ticket.priority}</dd>
                </div>

                <div className="flex justify-between gap-4 items-center">
                  <dt className="text-[#71717A] uppercase">Workflow Status</dt>
                  <dd>
                    <span
                      className={`inline-block px-2.5 py-1 text-[11px] font-semibold ${
                        ticket.status === 'ESCALATED'
                          ? 'bg-[#FF4D1C] text-[#09090B]'
                          : ticket.status === 'OPEN'
                          ? 'bg-[#00E5FF]/20 text-[#00E5FF] border border-[#00E5FF]/40'
                          : 'bg-[#27272A] text-[#A1A1AA]'
                      }`}
                    >
                      {ticket.status}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-8 border border-[#27272A] bg-[#09090B] p-4 font-mono text-[11px] text-[#A1A1AA] leading-relaxed">
              Milestone 1 runs a deterministic frontend simulation. Milestone 2 connects this
              workbench to Express, MongoDB, and the Gemini API.
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

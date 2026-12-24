import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../../context/AuthContext'
import { InteractiveDemoSection } from './InteractiveDemoSection'

function jsonResponse(data: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  )
}

describe('InteractiveDemoSection (Live Backend Integration)', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders AuthPanel when unauthenticated and unlocks workbench on login', async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url.endsWith('/auth/login')) {
        return jsonResponse({
          success: true,
          data: {
            token: 'jwt-token-123',
            user: { _id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'customer' },
          },
        })
      }
      if (url.endsWith('/conversations')) {
        return jsonResponse({
          success: true,
          data: {
            conversations: [
              {
                _id: 'c1',
                userId: 'u1',
                title: 'Webhook 429 issue',
                channel: 'web',
                status: 'active',
                lastMessageAt: new Date().toISOString(),
                createdAt: new Date().toISOString(),
              },
            ],
          },
        })
      }
      if (url.endsWith('/conversations/c1')) {
        return jsonResponse({
          success: true,
          data: {
            conversation: {
              _id: 'c1',
              userId: 'u1',
              title: 'Webhook 429 issue',
              channel: 'web',
              status: 'active',
              lastMessageAt: new Date().toISOString(),
              createdAt: new Date().toISOString(),
            },
            messages: [
              {
                _id: 'm1',
                conversationId: 'c1',
                senderType: 'customer',
                content: 'Previous question',
                citations: [],
                createdAt: new Date().toISOString(),
              },
            ],
          },
        })
      }
      if (url.endsWith('/tickets')) {
        return jsonResponse({
          success: true,
          data: {
            tickets: [
              {
                _id: 't1',
                ticketNumber: 'KAI-1001',
                conversationId: 'c1',
                requesterId: 'u1',
                subject: 'Duplicate charge',
                description: 'Charged twice',
                category: 'billing',
                status: 'open',
                priority: 'high',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
            ],
          },
        })
      }
      return jsonResponse({ success: false, message: 'Not found' }, 404)
    })

    vi.stubGlobal('fetch', fetchMock)

    render(
      <AuthProvider>
        <InteractiveDemoSection />
      </AuthProvider>
    )

    expect(screen.getByText(/Support Chat/i)).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'alice@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'Password123!' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Sign In to Chat/i }))

    await waitFor(
      () => {
        expect(screen.getByText(/Previous question/i)).toBeInTheDocument()
      },
      { timeout: 3000 }
    )
    // Verify ticket in Support Requests tab
    fireEvent.click(screen.getByRole('tab', { name: /Support Requests/i }))
    expect(screen.getByText('KAI-1001')).toBeInTheDocument()
  })

  it('sends message to ai-reply, renders citations and escalation, and creates tickets', async () => {
    window.localStorage.setItem('kairo_auth_token', 'valid-token')

    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url.endsWith('/auth/me')) {
        return jsonResponse({
          success: true,
          data: {
            user: { _id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'customer' },
          },
        })
      }
      if (url.endsWith('/conversations/c2') && init?.method === 'PATCH') {
        return jsonResponse({
          success: true,
          data: {
            conversation: {
              _id: 'c2',
              userId: 'u1',
              title: 'Renamed Chat',
              channel: 'web',
              status: 'active',
              lastMessageAt: new Date().toISOString(),
              createdAt: new Date().toISOString(),
            },
          },
        })
      }
      if (url.endsWith('/conversations/c2') && init?.method === 'DELETE') {
        return jsonResponse({ success: true, message: 'Conversation deleted' })
      }
      if (url.endsWith('/conversations') && init?.method === 'POST') {
        return jsonResponse(
          {
            success: true,
            data: {
              conversation: {
                _id: 'c2',
                userId: 'u1',
                title: 'New Chat',
                channel: 'web',
                status: 'active',
                lastMessageAt: new Date().toISOString(),
                createdAt: new Date().toISOString(),
              },
            },
          },
          201
        )
      }
      if (url.endsWith('/conversations/c2') && init?.method === 'PATCH') {
        return jsonResponse({
          success: true,
          data: {
            conversation: {
              _id: 'c2',
              userId: 'u1',
              title: 'Renamed Chat',
              channel: 'web',
              status: 'active',
              lastMessageAt: new Date().toISOString(),
              createdAt: new Date().toISOString(),
            },
          },
        })
      }
      if (url.endsWith('/conversations/c2') && init?.method === 'DELETE') {
        return jsonResponse({ success: true, message: 'Conversation deleted' })
      }
      if (url.endsWith('/conversations') && init?.method === 'POST') {
        return jsonResponse(
          {
            success: true,
            data: {
              conversation: {
                _id: 'c2',
                userId: 'u1',
                title: 'New Chat',
                channel: 'web',
                status: 'active',
                lastMessageAt: new Date().toISOString(),
                createdAt: new Date().toISOString(),
              },
            },
          },
          201
        )
      }
      if (url.endsWith('/conversations')) {
        return jsonResponse({
          success: true,
          data: {
            conversations: [
              {
                _id: 'c1',
                userId: 'u1',
                title: 'Rate Limit Help',
                channel: 'web',
                status: 'active',
                lastMessageAt: new Date().toISOString(),
                createdAt: new Date().toISOString(),
              },
            ],
          },
        })
      }
      if (url.endsWith('/conversations/c1')) {
        return jsonResponse({
          success: true,
          data: {
            conversation: {
              _id: 'c1',
              userId: 'u1',
              title: 'Rate Limit Help',
              channel: 'web',
              status: 'active',
              lastMessageAt: new Date().toISOString(),
              createdAt: new Date().toISOString(),
            },
            messages: [],
          },
        })
      }
      if (url.endsWith('/conversations/c1/ai-reply') && init?.method === 'POST') {
        return jsonResponse(
          {
            success: true,
            data: {
              userMessage: {
                _id: 'm2',
                conversationId: 'c1',
                senderType: 'customer',
                content: 'Why am I getting 429s?',
                citations: [],
                createdAt: new Date().toISOString(),
              },
              assistantMessage: {
                _id: 'm3',
                conversationId: 'c1',
                senderType: 'assistant',
                content: 'Scale plan upgrades propagate within 5 minutes.',
                citations: ['676a00000000000000000001'],
                metadata: {
                  citations: [
                    {
                      articleId: '676a00000000000000000001',
                      title: 'Scale Plan Rate Limits',
                    },
                  ],
                  evidenceStatus: 'sufficient',
                  recommendEscalation: true,
                },
                createdAt: new Date().toISOString(),
              },
              aiResponse: {
                answer: 'Scale plan upgrades propagate within 5 minutes.',
                citations: [
                  {
                    articleId: '676a00000000000000000001',
                    title: 'Scale Plan Rate Limits',
                  },
                ],
                evidenceStatus: 'sufficient',
                recommendEscalation: true,
                retrievalMethod: 'mongodb-text-search',
              },
            },
          },
          201
        )
      }
      if (url.endsWith('/tickets') && init?.method === 'POST') {
        return jsonResponse(
          {
            success: true,
            data: {
              ticket: {
                _id: 't2',
                ticketNumber: 'KAI-1002',
                conversationId: 'c1',
                requesterId: 'u1',
                subject: 'New Ticket',
                description: 'Need follow-up',
                category: 'api',
                status: 'open',
                priority: 'high',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
            },
          },
          201
        )
      }
      if (url.endsWith('/knowledge/676a00000000000000000001')) {
        return jsonResponse({
          success: true,
          data: {
            article: {
              _id: '676a00000000000000000001',
              title: 'Scale Plan Rate Limits',
              slug: 'scale-plan-rate-limits',
              content: 'Edge rate limits propagate within 5 minutes of upgrading.',
              category: 'api',
              tags: ['429'],
              isPublished: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          },
        })
      }
      if (url.endsWith('/knowledge')) {
        return jsonResponse({ success: true, data: { articles: [] } })
      }
      if (url.endsWith('/tickets')) {
        return jsonResponse({ success: true, data: { tickets: [] } })
      }
      return jsonResponse({ success: false, message: 'Not found' }, 404)
    })

    vi.stubGlobal('fetch', fetchMock)

    render(
      <AuthProvider>
        <InteractiveDemoSection />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByLabelText(/Send a customer support message/i)).toBeInTheDocument()
    })

    fireEvent.change(screen.getByLabelText(/Send a customer support message/i), {
      target: { value: 'Why am I getting 429s?' },
    })
    fireEvent.click(screen.getByRole('button', { name: /^Send$/i }))

    await waitFor(
      () => {
        expect(
          screen.getByText(/Scale plan upgrades propagate within 5 minutes\./i)
        ).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    expect(screen.getByText(/Answer based on help info/i)).toBeInTheDocument()
    expect(screen.getByText(/Scale Plan Rate Limits/i)).toBeInTheDocument()
    expect(screen.getByText(/Need extra help\?/i)).toBeInTheDocument()

    // Click citation to inspect full KB article
    fireEvent.click(screen.getByRole('button', { name: /Scale Plan Rate Limits/i }))
    await waitFor(() => {
      expect(
        screen.getByText(/Edge rate limits propagate within 5 minutes of upgrading\./i)
      ).toBeInTheDocument()
    })

    // Switch to Support Requests tab and create a ticket via TicketsPanel
    fireEvent.click(screen.getByRole('tab', { name: /Support Requests/i }))
    fireEvent.click(screen.getByRole('button', { name: /Raise Request/i }))
    fireEvent.change(screen.getByLabelText(/Ticket subject/i), {
      target: { value: 'New Ticket' },
    })
    fireEvent.change(screen.getByLabelText(/Ticket description/i), {
      target: { value: 'Need follow-up' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Submit Request/i }))

    await waitFor(() => {
      expect(screen.getByText('KAI-1002')).toBeInTheDocument()
    })

    // Return to Chat tab and click New Chat
    fireEvent.click(screen.getByRole('tab', { name: /^Chat$/i }))
    fireEvent.click(screen.getAllByRole('button', { name: /New Chat/i })[0])
    await waitFor(() => {
      expect(
        screen.getByText(/Hi! 👋 Welcome to Support\. What can I help you with today\?/i)
      ).toBeInTheDocument()
    })
    expect(screen.getByText(/I can't log in to my account\. How can I fix it\?/i)).toBeInTheDocument()
    expect(screen.getByText(/I was charged twice\. What should I do\?/i)).toBeInTheDocument()
    expect(screen.getByText(/How can I upgrade or cancel my subscription\?/i)).toBeInTheDocument()
    expect(screen.getByText(/How do I use the features in my plan\?/i)).toBeInTheDocument()
    expect(screen.getByText(/The application is not working properly\. Can you help\?/i)).toBeInTheDocument()
    expect(screen.getByText(/How can I create and track a support ticket\?/i)).toBeInTheDocument()
    expect(screen.getAllByText(/Rate Limit Help/i).length).toBeGreaterThan(0)

    // Rename & Delete New Chat via contextual menu
    fireEvent.click(screen.getByRole('button', { name: /Actions for New Chat/i }))
    fireEvent.click(screen.getByRole('menuitem', { name: /Rename/i }))
    fireEvent.change(screen.getByLabelText(/Rename conversation title/i), {
      target: { value: 'Renamed Chat' },
    })
    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }))
    await waitFor(() => {
      expect(screen.getAllByText('Renamed Chat').length).toBeGreaterThan(0)
    })

    fireEvent.click(screen.getByRole('button', { name: /Actions for Renamed Chat/i }))
    fireEvent.click(screen.getByRole('menuitem', { name: /Delete/i }))
    expect(
      screen.getByText(/Delete this conversation\? This cannot be undone\./i)
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Delete$/i }))
    await waitFor(() => {
      expect(screen.queryByText('Renamed Chat')).not.toBeInTheDocument()
    })
  })
})

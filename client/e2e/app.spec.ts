import { expect, test } from '@playwright/test'

const VIEWPORTS = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-375', width: 375, height: 812 },
]

const SIX_SUGGESTED_QUESTIONS = [
  "I can't log in to my account. How can I fix it?",
  'I was charged twice. What should I do?',
  'How can I upgrade or cancel my subscription?',
  'How do I use the features in my plan?',
  'The application is not working properly. Can you help?',
  'How can I create and track a support ticket?',
]

test.describe('Responsive Layout, Typography & Visual QA', () => {
  for (const vp of VIEWPORTS) {
    test(`renders cleanly with readable font sizes and zero overflow at ${vp.width}x${vp.height}`, async ({
      page,
    }) => {
      const consoleErrors: string[] = []
      const failedRequests: string[] = []

      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text())
      })
      page.on('pageerror', (err) => consoleErrors.push(err.message))
      page.on('response', (res) => {
        if (res.status() >= 500) failedRequests.push(`${res.status()} ${res.url()}`)
      })

      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1 })).toContainText(
        /One place for all your support questions/i
      )
      await expect(page.locator('#hero canvas')).toBeVisible({ timeout: 10000 })

      const heroParagraphSize = await page
        .locator('#hero p')
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
      expect(heroParagraphSize).toBeGreaterThanOrEqual(16)

      const overflowTop = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      )
      expect(overflowTop).toBe(false)

      await page.screenshot({ path: `qa-screenshots/${vp.name}-hero.png` })

      if (vp.width < 768) {
        const menuBtn = page.getByRole('button', { name: /Open navigation menu/i })
        await expect(menuBtn).toBeVisible()
        await menuBtn.click()
        await expect(page.locator('#mobile-nav')).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(page.locator('#mobile-nav')).toBeHidden()
      }

      await page.locator('#demo').scrollIntoViewIfNeeded()
      await page.waitForTimeout(300)
      await page.screenshot({ path: `qa-screenshots/${vp.name}-workbench.png` })

      const overflowBottom = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      )
      expect(overflowBottom).toBe(false)

      expect(consoleErrors).toEqual([])
      expect(failedRequests).toEqual([])
    })
  }
})

test.describe('Kairo Cloud Domain: All 6 Suggested Questions & Multi-Chat Persistence', () => {
  test('tests all 6 suggested questions, citations, ticket creation, chat history switching, and reload persistence', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })

    const ts = Date.now()
    const email = `pw-domain-${ts}@kairo-e2e.test`
    const password = 'PlaywrightPass123!'

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

    const demo = page.locator('#demo')
    await demo.scrollIntoViewIfNeeded()

    // Register customer
    await demo.getByRole('button', { name: 'Register' }).click()
    await demo.getByLabel('Full Name').fill(`PW Domain ${ts}`)
    await demo.getByLabel('Email Address').fill(email)
    await demo.getByLabel('Password').fill(password)
    await demo.getByRole('button', { name: /Create Account/i }).click()

    await expect(demo.getByText(new RegExp(`Signed in as PW Domain ${ts}`, 'i'))).toBeVisible({
      timeout: 15000,
    })

    const historyList = demo.getByLabel('Recent chats list')
    const log = demo.getByRole('log')

    // Test all 6 suggested questions in fresh chats
    for (const q of SIX_SUGGESTED_QUESTIONS) {
      await demo.locator('aside').getByRole('button', { name: /New Chat/i }).click()
      await expect(log).toContainText(
        /Hi! 👋 Welcome to Support\. What can I help you with today\?/i,
        { timeout: 10000 }
      )

      const qBtn = log.getByRole('button', { name: q })
      await expect(qBtn).toBeVisible()
      await qBtn.click()

      // Suggested questions hide once chatting starts
      await expect(qBtn).toBeHidden({ timeout: 10000 })
      // Real Gemini + RAG response arrives with citation
      await expect(log.getByRole('button', { name: /Source:/i }).first()).toBeVisible({
        timeout: 25000,
      })
    }

    // Open citation on last chat
    await log.getByRole('button', { name: /Source:/i }).first().click()
    await expect(demo.getByText(/Article Details/i)).toBeVisible({ timeout: 10000 })

    // Create ticket
    await demo.getByRole('button', { name: /^Support Requests$/i }).click()
    await demo.getByRole('button', { name: /Raise Request/i }).click()
    await demo.getByLabel('Ticket subject').fill(`PW Domain Ticket ${ts}`)
    await demo.getByLabel('Ticket description').fill('Testing Kairo Cloud support ticket.')
    await demo.getByRole('button', { name: /Submit Request/i }).click()
    await expect(demo.getByText(`PW Domain Ticket ${ts}`)).toBeVisible({ timeout: 10000 })

    // Switch back to first question in Recent Chats
    await historyList
      .getByRole('button', { name: /I can't log in to my account/i })
      .first()
      .click()
    await expect(log).toContainText(/I can't log in to my account/i, { timeout: 10000 })

    await page.screenshot({ path: 'qa-screenshots/journey-workbench-live.png' })

    // Reload and verify persistence
    await page.reload()
    await page.locator('#demo').scrollIntoViewIfNeeded()
    await expect(
      page.locator('#demo').getByLabel('Recent chats list')
    ).toContainText(/I can't log in to my account/i, { timeout: 15000 })
    await expect(page.locator('#demo').getByText(`PW Domain Ticket ${ts}`)).toBeVisible({
      timeout: 15000,
    })

    expect(consoleErrors).toEqual([])
  })
})

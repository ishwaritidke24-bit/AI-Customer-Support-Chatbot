import { expect, test } from '@playwright/test'

const VIEWPORTS = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-375', width: 375, height: 812 },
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
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.locator('#hero canvas')).toBeVisible({ timeout: 10000 })

      // Verify body copy & hero text meet >= 16px readability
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

test.describe('Multi-Chat Management, Readability & Persistence (Live Atlas + Gemini)', () => {
  test('New Chat, Recent Chats switching, auto-titling, citation, ticket, reload persistence, and customer isolation', async ({
    page,
    browser,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })

    const ts = Date.now()
    const email1 = `pw-chat1-${ts}@kairo-e2e.test`
    const email2 = `pw-chat2-${ts}@kairo-e2e.test`
    const password = 'PlaywrightPass123!'

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

    const demo = page.locator('#demo')
    await demo.scrollIntoViewIfNeeded()

    // 1. Register Customer 1
    await demo.getByRole('button', { name: 'Register' }).click()
    await demo.getByLabel('Full Name').fill(`PW User ${ts}`)
    await demo.getByLabel('Email Address').fill(email1)
    await demo.getByLabel('Password').fill(password)
    await demo.getByRole('button', { name: /Create Account/i }).click()

    await expect(demo.getByText(new RegExp(`Signed in as PW User ${ts}`, 'i'))).toBeVisible({
      timeout: 15000,
    })

    // Verify input font size >= 16px
    const inputEl = demo.getByLabel('Send a customer support message')
    const inputFontSize = await inputEl.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
    expect(inputFontSize).toBeGreaterThanOrEqual(16)

    // 2. Click New Chat -> creates Chat 1 immediately
    await demo.locator('aside').getByRole('button', { name: /New Chat/i }).click()
    const historyList = demo.getByLabel('Recent chats list')
    await expect(historyList).toContainText('New Chat', { timeout: 10000 })

    // 3. Send greeting in Chat 1 -> auto-titles Chat 1 to "HIIII"
    await inputEl.fill('HIIII')
    await demo.getByRole('button', { name: /^Send$/i }).click()

    const log = demo.getByRole('log')
    await expect(log).toContainText(/What can I help you with today\?/i, { timeout: 10000 })
    await expect(historyList).toContainText('HIIII')

    // Verify chat message font size >= 16px
    const msgFontSize = await log
      .locator('p')
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
    expect(msgFontSize).toBeGreaterThanOrEqual(16)

    // 4. Click New Chat again -> opens fresh empty Chat 2, preserves Chat 1 in history
    await demo.locator('aside').getByRole('button', { name: /New Chat/i }).click()
    await expect(log).toContainText(/Hi! 👋 I'm your support assistant\./i, { timeout: 10000 })
    await expect(historyList).toContainText('HIIII')

    // 5. Send Gemini RAG question in Chat 2
    const ragQuestion = 'Hi, what is the webhook rate limit on the Scale plan?'
    await inputEl.fill(ragQuestion)
    await demo.getByRole('button', { name: /^Send$/i }).click()
    await expect(log).toContainText(/5,000|5000/, { timeout: 25000 })
    await expect(log).toContainText(/Answer based on help info/i)

    // 6. Switch back to Chat 1 ("HIIII") -> verify original messages appear
    await historyList.getByRole('button', { name: /HIIII/i }).click()
    await expect(log).toContainText(/What can I help you with today\?/i, { timeout: 10000 })
    await expect(log).not.toContainText(/5,000|5000/)

    // 7. Switch back to Chat 2 -> verify Gemini reply + citation appear and open citation
    await historyList.getByRole('button', { name: /webhook rate limit/i }).click()
    await expect(log).toContainText(/5,000|5000/, { timeout: 10000 })
    await log.getByRole('button', { name: /Scale Plan Webhook Rate Limits/i }).first().click()
    await expect(demo.getByText(/Article Details/i)).toBeVisible({ timeout: 10000 })

    // 8. Create ticket
    await demo.getByRole('button', { name: /^Support Requests$/i }).click()
    await demo.getByRole('button', { name: /Raise Request/i }).click()
    await demo.getByLabel('Ticket subject').fill(`PW Ticket ${ts}`)
    await demo.getByLabel('Ticket description').fill('Created during multi-chat Playwright QA.')
    await demo.getByRole('button', { name: /Submit Request/i }).click()
    await expect(demo.getByText(`PW Ticket ${ts}`)).toBeVisible({ timeout: 10000 })

    await page.screenshot({ path: 'qa-screenshots/journey-workbench-live.png' })

    // 9. Reload page and verify both chats + messages + ticket persist
    await page.reload()
    await page.locator('#demo').scrollIntoViewIfNeeded()
    await expect(
      page.locator('#demo').getByText(new RegExp(`Signed in as PW User ${ts}`, 'i'))
    ).toBeVisible({ timeout: 15000 })

    const reloadedHistory = page.locator('#demo').getByLabel('Recent chats list')
    await expect(reloadedHistory).toContainText('HIIII', { timeout: 15000 })
    await expect(reloadedHistory).toContainText(/webhook rate limit/i)
    await expect(page.locator('#demo').getByText(`PW Ticket ${ts}`)).toBeVisible({
      timeout: 15000,
    })

    // 10. Separate customer account cannot see Customer 1's conversations
    const context2 = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page2 = await context2.newPage()
    await page2.goto('/')
    const demo2 = page2.locator('#demo')
    await demo2.scrollIntoViewIfNeeded()

    await demo2.getByRole('button', { name: 'Register' }).click()
    await demo2.getByLabel('Full Name').fill(`PW Other ${ts}`)
    await demo2.getByLabel('Email Address').fill(email2)
    await demo2.getByLabel('Password').fill(password)
    await demo2.getByRole('button', { name: /Create Account/i }).click()

    await expect(demo2.getByText(new RegExp(`Signed in as PW Other ${ts}`, 'i'))).toBeVisible({
      timeout: 15000,
    })
    await expect(demo2.getByLabel('Recent chats list')).toContainText(/No previous chats yet/i)
    await expect(demo2.getByLabel('Recent chats list')).not.toContainText('HIIII')
    await context2.close()

    expect(consoleErrors).toEqual([])
  })
})

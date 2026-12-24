import { expect, test } from '@playwright/test'

const VIEWPORTS = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'laptop-1280', width: 1280, height: 800 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-375', width: 375, height: 812 },
]

test.describe('Responsive Layout & Visual QA', () => {
  for (const vp of VIEWPORTS) {
    test(`renders cleanly without overflow or console errors at ${vp.width}x${vp.height}`, async ({
      page,
    }) => {
      const consoleErrors: string[] = []
      const failedRequests: string[] = []

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text())
        }
      })
      page.on('pageerror', (err) => {
        consoleErrors.push(err.message)
      })
      page.on('response', (res) => {
        if (res.status() >= 500) {
          failedRequests.push(`${res.status()} ${res.url()}`)
        }
      })

      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

      // Verify 3D HeroCore canvas renders
      await expect(page.locator('#hero canvas')).toBeVisible({ timeout: 10000 })

      // Verify zero horizontal overflow at top
      const overflowTop = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      )
      expect(overflowTop).toBe(false)

      await page.screenshot({ path: `qa-screenshots/${vp.name}-hero.png` })

      // Test mobile menu on 375px viewport
      if (vp.width < 768) {
        const menuBtn = page.getByRole('button', { name: /Open navigation menu/i })
        await expect(menuBtn).toBeVisible()
        await menuBtn.click()
        await expect(page.locator('#mobile-nav')).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(page.locator('#mobile-nav')).toBeHidden()
      }

      // Scroll through sections and verify no horizontal overflow
      await page.locator('#problem').scrollIntoViewIfNeeded()
      await page.waitForTimeout(300)
      if (vp.name === 'laptop-1280') {
        await page.screenshot({ path: `qa-screenshots/${vp.name}-problem.png` })
      }

      await page.locator('#demo').scrollIntoViewIfNeeded()
      await page.waitForTimeout(300)
      if (vp.name === 'desktop-1440' || vp.name === 'mobile-375') {
        await page.screenshot({ path: `qa-screenshots/${vp.name}-workbench.png` })
      }

      const overflowBottom = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      )
      expect(overflowBottom).toBe(false)

      expect(consoleErrors).toEqual([])
      expect(failedRequests).toEqual([])
    })
  }
})

test.describe('Full Customer Journey (Live Atlas + Gemini)', () => {
  test('register, login, create conversation, receive Gemini RAG reply, open citation, create ticket, and persist across reload', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })

    const ts = Date.now()
    const email = `pw-e2e-${ts}@kairo-e2e.test`
    const password = 'PlaywrightPass123!'

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

    const demo = page.locator('#demo')
    await demo.scrollIntoViewIfNeeded()

    // 1. Register
    await demo.getByRole('button', { name: 'Register' }).click()
    await demo.getByLabel('Full Name').fill(`PW User ${ts}`)
    await demo.getByLabel('Email Address').fill(email)
    await demo.getByLabel('Password').fill(password)
    await demo.getByRole('button', { name: /Create Account/i }).click()

    await expect(demo.getByRole('button', { name: /Sign Out/i })).toBeVisible({
      timeout: 15000,
    })

    // 2. Logout and Login
    await demo.getByRole('button', { name: /Sign Out/i }).click()
    await expect(demo.getByRole('button', { name: /Sign In to Workbench/i })).toBeVisible()

    await demo.getByLabel('Email Address').fill(email)
    await demo.getByLabel('Password').fill(password)
    await demo.getByRole('button', { name: /Sign In to Workbench/i }).click()

    await expect(demo.getByRole('button', { name: /Sign Out/i })).toBeVisible({
      timeout: 15000,
    })

    // 3. Create conversation
    await demo.getByRole('button', { name: /^New$/i }).click()
    await demo.getByLabel('New conversation title').fill(`PW Webhook Check ${ts}`)
    await demo.getByRole('button', { name: /^Create$/i }).click()

    // 4. Send question covered by Atlas KB & receive real Gemini answer
    await demo
      .getByLabel('Send a customer support message')
      .fill('What is the webhook rate limit on the Scale plan?')
    await demo.getByRole('button', { name: /^Send$/i }).click()

    const log = demo.getByRole('log')
    await expect(log).toContainText(/5,000|5000/, { timeout: 25000 })
    await expect(log).toContainText(/EVIDENCE: sufficient/i)

    // 5. Open citation
    const citationBtn = log.getByRole('button', { name: /Scale Plan Webhook Rate Limits/i }).first()
    await expect(citationBtn).toBeVisible()
    await citationBtn.click()
    await expect(demo.getByText(/Cited Article/i)).toBeVisible({ timeout: 10000 })

    // 6. Create ticket
    await demo.getByRole('button', { name: /^Tickets$/i }).click()
    await demo.getByRole('button', { name: /New Ticket/i }).click()
    await demo.getByLabel('Ticket subject').fill(`PW Ticket ${ts}`)
    await demo.getByLabel('Ticket description').fill('Created during Playwright browser QA.')
    await demo.getByRole('button', { name: /Submit Ticket/i }).click()

    await expect(demo.getByText(`PW Ticket ${ts}`)).toBeVisible({ timeout: 10000 })
    await page.screenshot({ path: 'qa-screenshots/journey-workbench-live.png' })

    // 7. Refresh page and verify persistence
    await page.reload()
    await page.locator('#demo').scrollIntoViewIfNeeded()
    await expect(page.locator('#demo').getByRole('button', { name: /Sign Out/i })).toBeVisible({
      timeout: 15000,
    })
    await expect(page.locator('#demo').getByRole('log')).toContainText(/5,000|5000/, {
      timeout: 15000,
    })
    await expect(page.locator('#demo').getByText(`PW Ticket ${ts}`)).toBeVisible({
      timeout: 15000,
    })

    expect(consoleErrors).toEqual([])
  })
})

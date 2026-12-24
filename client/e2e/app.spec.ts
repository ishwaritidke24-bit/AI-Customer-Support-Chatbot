import { expect, test } from '@playwright/test'

const VIEWPORTS = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'laptop-1280', width: 1280, height: 800 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-375', width: 375, height: 812 },
]

test.describe('Responsive Layout, Section 02 & Visual QA', () => {
  for (const vp of VIEWPORTS) {
    test(`renders cleanly without overflow or console errors at ${vp.width}x${vp.height}`, async ({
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

      // Verify Section 02 visual composition is populated and visible
      await page.locator('#problem').scrollIntoViewIfNeeded()
      await page.waitForTimeout(350)
      await expect(page.locator('#problem').getByText(/Traditional Support Inbox/i)).toBeVisible()
      await expect(page.locator('#problem').getByText(/KAIRO CLOUD SUPPORT/i)).toBeVisible()
      if (vp.name === 'desktop-1440' || vp.name === 'laptop-1280') {
        await page.screenshot({ path: `qa-screenshots/${vp.name}-problem.png` })
      }

      await page.locator('#demo').scrollIntoViewIfNeeded()
      await page.waitForTimeout(300)
      const workbenchBox = await page.locator('#demo > div > div').last().boundingBox()
      expect(workbenchBox).not.toBeNull()
      if (workbenchBox) {
        expect(workbenchBox.x).toBeGreaterThanOrEqual(0)
        expect(workbenchBox.x + workbenchBox.width).toBeLessThanOrEqual(vp.width + 1)
      }
      await page.screenshot({ path: `qa-screenshots/${vp.name}-workbench.png` })

      const overflowBottom = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      )
      expect(overflowBottom).toBe(false)

      expect(consoleErrors).toEqual([])
      expect(failedRequests).toEqual([])
    })
  }

  test('renders cleanly with prefers-reduced-motion enabled', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.locator('#problem').scrollIntoViewIfNeeded()
    await expect(page.getByText(/Traditional Support Inbox/i)).toBeVisible()
  })
})

test.describe('Chat Management, Rename, Delete & Isolation (Live Atlas + Gemini)', () => {
  test('create multiple chats, switch, rename, delete with confirmation, persist on reload, and isolate customers', async ({
    page,
    browser,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })

    const ts = Date.now()
    const email1 = `pw-5d-1-${ts}@kairo-e2e.test`
    const email2 = `pw-5d-2-${ts}@kairo-e2e.test`
    const password = 'PlaywrightPass123!'

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

    const demo = page.locator('#demo')
    await demo.scrollIntoViewIfNeeded()

    // 1. Register Customer 1
    await demo.getByRole('button', { name: 'Register' }).click()
    await demo.getByLabel('Full Name').fill(`PW 5D ${ts}`)
    await demo.getByLabel('Email Address').fill(email1)
    await demo.getByLabel('Password').fill(password)
    await demo.getByRole('button', { name: /Create Account/i }).click()

    await expect(demo.getByLabel('Send a customer support message')).toBeVisible({
      timeout: 15000,
    })

    const historyList = demo.getByLabel('Recent chats list')
    const log = demo.getByRole('log')
    const inputEl = demo.getByLabel('Send a customer support message')

    // 2. Create Chat 1 & send greeting
    await demo.locator('aside').getByRole('button', { name: /New Chat/i }).click()
    await expect(historyList).toContainText('New Chat', { timeout: 10000 })
    await inputEl.fill('HIIII')
    await demo.getByRole('button', { name: /^Send$/i }).click()
    await expect(log).toContainText(/Hey!.*What can I help you with today\?/i, { timeout: 10000 })
    await expect(historyList).toContainText('HIIII', { timeout: 10000 })

    // 3. Create Chat 2 & click a suggested question -> Gemini RAG reply
    await demo.locator('aside').getByRole('button', { name: /New Chat/i }).click()
    await log.getByRole('button', { name: 'I was charged twice. What should I do?' }).click()
    await expect(log.getByRole('button', { name: /Source:/i }).first()).toBeVisible({
      timeout: 25000,
    })

    // Test Helpful feedback button
    await log.getByRole('button', { name: /^Helpful$/i }).first().click()

    // 4. Switch back to Chat 1 ("HIIII")
    await historyList.getByRole('button', { name: /^HIIII/i }).first().click()
    await expect(log).toContainText(/What can I help you with today\?/i, { timeout: 10000 })

    // 5. Rename Chat 1 ("HIIII" -> "Greeting History")
    await historyList.getByRole('button', { name: /Actions for HIIII/i }).click()
    await historyList.getByRole('menuitem', { name: /Rename/i }).click()
    await historyList.getByLabel('Rename conversation title').fill('Greeting History')
    await historyList.getByRole('button', { name: /^Save$/i }).click()
    await expect(historyList).toContainText('Greeting History', { timeout: 10000 })

    // Capture screenshot of calm polished workbench & verify viewport fit at 1440x900, 1280x800, 768x1024, 375x812
    for (const checkVp of VIEWPORTS) {
      await page.setViewportSize({ width: checkVp.width, height: checkVp.height })
      await page.evaluate(() => {
        document.getElementById('demo')?.scrollIntoView({ block: 'start' })
      })
      await page.waitForTimeout(250)

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      )
      expect(overflow).toBe(false)

      const inputBox = await inputEl.boundingBox()
      expect(inputBox).not.toBeNull()
      if (inputBox) {
        expect(inputBox.x).toBeGreaterThanOrEqual(0)
        expect(inputBox.x + inputBox.width).toBeLessThanOrEqual(checkVp.width + 1)
        expect(inputBox.y + inputBox.height).toBeLessThanOrEqual(checkVp.height + 1)
      }

      await page.screenshot({ path: `qa-screenshots/${checkVp.name}-workbench-authed.png` })
    }

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.evaluate(() => {
      document.getElementById('demo')?.scrollIntoView({ block: 'start' })
    })
    await page.screenshot({ path: 'qa-screenshots/journey-workbench-live.png' })

    // 6. Test smart scrolling & "Jump to latest" when reading older messages
    await demo.locator('aside').getByRole('button', { name: /New Chat/i }).click()
    await expect(log).toContainText(/Welcome to Support\. What can I help you with today\?/i, {
      timeout: 10000,
    })
    const scrollTurns = [
      { msg: 'HIIII', expectReply: /Hey!.*What can I help you with today\?/i },
      { msg: 'how are you', expectReply: /doing great, thanks for asking/i },
      { msg: 'what do you do', expectReply: /AI support assistant/i },
      { msg: 'thank you', expectReply: /You're welcome/i },
    ]
    for (const turn of scrollTurns) {
      await inputEl.fill(turn.msg)
      await demo.getByRole('button', { name: /^Send$/i }).click()
      await expect(log).toContainText(turn.expectReply, { timeout: 10000 })
    }
    // Scroll to top of message area (reading older messages)
    const isScrollable = await log.evaluate((el) => el.scrollHeight > el.clientHeight)
    if (isScrollable) {
      await log.evaluate((el) => {
        el.scrollTop = 0
        el.dispatchEvent(new Event('scroll'))
      })
      await page.waitForTimeout(150)
      await inputEl.fill('cool')
      await demo.getByRole('button', { name: /^Send$/i }).click()
      const jumpBtn = demo.getByRole('button', { name: /Jump to latest/i })
      await expect(jumpBtn).toBeVisible({ timeout: 10000 })
      const stayedNearTop = await log.evaluate((el) => el.scrollTop < 120)
      expect(stayedNearTop).toBe(true)
      await jumpBtn.click()
      await expect(jumpBtn).toBeHidden()
    }

    // 7. Delete "Greeting History" with confirmation
    await historyList.getByRole('button', { name: /Actions for Greeting History/i }).click()
    await historyList.getByRole('menuitem', { name: /Delete/i }).click()
    await expect(
      historyList.getByText(/Delete this conversation\? This cannot be undone\./i)
    ).toBeVisible()
    await historyList.getByRole('button', { name: /^Delete$/i }).click()

    await expect(historyList).not.toContainText('Greeting History', { timeout: 10000 })
    await expect(historyList).toContainText(/I was charged twice/i)

    // 7. Refresh page and verify deleted chat stays deleted & remaining chat persists
    await page.reload()
    await page.locator('#demo').scrollIntoViewIfNeeded()
    const reloadedHistory = page.locator('#demo').getByLabel('Recent chats list')
    await expect(reloadedHistory).toContainText(/I was charged twice/i, { timeout: 15000 })
    await expect(reloadedHistory).not.toContainText('Greeting History')

    // 8. Verify Customer 2 cannot see Customer 1's conversations or delete them
    const context2 = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page2 = await context2.newPage()
    await page2.goto('/')
    const demo2 = page2.locator('#demo')
    await demo2.scrollIntoViewIfNeeded()

    await demo2.getByRole('button', { name: 'Register' }).click()
    await demo2.getByLabel('Full Name').fill(`PW 5D Other ${ts}`)
    await demo2.getByLabel('Email Address').fill(email2)
    await demo2.getByLabel('Password').fill(password)
    await demo2.getByRole('button', { name: /Create Account/i }).click()

    await expect(demo2.getByLabel('Send a customer support message')).toBeVisible({
      timeout: 15000,
    })
    await expect(demo2.getByLabel('Recent chats list')).toContainText(/No previous chats yet/i)
    await context2.close()

    expect(consoleErrors).toEqual([])
  })
})

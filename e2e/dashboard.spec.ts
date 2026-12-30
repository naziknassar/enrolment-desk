import { expect, test } from '@playwright/test'
import { en, expectAccessible, signIn } from './helpers'

test('an administrator records a payment and gets a receipt', async ({ page }) => {
  await signIn(page)
  await page.getByRole('link', { name: en.nav.students, exact: true }).click()
  await page.getByLabel(en.students.searchLabel).fill('STU-0001')
  await page.getByRole('row').filter({ hasText: 'STU-0001' }).getByRole('link').click()

  await page.getByRole('button', { name: en.student.addPayment }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Amount (USD)').fill('12.34')
  await dialog.getByRole('button', { name: en.common.save }).click()
  await expect(page.getByText(en.student.paymentSaved)).toBeVisible()

  await page.getByRole('link', { name: /Receipt for \$12\.34/ }).click()
  await expect(page.getByRole('heading', { name: en.receipt.title })).toBeVisible()
  await expect(page.getByRole('article')).toContainText('$12.34')
})

test('a view-only user cannot change or see private details', async ({ page }) => {
  await signIn(page, 'viewer')
  await expect(page.getByRole('link', { name: en.nav.users })).toHaveCount(0)

  await page.goto('/students/1')
  await expect(page.getByText('•').first()).toBeVisible()
  await expect(page.getByRole('button', { name: en.student.addPayment })).toHaveCount(0)

  await page.goto('/users')
  await expect(page).toHaveURL(/\/students/)
})

test('a reminder is previewed, recorded and not offered for sending in the demo', async ({ page }) => {
  await signIn(page)
  await page.goto('/students?fee=overdue&sort=overdue&dir=desc')
  await page.getByRole('table').getByRole('link').first().click()
  await page.getByRole('button', { name: en.reminders.one }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText(en.reminders.previewOnly)
  await expectAccessible(page)
  await dialog.getByRole('button', { name: en.reminders.record }).click()
  await expect(page.getByText('Previewed, not sent: 1. Skipped: 0.')).toBeVisible()
  await expect(page.getByText(/Previewed a reminder to/)).toBeVisible()
})

test('a demo visitor is told what is locked and how to get in touch', async ({ page }) => {
  await signIn(page)
  await expect(page.getByRole('link', { name: en.demo.contact })).toBeVisible()
  await page.goto('/students/1')
  await expect(page.getByRole('button', { name: en.common.delete, exact: true })).toBeDisabled()
  await expect(page.getByText(en.errors.demoLocked)).toBeVisible()
  await page.goto('/programs')
  await expect(page.getByRole('button', { name: en.programs.add })).toBeDisabled()
  await expectAccessible(page)
})

test('the chosen theme survives a reload', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: en.theme.dark }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('the app still opens without a connection', async ({ page, context }) => {
  await signIn(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('link', { name: en.app.name })).toBeVisible()
  await expect(page.getByText(en.app.offline)).toBeVisible()
})

for (const theme of ['light', 'dark'] as const) {
  test(`main screens pass accessibility checks in ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await page.goto('/login')
    await expect(page.getByRole('button', { name: en.login.demoAdmin })).toBeVisible()
    await expectAccessible(page)

    await signIn(page)
    await expect(page.getByRole('heading', { name: en.dashboard.recent })).toBeVisible()
    await expectAccessible(page)

    for (const path of ['/students', '/students/1', '/students/new', '/programs']) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expectAccessible(page)
    }
  })
}

import { expect, test } from '@playwright/test'
import { en, expectAccessible, signIn } from './helpers'

const APPLY = 'http://localhost:4200'

test('programmes are in the HTML the server sends', async ({ request }) => {
  const html = await (await request.get(APPLY)).text()
  expect(html).toContain('Software Engineering')
})

test('an unknown programme gets its own not-found page', async ({ page }) => {
  const response = await page.goto(`${APPLY}/apply/zz`)
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: en.notFound.title })).toBeVisible()
})

test('an application appears on an open dashboard without a reload', async ({ page, browser }) => {
  await signIn(page)
  await page.goto('/students?sort=studentNo&dir=desc')
  await expect(page.getByRole('table')).toBeVisible()

  const visitor = await browser.newContext()
  const applicant = await visitor.newPage()
  await applicant.goto(`${APPLY}/apply/se`)
  await expectAccessible(applicant)
  await applicant.getByRole('button', { name: en.apply.sample }).click()
  await applicant.getByRole('button', { name: en.apply.submit }).click()
  await expect(applicant.getByRole('heading', { name: en.apply.doneTitle })).toBeVisible()

  await expect(page.getByRole('link', { name: 'Sample Applicant' }).first()).toBeVisible()
  await visitor.close()
})

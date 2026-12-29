import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import en from '../src/i18n/en'

export { en }

export async function signIn(page: Page, role: 'admin' | 'viewer' = 'admin') {
  await page.goto('/login')
  const name = role === 'admin' ? en.login.demoAdmin : en.login.demoViewer
  await page.getByRole('button', { name }).click()
  await expect(page.getByRole('heading', { level: 1, name: en.dashboard.title })).toBeVisible()
}

export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  const found = violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)
  expect(found).toEqual([])
}

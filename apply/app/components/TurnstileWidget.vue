<script setup lang="ts">
import { config } from '@/config'
import { useTheme } from '@/composables/useTheme'
import { errorText } from '@/i18n'

interface Turnstile {
  render: (element: HTMLElement, options: Record<string, unknown>) => string
  reset: (id: string) => void
  remove: (id: string) => void
}

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

/** Empty until the visitor passes, and again when the pass expires. */
const token = defineModel<string>({ required: true })

const element = useTemplateRef<HTMLElement>('element')
const { theme } = useTheme()
const failed = ref(false)
let widget: string | undefined

const turnstile = () => (window as unknown as { turnstile?: Turnstile }).turnstile

function render() {
  const api = turnstile()
  if (!api || !element.value || widget) return
  widget = api.render(element.value, {
    sitekey: config.turnstileSiteKey,
    theme: theme.value === 'system' ? 'auto' : theme.value,
    callback: (value: string) => (token.value = value),
    'expired-callback': () => (token.value = ''),
    'error-callback': () => (failed.value = true),
  })
}

useHead({ script: [{ src: SCRIPT, async: true, defer: true, onload: render }] })
// The script is already there when coming back to the form.
onMounted(render)
onBeforeUnmount(() => {
  if (widget) turnstile()?.remove(widget)
})

defineExpose({
  /** A token works once, so ask for a new one after a failed submit. */
  reset: () => {
    token.value = ''
    if (widget) turnstile()?.reset(widget)
  },
})
</script>

<template>
  <div>
    <div ref="element" />
    <p v-if="failed" class="text-sm text-danger" role="alert">{{ errorText('captcha') }}</p>
  </div>
</template>

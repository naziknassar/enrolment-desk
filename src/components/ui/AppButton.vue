<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import { RouterLink } from 'vue-router'

const {
  variant = 'secondary',
  type = 'button',
  to,
  href,
} = defineProps<{
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  type?: 'button' | 'submit'
  to?: RouteLocationRaw
  /** For another site. Use `to` for a page of this app. */
  href?: string
}>()

const variants = {
  primary: 'bg-brand text-on-brand hover:bg-brand-strong',
  secondary: 'border border-line bg-surface text-ink hover:bg-sunken',
  danger: 'border border-line bg-surface text-danger hover:bg-danger-soft',
  ghost: 'text-muted hover:bg-sunken hover:text-ink',
}
</script>

<template>
  <component
    :is="to ? RouterLink : href ? 'a' : 'button'"
    :to="to"
    :href="href"
    :type="to || href ? undefined : type"
    class="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium motion-safe:transition-colors disabled:cursor-default disabled:opacity-60"
    :class="variants[variant]"
  >
    <slot />
  </component>
</template>

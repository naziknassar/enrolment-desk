<script setup lang="ts">
import { Monitor, Moon, Sun } from '@lucide/vue'
import { THEMES, useTheme } from '@/composables/useTheme'
import { useT } from '@/i18n'

const { theme } = useTheme()
const t = useT()
const icons = { system: Monitor, light: Sun, dark: Moon }
</script>

<template>
  <div class="inline-flex rounded-lg border border-line p-0.5" role="group" :aria-label="t('theme.label')">
    <button
      v-for="option in THEMES"
      :key="option"
      type="button"
      class="cursor-pointer rounded-md p-1.5"
      :class="theme === option ? 'bg-sunken text-ink' : 'text-muted'"
      :aria-pressed="theme === option"
      :aria-label="t(`theme.${option}`)"
      :title="t(`theme.${option}`)"
      @click="theme = option"
    >
      <component :is="icons[option]" :size="16" aria-hidden="true" />
    </button>
  </div>
</template>

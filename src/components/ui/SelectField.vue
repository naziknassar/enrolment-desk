<script setup lang="ts">
import { Check, ChevronDown } from '@lucide/vue'
import {
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
} from 'reka-ui'
import { computed } from 'vue'
import { useT } from '@/i18n'
import FormField from './FormField.vue'

const model = defineModel<string>({ required: true })

defineProps<{
  label: string
  options: { value: string; label: string }[]
  error?: string
}>()

const t = useT()

// The list cannot hold an empty value, so "no choice" travels as a placeholder token.
const NONE = '__none'
const selected = computed({
  get: () => model.value || NONE,
  set: (value) => (model.value = value === NONE ? '' : value),
})
</script>

<template>
  <FormField v-slot="field" :label="label" :error="error">
    <SelectRoot v-model="selected">
      <SelectTrigger
        :id="field.id"
        class="control flex cursor-pointer items-center justify-between gap-2"
        :aria-invalid="field.invalid"
        :aria-describedby="field.describedBy"
      >
        <SelectValue :placeholder="t('common.select')" />
        <ChevronDown :size="16" class="shrink-0 text-muted" aria-hidden="true" />
      </SelectTrigger>
      <SelectPortal>
        <SelectContent
          position="popper"
          :side-offset="4"
          class="popover max-h-64 min-w-(--reka-select-trigger-width)"
        >
          <SelectViewport>
            <SelectItem
              v-for="option in options"
              :key="option.value"
              :value="option.value || NONE"
              class="flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm outline-none data-[highlighted]:bg-sunken"
            >
              <SelectItemText>{{ option.label }}</SelectItemText>
              <SelectItemIndicator><Check :size="16" aria-hidden="true" /></SelectItemIndicator>
            </SelectItem>
          </SelectViewport>
        </SelectContent>
      </SelectPortal>
    </SelectRoot>
  </FormField>
</template>

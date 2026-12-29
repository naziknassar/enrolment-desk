<script setup lang="ts">
import type { FeeStatus, StudentStatus } from '@shared/types'
import { computed } from 'vue'
import { useT } from '@/i18n'

const props = defineProps<{ status?: StudentStatus; fee?: FeeStatus | 'overdue' }>()
const t = useT()

const tones = {
  neutral: 'bg-sunken text-muted',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
}

const badge = computed(() => {
  if (props.fee) {
    const tone = (
      { paid: 'success', partial: 'warning', unpaid: 'neutral', overdue: 'danger' } as const
    )[props.fee]
    return { tone, label: t(`feeStatuses.${props.fee}`) }
  }
  const status = props.status ?? 'applied'
  const tone = (
    { applied: 'warning', enrolled: 'success', completed: 'neutral', withdrawn: 'danger' } as const
  )[status]
  return { tone, label: t(`statuses.${status}`) }
})
</script>

<template>
  <span
    class="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
    :class="tones[badge.tone]"
  >
    {{ badge.label }}
  </span>
</template>

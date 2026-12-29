<script setup lang="ts">
import type { Activity } from '@shared/types'
import { RouterLink } from 'vue-router'
import { useT } from '@/i18n'
import { formatDateTime, formatMoney } from '@/lib/format'

const { items, linked = false } = defineProps<{ items: Activity[]; linked?: boolean }>()

const t = useT()

const sentence = (entry: Activity) =>
  t(`activity.actions.${entry.action}`, {
    subject: entry.subject,
    amount: formatMoney(entry.amountCents ?? 0),
  })

// Demo sessions have no person behind them, only a role.
const actor = (entry: Activity) => {
  if (entry.action === 'studentApplied') return t('activity.applicant')
  if (entry.actorName === 'schedule') return t('activity.schedule')
  return entry.actorName === entry.actorRole ? t(`roles.${entry.actorRole}`) : entry.actorName
}

const changed = (entry: Activity) =>
  entry.fields.map((field) => t(`fields.${field}` as 'fields.email')).join(', ')
</script>

<template>
  <p v-if="!items.length" class="text-sm text-muted">{{ t('activity.empty') }}</p>
  <ul v-else class="divide-y divide-line">
    <li v-for="entry in items" :key="entry.id" class="py-2 text-sm">
      <component
        :is="linked && entry.studentId && entry.action !== 'studentDeleted' ? RouterLink : 'span'"
        :to="{ name: 'student', params: { id: entry.studentId ?? 0 } }"
        class="font-medium [a&]:hover:underline"
      >
        {{ sentence(entry) }}
      </component>
      <span v-if="entry.fields.length" class="block text-muted">
        {{ t('activity.changed', { fields: changed(entry) }) }}
      </span>
      <span class="block text-muted">
        {{ t('activity.by', { name: actor(entry), time: formatDateTime(entry.at) }) }}
      </span>
    </li>
  </ul>
</template>

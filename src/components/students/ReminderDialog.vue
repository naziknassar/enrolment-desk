<script setup lang="ts">
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import StateBlock from '@/components/ui/StateBlock.vue'
import { useData } from '@/composables/useData'
import { useReminders } from '@/composables/useReminders'
import { useT } from '@/i18n'
import { formatDateTime } from '@/lib/format'
import { queries } from '@/queries'

const open = defineModel<boolean>('open', { required: true })
const { studentId } = defineProps<{ studentId: number }>()

const t = useT()
// Mounted only while open, so the preview is read when it is wanted.
const { data: preview, error, loading, run } = useData(...queries.reminder(studentId))
const { busy, send } = useReminders()

async function confirm() {
  await send(studentId)
  open.value = false
}
</script>

<template>
  <AppDialog v-model:open="open" :title="t('reminders.title')">
    <StateBlock :loading="loading && !preview" :error="error" @retry="run">
      <template v-if="preview">
        <p
          v-if="!preview.canSend"
          class="mb-3 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning"
        >
          {{ t('reminders.previewOnly') }}
        </p>
        <dl class="mb-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt class="text-muted">{{ t('reminders.to') }}</dt>
          <dd class="break-all">{{ preview.to }}</dd>
          <dt class="text-muted">{{ t('reminders.subject') }}</dt>
          <dd>{{ preview.subject }}</dd>
        </dl>
        <p class="rounded-lg bg-sunken p-3 text-sm whitespace-pre-line">{{ preview.body }}</p>
        <p v-if="preview.lastRemindedAt" class="mt-3 text-sm text-muted">
          {{ t('reminders.last', { date: formatDateTime(preview.lastRemindedAt) }) }}
        </p>
        <div class="mt-4 flex justify-end gap-2">
          <AppButton @click="open = false">{{ t('common.cancel') }}</AppButton>
          <AppButton variant="primary" :disabled="busy" @click="confirm">
            {{ t(preview.canSend ? 'reminders.send' : 'reminders.record') }}
          </AppButton>
        </div>
      </template>
    </StateBlock>
  </AppDialog>
</template>

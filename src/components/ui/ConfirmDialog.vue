<script setup lang="ts">
import { useT } from '@/i18n'
import AppButton from './AppButton.vue'
import AppDialog from './AppDialog.vue'

const open = defineModel<boolean>('open', { required: true })

defineProps<{
  title: string
  description: string
  busy?: boolean
  /** Defaults to a delete button. */
  confirmLabel?: string
}>()
defineEmits<{ confirm: [] }>()

const t = useT()
</script>

<template>
  <AppDialog v-model:open="open" :title="title" :description="description">
    <div class="flex justify-end gap-2">
      <AppButton @click="open = false">{{ t('common.cancel') }}</AppButton>
      <AppButton
        :variant="confirmLabel ? 'primary' : 'danger'"
        :disabled="busy"
        @click="$emit('confirm')"
      >
        {{ confirmLabel ?? t('common.delete') }}
      </AppButton>
    </div>
  </AppDialog>
</template>

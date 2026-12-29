<script setup lang="ts">
import { useId } from 'vue'
import { errorText, useT } from '@/i18n'

defineProps<{ label: string; error?: string; optional?: boolean }>()

const t = useT()
const id = useId()
const labelId = `${id}-label`
const errorId = `${id}-error`
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <label :id="labelId" :for="id" class="text-sm font-medium">
      {{ label }}
      <span v-if="optional" class="font-normal text-muted">({{ t('common.optional') }})</span>
    </label>
    <slot
      :id="id"
      :label-id="labelId"
      :described-by="error ? errorId : undefined"
      :invalid="error ? true : undefined"
    />
    <p v-if="error" :id="errorId" class="text-sm text-danger">{{ errorText(error) }}</p>
  </div>
</template>

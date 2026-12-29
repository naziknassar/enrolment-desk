<script setup lang="ts">
import { DEFAULT_INSTALMENTS } from '@shared/constants'
import { programSchema } from '@shared/schemas'
import type { Program } from '@shared/types'
import { reactive, watch } from 'vue'
import { api } from '@/api'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import TextField from '@/components/ui/TextField.vue'
import { useForm } from '@/composables/useForm'
import { config } from '@/config'
import { useT } from '@/i18n'
import { toCents } from '@/lib/format'
import { useToastStore } from '@/stores/toasts'

const open = defineModel<boolean>('open', { required: true })
/** The programme to change, or null to add one. */
const { program } = defineProps<{ program: Program | null }>()

const t = useT()
const toasts = useToastStore()
const { errors, saving, submit } = useForm()
const form = reactive({ code: '', name: '', fee: '', instalments: '' })

watch(open, (isOpen) => {
  if (!isOpen) return
  Object.assign(form, {
    code: program?.code ?? '',
    name: program?.name ?? '',
    fee: program ? String(program.feeCents / 100) : '',
    instalments: String(program?.instalments ?? DEFAULT_INSTALMENTS),
  })
  errors.value = {}
})

const save = () =>
  submit(programSchema, { ...form, feeCents: toCents(form.fee) || 0 }, async (input) => {
    if (program) await api.updateProgram(program.code, input)
    else await api.createProgram(input)
    toasts.push(t('programs.saved'))
    open.value = false
  })
</script>

<template>
  <AppDialog
    v-model:open="open"
    :title="t(program ? 'programs.edit' : 'programs.add')"
    :description="t('programs.note')"
  >
    <form class="flex flex-col gap-4" novalidate @submit.prevent="save">
      <TextField v-if="!program" v-model="form.code" :label="t('fields.code')" :error="errors.code" />
      <TextField v-model="form.name" :label="t('fields.name')" :error="errors.name" />
      <TextField
        v-model="form.fee"
        inputmode="decimal"
        :label="t('fields.fee', { currency: config.currency })"
        :error="errors.feeCents"
      />
      <TextField
        v-model="form.instalments"
        inputmode="numeric"
        :label="t('fields.instalments')"
        :error="errors.instalments"
      />
      <div class="flex justify-end gap-2">
        <AppButton @click="open = false">{{ t('common.cancel') }}</AppButton>
        <AppButton type="submit" variant="primary" :disabled="saving">{{ t('common.save') }}</AppButton>
      </div>
    </form>
  </AppDialog>
</template>

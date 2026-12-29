<script setup lang="ts">
import { getLocalTimeZone, today } from '@internationalized/date'
import { PAYMENT_METHODS } from '@shared/constants'
import { paymentSchema } from '@shared/schemas'
import { reactive, watch } from 'vue'
import { api } from '@/api'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import DateField from '@/components/ui/DateField.vue'
import SelectField from '@/components/ui/SelectField.vue'
import TextField from '@/components/ui/TextField.vue'
import { useForm } from '@/composables/useForm'
import { config } from '@/config'
import { useT } from '@/i18n'
import { toCents } from '@/lib/format'
import { useToastStore } from '@/stores/toasts'

const open = defineModel<boolean>('open', { required: true })
const { studentId } = defineProps<{ studentId: number }>()

const t = useT()
const toasts = useToastStore()
const { errors, saving, submit } = useForm()

const blank = () => ({
  amount: '',
  paidOn: today(getLocalTimeZone()).toString(),
  method: 'cash' as string,
  reference: '',
  note: '',
})
const form = reactive(blank())
const methodOptions = PAYMENT_METHODS.map((v) => ({ value: v, label: t(`methods.${v}`) }))

watch(open, (isOpen) => {
  if (!isOpen) return
  Object.assign(form, blank())
  errors.value = {}
})

const save = () =>
  submit(paymentSchema, { ...form, amountCents: toCents(form.amount) || 0 }, async (input) => {
    await api.addPayment(studentId, input)
    toasts.push(t('student.paymentSaved'))
    open.value = false
  })
</script>

<template>
  <AppDialog v-model:open="open" :title="t('student.addPayment')">
    <form class="flex flex-col gap-4" novalidate @submit.prevent="save">
      <TextField
        v-model="form.amount"
        inputmode="decimal"
        :label="t('fields.amount', { currency: config.currency })"
        :error="errors.amountCents"
      />
      <DateField v-model="form.paidOn" :label="t('fields.paidOn')" :error="errors.paidOn" />
      <SelectField
        v-model="form.method"
        :label="t('fields.method')"
        :options="methodOptions"
        :error="errors.method"
      />
      <TextField
        v-model="form.reference"
        optional
        :label="t('fields.reference')"
        :error="errors.reference"
      />
      <TextField v-model="form.note" optional :label="t('fields.note')" :error="errors.note" />
      <div class="flex justify-end gap-2">
        <AppButton @click="open = false">{{ t('common.cancel') }}</AppButton>
        <AppButton type="submit" variant="primary" :disabled="saving">{{ t('common.save') }}</AppButton>
      </div>
    </form>
  </AppDialog>
</template>

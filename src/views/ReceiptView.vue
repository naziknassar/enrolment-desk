<script setup lang="ts">
import { ArrowLeft, Printer } from '@lucide/vue'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import StateBlock from '@/components/ui/StateBlock.vue'
import { useData } from '@/composables/useData'
import { config } from '@/config'
import { useT } from '@/i18n'
import { formatDate, formatMoney } from '@/lib/format'
import { queries } from '@/queries'

const t = useT()
const route = useRoute()
const id = Number(route.params.id)

const { data: student, error, loading, run } = useData(...queries.student(id))
const payment = computed(() =>
  student.value?.payments.find((p) => p.id === Number(route.params.paymentId)),
)

/** Totals as they stood when this payment was made, so an old receipt never changes. */
const paidToDate = computed(() => {
  const current = payment.value
  if (!current) return 0
  return (student.value?.payments ?? [])
    .filter((p) => p.paidOn < current.paidOn || (p.paidOn === current.paidOn && p.id <= current.id))
    .reduce((sum, p) => sum + p.amountCents, 0)
})

const print = () => window.print()
</script>

<template>
  <div class="mx-auto max-w-xl">
    <div class="mb-4 flex justify-between gap-2 print:hidden">
      <AppButton variant="ghost" :to="{ name: 'student', params: { id } }">
        <ArrowLeft :size="16" aria-hidden="true" />{{ student?.firstName }} {{ student?.lastName }}
      </AppButton>
      <AppButton v-if="payment" variant="primary" @click="print">
        <Printer :size="16" aria-hidden="true" />{{ t('receipt.print') }}
      </AppButton>
    </div>

    <StateBlock :loading="loading" :error="error" @retry="run">
      <p v-if="!student || !payment" class="card text-center">{{ t('receipt.missing') }}</p>
      <article v-else class="card">
        <header class="mb-4 border-b border-line pb-3">
          <p class="text-xl font-semibold">{{ config.instituteName }}</p>
          <h1 class="text-muted">{{ t('receipt.title') }}</h1>
        </header>
        <dl class="grid grid-cols-2 gap-y-2 text-sm">
          <dt class="text-muted">{{ t('receipt.number') }}</dt>
          <dd class="text-right">{{ payment.receiptNo }}</dd>
          <dt class="text-muted">{{ t('receipt.date') }}</dt>
          <dd class="text-right">{{ formatDate(payment.paidOn) }}</dd>
          <dt class="text-muted">{{ t('receipt.receivedFrom') }}</dt>
          <dd class="text-right">
            {{ student.firstName }} {{ student.lastName }} ({{ student.studentNo }})
          </dd>
          <dt class="text-muted">{{ t('fields.programCode') }}</dt>
          <dd class="text-right">{{ student.programName }}</dd>
          <dt class="text-muted">{{ t('fields.method') }}</dt>
          <dd class="text-right">
            {{ [t(`methods.${payment.method}`), payment.reference].filter(Boolean).join(' · ') }}
          </dd>
        </dl>
        <p class="my-4 flex justify-between border-y border-line py-3 text-lg font-semibold">
          <span>{{ t('receipt.total') }}</span>
          <span class="tabular-nums">{{ formatMoney(payment.amountCents) }}</span>
        </p>
        <dl class="grid grid-cols-2 gap-y-1 text-sm">
          <dt class="text-muted">{{ t('receipt.fee') }}</dt>
          <dd class="text-right tabular-nums">{{ formatMoney(student.feeCents) }}</dd>
          <dt class="text-muted">{{ t('receipt.paidToDate') }}</dt>
          <dd class="text-right tabular-nums">{{ formatMoney(paidToDate) }}</dd>
          <dt class="text-muted">{{ t('receipt.balance') }}</dt>
          <dd class="text-right tabular-nums">{{ formatMoney(student.feeCents - paidToDate) }}</dd>
        </dl>
        <p class="mt-10 w-48 border-t border-line pt-1 text-sm text-muted">
          {{ t('receipt.signature') }}
        </p>
      </article>
    </StateBlock>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeft, Mail, Pencil, Plus, ReceiptText, Trash2 } from '@lucide/vue'
import type { Payment } from '@shared/types'
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import DemoLockNote from '@/components/DemoLockNote.vue'
import ReminderDialog from '@/components/students/ReminderDialog.vue'
import StudentHistory from '@/components/students/StudentHistory.vue'
import PaymentDialog from '@/components/students/PaymentDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import StateBlock from '@/components/ui/StateBlock.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import { useAction } from '@/composables/useAction'
import { useData } from '@/composables/useData'
import { useRemoval } from '@/composables/useRemoval'
import { useT } from '@/i18n'
import { formatDate, formatMoney } from '@/lib/format'
import { queries } from '@/queries'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toasts'

const t = useT()
const auth = useAuthStore()
const toasts = useToastStore()
const router = useRouter()
const id = Number(useRoute().params.id)

const { data: student, error, loading, run } = useData(...queries.student(id))

const name = computed(() =>
  student.value ? `${student.value.firstName} ${student.value.lastName}` : t('students.student'),
)

const details = computed(() => {
  const s = student.value
  if (!s) return []
  return [
    { label: t('fields.studentNo'), value: s.studentNo },
    { label: t('fields.programCode'), value: s.programName },
    { label: t('fields.startDate'), value: formatDate(s.startDate) },
    { label: t('fields.endDate'), value: formatDate(s.endDate) },
    { label: t('fields.email'), value: s.email },
    { label: t('fields.phone'), value: s.phone },
    { label: t('fields.emergencyPhone'), value: s.emergencyPhone },
    { label: t('fields.idNumber'), value: s.idNumber },
    { label: t('fields.dateOfBirth'), value: formatDate(s.dateOfBirth) },
    { label: t('fields.gender'), value: t(`genders.${s.gender}`) },
    { label: t('fields.nationality'), value: s.nationality },
    { label: t('fields.address'), value: s.address || t('common.notProvided') },
  ]
})

const paymentOpen = ref(false)
const reminderOpen = ref(false)
const { busy, act } = useAction()
const deleteOpen = ref(false)
const { removing, removeOpen } = useRemoval<Payment>()

const deleteStudent = () =>
  act(async () => {
    await api.deleteStudent(id)
    toasts.push(t('student.deleted'))
    await router.replace({ name: 'students' })
  })

const removePayment = () =>
  act(async () => {
    if (!removing.value) return
    await api.deletePayment(id, removing.value.id)
    removing.value = null
    toasts.push(t('student.paymentRemoved'))
  })
</script>

<template>
  <AppButton variant="ghost" class="mb-3" :to="{ name: 'students' }">
    <ArrowLeft :size="16" aria-hidden="true" />{{ t('student.back') }}
  </AppButton>

  <StateBlock :loading="loading && !student" :error="error" @retry="run">
    <template v-if="student">
      <PageHeader :title="name">
        <template v-if="auth.isAdmin">
          <AppButton :to="{ name: 'student-edit', params: { id } }">
            <Pencil :size="16" aria-hidden="true" />{{ t('common.edit') }}
          </AppButton>
          <AppButton variant="danger" :disabled="auth.isVisitor" @click="deleteOpen = true">
            <Trash2 :size="16" aria-hidden="true" />{{ t('common.delete') }}
          </AppButton>
        </template>
      </PageHeader>
      <DemoLockNote v-if="auth.isAdmin" />
      <div class="-mt-3 mb-5 flex gap-2">
        <StatusBadge :status="student.status" />
        <StatusBadge :fee="student.overdueCents ? 'overdue' : student.feeStatus" />
      </div>

      <div class="grid gap-4 lg:grid-cols-5">
        <section class="card lg:col-span-3">
          <h2 class="mb-3 font-semibold">{{ t('student.details') }}</h2>
          <dl class="grid gap-4 sm:grid-cols-2">
            <div v-for="detail in details" :key="detail.label" class="min-w-0">
              <dt class="text-sm text-muted">{{ detail.label }}</dt>
              <dd class="break-words">{{ detail.value }}</dd>
            </div>
          </dl>
        </section>

        <section class="card lg:col-span-2">
          <h2 class="mb-3 font-semibold">{{ t('student.payments') }}</h2>
          <dl class="mb-4 grid grid-cols-3 gap-2 rounded-lg bg-sunken p-3 text-sm">
            <div>
              <dt class="text-muted">{{ t('student.fee') }}</dt>
              <dd class="font-semibold tabular-nums">{{ formatMoney(student.feeCents) }}</dd>
            </div>
            <div>
              <dt class="text-muted">{{ t('student.paid') }}</dt>
              <dd class="font-semibold tabular-nums">{{ formatMoney(student.paidCents) }}</dd>
            </div>
            <div>
              <dt class="text-muted">{{ t('student.balance') }}</dt>
              <dd class="font-semibold tabular-nums">{{ formatMoney(student.balanceCents) }}</dd>
            </div>
          </dl>

          <AppButton
            v-if="auth.isAdmin && student.balanceCents > 0"
            variant="primary"
            class="mb-3 w-full"
            @click="paymentOpen = true"
          >
            <Plus :size="16" aria-hidden="true" />{{ t('student.addPayment') }}
          </AppButton>

          <p v-if="student.overdueSince" class="mb-3 text-sm text-danger">
            {{
              t('student.overdueSince', {
                amount: formatMoney(student.overdueCents),
                date: formatDate(student.overdueSince),
              })
            }}
          </p>

          <AppButton
            v-if="auth.isAdmin && student.overdueCents > 0"
            class="mb-3 w-full"
            @click="reminderOpen = true"
          >
            <Mail :size="16" aria-hidden="true" />{{ t('reminders.one') }}
          </AppButton>

          <p v-if="!student.payments.length" class="text-sm text-muted">
            {{ t('student.noPayments') }}
          </p>
          <ul class="divide-y divide-line">
            <li v-for="payment in student.payments" :key="payment.id" class="flex gap-3 py-2 text-sm">
              <span class="min-w-0 flex-1">
                <span class="font-medium">{{ formatDate(payment.paidOn) }}</span>
                <span class="block break-words text-muted">
                  {{ [t(`methods.${payment.method}`), payment.reference, payment.note].filter(Boolean).join(' · ') }}
                </span>
              </span>
              <span class="tabular-nums">{{ formatMoney(payment.amountCents) }}</span>
              <RouterLink
                :to="{ name: 'receipt', params: { id, paymentId: payment.id } }"
                class="h-fit rounded p-1 text-muted hover:text-ink"
                :aria-label="
                  t('student.receipt', {
                    amount: formatMoney(payment.amountCents),
                    date: formatDate(payment.paidOn),
                  })
                "
              >
                <ReceiptText :size="14" aria-hidden="true" />
              </RouterLink>
              <button
                v-if="auth.isAdmin"
                type="button"
                class="h-fit cursor-pointer rounded p-1 text-muted hover:text-danger"
                :aria-label="
                  t('student.removePayment', {
                    amount: formatMoney(payment.amountCents),
                    date: formatDate(payment.paidOn),
                  })
                "
                @click="removing = payment"
              >
                <Trash2 :size="14" aria-hidden="true" />
              </button>
            </li>
          </ul>
        </section>
      </div>

      <div class="mt-4 grid gap-4 lg:grid-cols-5">
        <section class="card lg:col-span-3">
          <h2 class="mb-3 font-semibold">{{ t('student.schedule') }}</h2>
          <ul class="divide-y divide-line">
            <li
              v-for="instalment in student.schedule"
              :key="instalment.dueOn"
              class="flex flex-wrap justify-between gap-2 py-2 text-sm"
            >
              <span>{{ t('student.dueOn', { date: formatDate(instalment.dueOn) }) }}</span>
              <span class="flex items-center gap-3 tabular-nums">
                {{
                  t('student.paidOf', {
                    paid: formatMoney(instalment.paidCents),
                    amount: formatMoney(instalment.amountCents),
                  })
                }}
                <StatusBadge v-if="instalment.overdue" fee="overdue" />
                <StatusBadge v-else-if="instalment.paidCents === instalment.amountCents" fee="paid" />
              </span>
            </li>
          </ul>
        </section>
        <StudentHistory
          v-if="auth.isAdmin"
          :student-id="id"
          class="lg:col-span-2"
        />
      </div>

      <ReminderDialog v-if="reminderOpen" v-model:open="reminderOpen" :student-id="id" />
      <PaymentDialog v-model:open="paymentOpen" :student-id="id" />
      <ConfirmDialog
        v-model:open="deleteOpen"
        :title="t('student.deleteTitle', { name })"
        :description="t('student.deleteBody')"
        :busy="busy"
        @confirm="deleteStudent"
      />
      <ConfirmDialog
        v-model:open="removeOpen"
        :title="t('student.removePaymentTitle')"
        :description="t('student.removePaymentBody')"
        :busy="busy"
        @confirm="removePayment"
      />
    </template>
  </StateBlock>
</template>

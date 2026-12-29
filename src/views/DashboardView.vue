<script setup lang="ts">
import { STUDENT_STATUSES } from '@shared/constants'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import BarList from '@/components/BarList.vue'
import MonthlyChart from '@/components/MonthlyChart.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import StateBlock from '@/components/ui/StateBlock.vue'
import { useData } from '@/composables/useData'
import { useT } from '@/i18n'
import { formatDate, formatMoney } from '@/lib/format'
import { queries } from '@/queries'

const t = useT()
const { data: stats, error, loading, run } = useData(...queries.stats())

const cards = computed(() =>
  stats.value
    ? [
        { label: t('dashboard.totalStudents'), value: stats.value.totalStudents },
        { label: t('dashboard.enrolled'), value: stats.value.enrolled },
        { label: t('dashboard.collected'), value: formatMoney(stats.value.collectedCents) },
        { label: t('dashboard.outstanding'), value: formatMoney(stats.value.outstandingCents) },
      ]
    : [],
)

const statusBars = computed(() =>
  STUDENT_STATUSES.map((status) => ({
    label: t(`statuses.${status}`),
    value: stats.value?.byStatus[status] ?? 0,
    to: { name: 'students', query: { status } },
  })),
)

const programBars = computed(() =>
  (stats.value?.byProgram ?? []).map((program) => ({
    label: program.name,
    value: program.students,
    to: { name: 'students', query: { program: program.code } },
  })),
)
</script>

<template>
  <PageHeader :title="t('dashboard.title')" />
  <StateBlock :loading="loading" :error="error" @retry="run">
    <template v-if="stats">
      <dl class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="card in cards" :key="card.label" class="card">
          <dt class="text-sm text-muted">{{ card.label }}</dt>
          <dd class="mt-1 text-2xl font-semibold tabular-nums">{{ card.value }}</dd>
        </div>
      </dl>

      <RouterLink
        v-if="stats.overdueStudents"
        :to="{ name: 'students', query: { fee: 'overdue', sort: 'overdue', dir: 'desc' } }"
        class="card mt-4 flex flex-wrap items-center justify-between gap-2 hover:bg-sunken"
      >
        <span>
          <span class="block text-sm text-muted">{{ t('dashboard.overdue') }}</span>
          <span class="text-2xl font-semibold text-danger tabular-nums">
            {{ formatMoney(stats.overdueCents) }}
          </span>
        </span>
        <span class="text-sm underline">
          {{ t('dashboard.overdueStudents', { count: stats.overdueStudents }) }}
        </span>
      </RouterLink>

      <MonthlyChart :months="stats.monthly" class="mt-4" />

      <div class="mt-4 grid gap-4 lg:grid-cols-3">
        <BarList :title="t('dashboard.byStatus')" :items="statusBars" />
        <BarList :title="t('dashboard.byProgram')" :items="programBars" />

        <section class="card">
          <h2 class="mb-3 font-semibold">{{ t('dashboard.recent') }}</h2>
          <p v-if="!stats.recentPayments.length" class="text-sm text-muted">
            {{ t('dashboard.noPayments') }}
          </p>
          <ul class="divide-y divide-line">
            <li
              v-for="payment in stats.recentPayments"
              :key="payment.id"
              class="flex justify-between gap-3 py-2 text-sm"
            >
              <span class="min-w-0">
                <RouterLink
                  :to="{ name: 'student', params: { id: payment.studentId } }"
                  class="block truncate font-medium hover:underline"
                >
                  {{ payment.studentName }}
                </RouterLink>
                <span class="text-muted">{{ formatDate(payment.paidOn) }}</span>
              </span>
              <span class="tabular-nums">{{ formatMoney(payment.amountCents) }}</span>
            </li>
          </ul>
        </section>
      </div>
    </template>
  </StateBlock>
</template>

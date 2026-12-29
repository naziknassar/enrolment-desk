<script setup lang="ts">
import { Download, Mail, Plus, Upload } from '@lucide/vue'
import {
  EXPORT_LIMIT,
  FEE_FILTERS,
  REMINDER_BATCH,
  REMINDER_COOLDOWN_DAYS,
  STUDENT_STATUSES,
} from '@shared/constants'
import type { ListQuery } from '@shared/schemas'
import { computed, onUnmounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '@/api'
import AppButton from '@/components/ui/AppButton.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import SelectField from '@/components/ui/SelectField.vue'
import StateBlock from '@/components/ui/StateBlock.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import TextField from '@/components/ui/TextField.vue'
import { errorCode } from '@/composables/errorCode'
import { useData } from '@/composables/useData'
import { useReminders } from '@/composables/useReminders'
import { useStudentFilters } from '@/composables/useStudentFilters'
import { errorText, useT } from '@/i18n'
import { downloadFile, toCsv } from '@/lib/csv'
import { formatDateTime, formatMoney } from '@/lib/format'
import { queries } from '@/queries'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toasts'

const SEARCH_DELAY_MS = 300
const SORTS = [
  'name_asc',
  'name_desc',
  'studentNo_desc',
  'studentNo_asc',
  'startDate_desc',
  'balance_desc',
  'overdue_desc',
] as const

const t = useT()
const auth = useAuthStore()
const toasts = useToastStore()
const { filters, setFilters, clear } = useStudentFilters()

const { data: page, error, loading, run } = useData(...queries.students(() => filters.value))
const { data: programs } = useData(...queries.programs())

const search = ref(filters.value.q)
let timer: ReturnType<typeof setTimeout>
watch(search, (value) => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    if (value.trim() !== filters.value.q) setFilters({ q: value.trim() })
  }, SEARCH_DELAY_MS)
})
watch(
  () => filters.value.q,
  (q) => {
    if (q !== search.value.trim()) search.value = q
  },
)
onUnmounted(() => clearTimeout(timer))

const filterModel = (key: 'status' | 'program' | 'fee') =>
  computed({
    get: () => filters.value[key] ?? '',
    set: (value: string) => setFilters({ [key]: value }),
  })
const status = filterModel('status')
const program = filterModel('program')
const fee = filterModel('fee')

const sort = computed({
  get: () => `${filters.value.sort}_${filters.value.dir}`,
  set: (value: string) => {
    const [by, dir] = value.split('_')
    setFilters({ sort: by, dir })
  },
})

const all = { value: '', label: t('common.all') }
const statusOptions = [all, ...STUDENT_STATUSES.map((v) => ({ value: v, label: t(`statuses.${v}`) }))]
const feeOptions = [all, ...FEE_FILTERS.map((v) => ({ value: v, label: t(`feeStatuses.${v}`) }))]
const sortOptions = SORTS.map((v) => ({ value: v, label: t(`students.sorts.${v}`) }))
const programOptions = computed(() => [
  all,
  ...(programs.value ?? []).map((p) => ({ value: p.code, label: p.name })),
])

const filtered = computed(() => Boolean(filters.value.q || status.value || program.value || fee.value))

const remindOpen = ref(false)
const reminders = useReminders()
async function remindAll() {
  await reminders.send()
  remindOpen.value = false
}

const exporting = ref(false)
async function exportCsv() {
  exporting.value = true
  try {
    const query: Partial<ListQuery> = { ...filters.value, page: 1, pageSize: EXPORT_LIMIT }
    const { items, total } = await api.students(query)
    const header = [
      t('fields.studentNo'),
      t('fields.firstName'),
      t('fields.lastName'),
      t('fields.email'),
      t('fields.programCode'),
      t('fields.status'),
      t('student.fee'),
      t('student.paid'),
      t('student.balance'),
    ]
    const rows = items.map((s) => [
      s.studentNo,
      s.firstName,
      s.lastName,
      s.email,
      s.programName,
      t(`statuses.${s.status}`),
      s.feeCents / 100,
      s.paidCents / 100,
      s.balanceCents / 100,
    ])
    downloadFile('students.csv', toCsv([header, ...rows]))
    toasts.push(
      total > items.length
        ? t('students.exportLimited', { count: items.length })
        : t('students.exported'),
    )
  } catch (caught) {
    toasts.push(errorText(errorCode(caught)), 'danger')
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <PageHeader :title="t('students.title')">
    <AppButton v-if="auth.isAdmin && fee === 'overdue' && page?.total" @click="remindOpen = true">
      <Mail :size="16" aria-hidden="true" />{{ t('reminders.all') }}
    </AppButton>
    <AppButton :disabled="exporting || !page?.total" @click="exportCsv">
      <Download :size="16" aria-hidden="true" />{{ t('students.export') }}
    </AppButton>
    <AppButton v-if="auth.isAdmin" :to="{ name: 'student-import' }">
      <Upload :size="16" aria-hidden="true" />{{ t('students.import') }}
    </AppButton>
    <AppButton v-if="auth.isAdmin" variant="primary" :to="{ name: 'student-new' }">
      <Plus :size="16" aria-hidden="true" />{{ t('students.add') }}
    </AppButton>
  </PageHeader>

  <form class="card mb-4 grid grid-cols-2 gap-3 lg:grid-cols-6" role="search" @submit.prevent>
    <div class="col-span-2">
      <TextField
        v-model="search"
        type="search"
        :label="t('students.searchLabel')"
        :placeholder="t('students.searchPlaceholder')"
      />
    </div>
    <SelectField v-model="status" :label="t('students.status')" :options="statusOptions" />
    <SelectField v-model="program" :label="t('students.program')" :options="programOptions" />
    <SelectField v-model="fee" :label="t('students.fees')" :options="feeOptions" />
    <SelectField v-model="sort" :label="t('students.sort')" :options="sortOptions" />
  </form>

  <StateBlock :loading="loading && !page" :error="error" @retry="run">
    <div v-if="page && !page.items.length" class="card flex flex-col items-center gap-3 py-10">
      <p class="text-muted">{{ t('students.empty') }}</p>
      <AppButton v-if="filtered || filters.page > 1" @click="clear">{{ t('students.clear') }}</AppButton>
    </div>

    <template v-else-if="page">
      <p class="mb-2 text-sm text-muted" role="status">
        {{ t('students.results', { count: page.total }) }}
      </p>
      <div class="card overflow-x-auto p-0" :aria-busy="loading">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-line text-muted">
            <tr>
              <th scope="col" class="px-4 py-3 font-medium">{{ t('students.student') }}</th>
              <th scope="col" class="hidden px-4 py-3 font-medium md:table-cell">
                {{ t('students.program') }}
              </th>
              <th scope="col" class="hidden px-4 py-3 font-medium sm:table-cell">
                {{ t('students.status') }}
              </th>
              <th scope="col" class="px-4 py-3 font-medium">{{ t('students.fees') }}</th>
              <th scope="col" class="px-4 py-3 text-right font-medium">{{ t('students.balance') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="student in page.items" :key="student.id" class="hover:bg-sunken">
              <th scope="row" class="px-4 py-3 font-normal">
                <RouterLink
                  :to="{ name: 'student', params: { id: student.id } }"
                  class="font-medium hover:underline"
                >
                  {{ student.firstName }} {{ student.lastName }}
                </RouterLink>
                <span class="block text-muted">{{ student.studentNo }}</span>
              </th>
              <td class="hidden px-4 py-3 md:table-cell">{{ student.programName }}</td>
              <td class="hidden px-4 py-3 sm:table-cell"><StatusBadge :status="student.status" /></td>
              <td class="px-4 py-3">
                <StatusBadge :fee="student.overdueCents ? 'overdue' : student.feeStatus" />
              </td>
              <td class="px-4 py-3 text-right tabular-nums">
                {{ formatMoney(student.balanceCents) }}
                <span v-if="student.overdueCents" class="block text-danger">
                  {{ t('students.overdueAmount', { amount: formatMoney(student.overdueCents) }) }}
                </span>
                <span
                  v-if="student.overdueCents && student.lastRemindedAt"
                  class="block text-muted"
                >
                  {{ t('reminders.lastShort', { date: formatDateTime(student.lastRemindedAt) }) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <AppPagination
        :page="filters.page"
        :total="page.total"
        :page-size="page.pageSize"
        @go="setFilters({ page: $event })"
      />
    </template>
  </StateBlock>

  <ConfirmDialog
    v-model:open="remindOpen"
    :title="t('reminders.allTitle')"
    :description="
      t('reminders.allBody', { days: REMINDER_COOLDOWN_DAYS, batch: REMINDER_BATCH })
    "
    :confirm-label="t('reminders.all')"
    :busy="reminders.busy.value"
    @confirm="remindAll"
  />
</template>

<script setup lang="ts">
import { Download, Upload } from '@lucide/vue'
import { GENDERS, IMPORT_LIMIT, STUDENT_STATUSES } from '@shared/constants'
import { fieldErrors, studentSchema, type StudentInput } from '@shared/schemas'
import { computed, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import { RequestError, type RowError } from '@/api/client'
import DemoLockNote from '@/components/DemoLockNote.vue'
import AppButton from '@/components/ui/AppButton.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import StateBlock from '@/components/ui/StateBlock.vue'
import { useAction } from '@/composables/useAction'
import { useData } from '@/composables/useData'
import { errorText, useT } from '@/i18n'
import { downloadFile, parseCsv, toCsv } from '@/lib/csv'
import { IMPORT_FIELDS, toStudentRows } from '@/lib/importStudents'
import { queries } from '@/queries'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toasts'

const t = useT()
const auth = useAuthStore()
const router = useRouter()
const toasts = useToastStore()
const { busy, act } = useAction()
const { data: programs, error, loading, run } = useData(...queries.programs())

const label = (field: keyof StudentInput) => t(`fields.${field}`)

const students = shallowRef<StudentInput[]>([])
const failures = shallowRef<RowError[]>([])
const fileError = ref('')

const format = computed(() =>
  t('import.format', {
    genders: GENDERS.join(', '),
    statuses: STUDENT_STATUSES.join(', '),
    codes: (programs.value ?? []).map((p) => p.code).join(', '),
  }),
)

const downloadTemplate = () =>
  downloadFile('students-template.csv', toCsv([IMPORT_FIELDS.map(label)]))

async function choose(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  // Allows picking the same file again after fixing it.
  input.value = ''
  if (!file) return

  students.value = []
  failures.value = []
  fileError.value = ''

  const table = parseCsv(await file.text())
  if (!table) return void (fileError.value = 'badCsv')
  const rows = toStudentRows(table, label)
  if (!rows) return void (fileError.value = 'missingColumns')
  if (!rows.length) return void (fileError.value = 'badCsv')
  if (rows.length > IMPORT_LIMIT) return void (fileError.value = 'tooManyRows')

  const valid: StudentInput[] = []
  const invalid: RowError[] = []
  rows.forEach((row, index) => {
    const result = studentSchema.safeParse(row)
    if (result.success) valid.push(result.data)
    else invalid.push({ row: index, fields: fieldErrors(result.error) })
  })
  students.value = valid
  failures.value = invalid
}

const submit = () =>
  act(async () => {
    try {
      const { imported } = await api.importStudents(students.value)
      toasts.push(t('import.done', { count: imported }))
      await router.push({ name: 'students', query: { sort: 'studentNo', dir: 'desc' } })
    } catch (caught) {
      // Problems only the server can see, such as an ID that is already taken.
      if (caught instanceof RequestError && caught.rows.length) failures.value = caught.rows
      throw caught
    }
  })
</script>

<template>
  <PageHeader :title="t('import.title')">
    <AppButton :to="{ name: 'students' }">{{ t('common.cancel') }}</AppButton>
  </PageHeader>
  <DemoLockNote />

  <StateBlock :loading="loading" :error="error" @retry="run">
    <div class="card flex flex-col items-start gap-3">
      <p>{{ t('import.intro', { count: IMPORT_LIMIT }) }}</p>
      <p class="text-sm text-muted">{{ format }}</p>
      <div class="flex flex-wrap gap-2">
        <AppButton @click="downloadTemplate">
          <Download :size="16" aria-hidden="true" />{{ t('import.template') }}
        </AppButton>
        <label
          class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-on-brand focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand hover:bg-brand-strong"
        >
          <Upload :size="16" aria-hidden="true" />{{ t('import.choose') }}
          <input type="file" accept=".csv,text/csv" class="sr-only" @change="choose" />
        </label>
      </div>
    </div>

    <div aria-live="polite">
      <p v-if="fileError" class="card mt-4 text-danger">{{ errorText(fileError) }}</p>

      <div v-else-if="failures.length" class="card mt-4">
        <p class="mb-2 text-danger">{{ t('import.problems', { count: failures.length }) }}</p>
        <ul class="divide-y divide-line text-sm">
          <li v-for="failure in failures" :key="failure.row" class="py-2">
            <!-- Line 1 of the file is the header. -->
            <span class="font-medium">{{ t('import.line', { line: failure.row + 2 }) }}</span>
            <span v-for="(code, field) in failure.fields" :key="field" class="block text-muted">
              {{ label(field as keyof StudentInput) }}: {{ errorText(code) }}
            </span>
          </li>
        </ul>
      </div>

      <div v-else-if="students.length" class="card mt-4 flex flex-col items-start gap-3">
        <p>{{ t('import.ready', { count: students.length }) }}</p>
        <ul class="text-sm text-muted">
          <li v-for="student in students.slice(0, 5)" :key="student.idNumber">
            {{ student.firstName }} {{ student.lastName }} · {{ student.programCode }}
          </li>
        </ul>
        <AppButton variant="primary" :disabled="busy || auth.isVisitor" @click="submit">
          {{ t('import.submit', { count: students.length }) }}
        </AppButton>
      </div>
    </div>
  </StateBlock>
</template>

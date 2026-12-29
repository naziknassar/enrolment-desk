<script setup lang="ts">
import { GENDERS, STUDENT_STATUSES } from '@shared/constants'
import { studentSchema, type StudentInput } from '@shared/schemas'
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import AppButton from '@/components/ui/AppButton.vue'
import DateField from '@/components/ui/DateField.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import SelectField from '@/components/ui/SelectField.vue'
import StateBlock from '@/components/ui/StateBlock.vue'
import TextField from '@/components/ui/TextField.vue'
import { useData } from '@/composables/useData'
import { useForm } from '@/composables/useForm'
import { useT } from '@/i18n'
import { formatMoney } from '@/lib/format'
import { queries } from '@/queries'
import { useToastStore } from '@/stores/toasts'

const t = useT()
const router = useRouter()
const toasts = useToastStore()
const route = useRoute()
const id = route.params.id ? Number(route.params.id) : null

const form = reactive<Record<keyof StudentInput, string>>({
  firstName: '',
  lastName: '',
  idNumber: '',
  email: '',
  phone: '',
  emergencyPhone: '',
  dateOfBirth: '',
  gender: '',
  nationality: '',
  address: '',
  programCode: '',
  status: 'enrolled',
  startDate: '',
  endDate: '',
})

const programs = useData(...queries.programs())
const student = id ? useData(...queries.student(id)) : null

// Filled once, from up-to-date data, so a background refresh never overwrites what is being typed.
const filled = ref(!id)
if (student) {
  watch(
    () => student.fresh.value,
    (fresh) => {
      const current = student.data.value
      if (!fresh || filled.value || !current) return
      for (const key of Object.keys(form) as (keyof StudentInput)[]) form[key] = current[key]
      filled.value = true
    },
    { immediate: true },
  )
}

const error = computed(() => programs.error.value || (student?.error.value ?? ''))
const loading = computed(() => !programs.data.value || !filled.value)
const run = () => {
  programs.run()
  student?.run()
}

const programOptions = computed(() =>
  (programs.data.value ?? []).map((p) => ({
    value: p.code,
    label: t('form.programOption', { name: p.name, fee: formatMoney(p.feeCents) }),
  })),
)
const genderOptions = GENDERS.map((v) => ({ value: v, label: t(`genders.${v}`) }))
const statusOptions = STUDENT_STATUSES.map((v) => ({ value: v, label: t(`statuses.${v}`) }))

const { errors, saving, submit } = useForm()
const back = computed(() => (id ? { name: 'student', params: { id } } : { name: 'students' }))

const save = () =>
  submit(studentSchema, form, async (input) => {
    let savedId = id
    if (savedId) await api.updateStudent(savedId, input)
    else savedId = (await api.createStudent(input)).id
    toasts.push(t(id ? 'form.updated' : 'form.created'))
    await router.replace({ name: 'student', params: { id: savedId } })
  })
</script>

<template>
  <PageHeader :title="t(id ? 'form.editTitle' : 'form.addTitle')" />
  <StateBlock :loading="loading" :error="error" @retry="run">
    <form class="flex flex-col gap-4" novalidate @submit.prevent="save">
      <fieldset class="card grid gap-4 sm:grid-cols-2">
        <legend class="sr-only">{{ t('form.personal') }}</legend>
        <h2 class="font-semibold sm:col-span-2" aria-hidden="true">{{ t('form.personal') }}</h2>
        <TextField v-model="form.firstName" :label="t('fields.firstName')" :error="errors.firstName" />
        <TextField v-model="form.lastName" :label="t('fields.lastName')" :error="errors.lastName" />
        <TextField v-model="form.idNumber" :label="t('fields.idNumber')" :error="errors.idNumber" />
        <DateField
          v-model="form.dateOfBirth"
          :label="t('fields.dateOfBirth')"
          :error="errors.dateOfBirth"
        />
        <SelectField
          v-model="form.gender"
          :label="t('fields.gender')"
          :options="genderOptions"
          :error="errors.gender"
        />
        <TextField
          v-model="form.nationality"
          :label="t('fields.nationality')"
          :error="errors.nationality"
        />
      </fieldset>

      <fieldset class="card grid gap-4 sm:grid-cols-2">
        <legend class="sr-only">{{ t('form.contact') }}</legend>
        <h2 class="font-semibold sm:col-span-2" aria-hidden="true">{{ t('form.contact') }}</h2>
        <TextField v-model="form.email" type="email" :label="t('fields.email')" :error="errors.email" />
        <TextField v-model="form.phone" type="tel" :label="t('fields.phone')" :error="errors.phone" />
        <TextField
          v-model="form.emergencyPhone"
          type="tel"
          :label="t('fields.emergencyPhone')"
          :error="errors.emergencyPhone"
        />
        <TextField
          v-model="form.address"
          optional
          :label="t('fields.address')"
          :error="errors.address"
        />
      </fieldset>

      <fieldset class="card grid gap-4 sm:grid-cols-2">
        <legend class="sr-only">{{ t('form.study') }}</legend>
        <h2 class="font-semibold sm:col-span-2" aria-hidden="true">{{ t('form.study') }}</h2>
        <SelectField
          v-model="form.programCode"
          :label="t('fields.programCode')"
          :options="programOptions"
          :error="errors.programCode"
        />
        <SelectField
          v-model="form.status"
          :label="t('fields.status')"
          :options="statusOptions"
          :error="errors.status"
        />
        <DateField v-model="form.startDate" :label="t('fields.startDate')" :error="errors.startDate" />
        <DateField v-model="form.endDate" :label="t('fields.endDate')" :error="errors.endDate" />
      </fieldset>

      <div class="flex justify-end gap-2">
        <AppButton :to="back">{{ t('common.cancel') }}</AppButton>
        <AppButton type="submit" variant="primary" :disabled="saving">{{ t('common.save') }}</AppButton>
      </div>
    </form>
  </StateBlock>
</template>

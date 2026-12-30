<script setup lang="ts">
import { GENDERS } from '@shared/constants'
import { applicationSchema, type ApplicationInput } from '@shared/schemas'
import { api } from '@/api'
import AppButton from '@/components/ui/AppButton.vue'
import DateField from '@/components/ui/DateField.vue'
import SelectField from '@/components/ui/SelectField.vue'
import TextField from '@/components/ui/TextField.vue'
import { useFormState } from '@/composables/useFormState'
import { config } from '@/config'
import { useT } from '@/i18n'

const t = useT()
const route = useRoute()
const code = String(route.params.code).toUpperCase()

const { data: programs, error } = await usePrograms()
if (error.value) {
  throw createError({ statusCode: 503, statusMessage: t('errors.network'), fatal: true })
}
const program = computed(() => programs.value.find((p) => p.code === code))
if (!program.value) {
  throw createError({ statusCode: 404, statusMessage: t('apply.unknown'), fatal: true })
}

useSeoMeta({
  title: () => t('apply.formTitle', { name: program.value?.name ?? '' }),
  description: t('apply.description'),
})

const form = reactive<Record<keyof ApplicationInput, string>>({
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
  programCode: code,
  startDate: '',
  website: '',
  captchaToken: '',
})

const genderOptions = GENDERS.map((v) => ({ value: v, label: t(`genders.${v}`) }))
const { data: options } = useLazyAsyncData('auth-options', () => api.authOptions(), {
  server: false,
})

/** Saves reviewers typing, and keeps real details out of the demo. */
function fillSample() {
  const tag = Date.now().toString().slice(-6)
  Object.assign(form, {
    firstName: 'Sample',
    lastName: 'Applicant',
    idNumber: `SAMPLE-${tag}`,
    email: `sample.${tag}@example.com`,
    phone: '+000 555 0100',
    emergencyPhone: '+000 555 0101',
    dateOfBirth: '2004-05-10',
    gender: GENDERS[0],
    nationality: 'Sample',
    startDate: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
  })
}

const sent = ref(false)
const { errors, saving, submit } = useFormState()
const captcha = useTemplateRef<{ reset: () => void }>('captcha')
const needsCaptcha = Boolean(config.turnstileSiteKey)
const send = () =>
  submit(applicationSchema, form, async (input) => {
    try {
      await api.apply(input)
    } catch (error) {
      captcha.value?.reset()
      throw error
    }
    sent.value = true
  })
</script>

<template>
  <NuxtLink to="/" class="mb-3 inline-block text-sm text-muted hover:underline">
    {{ t('apply.back') }}
  </NuxtLink>

  <section v-if="sent" class="card text-center" role="status">
    <h1 class="mb-2 text-2xl font-semibold">{{ t('apply.doneTitle') }}</h1>
    <p>{{ t('apply.doneBody') }}</p>
  </section>

  <template v-else>
    <h1 class="mb-4 text-2xl font-semibold">
      {{ t('apply.formTitle', { name: program?.name ?? '' }) }}
    </h1>
    <div
      v-if="options?.demo"
      class="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning"
    >
      <p>{{ t('apply.demoWarning') }}</p>
      <AppButton @click="fillSample">{{ t('apply.sample') }}</AppButton>
    </div>

    <form class="card grid gap-4 sm:grid-cols-2" novalidate @submit.prevent="send">
      <TextField
        v-model="form.firstName"
        autocomplete="given-name"
        :label="t('fields.firstName')"
        :error="errors.firstName"
      />
      <TextField
        v-model="form.lastName"
        autocomplete="family-name"
        :label="t('fields.lastName')"
        :error="errors.lastName"
      />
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
      <TextField
        v-model="form.email"
        type="email"
        autocomplete="email"
        :label="t('fields.email')"
        :error="errors.email"
      />
      <TextField
        v-model="form.phone"
        type="tel"
        autocomplete="tel"
        :label="t('fields.phone')"
        :error="errors.phone"
      />
      <TextField
        v-model="form.emergencyPhone"
        type="tel"
        :label="t('fields.emergencyPhone')"
        :error="errors.emergencyPhone"
      />
      <DateField
        v-model="form.startDate"
        :label="t('apply.startDate')"
        :error="errors.startDate"
      />
      <div class="sm:col-span-2">
        <TextField
          v-model="form.address"
          optional
          autocomplete="street-address"
          :label="t('fields.address')"
          :error="errors.address"
        />
      </div>
      <!-- A trap for bots. Real visitors never see or reach it. -->
      <input
        v-model="form.website"
        type="text"
        name="website"
        tabindex="-1"
        autocomplete="off"
        aria-hidden="true"
        class="sr-only"
        :placeholder="t('apply.website')"
      />
      <ClientOnly v-if="needsCaptcha">
        <TurnstileWidget ref="captcha" v-model="form.captchaToken" class="sm:col-span-2" />
      </ClientOnly>
      <AppButton
        type="submit"
        variant="primary"
        class="sm:col-span-2"
        :disabled="saving || (needsCaptcha && !form.captchaToken)"
      >
        {{ t('apply.submit') }}
      </AppButton>
    </form>
  </template>
</template>

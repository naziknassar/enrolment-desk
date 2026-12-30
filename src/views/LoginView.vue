<script setup lang="ts">
import { loginSchema } from '@shared/schemas'
import type { Role } from '@shared/types'
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import TextField from '@/components/ui/TextField.vue'
import { errorCode } from '@/composables/errorCode'
import { useData } from '@/composables/useData'
import { useForm } from '@/composables/useForm'
import { config } from '@/config'
import { errorText, useT } from '@/i18n'
import { queries } from '@/queries'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toasts'

const t = useT()
const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const toasts = useToastStore()

const { data: options, error, loading } = useData(...queries.authOptions())
const { errors, saving, submit } = useForm()
const form = reactive({ email: '', password: '' })
const entering = ref(false)

// Only paths inside the app, so a crafted link cannot send someone elsewhere.
function goNext() {
  const next = route.query.next
  return router.push(typeof next === 'string' && /^\/(?!\/)/.test(next) ? next : '/')
}

const signIn = () =>
  submit(loginSchema, form, async (input) => {
    await auth.login(input)
    await goNext()
  })

async function enterDemo(role: Role) {
  entering.value = true
  try {
    await auth.demoLogin(role)
    await goNext()
  } catch (caught) {
    toasts.push(errorText(errorCode(caught)), 'danger')
  } finally {
    entering.value = false
  }
}
</script>

<template>
  <div class="mx-auto flex max-w-sm flex-col gap-4 py-6">
    <h1 class="text-center text-2xl font-semibold">{{ t('login.title') }}</h1>
    <p class="text-center text-muted">{{ t('app.description') }}</p>
    <p v-if="error" class="text-center text-danger" role="alert">{{ errorText(error) }}</p>

    <section v-if="options?.demo" class="card flex flex-col gap-3">
      <h2 class="font-semibold">{{ t('login.demoTitle') }}</h2>
      <p class="text-sm text-muted">{{ t('login.demoHint') }}</p>
      <AppButton variant="primary" :disabled="entering" @click="enterDemo('admin')">
        {{ t('login.demoAdmin') }}
      </AppButton>
      <AppButton :disabled="entering" @click="enterDemo('viewer')">
        {{ t('login.demoViewer') }}
      </AppButton>
    </section>

    <form v-if="!loading" class="card flex flex-col gap-4" novalidate @submit.prevent="signIn">
      <h2 v-if="options?.demo" class="text-sm text-muted">{{ t('login.or') }}</h2>
      <TextField
        v-model="form.email"
        type="email"
        autocomplete="username"
        :label="t('login.email')"
        :error="errors.email"
      />
      <TextField
        v-model="form.password"
        type="password"
        autocomplete="current-password"
        :label="t('login.password')"
        :error="errors.password"
      />
      <AppButton type="submit" :variant="options?.demo ? 'secondary' : 'primary'" :disabled="saving">
        {{ t('login.submit') }}
      </AppButton>
    </form>

    <a v-if="config.applyUrl" :href="config.applyUrl" class="text-center text-sm underline">
      {{ t('login.applyLink') }}
    </a>
  </div>
</template>

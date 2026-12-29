<script setup lang="ts">
import { PASSWORD_MIN, ROLES } from '@shared/constants'
import { userSchema } from '@shared/schemas'
import { reactive, watch } from 'vue'
import { api } from '@/api'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import SelectField from '@/components/ui/SelectField.vue'
import TextField from '@/components/ui/TextField.vue'
import { useForm } from '@/composables/useForm'
import { useT } from '@/i18n'
import { useToastStore } from '@/stores/toasts'

const open = defineModel<boolean>('open', { required: true })

const t = useT()
const toasts = useToastStore()
const { errors, saving, submit } = useForm()

const blank = () => ({ name: '', email: '', role: 'viewer' as string, password: '' })
const form = reactive(blank())
const roleOptions = ROLES.map((role) => ({ value: role, label: t(`roles.${role}`) }))

// Cleared on close as well, so a password does not stay in memory.
watch(open, () => {
  Object.assign(form, blank())
  errors.value = {}
})

const save = () =>
  submit(userSchema, form, async (input) => {
    await api.createUser(input)
    toasts.push(t('users.saved'))
    open.value = false
  })
</script>

<template>
  <AppDialog
    v-model:open="open"
    :title="t('users.add')"
    :description="t('users.passwordHint', { count: PASSWORD_MIN })"
  >
    <form class="flex flex-col gap-4" novalidate @submit.prevent="save">
      <TextField v-model="form.name" :label="t('fields.name')" :error="errors.name" />
      <TextField v-model="form.email" type="email" :label="t('fields.email')" :error="errors.email" />
      <SelectField
        v-model="form.role"
        :label="t('fields.role')"
        :options="roleOptions"
        :error="errors.role"
      />
      <TextField
        v-model="form.password"
        type="password"
        autocomplete="new-password"
        :label="t('fields.password')"
        :error="errors.password"
      />
      <div class="flex justify-end gap-2">
        <AppButton @click="open = false">{{ t('common.cancel') }}</AppButton>
        <AppButton type="submit" variant="primary" :disabled="saving">{{ t('common.save') }}</AppButton>
      </div>
    </form>
  </AppDialog>
</template>

<script setup lang="ts">
import { Plus, Trash2 } from '@lucide/vue'
import type { Account } from '@shared/types'
import { computed, ref } from 'vue'
import { api } from '@/api'
import AppButton from '@/components/ui/AppButton.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import DataTable from '@/components/ui/DataTable.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import StateBlock from '@/components/ui/StateBlock.vue'
import UserDialog from '@/components/UserDialog.vue'
import { useAction } from '@/composables/useAction'
import { useData } from '@/composables/useData'
import { useRemoval } from '@/composables/useRemoval'
import { useT } from '@/i18n'
import { queries } from '@/queries'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toasts'

const t = useT()
const auth = useAuthStore()
const toasts = useToastStore()
const { data: users, error, loading, run } = useData(...queries.users())
const { data: options } = useData(...queries.authOptions())
const { busy, act } = useAction()

const columns = computed(() => [
  t('fields.name'),
  t('fields.email'),
  t('fields.role'),
  t('programs.actions'),
])

const formOpen = ref(false)
const { removing, removeOpen } = useRemoval<Account>()
const remove = () =>
  act(async () => {
    if (!removing.value) return
    await api.deleteUser(removing.value.id)
    removing.value = null
    toasts.push(t('users.deleted'))
  })
</script>

<template>
  <PageHeader :title="t('users.title')">
    <AppButton variant="primary" :disabled="options?.demo" @click="formOpen = true">
      <Plus :size="16" aria-hidden="true" />{{ t('users.add') }}
    </AppButton>
  </PageHeader>
  <p v-if="options?.demo" class="mb-3 text-sm text-muted">{{ t('users.demoNote') }}</p>

  <StateBlock :loading="loading && !users" :error="error" @retry="run">
    <DataTable :columns="columns">
      <tr v-for="user in users" :key="user.id">
        <td class="font-medium">{{ user.name }}</td>
        <td>{{ user.email }}</td>
        <td>{{ t(`roles.${user.role}`) }}</td>
        <td>
          <AppButton
            variant="ghost"
            :disabled="options?.demo || user.id === auth.user?.id"
            :aria-label="t('users.deleteNamed', { name: user.name })"
            @click="removing = user"
          >
            <Trash2 :size="16" aria-hidden="true" />
          </AppButton>
        </td>
      </tr>
    </DataTable>
  </StateBlock>

  <UserDialog v-model:open="formOpen" />
  <ConfirmDialog
    v-model:open="removeOpen"
    :title="t('users.deleteTitle', { name: removing?.name ?? '' })"
    :description="t('users.deleteBody')"
    :busy="busy"
    @confirm="remove"
  />
</template>

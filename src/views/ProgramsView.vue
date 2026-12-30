<script setup lang="ts">
import { Pencil, Plus, Trash2 } from '@lucide/vue'
import type { Program } from '@shared/types'
import { computed, ref } from 'vue'
import { api } from '@/api'
import DemoLockNote from '@/components/DemoLockNote.vue'
import ProgramDialog from '@/components/ProgramDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import DataTable from '@/components/ui/DataTable.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import StateBlock from '@/components/ui/StateBlock.vue'
import { useAction } from '@/composables/useAction'
import { useData } from '@/composables/useData'
import { useRemoval } from '@/composables/useRemoval'
import { config } from '@/config'
import { useT } from '@/i18n'
import { formatMoney } from '@/lib/format'
import { queries } from '@/queries'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toasts'

const t = useT()
const auth = useAuthStore()
const toasts = useToastStore()
const { data: programs, error, loading, run } = useData(...queries.programs())
const { busy, act } = useAction()

const columns = computed(() => [
  t('fields.name'),
  t('fields.code'),
  t('fields.fee', { currency: config.currency }),
  t('fields.instalments'),
  t('programs.enrolled'),
  t('programs.actions'),
])

const editing = ref<Program | null>(null)
const formOpen = ref(false)
function edit(program: Program | null) {
  editing.value = program
  formOpen.value = true
}

const { removing, removeOpen } = useRemoval<Program>()
const remove = () =>
  act(async () => {
    if (!removing.value) return
    await api.deleteProgram(removing.value.code)
    removing.value = null
    toasts.push(t('programs.deleted'))
  })
</script>

<template>
  <PageHeader :title="t('programs.title')">
    <AppButton variant="primary" :disabled="auth.isVisitor" @click="edit(null)">
      <Plus :size="16" aria-hidden="true" />{{ t('programs.add') }}
    </AppButton>
  </PageHeader>
  <DemoLockNote />

  <StateBlock :loading="loading && !programs" :error="error" @retry="run">
    <DataTable :columns="columns">
      <tr v-for="program in programs" :key="program.code">
        <td class="font-medium">{{ program.name }}</td>
        <td>{{ program.code }}</td>
        <td class="tabular-nums">{{ formatMoney(program.feeCents) }}</td>
        <td class="tabular-nums">{{ program.instalments }}</td>
        <td class="tabular-nums">{{ program.students }}</td>
        <td>
          <div class="flex gap-1">
            <AppButton
              variant="ghost"
              :disabled="auth.isVisitor"
              :aria-label="t('programs.editNamed', { name: program.name })"
              @click="edit(program)"
            >
              <Pencil :size="16" aria-hidden="true" />
            </AppButton>
            <AppButton
              variant="ghost"
              :disabled="auth.isVisitor || program.students > 0"
              :aria-label="t('programs.deleteNamed', { name: program.name })"
              @click="removing = program"
            >
              <Trash2 :size="16" aria-hidden="true" />
            </AppButton>
          </div>
        </td>
      </tr>
    </DataTable>
  </StateBlock>

  <ProgramDialog v-model:open="formOpen" :program="editing" />
  <ConfirmDialog
    v-model:open="removeOpen"
    :title="t('programs.deleteTitle', { name: removing?.name ?? '' })"
    :description="t('programs.deleteBody')"
    :busy="busy"
    @confirm="remove"
  />
</template>

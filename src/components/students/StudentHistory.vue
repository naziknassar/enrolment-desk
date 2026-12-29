<script setup lang="ts">
import ActivityList from '@/components/ActivityList.vue'
import StateBlock from '@/components/ui/StateBlock.vue'
import { useData } from '@/composables/useData'
import { useT } from '@/i18n'
import { queries } from '@/queries'

const { studentId } = defineProps<{ studentId: number }>()

const t = useT()
const { data, error, loading, run } = useData(...queries.activity(() => 1, studentId))
</script>

<template>
  <section class="card">
    <h2 class="mb-3 font-semibold">{{ t('student.history') }}</h2>
    <StateBlock :loading="loading" :error="error" @retry="run">
      <ActivityList :items="data?.items ?? []" />
    </StateBlock>
  </section>
</template>

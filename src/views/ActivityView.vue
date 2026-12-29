<script setup lang="ts">
import { ref } from 'vue'
import ActivityList from '@/components/ActivityList.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import StateBlock from '@/components/ui/StateBlock.vue'
import { useData } from '@/composables/useData'
import { useT } from '@/i18n'
import { queries } from '@/queries'

const t = useT()
const page = ref(1)
const { data, error, loading, run } = useData(...queries.activity(() => page.value))
</script>

<template>
  <PageHeader :title="t('activity.title')" />
  <StateBlock :loading="loading && !data" :error="error" @retry="run">
    <div class="card">
      <ActivityList :items="data?.items ?? []" linked />
    </div>
    <AppPagination
      v-if="data"
      :page="page"
      :total="data.total"
      :page-size="data.pageSize"
      @go="page = $event"
    />
  </StateBlock>
</template>

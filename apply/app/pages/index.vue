<script setup lang="ts">
import AppButton from '@/components/ui/AppButton.vue'
import StateBlock from '@/components/ui/StateBlock.vue'
import { useT } from '@/i18n'
import { formatMoney } from '@/lib/format'

const t = useT()
const { data: programs, error, status, refresh } = await usePrograms()

useSeoMeta({ title: t('apply.title'), description: t('apply.description') })
</script>

<template>
  <h1 class="text-2xl font-semibold">{{ t('apply.title') }}</h1>
  <p class="mb-6 text-muted">{{ t('apply.description') }}</p>

  <StateBlock :loading="status === 'pending'" :error="error ? 'network' : ''" @retry="refresh()">
    <ul class="grid gap-4 sm:grid-cols-2">
      <li v-for="program in programs" :key="program.code" class="card flex flex-col gap-3">
        <h2 class="text-lg font-semibold">{{ program.name }}</h2>
        <p class="text-sm text-muted">
          {{
            t('apply.fee', { fee: formatMoney(program.feeCents), count: program.instalments })
          }}
        </p>
        <AppButton variant="primary" class="mt-auto" :to="`/apply/${program.code}`">
          {{ t('apply.choose', { name: program.name }) }}
        </AppButton>
      </li>
    </ul>
  </StateBlock>
</template>

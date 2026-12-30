<script setup lang="ts">
import { config } from '@/config'
import { useT } from '@/i18n'

const t = useT()
</script>

<template>
  <aside
    v-if="config.contactUrl || config.contactEmail"
    class="border-b border-line bg-sunken px-4 py-2 text-center text-sm print:hidden"
  >
    {{ t('demo.banner') }}
    <a v-if="config.contactUrl" :href="config.contactUrl" class="ml-2 font-medium underline">
      {{ t('demo.contact') }}
    </a>
    <a
      v-if="config.contactEmail"
      :href="`mailto:${config.contactEmail}`"
      class="ml-2 font-medium underline"
    >
      {{ t('demo.email') }}
    </a>
  </aside>
</template>

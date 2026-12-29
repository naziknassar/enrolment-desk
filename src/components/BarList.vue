<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

const props = defineProps<{
  title: string
  items: { label: string; value: number; to: RouteLocationRaw }[]
}>()

const max = computed(() => Math.max(1, ...props.items.map((item) => item.value)))
</script>

<template>
  <section class="card">
    <h2 class="mb-3 font-semibold">{{ title }}</h2>
    <ul class="flex flex-col gap-3">
      <li v-for="item in items" :key="item.label">
        <RouterLink :to="item.to" class="group block text-sm">
          <span class="mb-1 flex justify-between gap-3">
            <span class="group-hover:underline">{{ item.label }}</span>
            <span class="tabular-nums">{{ item.value }}</span>
          </span>
          <span class="block h-2 rounded-full bg-sunken" aria-hidden="true">
            <span
              class="block h-full rounded-full bg-brand"
              :style="{ width: `${(item.value / max) * 100}%` }"
            />
          </span>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>

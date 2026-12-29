<script setup lang="ts">
defineProps<{ columns: string[] }>()
</script>

<template>
  <div class="card overflow-x-auto p-0">
    <table class="w-full text-left text-sm">
      <thead class="border-b border-line text-muted">
        <tr>
          <th v-for="column in columns" :key="column" scope="col" class="px-4 py-3 font-medium">
            {{ column }}
          </th>
        </tr>
      </thead>
      <tbody class="divide-y divide-line [&_td]:px-4 [&_td]:py-3">
        <slot />
      </tbody>
    </table>
  </div>
</template>

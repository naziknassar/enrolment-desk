<script setup lang="ts">
import { errorText } from '@/i18n'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <p v-if="auth.isVisitor" class="mb-3 text-sm text-muted">{{ errorText('demoLocked') }}</p>
</template>

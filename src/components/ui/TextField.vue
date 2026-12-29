<script setup lang="ts">
import FormField from './FormField.vue'

const model = defineModel<string>({ required: true })

const { type = 'text' } = defineProps<{
  label: string
  error?: string
  optional?: boolean
  type?: 'text' | 'email' | 'tel' | 'password' | 'search'
  autocomplete?: string
  placeholder?: string
  inputmode?: 'decimal' | 'numeric'
}>()
</script>

<template>
  <FormField v-slot="field" :label="label" :error="error" :optional="optional">
    <input
      :id="field.id"
      v-model="model"
      class="control"
      :type="type"
      :autocomplete="autocomplete"
      :placeholder="placeholder"
      :inputmode="inputmode"
      :aria-invalid="field.invalid"
      :aria-describedby="field.describedBy"
    />
  </FormField>
</template>

<script setup lang="ts">
import { parseDate, type DateValue } from '@internationalized/date'
import { Calendar, ChevronLeft, ChevronRight } from '@lucide/vue'
import {
  DatePickerCalendar,
  DatePickerCell,
  DatePickerCellTrigger,
  DatePickerContent,
  DatePickerField,
  DatePickerGrid,
  DatePickerGridBody,
  DatePickerGridHead,
  DatePickerGridRow,
  DatePickerHeadCell,
  DatePickerHeader,
  DatePickerHeading,
  DatePickerInput,
  DatePickerNext,
  DatePickerPrev,
  DatePickerRoot,
  DatePickerTrigger,
} from 'reka-ui'
import { computed, shallowRef, watch } from 'vue'
import { config } from '@/config'
import { useT } from '@/i18n'
import FormField from './FormField.vue'

/** ISO date (YYYY-MM-DD), or an empty string. */
const model = defineModel<string>({ required: true })

defineProps<{ label: string; error?: string }>()

const t = useT()
const parse = (iso: string) => (iso ? parseDate(iso) : undefined)

const value = shallowRef<DateValue | undefined>(parse(model.value))
watch(model, (iso) => {
  if (iso !== (value.value?.toString() ?? '')) value.value = parse(iso)
})

const update = (next: DateValue | undefined) => {
  value.value = next
  model.value = next?.toString() ?? ''
}

// en-GB keeps day before month, which avoids the usual mix-up.
const locale = computed(() => (config.locale === 'en' ? 'en-GB' : config.locale))
</script>

<template>
  <FormField v-slot="field" :label="label" :error="error">
    <DatePickerRoot
      :model-value="value"
      :locale="locale"
      granularity="day"
      @update:model-value="update"
    >
      <DatePickerField
        v-slot="{ segments }"
        class="control flex items-center gap-0.5 aria-invalid:border-danger"
        :aria-labelledby="field.labelId"
        :aria-describedby="field.describedBy"
        :aria-invalid="field.invalid"
      >
        <template v-for="(segment, index) in segments" :key="index">
          <DatePickerInput v-if="segment.part === 'literal'" :part="segment.part" class="text-muted">
            {{ segment.value }}
          </DatePickerInput>
          <DatePickerInput
            v-else
            :id="index === 0 ? field.id : undefined"
            :part="segment.part"
            class="rounded px-0.5 tabular-nums focus:bg-sunken data-[placeholder]:text-muted"
          >
            {{ segment.value }}
          </DatePickerInput>
        </template>
        <DatePickerTrigger
          class="ml-auto cursor-pointer rounded p-1 text-muted hover:text-ink"
          :aria-label="t('date.open')"
        >
          <Calendar :size="16" aria-hidden="true" />
        </DatePickerTrigger>
      </DatePickerField>

      <DatePickerContent :side-offset="4" class="popover p-3">
        <DatePickerCalendar v-slot="{ weekDays, grid }">
          <DatePickerHeader class="mb-2 flex items-center justify-between">
            <DatePickerPrev
              class="cursor-pointer rounded-md p-1.5 hover:bg-sunken"
              :aria-label="t('date.previousMonth')"
            >
              <ChevronLeft :size="16" aria-hidden="true" />
            </DatePickerPrev>
            <DatePickerHeading class="text-sm font-medium" />
            <DatePickerNext
              class="cursor-pointer rounded-md p-1.5 hover:bg-sunken"
              :aria-label="t('date.nextMonth')"
            >
              <ChevronRight :size="16" aria-hidden="true" />
            </DatePickerNext>
          </DatePickerHeader>
          <DatePickerGrid v-for="month in grid" :key="month.value.toString()">
            <DatePickerGridHead>
              <DatePickerGridRow class="flex">
                <DatePickerHeadCell v-for="day in weekDays" :key="day" class="w-9 text-xs text-muted">
                  {{ day }}
                </DatePickerHeadCell>
              </DatePickerGridRow>
            </DatePickerGridHead>
            <DatePickerGridBody>
              <DatePickerGridRow v-for="(week, index) in month.rows" :key="index" class="flex">
                <DatePickerCell v-for="date in week" :key="date.toString()" :date="date">
                  <DatePickerCellTrigger
                    :day="date"
                    :month="month.value"
                    class="flex size-9 cursor-pointer items-center justify-center rounded-md text-sm hover:bg-sunken data-[outside-view]:text-muted data-[selected]:bg-brand data-[selected]:text-on-brand"
                  />
                </DatePickerCell>
              </DatePickerGridRow>
            </DatePickerGridBody>
          </DatePickerGrid>
        </DatePickerCalendar>
      </DatePickerContent>
    </DatePickerRoot>
  </FormField>
</template>

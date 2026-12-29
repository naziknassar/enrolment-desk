<script setup lang="ts">
import { max } from 'd3-array'
import { scaleBand, scaleLinear } from 'd3-scale'
import { computed, ref, useTemplateRef } from 'vue'
import { useElementWidth } from '@/composables/useElementWidth'
import { useT } from '@/i18n'
import { formatMoney, formatMoneyShort, formatMonth } from '@/lib/format'

const props = defineProps<{ months: { month: string; amountCents: number }[] }>()

const HEIGHT = 200
const MARGIN = { top: 8, right: 0, bottom: 24, left: 52 }
const BAR_MAX = 24
const RADIUS = 4
const Y_TICKS = 4

const t = useT()
const width = useElementWidth(useTemplateRef<HTMLElement>('element'))

// D3 does the maths, Vue owns the DOM.
const x = computed(() =>
  scaleBand<string>()
    .domain(props.months.map((m) => m.month))
    .range([MARGIN.left, Math.max(MARGIN.left, width.value - MARGIN.right)])
    .padding(0.2),
)
const y = computed(() =>
  scaleLinear()
    .domain([0, max(props.months, (m) => m.amountCents) || 1])
    .nice(Y_TICKS)
    .range([HEIGHT - MARGIN.bottom, MARGIN.top]),
)

/** A column with rounded top corners, sitting flat on the baseline. */
function column(left: number, top: number, size: number) {
  const bottom = y.value(0)
  const r = Math.min(RADIUS, bottom - top, size / 2)
  return `M${left},${bottom}V${top + r}q0,${-r} ${r},${-r}h${size - 2 * r}q${r},0 ${r},${r}V${bottom}Z`
}

const bars = computed(() =>
  props.months.map((m) => {
    const slot = x.value(m.month) ?? 0
    const size = Math.min(BAR_MAX, x.value.bandwidth())
    const left = slot + (x.value.bandwidth() - size) / 2
    const top = y.value(m.amountCents)
    return { ...m, slot, top, centre: left + size / 2, path: column(left, top, size) }
  }),
)

const active = ref<string | null>(null)
const tooltip = computed(() => bars.value.find((bar) => bar.month === active.value))
// Every other month is labelled when space is tight.
const labelEvery = computed(() => (x.value.step() < 32 ? 2 : 1))
</script>

<template>
  <section class="card">
    <h2 class="mb-4 font-semibold">{{ t('dashboard.monthly') }}</h2>
    <div ref="element" class="relative">
      <svg :width="width" :height="HEIGHT" role="group" :aria-label="t('dashboard.monthly')">
        <g aria-hidden="true">
          <g v-for="tick in y.ticks(Y_TICKS)" :key="tick" :transform="`translate(0,${y(tick)})`">
            <line :x1="MARGIN.left" :x2="width" class="stroke-line" />
            <text :x="MARGIN.left - 8" dy="0.32em" text-anchor="end" class="fill-muted text-xs">
              {{ formatMoneyShort(tick) }}
            </text>
          </g>
          <template v-for="(bar, index) in bars" :key="bar.month">
            <text
              v-if="(bars.length - 1 - index) % labelEvery === 0"
              :x="bar.centre"
              :y="HEIGHT - 6"
              text-anchor="middle"
              class="fill-muted text-xs"
            >
              {{ formatMonth(bar.month) }}
            </text>
          </template>
        </g>
        <g
          v-for="bar in bars"
          :key="bar.month"
          tabindex="0"
          role="img"
          :aria-label="`${formatMonth(bar.month, true)}: ${formatMoney(bar.amountCents)}`"
          class="group"
          @pointerenter="active = bar.month"
          @pointerleave="active = null"
          @focus="active = bar.month"
          @blur="active = null"
        >
          <!-- The whole slot responds, not just the bar. -->
          <rect
            :x="bar.slot"
            :y="MARGIN.top"
            :width="x.bandwidth()"
            :height="HEIGHT - MARGIN.top - MARGIN.bottom"
            fill="transparent"
          />
          <path :d="bar.path" class="grow-up fill-brand group-hover:fill-brand-strong" />
        </g>
      </svg>
      <p
        v-if="tooltip"
        class="popover pointer-events-none absolute -translate-x-1/2 -translate-y-full px-2 py-1 text-xs whitespace-nowrap"
        :style="{
          left: `${Math.min(Math.max(tooltip.centre, 60), width - 60)}px`,
          top: `${Math.max(tooltip.top - 6, 40)}px`,
        }"
      >
        <span class="block font-semibold">{{ formatMoney(tooltip.amountCents) }}</span>
        <span class="text-muted">{{ formatMonth(tooltip.month, true) }}</span>
      </p>
    </div>
  </section>
</template>

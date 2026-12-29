import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/** Tracks an element's width, so an SVG chart can draw at its real size. */
export function useElementWidth(element: Readonly<Ref<HTMLElement | null>>) {
  const width = ref(0)
  let observer: ResizeObserver | undefined

  onMounted(() => {
    if (!element.value) return
    observer = new ResizeObserver(([entry]) => (width.value = entry?.contentRect.width ?? 0))
    observer.observe(element.value)
  })
  onBeforeUnmount(() => observer?.disconnect())

  return width
}

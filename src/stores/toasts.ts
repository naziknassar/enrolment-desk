import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface Toast {
  id: number
  message: string
  tone: 'success' | 'danger'
}

export const useToastStore = defineStore('toasts', () => {
  const toasts = ref<Toast[]>([])
  let nextId = 0

  const push = (message: string, tone: Toast['tone'] = 'success') => {
    toasts.value.push({ id: (nextId += 1), message, tone })
  }
  const remove = (id: number) => {
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  return { toasts, push, remove }
})

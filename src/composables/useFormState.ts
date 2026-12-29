import { fieldErrors } from '@shared/schemas'
import { ref } from 'vue'
import type { z } from 'zod'
import { RequestError } from '@/api/client'
import { errorText, translate } from '@/i18n'
import { useToastStore } from '@/stores/toasts'
import { errorCode } from './errorCode'

/** Checks input with the same schema the API uses, then shows any server-side field errors. */
export function useFormState() {
  const errors = ref<Record<string, string>>({})
  const saving = ref(false)
  const toasts = useToastStore()

  async function submit<T>(schema: z.ZodType<T>, values: unknown, save: (input: T) => Promise<void>) {
    if (saving.value) return
    const result = schema.safeParse(values)
    errors.value = result.success ? {} : fieldErrors(result.error)
    if (!result.success) {
      toasts.push(translate('form.check'), 'danger')
      return
    }

    saving.value = true
    try {
      await save(result.data)
    } catch (error) {
      if (error instanceof RequestError) errors.value = error.fields
      toasts.push(errorText(errorCode(error)), 'danger')
    } finally {
      saving.value = false
    }
  }

  return { errors, saving, submit }
}

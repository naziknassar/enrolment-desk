import type { z } from 'zod'
import { useChange } from './useChange'
import { useFormState } from './useFormState'

/** A dashboard form: as useFormState, and saved data is refreshed everywhere afterwards. */
export function useForm() {
  const { errors, saving, submit } = useFormState()
  const change = useChange()

  return {
    errors,
    saving,
    submit: <T>(schema: z.ZodType<T>, values: unknown, save: (input: T) => Promise<void>) =>
      submit(schema, values, (input) => change(() => save(input))),
  }
}

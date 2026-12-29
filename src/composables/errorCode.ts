import { RequestError } from '@/api/client'

export const errorCode = (error: unknown) =>
  error instanceof RequestError ? error.code : 'server'

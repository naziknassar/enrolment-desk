export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly fields?: Record<string, string>,
    /** Problems per line of an imported file. */
    readonly rows?: { row: number; fields: Record<string, string> }[],
  ) {
    super(code)
  }
}

export const notFound = () => new ApiError(404, 'notFound')

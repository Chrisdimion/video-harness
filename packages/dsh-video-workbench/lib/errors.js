export class WorkbenchError extends Error {
  constructor(message, status = 400, code = 'INVALID') {
    super(message)
    this.status = status
    this.code = code
  }
}

export const isAbort = error => error?.name === 'AbortError' || error?.name === 'TimeoutError'

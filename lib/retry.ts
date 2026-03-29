export async function withRetry<T>(
  fn: () => Promise<T>,
  options?: {
    maxAttempts?: number
    baseDelay?: number
    onRetry?: (attempt: number, error: unknown) => void
  }
): Promise<T> {
  const maxAttempts = options?.maxAttempts ?? 3
  const baseDelay = options?.baseDelay ?? 500
  let lastError: unknown

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (err: any) {
      lastError = err
      const status = err?.status ?? err?.statusCode ?? err?.response?.status
      // Don't retry on 4xx client errors except 429 (rate limit)
      if (status && status >= 400 && status < 500 && status !== 429) throw err
      if (attempt < maxAttempts) {
        const delay = status === 429
          ? baseDelay * Math.pow(2, attempt) * 2   // longer wait for rate limits
          : baseDelay * Math.pow(2, attempt - 1)
        options?.onRetry?.(attempt, err)
        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }
  }
  throw lastError
}

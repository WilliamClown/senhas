type Attempt = {
  count: number
  resetAt: number
}

export class RateLimiter {
  private readonly attempts = new Map<string, Attempt>()
  private readonly max: number
  private readonly windowMs: number

  constructor(max: number, windowMs: number) {
    this.max = max
    this.windowMs = windowMs
  }

  tooMany(key: string, now = Date.now()): boolean {
    const current = this.attempts.get(key)
    if (!current || current.resetAt <= now) {
      this.attempts.set(key, { count: 1, resetAt: now + this.windowMs })
      return false
    }
    current.count += 1
    return current.count > this.max
  }
}

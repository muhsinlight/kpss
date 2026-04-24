export class RateLimiter {
  private readonly buckets = new Map<string, Map<string, number[]>>();
  check(userId: string, event: string, maxRequests: number, windowMs: number): boolean {
    const now = Date.now();
    if (!this.buckets.has(userId)) {
      this.buckets.set(userId, new Map());
    }
    const userBucket = this.buckets.get(userId)!;
    if (!userBucket.has(event)) {
      userBucket.set(event, []);
    }
    const timestamps = userBucket.get(event)!;
    const filtered = timestamps.filter((t) => now - t < windowMs);
    userBucket.set(event, filtered);
    if (filtered.length >= maxRequests) {
      return false; 
    }
    filtered.push(now);
    return true;
  }
  clear(userId: string): void {
    this.buckets.delete(userId);
  }
}
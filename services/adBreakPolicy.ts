// Shared by every content screen. No timers or SDK side effects in this policy.
export class AdBreakPolicy {
  private actions = 0;
  private lastShownAt: number | null = null;
  constructor(private readonly startedAt: number) {}

  complete() { this.actions = Math.min(2, this.actions + 1); }

  eligible(now: number, everyTwoActions = false) {
    return this.actions >= 2 && (everyTwoActions || now - (this.lastShownAt ?? this.startedAt) >= 120000);
  }

  shown(now: number) { this.actions = 0; this.lastShownAt = now; }
}

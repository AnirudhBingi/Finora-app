class BalanceCacheService {
  private interval: ReturnType<typeof setInterval> | null = null;

  startPruner(intervalMs: number) {
    this.stopPruner();
    this.interval = setInterval(() => {
      // No-op prune placeholder
    }, intervalMs);
  }

  stopPruner() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }
}

export const balanceCacheService = new BalanceCacheService();

export default {
  balanceCacheService,
};


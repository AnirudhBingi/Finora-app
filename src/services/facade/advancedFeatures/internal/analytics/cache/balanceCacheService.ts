class InternalBalanceCacheService {
  private timers = new Set<ReturnType<typeof setTimeout>>();

  startPruner(intervalMs: number) {
    const timer = setInterval(() => {}, intervalMs);
    this.timers.add(timer);
  }

  stopPruner() {
    this.timers.forEach((timer) => clearInterval(timer));
    this.timers.clear();
  }
}

export const balanceCacheService = new InternalBalanceCacheService();

export default {
  balanceCacheService,
};


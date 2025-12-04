type UsageStats = {
  count: number;
  limit: number;
  remaining: number;
  status: 'ok' | 'limited';
};

class OCRUsageTracker {
  private static instance: OCRUsageTracker;
  private stats: UsageStats = {
    count: 0,
    limit: 1000,
    remaining: 1000,
    status: 'ok',
  };

  static getInstance() {
    if (!OCRUsageTracker.instance) {
      OCRUsageTracker.instance = new OCRUsageTracker();
    }
    return OCRUsageTracker.instance;
  }

  async getUsageStats(): Promise<UsageStats> {
    return { ...this.stats };
  }
}

export default OCRUsageTracker;


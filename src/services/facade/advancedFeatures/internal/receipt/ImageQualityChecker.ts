type QualityScore = {
  score: number;
  isPassing: boolean;
};

class ImageQualityChecker {
  private static instance: ImageQualityChecker;

  static getInstance() {
    if (!ImageQualityChecker.instance) {
      ImageQualityChecker.instance = new ImageQualityChecker();
    }
    return ImageQualityChecker.instance;
  }

  async quickCheck(_uri: string): Promise<QualityScore> {
    return { score: 100, isPassing: true };
  }
}

export default ImageQualityChecker;


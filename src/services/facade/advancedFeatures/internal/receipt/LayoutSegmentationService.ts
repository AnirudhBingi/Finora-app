type Segment = {
  text: string;
  confidence: number;
  boundingBox: { x: number; y: number; width: number; height: number };
  type: 'word' | 'line' | 'block';
};

export class LayoutSegmentationService {
  private static instance: LayoutSegmentationService;

  static getInstance() {
    if (!LayoutSegmentationService.instance) {
      LayoutSegmentationService.instance = new LayoutSegmentationService();
    }
    return LayoutSegmentationService.instance;
  }

  async segment(_imageUri: string): Promise<Segment[]> {
    return [];
  }
}

export default LayoutSegmentationService;


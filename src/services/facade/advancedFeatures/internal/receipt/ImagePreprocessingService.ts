class ImagePreprocessingService {
  private static instance: ImagePreprocessingService;

  static getInstance() {
    if (!ImagePreprocessingService.instance) {
      ImagePreprocessingService.instance = new ImagePreprocessingService();
    }
    return ImagePreprocessingService.instance;
  }

  async preprocess(_uri: string) {
    return { uri: _uri, steps: [] };
  }
}

export default ImagePreprocessingService;


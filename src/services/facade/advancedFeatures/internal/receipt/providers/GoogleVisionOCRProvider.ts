export class GoogleVisionOCRProvider {
  readonly name = 'google-vision';
  readonly type = 'cloud';

  async initialize() {
    return true;
  }

  async isAvailable() {
    return true;
  }

  async extractText(_payload: { imageUri: string }) {
    return {
      text: '',
      confidence: 0,
    };
  }

  async dispose() {
    return;
  }
}

export default GoogleVisionOCRProvider;


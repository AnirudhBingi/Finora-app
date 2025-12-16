type OCRResult = {
  attemptedProviders: string[];
  text?: string;
};

const telemetry: OCRResult[] = [];

export async function runOCR(_options: { imageUri: string; offline?: boolean }): Promise<OCRResult> {
  const result: OCRResult = { attemptedProviders: ['google-vision'] };
  telemetry.push(result);
  return result;
}

export function getOCRTelemetry() {
  return telemetry;
}

export function getOCRTelemetryMetrics() {
  return {
    attempts: telemetry.length,
  };
}


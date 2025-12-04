export class ValidationEngine {
  static getInstance() {
    return new ValidationEngine();
  }

  validate(_data: any) {
    return {
      isValid: true,
      issues: [],
    };
  }
}

export default ValidationEngine;


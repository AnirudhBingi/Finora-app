export class LLMSemanticParser {
  async parse(_input: string) {
    return {
      merchant: 'Sample Merchant',
      total: 0,
      items: [],
    };
  }
}

export default LLMSemanticParser;


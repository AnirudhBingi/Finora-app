/**
 * Layout Segmentation Service
 * 
 * Segments receipt OCR output into logical regions:
 * - Merchant header (store name, address, phone)
 * - Items table (line items with prices)
 * - Totals block (subtotal, tax, tip, total)
 * - Meta information (date, payment method, receipt number)
 * 
 * Uses spatial analysis and keyword matching to identify regions
 */

import { OCRBlock } from './ocr/IOCRProvider';

export interface ReceiptRegion {
  type: 'header' | 'items' | 'totals' | 'meta' | 'footer' | 'unknown';
  blocks: OCRBlock[];
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  confidence: number; // 0-100
  metadata?: Record<string, any>;
}

export interface SegmentationResult {
  regions: ReceiptRegion[];
  header?: ReceiptRegion;
  items?: ReceiptRegion;
  totals?: ReceiptRegion;
  meta?: ReceiptRegion;
  confidence: number; // Overall segmentation confidence
  processingTime: number;
}

export class LayoutSegmentationService {
  private static instance: LayoutSegmentationService;

  // Keywords for region detection
  private readonly HEADER_KEYWORDS = [
    'store', 'shop', 'market', 'restaurant', 'cafe', 'pizza', 'burger',
    'pharmacy', 'gas', 'fuel', 'eleven', 'walmart', 'target', 'cvs',
  ];

  private readonly TOTALS_KEYWORDS = [
    'subtotal', 'sub total', 'sub-total',
    'tax', 'sales tax', 'vat',
    'tip', 'gratuity',
    'total', 'amount due', 'grand total', 'balance due',
  ];

  private readonly META_KEYWORDS = [
    'date', 'time', 'receipt', 'transaction', 'trans',
    'cash', 'credit', 'debit', 'card', 'visa', 'mastercard',
    'payment', 'change', 'tender',
  ];

  private readonly FOOTER_KEYWORDS = [
    'thank', 'visit', 'again', 'save', 'rewards', 'points',
    'survey', 'feedback', 'call', 'phone',
  ];

  static getInstance(): LayoutSegmentationService {
    if (!LayoutSegmentationService.instance) {
      LayoutSegmentationService.instance = new LayoutSegmentationService();
    }
    return LayoutSegmentationService.instance;
  }

  /**
   * Segment receipt into logical regions
   */
  async segment(blocks: OCRBlock[], fullText: string): Promise<SegmentationResult> {
    const startTime = Date.now();
    console.log('🔍 [Segmentation] Starting layout analysis...');
    console.log(`   Blocks: ${blocks.length}`);

    if (blocks.length === 0) {
      return {
        regions: [],
        confidence: 0,
        processingTime: Date.now() - startTime,
      };
    }

    // Sort blocks by vertical position (top to bottom)
    const sortedBlocks = [...blocks].sort((a, b) => a.boundingBox.y - b.boundingBox.y);

    // Analyze spatial layout
    const spatialGroups = this.groupBlocksSpatially(sortedBlocks);

    // Classify each group
    const regions: ReceiptRegion[] = [];
    let header: ReceiptRegion | undefined;
    let items: ReceiptRegion | undefined;
    let totals: ReceiptRegion | undefined;
    let meta: ReceiptRegion | undefined;

    for (const group of spatialGroups) {
      const region = this.classifyRegion(group, fullText);
      regions.push(region);

      // Store typed references
      switch (region.type) {
        case 'header':
          if (!header || region.confidence > header.confidence) {
            header = region;
          }
          break;
        case 'items':
          if (!items || region.confidence > items.confidence) {
            items = region;
          }
          break;
        case 'totals':
          if (!totals || region.confidence > totals.confidence) {
            totals = region;
          }
          break;
        case 'meta':
          if (!meta || region.confidence > meta.confidence) {
            meta = region;
          }
          break;
      }
    }

    // Calculate overall confidence
    const confidence = this.calculateSegmentationConfidence(regions);

    const result: SegmentationResult = {
      regions,
      header,
      items,
      totals,
      meta,
      confidence,
      processingTime: Date.now() - startTime,
    };

    console.log('✅ [Segmentation] Complete:');
    console.log(`   Regions: ${regions.length}`);
    console.log(`   Header: ${header ? '✓' : '✗'}`);
    console.log(`   Items: ${items ? '✓' : '✗'}`);
    console.log(`   Totals: ${totals ? '✓' : '✗'}`);
    console.log(`   Meta: ${meta ? '✓' : '✗'}`);
    console.log(`   Confidence: ${confidence}%`);

    return result;
  }

  /**
   * Group blocks into spatial clusters (rows/sections)
   */
  private groupBlocksSpatially(blocks: OCRBlock[]): OCRBlock[][] {
    if (blocks.length === 0) return [];

    const groups: OCRBlock[][] = [];
    let currentGroup: OCRBlock[] = [blocks[0]];

    const VERTICAL_THRESHOLD = 50; // pixels - adjust based on typical receipt size

    for (let i = 1; i < blocks.length; i++) {
      const prevBlock = blocks[i - 1];
      const currBlock = blocks[i];

      // Check vertical distance
      const verticalGap = currBlock.boundingBox.y - (prevBlock.boundingBox.y + prevBlock.boundingBox.height);

      if (verticalGap > VERTICAL_THRESHOLD) {
        // Start new group
        groups.push(currentGroup);
        currentGroup = [currBlock];
      } else {
        // Add to current group
        currentGroup.push(currBlock);
      }
    }

    // Add last group
    if (currentGroup.length > 0) {
      groups.push(currentGroup);
    }

    return groups;
  }

  /**
   * Classify a group of blocks into a region type
   */
  private classifyRegion(blocks: OCRBlock[], fullText: string): ReceiptRegion {
    const groupText = blocks.map(b => b.text.toLowerCase()).join(' ');
    const avgConfidence = Math.round(blocks.reduce((sum, b) => sum + b.confidence, 0) / blocks.length);

    // Calculate bounding box for the group
    const boundingBox = this.calculateGroupBoundingBox(blocks);

    // Determine position in receipt (normalized 0-1)
    const normalizedY = boundingBox.y / 2000; // Assume typical receipt height

    // Score each type
    const scores = {
      header: this.scoreHeaderRegion(groupText, normalizedY, blocks),
      items: this.scoreItemsRegion(groupText, normalizedY, blocks),
      totals: this.scoreTotalsRegion(groupText, normalizedY, blocks),
      meta: this.scoreMetaRegion(groupText, normalizedY, blocks),
      footer: this.scoreFooterRegion(groupText, normalizedY, blocks),
    };

    // Find best match
    const bestType = Object.entries(scores).reduce((best, [type, score]) => 
      score > best.score ? { type, score } : best,
      { type: 'unknown', score: 0 }
    );

    return {
      type: bestType.type as any,
      blocks,
      boundingBox,
      confidence: Math.min(100, Math.round(bestType.score * avgConfidence / 100)),
      metadata: { scores },
    };
  }

  /**
   * Score likelihood of header region
   */
  private scoreHeaderRegion(text: string, normalizedY: number, blocks: OCRBlock[]): number {
    let score = 0;

    // Headers are typically at the top
    if (normalizedY < 0.2) score += 40;
    else if (normalizedY < 0.3) score += 20;

    // Check for header keywords
    const keywordMatches = this.HEADER_KEYWORDS.filter(kw => text.includes(kw)).length;
    score += keywordMatches * 15;

    // Headers typically have fewer blocks
    if (blocks.length <= 5) score += 10;

    // Headers often have larger text (higher confidence in good OCR)
    const avgConfidence = blocks.reduce((sum, b) => sum + b.confidence, 0) / blocks.length;
    if (avgConfidence > 85) score += 10;

    return Math.min(100, score);
  }

  /**
   * Score likelihood of items region
   */
  private scoreItemsRegion(text: string, normalizedY: number, blocks: OCRBlock[]): number {
    let score = 0;

    // Items are typically in the middle
    if (normalizedY >= 0.2 && normalizedY <= 0.7) score += 30;

    // Items have many blocks
    if (blocks.length > 5) score += 20;
    if (blocks.length > 10) score += 10;

    // Items contain prices (numbers with decimals)
    const priceMatches = text.match(/\d+\.\d{2}/g) || [];
    score += Math.min(30, priceMatches.length * 10);

    // Items contain quantity indicators
    if (text.match(/\b\d+\s*x\s/i)) score += 10;

    return Math.min(100, score);
  }

  /**
   * Score likelihood of totals region
   */
  private scoreTotalsRegion(text: string, normalizedY: number, blocks: OCRBlock[]): number {
    let score = 0;

    // Totals are typically near the bottom
    if (normalizedY > 0.6) score += 40;
    else if (normalizedY > 0.5) score += 20;

    // Check for totals keywords
    const keywordMatches = this.TOTALS_KEYWORDS.filter(kw => text.includes(kw)).length;
    score += keywordMatches * 20;

    // Totals contain prices
    const priceMatches = text.match(/\d+\.\d{2}/g) || [];
    if (priceMatches.length > 0) score += 20;

    return Math.min(100, score);
  }

  /**
   * Score likelihood of meta region
   */
  private scoreMetaRegion(text: string, normalizedY: number, blocks: OCRBlock[]): number {
    let score = 0;

    // Meta can be at top or bottom
    if (normalizedY < 0.15 || normalizedY > 0.8) score += 20;

    // Check for meta keywords
    const keywordMatches = this.META_KEYWORDS.filter(kw => text.includes(kw)).length;
    score += keywordMatches * 25;

    // Meta contains dates
    if (text.match(/\d{1,2}\/\d{1,2}\/\d{2,4}/)) score += 20;
    if (text.match(/\d{1,2}:\d{2}/)) score += 10;

    return Math.min(100, score);
  }

  /**
   * Score likelihood of footer region
   */
  private scoreFooterRegion(text: string, normalizedY: number, blocks: OCRBlock[]): number {
    let score = 0;

    // Footers are at the very bottom
    if (normalizedY > 0.8) score += 50;
    else if (normalizedY > 0.7) score += 20;

    // Check for footer keywords
    const keywordMatches = this.FOOTER_KEYWORDS.filter(kw => text.includes(kw)).length;
    score += keywordMatches * 15;

    return Math.min(100, score);
  }

  /**
   * Calculate bounding box encompassing all blocks
   */
  private calculateGroupBoundingBox(blocks: OCRBlock[]): { x: number; y: number; width: number; height: number } {
    if (blocks.length === 0) {
      return { x: 0, y: 0, width: 0, height: 0 };
    }

    const xs = blocks.map(b => b.boundingBox.x);
    const ys = blocks.map(b => b.boundingBox.y);
    const rights = blocks.map(b => b.boundingBox.x + b.boundingBox.width);
    const bottoms = blocks.map(b => b.boundingBox.y + b.boundingBox.height);

    const x = Math.min(...xs);
    const y = Math.min(...ys);
    const width = Math.max(...rights) - x;
    const height = Math.max(...bottoms) - y;

    return { x, y, width, height };
  }

  /**
   * Calculate overall segmentation confidence
   */
  private calculateSegmentationConfidence(regions: ReceiptRegion[]): number {
    if (regions.length === 0) return 0;

    // Check if we have all major regions
    const hasHeader = regions.some(r => r.type === 'header');
    const hasItems = regions.some(r => r.type === 'items');
    const hasTotals = regions.some(r => r.type === 'totals');

    let score = 0;

    // Major regions present
    if (hasHeader) score += 25;
    if (hasItems) score += 35;
    if (hasTotals) score += 30;

    // Average region confidence
    const avgConfidence = regions.reduce((sum, r) => sum + r.confidence, 0) / regions.length;
    score += avgConfidence * 0.1; // Up to 10 points

    return Math.min(100, Math.round(score));
  }

  /**
   * Extract specific information from regions
   */
  extractFromRegion(region: ReceiptRegion, fieldType: 'merchant' | 'date' | 'total'): string | null {
    const text = region.blocks.map(b => b.text).join(' ');

    switch (fieldType) {
      case 'merchant':
        // Find first substantial line (likely store name)
        for (const block of region.blocks) {
          if (block.text.length >= 3 && block.text.length <= 50 && !/\d+\.\d{2}/.test(block.text)) {
            return block.text;
          }
        }
        return null;

      case 'date':
        // Find date pattern
        const dateMatch = text.match(/\d{1,2}\/\d{1,2}\/\d{2,4}/);
        return dateMatch ? dateMatch[0] : null;

      case 'total':
        // Find total amount
        const totalMatch = text.match(/total\s*:?\s*\$?(\d+\.\d{2})/i);
        return totalMatch ? totalMatch[1] : null;

      default:
        return null;
    }
  }
}


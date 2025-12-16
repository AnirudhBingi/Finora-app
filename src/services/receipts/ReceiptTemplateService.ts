import { getFirestore } from '../../lib/firebase';
import { collection, getDocs } from 'firebase/firestore';

export interface TemplateAwareItem {
  name: string;
  price: number;
  quantity: number;
  lineNumber: number;
  confidence?: number;
  category?: string;
  originalName?: string;
  templateRuleId?: string;
}

export interface ReceiptTemplateRule {
  id: string;
  match: string;
  flags?: string;
  replaceName?: string;
  category?: string;
  quantity?: number;
  priceMultiplier?: number;
}

export interface ReceiptTemplate {
  id: string;
  merchant: string;
  aliases?: string[];
  defaultCategory?: string;
  priority?: number;
  source: 'builtin' | 'remote';
  lineItemRules: ReceiptTemplateRule[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface TemplateApplicationContext {
  rawLines?: string[];
  rawText?: string;
}

export interface TemplateAppliedDetails {
  id: string;
  merchant: string;
  source: 'builtin' | 'remote';
  appliedRuleIds: string[];
  defaultCategory?: string;
}

export interface TemplateApplicationResult<T extends TemplateAwareItem> {
  items: T[];
  templateApplied?: TemplateAppliedDetails;
}

const db = getFirestore();
const FETCH_INTERVAL_MS = 5 * 60 * 1000;

const BUILT_IN_TEMPLATES: ReceiptTemplate[] = [
  {
    id: 'builtin_starbucks_v1',
    merchant: 'Starbucks',
    aliases: ['Starbucks Coffee'],
    defaultCategory: 'food',
    priority: 100,
    source: 'builtin',
    lineItemRules: [
      {
        id: 'builtin_starbucks_beverage',
        match: '(latte|flat\\s*white|americano|espresso|cold\\s*brew|mocha|macchiato|cappuccino)',
        flags: 'i',
        replaceName: 'Coffee Beverage',
        category: 'coffee',
      },
      {
        id: 'builtin_starbucks_pastry',
        match: '(croissant|cake|muffin|bagel|cookie|brownie)',
        flags: 'i',
        replaceName: 'Bakery Item',
        category: 'snacks',
      },
    ],
  },
  {
    id: 'builtin_chipotle_v1',
    merchant: 'Chipotle',
    aliases: ['Chipotle Mexican Grill'],
    defaultCategory: 'food',
    priority: 90,
    source: 'builtin',
    lineItemRules: [
      {
        id: 'builtin_chipotle_burrito',
        match: '(burrito|bowl|taco|quesadilla)',
        flags: 'i',
        category: 'food',
      },
      {
        id: 'builtin_chipotle_drink',
        match: '(drink|soda|tea|lemonade)',
        flags: 'i',
        category: 'beverages',
      },
      {
        id: 'builtin_chipotle_sides',
        match: '(chips|guacamole|queso)',
        flags: 'i',
        category: 'snacks',
      },
    ],
  },
];

class ReceiptTemplateService {
  private static instance: ReceiptTemplateService;
  private readonly builtinTemplates: ReceiptTemplate[] = BUILT_IN_TEMPLATES;
  private remoteTemplates: ReceiptTemplate[] = [];
  private templateIndex = new Map<string, ReceiptTemplate>();
  private lastFetchedAt: number | null = null;

  private constructor() {
    this.rebuildIndex();
  }

  static getInstance(): ReceiptTemplateService {
    if (!ReceiptTemplateService.instance) {
      ReceiptTemplateService.instance = new ReceiptTemplateService();
    }
    return ReceiptTemplateService.instance;
  }

  async applyTemplates<T extends TemplateAwareItem>(
    merchantName: string,
    items: T[],
    context: TemplateApplicationContext = {}
  ): Promise<TemplateApplicationResult<T>> {
    if (!merchantName || items.length === 0) {
      return { items };
    }

    await this.ensureTemplatesLoaded();

    const template = this.findTemplate(merchantName);
    if (!template) {
      return { items };
    }

    const updatedItems = items.map((item) => ({ ...item }));
    const appliedRuleIds = new Set<string>();
    let ruleApplied = false;

    const lines = context.rawLines || [];

    template.lineItemRules.forEach((rule) => {
      const regex = this.buildRegex(rule);

      updatedItems.forEach((item, index) => {
        const lineText = lines[item.lineNumber] ?? lines[index] ?? '';
        regex.lastIndex = 0;
        const matchesItem = regex.test(item.name);
        regex.lastIndex = 0;
        const matchesLine = lineText ? regex.test(lineText) : false;

        if (!matchesItem && !matchesLine) {
          return;
        }

        ruleApplied = true;
        appliedRuleIds.add(rule.id);

        if (rule.replaceName && rule.replaceName.trim().length > 0) {
          if (!item.originalName) {
            item.originalName = item.name;
          }
          item.name = this.toTitleCase(rule.replaceName.trim());
        }

        if (rule.category && rule.category.trim().length > 0) {
          item.category = rule.category.trim();
        }

        if (typeof rule.quantity === 'number' && rule.quantity > 0) {
          item.quantity = rule.quantity;
        }

        if (typeof rule.priceMultiplier === 'number' && Number.isFinite(rule.priceMultiplier)) {
          const nextPrice = item.price * rule.priceMultiplier;
          item.price = Number.isFinite(nextPrice) ? parseFloat(nextPrice.toFixed(2)) : item.price;
        }

        item.templateRuleId = rule.id;
      });
    });

    let defaultCategoryApplied = false;
    if (template.defaultCategory && template.defaultCategory.trim().length > 0) {
      const defaultCategory = template.defaultCategory.trim();
      updatedItems.forEach((item) => {
        if (!item.category || item.category.trim().length === 0) {
          item.category = defaultCategory;
          defaultCategoryApplied = true;
        }
      });
    }

    if (!ruleApplied && !defaultCategoryApplied) {
      return { items };
    }

    return {
      items: updatedItems,
      templateApplied: {
        id: template.id,
        merchant: template.merchant,
        source: template.source,
        appliedRuleIds: Array.from(appliedRuleIds),
        defaultCategory: template.defaultCategory,
      },
    };
  }

  resetForTesting(): void {
    if (process.env.NODE_ENV !== 'test') {
      return;
    }

    this.remoteTemplates = [];
    this.lastFetchedAt = null;
    this.rebuildIndex();
  }

  private async ensureTemplatesLoaded(): Promise<void> {
    if (!db) {
      return;
    }

    const now = Date.now();
    if (this.lastFetchedAt && now - this.lastFetchedAt < FETCH_INTERVAL_MS) {
      return;
    }

    try {
      const snapshot = await getDocs(collection(db, 'receiptTemplates'));
      const templates: ReceiptTemplate[] = [];

      let index = 0;
      snapshot.forEach((docSnapshot) => {
        const data = docSnapshot.data() as Record<string, unknown>;
        const template = this.deserializeTemplate(docSnapshot.id, data, index);
        index++;
        if (template) {
          templates.push(template);
        }
      });

      this.remoteTemplates = templates;
      this.lastFetchedAt = now;
      this.rebuildIndex();
    } catch (error) {
      console.warn('[ReceiptTemplateService] Failed to load remote templates:', error);
      this.lastFetchedAt = now;
    }
  }

  private rebuildIndex(): void {
    this.templateIndex.clear();
    const combined = [...this.builtinTemplates, ...this.remoteTemplates];
    combined.forEach((template) => {
      this.registerTemplate(template);
    });
  }

  private registerTemplate(template: ReceiptTemplate): void {
    const keys = [
      this.normalizeMerchant(template.merchant),
      ...(template.aliases ?? []).map((alias) => this.normalizeMerchant(alias)),
    ].filter((value): value is string => Boolean(value));

    keys.forEach((key) => {
      const current = this.templateIndex.get(key);
      if (!current || (template.priority ?? 0) >= (current.priority ?? 0)) {
        this.templateIndex.set(key, template);
      }
    });
  }

  private findTemplate(merchantName: string): ReceiptTemplate | undefined {
    const normalized = this.normalizeMerchant(merchantName);
    if (!normalized) {
      return undefined;
    }
    return this.templateIndex.get(normalized);
  }

  private deserializeTemplate(
    id: string,
    data: Record<string, unknown>,
    index: number
  ): ReceiptTemplate | null {
    const merchant = this.safeString(data.merchant) || this.safeString(data.merchantName);
    if (!merchant) {
      return null;
    }

    const aliases = Array.isArray(data.aliases)
      ? data.aliases
          .map((alias) => this.safeString(alias))
          .filter((alias): alias is string => Boolean(alias))
      : [];

    const defaultCategory = this.safeString(data.defaultCategory);
    const priority = typeof data.priority === 'number' ? data.priority : 0;
    const rawRules = Array.isArray(data.lineItemRules) ? data.lineItemRules : [];
    const lineItemRules = rawRules
      .map((rule, ruleIndex) => this.deserializeRule(rule, `${id}_rule_${ruleIndex}`))
      .filter((rule): rule is ReceiptTemplateRule => Boolean(rule));

    return {
      id,
      merchant,
      aliases,
      defaultCategory,
      priority,
      source: 'remote',
      lineItemRules,
      createdAt: this.safeDate(data.createdAt) ?? undefined,
      updatedAt: this.safeDate(data.updatedAt) ?? undefined,
    };
  }

  private deserializeRule(input: unknown, fallbackId: string): ReceiptTemplateRule | null {
    if (!input || typeof input !== 'object') {
      return null;
    }

    const raw = input as Record<string, unknown>;
    const match = this.safeString(raw.match) || this.safeString(raw.pattern);
    if (!match) {
      return null;
    }

    const id = this.safeString(raw.id) || fallbackId;
    const flags = this.safeString(raw.flags) || 'i';
    const replaceName = this.safeString(raw.replaceName || raw.replacement || raw.name);
    const category = this.safeString(raw.category);
    const quantity =
      typeof raw.quantity === 'number' && Number.isFinite(raw.quantity) ? raw.quantity : undefined;
    const priceMultiplier =
      typeof raw.priceMultiplier === 'number' && Number.isFinite(raw.priceMultiplier)
        ? raw.priceMultiplier
        : undefined;

    return {
      id,
      match,
      flags,
      replaceName,
      category,
      quantity,
      priceMultiplier,
    };
  }

  private buildRegex(rule: ReceiptTemplateRule): RegExp {
    const flags = rule.flags && rule.flags.length > 0 ? rule.flags : 'i';
    try {
      return new RegExp(rule.match, flags);
    } catch (error) {
      console.warn('[ReceiptTemplateService] Invalid rule pattern:', rule.id, error);
      return new RegExp(rule.match.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
    }
  }

  private normalizeMerchant(value: string): string | null {
    if (!value) {
      return null;
    }
    return value.trim().toLowerCase().replace(/\s+/g, ' ');
  }

  private safeString(value: unknown): string | undefined {
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
    return undefined;
  }

  private safeDate(value: unknown): Date | null {
    if (!value) {
      return null;
    }
    if (value instanceof Date) {
      return value;
    }
    if (typeof value === 'object' && typeof (value as any)?.toDate === 'function') {
      try {
        return (value as any).toDate();
      } catch {
        return null;
      }
    }
    if (typeof value === 'string' || typeof value === 'number') {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) {
        return date;
      }
    }
    return null;
  }

  private toTitleCase(value: string): string {
    return value
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }
}

export const receiptTemplateService = ReceiptTemplateService.getInstance();
export default ReceiptTemplateService;


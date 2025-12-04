export interface ChoreTemplate {
  id: string;
  name: string;
  category: string;
  points: number;
  defaultRecurrence: 'none' | 'daily' | 'weekly' | 'monthly';
}

const defaultTemplates: ChoreTemplate[] = [
  { id: 'tpl_trash', name: 'Take out trash', category: 'trash', points: 10, defaultRecurrence: 'weekly' },
  { id: 'tpl_dishes', name: 'Do the dishes', category: 'kitchen', points: 8, defaultRecurrence: 'daily' },
  { id: 'tpl_laundry', name: 'Laundry', category: 'laundry', points: 12, defaultRecurrence: 'weekly' },
  { id: 'tpl_bathroom', name: 'Clean bathroom', category: 'bathroom', points: 14, defaultRecurrence: 'weekly' },
  { id: 'tpl_vacuum', name: 'Vacuum living room', category: 'livingroom', points: 10, defaultRecurrence: 'weekly' },
  { id: 'tpl_counters', name: 'Wipe kitchen counters', category: 'kitchen', points: 6, defaultRecurrence: 'daily' },
  { id: 'tpl_plants', name: 'Water plants', category: 'plants', points: 5, defaultRecurrence: 'weekly' },
  { id: 'tpl_bed', name: 'Change bed sheets', category: 'bedroom', points: 10, defaultRecurrence: 'weekly' },
  { id: 'tpl_pets', name: 'Clean litter box', category: 'pets', points: 10, defaultRecurrence: 'daily' },
  { id: 'tpl_filters', name: 'Replace air filter', category: 'maintenance', points: 8, defaultRecurrence: 'monthly' },
];

export const choreTemplateService = {
  async listTemplates(): Promise<ChoreTemplate[]> {
    return defaultTemplates;
  },
};



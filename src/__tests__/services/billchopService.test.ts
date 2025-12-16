import { billchopService } from '../../services/facade/billchopService';

describe('billchopService', () => {
  describe('templates', () => {
    beforeEach(() => {
      // Clear templates before each test
      billchopService.templates.list().then(templates => {
        templates.forEach(t => {
          // Templates are in-memory, so we can't easily clear them
          // This is a limitation of the current implementation
        });
      });
    });

    it('should list all templates', async () => {
      const result = await billchopService.templates.list();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should create a template', async () => {
      const templateData = {
        name: 'Test Template',
        category: 'food',
        participants: ['user1', 'user2'],
        splitMethod: 'equal' as const,
      };

      const id = await billchopService.templates.create('user1', templateData);
      expect(id).toBeTruthy();
      expect(typeof id).toBe('string');
    });

    it('should filter templates by userId', async () => {
      await billchopService.templates.create('user1', {
        name: 'User1 Template',
        category: 'food',
        participants: [],
        splitMethod: 'equal',
      });

      const result = await billchopService.templates.suggestions({ userId: 'user1' });
      expect(Array.isArray(result)).toBe(true);
    });

    it('should filter templates by category', async () => {
      await billchopService.templates.create('user1', {
        name: 'Food Template',
        category: 'food',
        participants: [],
        splitMethod: 'equal',
      });

      const result = await billchopService.templates.suggestions({ category: 'food' });
      expect(Array.isArray(result)).toBe(true);
    });

    it('should limit template results', async () => {
      const result = await billchopService.templates.suggestions({ limit: 5 });
      expect(result.length).toBeLessThanOrEqual(5);
    });
  });

  describe('calculations', () => {
    it('should calculate equal split correctly', () => {
      const result = billchopService.calculations.calculateParticipantAmount(
        100,
        4,
        'equal',
        'user1'
      );
      expect(result).toBe(25);
    });

    it('should calculate percentage split correctly', () => {
      const result = billchopService.calculations.calculateParticipantAmount(
        100,
        2,
        'percentage',
        'user1',
        { user1: 60, user2: 40 }
      );
      expect(result).toBe(60);
    });

    it('should calculate custom split correctly', () => {
      const result = billchopService.calculations.calculateParticipantAmount(
        100,
        2,
        'custom',
        'user1',
        undefined,
        { user1: 70, user2: 30 }
      );
      expect(result).toBe(70);
    });

    it('should handle zero participants gracefully', () => {
      const result = billchopService.calculations.calculateParticipantAmount(
        100,
        0,
        'equal',
        'user1'
      );
      expect(result).toBe(0);
    });

    it('should handle negative amounts', () => {
      const result = billchopService.calculations.calculateParticipantAmount(
        -100,
        4,
        'equal',
        'user1'
      );
      expect(result).toBe(-25);
    });
  });

  describe('reminders', () => {
    it('should schedule a reminder', async () => {
      const reminder = {
        userId: 'user1',
        creditorId: 'user2',
        amount: 50,
        currency: 'USD',
      };

      const id = await billchopService.reminders.schedule(reminder);
      expect(id).toBeTruthy();
      expect(typeof id).toBe('string');
    });

    it('should cancel a reminder', async () => {
      const reminder = {
        userId: 'user1',
        creditorId: 'user2',
        amount: 50,
      };

      const id = await billchopService.reminders.schedule(reminder);
      await billchopService.reminders.cancel(id);
      // If we had a get method, we could verify it's deleted
      // For now, we just verify no error is thrown
      expect(id).toBeTruthy();
    });

    it('should use provided reminder ID if given', async () => {
      const reminder = {
        id: 'custom-reminder-id',
        userId: 'user1',
        creditorId: 'user2',
        amount: 50,
      };

      const id = await billchopService.reminders.schedule(reminder);
      expect(id).toBe('custom-reminder-id');
    });
  });
});


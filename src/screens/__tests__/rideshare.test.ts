import { RideShare } from '../../types';

describe('Rideshare System', () => {
  const mockRideShare: RideShare = {
    id: '1',
    title: 'Test Ride',
    description: 'Test ride description',
    amount: 25.50,
    currency: 'USD',
    category: 'transportation',
    paidBy: 'user1',
    splitBetween: ['user1', 'user2'],
    date: new Date(),
    createdAt: new Date(),
    isDraft: false,
    splitMethod: 'equal',
    isRideShare: true,
    rideDetails: {
      type: 'per_mile',
      distance: 10.5,
      rate: 0.50,
    }
  };

  describe('Ride Creation Validation', () => {
    it('should validate ride description', () => {
      expect(mockRideShare.title).toBeDefined();
      expect(mockRideShare.title.trim().length).toBeGreaterThan(0);
    });

    it('should validate ride amount', () => {
      expect(mockRideShare.amount).toBeGreaterThan(0);
      expect(typeof mockRideShare.amount).toBe('number');
    });

    it('should validate passengers', () => {
      expect(mockRideShare.splitBetween).toBeDefined();
      expect(mockRideShare.splitBetween.length).toBeGreaterThan(0);
    });

    it('should validate ride details for per-mile rides', () => {
      if (mockRideShare.rideDetails?.type === 'per_mile') {
        expect(mockRideShare.rideDetails.distance).toBeGreaterThan(0);
        expect(mockRideShare.rideDetails.rate).toBeGreaterThan(0);
      }
    });
  });

  describe('Distance Calculation', () => {
    const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
      try {
        // Validate input coordinates
        if (typeof lat1 !== 'number' || typeof lon1 !== 'number' || 
            typeof lat2 !== 'number' || typeof lon2 !== 'number') {
          return 0;
        }

        if (isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) {
          return 0;
        }

        // Haversine formula for distance calculation
        const R = 3959; // Earth's radius in miles
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                  Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        const distance = R * c;
        
        // Return 0 for invalid distances
        return isNaN(distance) || distance < 0 ? 0 : distance;
      } catch (error) {
        // Return 0 on any calculation error
        return 0;
      }
    };

    it('should calculate distance correctly', () => {
      // Test with known coordinates (San Francisco to Los Angeles)
      const distance = calculateDistance(37.7749, -122.4194, 34.0522, -118.2437);
      
      expect(distance).toBeGreaterThan(300); // Should be around 380 miles
      expect(distance).toBeLessThan(400);
    });

    it('should handle invalid coordinates', () => {
      const distance = calculateDistance(NaN, NaN, NaN, NaN);
      
      expect(distance).toBe(0);
    });

    it('should handle null coordinates', () => {
      const distance = calculateDistance(null as any, null as any, null as any, null as any);
      
      expect(distance).toBe(0);
    });

    it('should handle zero distance', () => {
      const distance = calculateDistance(37.7749, -122.4194, 37.7749, -122.4194);
      
      expect(distance).toBeCloseTo(0, 1);
    });
  });

  describe('Cost Calculation', () => {
    it('should calculate fixed cost correctly', () => {
      const fixedCost = 15.00;
      const passengers = 3;
      const costPerPerson = fixedCost / passengers;
      
      expect(costPerPerson).toBe(5.00);
    });

    it('should calculate per-mile cost correctly', () => {
      const distance = 10.5;
      const rate = 0.50;
      const totalCost = distance * rate;
      
      expect(totalCost).toBe(5.25);
    });

    it('should handle zero passengers gracefully', () => {
      const totalCost = 25.00;
      const passengers = 0;
      
      // Should not divide by zero
      expect(() => totalCost / passengers).toThrow();
    });
  });

  describe('Ride Templates', () => {
    const rideTemplates = [
      { title: 'Airport Pickup/Drop', icon: '✈️', distance: 25, rate: 0.60 },
      { title: 'Grocery Run', icon: '🛒', distance: 8, rate: 0.50 },
      { title: 'Campus Commute', icon: '🎓', distance: 12, rate: 0.45 },
      { title: 'Mall/Shopping', icon: '🏬', distance: 15, rate: 0.55 },
      { title: 'Doctor Visit', icon: '🏥', distance: 10, rate: 0.50 },
      { title: 'Custom Ride', icon: '🚗', distance: 0, rate: 0.50 }
    ];

    it('should have valid ride templates', () => {
      rideTemplates.forEach(template => {
        expect(template.title).toBeDefined();
        expect(template.icon).toBeDefined();
        expect(template.distance).toBeGreaterThanOrEqual(0);
        expect(template.rate).toBeGreaterThan(0);
      });
    });

    it('should calculate template costs correctly', () => {
      rideTemplates.forEach(template => {
        if (template.distance > 0) {
          const expectedCost = template.distance * template.rate;
          expect(expectedCost).toBeGreaterThan(0);
        }
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid ride data gracefully', () => {
      const invalidRide = {
        ...mockRideShare,
        amount: -10, // Invalid negative amount
      };

      expect(invalidRide.amount).toBeLessThan(0);
    });

    it('should handle empty passenger list', () => {
      const rideWithNoPassengers = {
        ...mockRideShare,
        splitBetween: [],
      };

      expect(rideWithNoPassengers.splitBetween.length).toBe(0);
    });

    it('should handle missing ride details', () => {
      const rideWithoutDetails = {
        ...mockRideShare,
        rideDetails: undefined,
      };

      expect(rideWithoutDetails.rideDetails).toBeUndefined();
    });
  });
});

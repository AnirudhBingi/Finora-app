/**
 * balanceCacheService pruner lifecycle tests
 */
import { balanceCacheService } from '../../services/facade/advancedFeatures/internal/analytics/cache/balanceCacheService';

describe('balanceCacheService pruner', () => {
  beforeAll(() => {
    jest.useFakeTimers();
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  afterEach(() => {
    balanceCacheService.stopPruner();
  });

  it('starts and stops pruner timers safely', () => {
    const setIntervalSpy = jest.spyOn(global, 'setInterval');
    const clearIntervalSpy = jest.spyOn(global, 'clearInterval');

    balanceCacheService.startPruner(50);
    jest.advanceTimersByTime(150);
    expect(setIntervalSpy).toHaveBeenCalledTimes(1);

    balanceCacheService.startPruner(50);
    jest.advanceTimersByTime(150);
    expect(setIntervalSpy).toHaveBeenCalledTimes(2);

    balanceCacheService.stopPruner();
    expect(clearIntervalSpy).toHaveBeenCalled();

    setIntervalSpy.mockRestore();
    clearIntervalSpy.mockRestore();
  });
});



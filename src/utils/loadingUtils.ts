/**
 * Utility function to manage loading state with proper error handling
 * @param setLoading Function to set loading state
 * @param operation Async operation to perform
 * @param onError Optional error handler
 */
export const withLoadingState = async <T>(
  setLoading: (loading: boolean) => void,
  operation: () => Promise<T>,
  onError?: (error: any) => void
): Promise<T | undefined> => {
  try {
    setLoading(true);
    return await operation();
  } catch (error) {
    console.error('Operation failed:', error);
    onError?.(error);
    return undefined;
  } finally {
    setLoading(false);
  }
};

/**
 * Utility function for optimistic updates with rollback on failure
 * @param setLoading Function to set loading state
 * @param optimisticUpdate Function to apply optimistic update
 * @param operation Async operation to perform
 * @param rollback Function to rollback optimistic update
 * @param onError Optional error handler
 */
export const withOptimisticUpdate = async <T>(
  setLoading: (loading: boolean) => void,
  optimisticUpdate: () => void,
  operation: () => Promise<T>,
  rollback: () => void,
  onError?: (error: any) => void
): Promise<T | undefined> => {
  try {
    setLoading(true);
    optimisticUpdate();
    return await operation();
  } catch (error) {
    console.error('Operation failed, rolling back:', error);
    rollback();
    onError?.(error);
    return undefined;
  } finally {
    setLoading(false);
  }
};

/**
 * Centralized Firebase error handling
 * @param error Error object
 * @param operation Description of the operation that failed
 */
export const handleFirebaseError = (error: any, operation: string) => {
  console.error(`❌ ${operation} failed:`, error);
  
  // Handle specific Firebase error codes
  if (error?.code === 'permission-denied') {
    console.warn('⚠️ Permission denied - user may not be authenticated');
  } else if (error?.code === 'unavailable') {
    console.warn('⚠️ Firebase service unavailable');
  } else if (error?.code === 'not-found') {
    console.warn('⚠️ Resource not found');
  }
  
  // You can add more specific error handling here
  // For example, showing user-friendly error messages
};

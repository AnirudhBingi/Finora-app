import { serverTimestamp } from "firebase/firestore";

// Helper functions to safely get timestamps
export const getSafeTimestamp = () => {
  try {
    // Try to use serverTimestamp first
    return serverTimestamp();
  } catch (error) {
    console.warn('⚠️ serverTimestamp failed, using regular Date:', error);
    // Fallback to regular Date if serverTimestamp fails
    return new Date();
  }
};

export const getSafeCreatedAt = () => {
  try {
    return serverTimestamp();
  } catch (error) {
    console.warn('⚠️ serverTimestamp failed for createdAt, using regular Date:', error);
    return new Date();
  }
};

export const getSafeUpdatedAt = () => {
  try {
    return serverTimestamp();
  } catch (error) {
    console.warn('⚠️ serverTimestamp failed for updatedAt, using regular Date:', error);
    return new Date();
  }
};

export const getSafeLastActiveAt = () => {
  try {
    return serverTimestamp();
  } catch (error) {
    console.warn('⚠️ serverTimestamp failed for lastActiveAt, using regular Date:', error);
    return new Date();
  }
};

export const getSafeDataSyncTimestamp = () => {
  try {
    return serverTimestamp();
  } catch (error) {
    console.warn('⚠️ serverTimestamp failed for dataSync, using regular Date:', error);
    return new Date();
  }
};

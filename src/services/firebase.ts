// ⚠️ DEPRECATED: This file is no longer used in the codebase
// All imports have been migrated to src/lib/firebase.ts
// This file can be safely deleted after verification
// Last migration: October 13, 2025

import { firestore, storage, auth } from '../lib/firebase';
import { enableNetwork, disableNetwork } from "firebase/firestore";

// Re-export for backward compatibility
export const db = firestore;
export { storage, auth };

// Network management for offline/online functionality
export const enableFirebaseNetwork = () => enableNetwork(db);
export const disableFirebaseNetwork = () => disableNetwork(db);

// Legacy auth instance function (deprecated)
export function getAuthInstance() {
  console.warn('⚠️ getAuthInstance() is deprecated. Use auth from src/lib/firebase.ts instead');
  return auth;
}

// ==================== STORAGE SERVICE ====================
// DEPRECATED: Use src/lib/firebase.ts instead

import { ref, uploadBytes, getDownloadURL, deleteObject, getMetadata } from 'firebase/storage';

export interface StorageService {
  uploadFile(fileName: string, fileUri: string): Promise<string>;
  deleteFile(fileName: string): Promise<void>;
  getFileUrl(fileName: string): Promise<string>;
  getFileMetadata(fileName: string): Promise<Record<string, unknown>>;
}

class StorageServiceImpl implements StorageService {
  /**
   * Upload file to Firebase Storage
   */
  async uploadFile(fileName: string, fileUri: string): Promise<string> {
    try {
      // Validate inputs
      if (!fileName || !fileUri) {
        throw new Error('FileName and fileUri are required');
      }

      // Additional validation for file URI
      if (typeof fileUri !== 'string' || fileUri.trim() === '') {
        throw new Error('Invalid fileUri provided');
      }

      // Check if fileUri is a valid URI format
      if (!fileUri.startsWith('file://') && !fileUri.startsWith('http://') && !fileUri.startsWith('https://') && !fileUri.startsWith('content://')) {
        throw new Error('Invalid file URI format');
      }

      // For React Native, we need to handle file URIs differently
      // Convert file URI to blob for upload
      let response: Response;
      try {
        response = await fetch(fileUri);
      } catch (error) {
        console.error('❌ Failed to fetch file URI:', fileUri, error);
        throw new Error(`Failed to fetch file: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }

      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.status} ${response.statusText}`);
      }

      // Validate response has content
      if (!response.body) {
        throw new Error('No content received from file URI');
      }

      let blob: Blob;
      try {
        blob = await response.blob();
      } catch (error) {
        console.error('❌ Failed to convert response to blob:', error);
        throw new Error(`Failed to process file: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
      
      // Validate blob is not empty
      if (!blob || blob.size === 0) {
        throw new Error('File is empty or corrupted');
      }

      // Validate blob type for images
      if (!blob.type || (!blob.type.startsWith('image/') && !blob.type.includes('jpeg') && !blob.type.includes('png') && !blob.type.includes('webp'))) {
        console.warn('⚠️ File type may not be supported:', blob.type);
      }
      
      // Create storage reference
      const storageRef = ref(storage, fileName);
      
      // Upload the blob
      const uploadResult = await uploadBytes(storageRef, blob);
      
      // Get download URL
      const downloadURL = await getDownloadURL(uploadResult.ref);
      
      console.log('✅ File uploaded successfully:', fileName);
      return downloadURL;
    } catch (error) {
      console.error('❌ Failed to upload file:', error);
      
      // Provide more specific error messages
      if (error instanceof Error) {
        if (error.message.includes('MIME')) {
          throw new Error('Invalid image file format. Please ensure the file is a valid image.');
        } else if (error.message.includes('fetch')) {
          throw new Error('Failed to access the image file. Please check if the file exists and is accessible.');
        } else if (error.message.includes('empty')) {
          throw new Error('The selected file is empty or corrupted. Please choose a different file.');
        }
      }
      
      throw error;
    }
  }

  /**
   * Delete file from Firebase Storage
   */
  async deleteFile(fileName: string): Promise<void> {
    try {
      const storageRef = ref(storage, fileName);
      await deleteObject(storageRef);
      console.log('✅ File deleted successfully:', fileName);
    } catch (error) {
      console.error('❌ Failed to delete file:', error);
      throw error;
    }
  }

  /**
   * Get download URL for file
   */
  async getFileUrl(fileName: string): Promise<string> {
    try {
      const storageRef = ref(storage, fileName);
      const downloadURL = await getDownloadURL(storageRef);
      return downloadURL;
    } catch (error) {
      console.error('❌ Failed to get file URL:', error);
      throw error;
    }
  }

  /**
   * Get file metadata
   */
  async getFileMetadata(fileName: string): Promise<Record<string, unknown>> {
    try {
      const storageRef = ref(storage, fileName);
      const metadata = await getMetadata(storageRef);
      return metadata as unknown as Record<string, unknown>;
    } catch (error) {
      console.error('❌ Failed to get file metadata:', error);
      throw error;
    }
  }
}

// Create and export storage service instance
export const storageService = new StorageServiceImpl();

// ==================== IMAGE VALIDATION UTILITIES ====================

/**
 * Validate image URI before processing
 */
export function validateImageUri(imageUri: string): boolean {
  try {
    // Basic validation
    if (!imageUri || typeof imageUri !== 'string' || imageUri.trim() === '') {
      return false;
    }

    // Check URI format
    const validProtocols = ['file://', 'http://', 'https://', 'content://'];
    const hasValidProtocol = validProtocols.some(protocol => imageUri.startsWith(protocol));
    
    if (!hasValidProtocol) {
      return false;
    }

    // Check for common image file extensions
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'];
    const hasImageExtension = imageExtensions.some(ext => 
      imageUri.toLowerCase().includes(ext)
    );

    // For file:// URIs, we can be more strict about extensions
    if (imageUri.startsWith('file://') && !hasImageExtension) {
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error validating image URI:', error);
    return false;
  }
}

/**
 * Safe image upload with validation and Jimp error prevention
 */
export async function safeUploadImage(fileName: string, fileUri: string): Promise<string> {
  try {
    // Validate image URI first
    if (!validateImageUri(fileUri)) {
      throw new Error('Invalid image file. Please select a valid image file.');
    }

    // Additional validation to prevent Jimp errors
    if (!fileUri || fileUri === 'null' || fileUri === 'undefined') {
      throw new Error('Invalid image URI provided.');
    }

    // Check if fileUri points to a valid file
    if (fileUri.startsWith('file://')) {
      // For local files, we need to ensure they exist and are readable
      try {
        const response = await fetch(fileUri, { method: 'HEAD' });
        if (!response.ok) {
          throw new Error('Image file not found or not accessible.');
        }
      } catch (error) {
        console.error('❌ File validation failed:', error);
        throw new Error('Image file not found or not accessible.');
      }
    }

    // Upload with enhanced error handling
    return await storageService.uploadFile(fileName, fileUri);
  } catch (error) {
    console.error('Safe image upload failed:', error);
    
    // Provide user-friendly error messages
    if (error instanceof Error) {
      if (error.message.includes('Invalid image file')) {
        throw new Error('Please select a valid image file (JPG, PNG, GIF, WebP).');
      } else if (error.message.includes('MIME')) {
        throw new Error('The selected file is not a valid image format.');
      } else if (error.message.includes('fetch')) {
        throw new Error('Unable to access the selected image. Please try again.');
      } else if (error.message.includes('empty')) {
        throw new Error('The selected image file is empty or corrupted.');
      } else if (error.message.includes('not found')) {
        throw new Error('Image file not found. Please select a different image.');
      }
    }
    
    throw error;
  }
}

// ==================== FIRESTORE SERVICE ====================

import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDoc, 
  getDocs, 
  query,
  serverTimestamp,
  QueryConstraint
} from 'firebase/firestore';

export interface FirestoreService {
  createDocument(collectionName: string, data: Record<string, unknown>): Promise<string>;
  updateDocument(collectionName: string, docId: string, data: Record<string, unknown>): Promise<void>;
  deleteDocument(collectionName: string, docId: string): Promise<void>;
  getDocument(collectionName: string, docId: string): Promise<Record<string, unknown>>;
  getDocuments(collectionName: string, constraints?: QueryConstraint[]): Promise<Record<string, unknown>[]>;
}

class FirestoreServiceImpl implements FirestoreService {
  /**
   * Create a new document
   */
  async createDocument(collectionName: string, data: Record<string, unknown>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, collectionName), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      console.log('✅ Document created successfully:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create document:', error);
      throw error;
    }
  }

  /**
   * Update an existing document
   */
  async updateDocument(collectionName: string, docId: string, data: Record<string, unknown>): Promise<void> {
    try {
      const docRef = doc(db, collectionName, docId);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp()
      });
      console.log('✅ Document updated successfully:', docId);
    } catch (error) {
      console.error('❌ Failed to update document:', error);
      throw error;
    }
  }

  /**
   * Delete a document
   */
  async deleteDocument(collectionName: string, docId: string): Promise<void> {
    try {
      const docRef = doc(db, collectionName, docId);
      await deleteDoc(docRef);
      console.log('✅ Document deleted successfully:', docId);
    } catch (error) {
      console.error('❌ Failed to delete document:', error);
      throw error;
    }
  }

  /**
   * Get a single document
   */
  async getDocument(collectionName: string, docId: string): Promise<Record<string, unknown>> {
    try {
      const docRef = doc(db, collectionName, docId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      } else {
        throw new Error('Document not found');
      }
    } catch (error) {
      console.error('❌ Failed to get document:', error);
      throw error;
    }
  }

  /**
   * Get multiple documents with optional constraints
   */
  async getDocuments(collectionName: string, constraints: QueryConstraint[] = []): Promise<Record<string, unknown>[]> {
    try {
      const collectionRef = collection(db, collectionName);
      const q = constraints.length > 0 ? query(collectionRef, ...constraints) : collectionRef;
      const querySnapshot = await getDocs(q);
      
      const documents: Record<string, unknown>[] = [];
      querySnapshot.forEach((doc) => {
        documents.push({ id: doc.id, ...doc.data() });
      });
      
      console.log('✅ Documents retrieved successfully:', documents.length);
      return documents;
    } catch (error) {
      console.error('❌ Failed to get documents:', error);
      throw error;
    }
  }
}

// Create and export firestore service instance
export const firestoreService = new FirestoreServiceImpl();

// ==================== FUNCTIONS SERVICE ====================

import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from '../lib/firebase';

export interface FunctionsService {
  callFunction(functionName: string, data?: Record<string, unknown>): Promise<Record<string, unknown>>;
}

class FunctionsServiceImpl implements FunctionsService {
  private functions: ReturnType<typeof getFunctions> | null = null;

  constructor() {
    try {
      this.functions = getFunctions(app);
      console.log('✅ Firebase Functions initialized successfully');
    } catch (error) {
      console.error('❌ Firebase Functions initialization failed:', error);
      // Functions are optional, so we don't throw here
    }
  }

  /**
   * Call a Firebase Cloud Function
   */
  async callFunction(functionName: string, data: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
    try {
      if (!this.functions) {
        throw new Error('Firebase Functions not initialized');
      }

      const callableFunction = httpsCallable(this.functions, functionName);
      const result = await callableFunction(data);
      console.log('✅ Function called successfully:', functionName);
      return result.data as Record<string, unknown>;
    } catch (error) {
      console.error('❌ Failed to call function:', error);
      throw error;
    }
  }
}

// Create and export functions service instance
export const functionsService = new FunctionsServiceImpl();

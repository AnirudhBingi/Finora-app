// This file runs BEFORE jest-expo's setup to ensure required mocks exist
// Fix for: TypeError: Object.defineProperty called on non-object

// The issue: jest-expo tries to call Object.defineProperty on mockNativeModules.UIManager
// but UIManager doesn't exist. We need to ensure it exists before jest-expo runs.

// Directly access and modify mockNativeModules after react-native loads it
// This runs in setupFiles, which executes before the preset setup
try {
  const NativeModules = require('react-native/Libraries/BatchedBridge/NativeModules');
  const mockNativeModules = NativeModules.default || NativeModules;
  
  // Ensure UIManager exists
  if (!mockNativeModules.UIManager) {
    mockNativeModules.UIManager = {
      getViewManagerConfig: jest.fn(),
      hasConstants: jest.fn(),
      createView: jest.fn(),
      updateView: jest.fn(),
      manageChildren: jest.fn(),
      setChildren: jest.fn(),
      measure: jest.fn(),
      measureInWindow: jest.fn(),
      measureLayout: jest.fn(),
      findSubviewIn: jest.fn(),
      dispatchViewManagerCommand: jest.fn(),
      sendAccessibilityEvent: jest.fn(),
      configureNextLayoutAnimation: jest.fn(),
      setJSResponder: jest.fn(),
      clearJSResponder: jest.fn(),
      removeSubviewsFromContainerWithID: jest.fn(),
      replaceExistingNonRootView: jest.fn(),
      removeRootView: jest.fn(),
      setLayoutAnimationEnabledExperimental: jest.fn(),
      Constants: {},
      ViewManagerNames: [],
    };
  }
  
  // Ensure NativeUnimoduleProxy exists with viewManagersMetadata
  if (!mockNativeModules.NativeUnimoduleProxy) {
    mockNativeModules.NativeUnimoduleProxy = {
      viewManagersMetadata: {},
    };
  }
} catch (e) {
  // If NativeModules isn't available yet, that's okay - jest-expo will handle it
  // This is just a safety check
}

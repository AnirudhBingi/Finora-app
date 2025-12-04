// SVG Fix for duplicate registration errors
// This file ensures SVG components are only registered once

import { Platform } from 'react-native';

// Only register SVG components once
let svgRegistered = false;

export const registerSVGComponents = () => {
  if (svgRegistered) return;
  
  try {
    // Import SVG components only once
    require('react-native-svg');
    svgRegistered = true;
    console.log('✅ SVG components registered successfully');
  } catch (error) {
    console.warn('⚠️ SVG registration warning:', error);
  }
};

// Call this in your App.tsx
export const initializeSVG = () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    registerSVGComponents();
  }
};

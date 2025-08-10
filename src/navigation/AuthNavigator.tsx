import React, { useState } from 'react';
import UnifiedLoginScreen from '../screens/UnifiedLoginScreen';
import WelcomeOnboardingScreen from '../screens/WelcomeOnboardingScreen';

export default function AuthNavigator() {
  const [showOnboarding, setShowOnboarding] = useState(false);

  if (showOnboarding) {
    return (
      <WelcomeOnboardingScreen 
        onComplete={() => setShowOnboarding(false)} 
      />
    );
  }

  return (
    <UnifiedLoginScreen 
      onAuthSuccess={() => setShowOnboarding(true)} 
    />
  );
}
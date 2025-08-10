import React, { useState } from 'react';
import NewLoginScreen from '../screens/NewLoginScreen';
import WelcomeOnboardingScreen from '../screens/WelcomeOnboardingScreen';

export default function AuthNavigator() {
  const [showOnboarding, setShowOnboarding] = useState(false);

  if (showOnboarding) {
    return (
      <WelcomeOnboardingScreen 
        onComplete={() => {
          // This will be handled by RootNavigator when user is set
          setShowOnboarding(false);
        }} 
      />
    );
  }

  return (
    <NewLoginScreen 
      onAuthSuccess={() => setShowOnboarding(true)} 
    />
  );
}
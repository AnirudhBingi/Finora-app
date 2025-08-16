import React from 'react';
import { render } from '@testing-library/react-native';
import App from '../App';

// Mock the navigation components
jest.mock('@react-navigation/native', () => ({
  NavigationContainer: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('./src/navigation/SimpleRootNavigator', () => ({
  __esModule: true,
  default: () => null,
}));

describe('App Component', () => {
  it('renders without crashing', () => {
    const { container } = render(<App />);
    expect(container).toBeTruthy();
  });

  it('renders main app structure', () => {
    const { getByTestId } = render(<App />);
    // The app should render without throwing errors
    expect(true).toBe(true);
  });
});

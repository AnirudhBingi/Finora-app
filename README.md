# VibeCode Expense Tracker

A modern, feature-rich expense tracking application built with React Native, Expo, and Firebase. Designed for seamless expense management, group bill splitting, and financial goal tracking.

## 🚀 Features

- **Expense Management**: Track personal and shared expenses with detailed categorization
- **Group Bill Splitting**: Create groups and split bills among friends with multiple split methods
- **Budget Tracking**: Set and monitor budgets with visual progress indicators
- **Financial Goals**: Track savings and financial objectives
- **Real-time Sync**: Firebase-powered real-time data synchronization
- **Dark/Light Themes**: Adaptive theming with user preferences
- **Multi-currency Support**: Handle expenses in different currencies
- **Offline Support**: Local data persistence with sync when online

## 🏗️ Architecture

### Tech Stack
- **Frontend**: React Native with Expo
- **State Management**: Zustand with persistence
- **Backend**: Firebase (Firestore, Auth, Storage, Functions)
- **Styling**: NativeWind (Tailwind CSS for React Native)
- **Navigation**: React Navigation v6
- **Testing**: Jest with React Native Testing Library

### Project Structure
```
src/
├── components/          # Reusable UI components
├── screens/            # Screen components
├── navigation/         # Navigation configuration
├── state/              # Zustand stores
├── services/           # Firebase and external services
├── utils/              # Utility functions and helpers
├── types/              # TypeScript type definitions
└── context/            # React Context providers
```

## 🛠️ Development Setup

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Expo CLI
- iOS Simulator (for iOS development)
- Android Studio (for Android development)

### Installation
```bash
# Clone the repository
git clone <repository-url>
cd vibecode-expense-tracker

# Install dependencies
npm install

# Start development server
npm start
```

### Environment Variables
Create a `.env` file in the root directory:
```env
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=your_measurement_id
```

## 🔧 Available Scripts

- `npm start` - Start Expo development server
- `npm run android` - Run on Android device/emulator
- `npm run ios` - Run on iOS simulator
- `npm run web` - Run in web browser
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues
- `npm run format` - Format code with Prettier
- `npm run type-check` - Run TypeScript type checking
- `npm run test` - Run test suite
- `npm run build` - Build for production

## 🧪 Testing

The project includes comprehensive testing setup:
- Unit tests with Jest
- Component testing with React Native Testing Library
- Smoke tests for critical user flows
- Automated CI/CD pipeline

## 📱 Key Components

### Authentication Flow
- Firebase Authentication with email/password and phone
- Unified login screen with proper state management
- Automatic session persistence and cleanup

### Data Synchronization
- Real-time Firestore listeners with proper cleanup
- Optimistic updates for better UX
- Offline-first approach with sync when online

### UI Components
- Responsive design with NativeWind utilities
- Accessible components with ARIA support
- Theme-aware components with dark/light mode

## 🔒 Security

- Firebase Security Rules for data access control
- Environment variable management for API keys
- Input validation and sanitization
- Proper authentication state management

## 📊 Performance

- Component memoization with React.memo
- Stable callbacks with useCallback
- Lazy loading for heavy components
- Efficient Firestore queries and subscriptions

## 🚀 Recent Improvements

### P0 - Critical Security & Stability
- ✅ Firebase API key security (environment variables)
- ✅ Firestore security rules hardening
- ✅ Mock data removal from production
- ✅ Theme provider conflict resolution
- ✅ Authentication flow consolidation

### P1 - Performance & Reliability
- ✅ Component memoization and stable callbacks
- ✅ Error boundaries and defensive programming
- ✅ Comprehensive JSDoc documentation
- ✅ Module documentation and READMEs
- ✅ Quality gates and CI hardening

## 🤝 Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for detailed development guidelines.

## 📝 Migration Notes

For developers upgrading from previous versions, see [MIGRATION_NOTES.md](./MIGRATION_NOTES.md).

## ✅ Verification

For testing and verification steps, see [VERIFY.md](./VERIFY.md).

## 📄 License

This project is proprietary software developed for VibeCode.

## 🆘 Support

For issues and questions:
- Check the [documentation](./docs/)
- Review [MIGRATION_NOTES.md](./MIGRATION_NOTES.md)
- Open GitHub issues for bugs
- Contact the development team

---

**Built with ❤️ for VibeCode**

# Contributing to VibeCode Expense Tracker

Thank you for your interest in contributing to the VibeCode Expense Tracker! This guide will help you get started with development and understand our contribution process.

## Quick Start

1. **Fork the repository** on GitHub
2. **Clone your fork** locally
3. **Install dependencies**: `npm install --legacy-peer-deps`
4. **Create a feature branch**: `git checkout -b feature/your-feature-name`
5. **Make your changes** following the guidelines below
6. **Test your changes** thoroughly
7. **Commit and push** to your fork
8. **Create a pull request** with a clear description

## Development Workflow

### Running the App

```bash
# Start the development server
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android
```

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Code Quality Checks

```bash
# Lint code
npm run lint

# Fix linting issues automatically
npm run lint:fix

# Check formatting
npm run format:check

# Format code automatically
npm run format

# Type checking
npm run type-check
```

## Pre-commit Hooks

We use Husky and lint-staged to ensure code quality. The following checks run automatically before each commit:

- **ESLint**: Code linting and style enforcement
- **Prettier**: Code formatting
- **TypeScript**: Type checking
- **Tests**: Basic smoke tests

**Note for VibeCode iOS users**: These quality checks are optional and won't block your commits. You can skip them if needed.

## Commit and Branch Conventions

### Branch Naming

- `feature/description` - New features
- `fix/description` - Bug fixes
- `chore/description` - Maintenance tasks
- `docs/description` - Documentation updates

### Commit Messages

Use conventional commit format:

```
type(scope): description

[optional body]

[optional footer]
```

Examples:
- `feat(auth): add biometric authentication`
- `fix(expenses): resolve permission error on group creation`
- `chore(deps): update Firebase dependencies`

## Project Structure

```
src/
├── components/          # Reusable UI components
├── screens/            # Screen components
├── navigation/         # Navigation configuration
├── services/           # External service integrations
├── state/              # State management (Zustand stores)
├── types/              # TypeScript type definitions
├── utils/              # Utility functions
└── context/            # React context providers
```

## Testing Guidelines

### Unit Tests

- Test utility functions thoroughly
- Mock external dependencies (Firebase, AsyncStorage)
- Use descriptive test names
- Aim for >80% code coverage

### Integration Tests

- Test component interactions
- Test state management flows
- Test navigation scenarios

### Manual Testing

- Test on both iOS and Android
- Test authentication flows
- Test offline scenarios
- Test with different screen sizes

## Quality Gates

Before merging, ensure:

- [ ] All tests pass
- [ ] No linting errors
- [ ] Code is properly formatted
- [ ] TypeScript compilation succeeds
- [ ] No console errors in development
- [ ] Firebase security rules are updated if needed

## Bug Reports

When reporting bugs, please include:

1. **Environment**: OS, device, app version
2. **Steps to reproduce**: Clear, numbered steps
3. **Expected behavior**: What should happen
4. **Actual behavior**: What actually happens
5. **Screenshots/logs**: Visual evidence if applicable
6. **Additional context**: Any relevant information

## Feature Requests

For feature requests:

1. **Describe the problem** you're trying to solve
2. **Explain your proposed solution**
3. **Provide examples** of similar features
4. **Consider alternatives** you've explored

## Firebase Security

When working with Firebase:

- **Never commit API keys** or sensitive configuration
- **Update security rules** when adding new collections
- **Test permissions** thoroughly
- **Use proper authentication** checks in all operations

## Performance Considerations

- **Memoize components** with React.memo when appropriate
- **Use useCallback** for event handlers passed to children
- **Optimize re-renders** by minimizing state updates
- **Lazy load** heavy components when possible

## Accessibility

- **Use semantic HTML** elements
- **Add ARIA labels** where needed
- **Ensure keyboard navigation** works
- **Test with screen readers** when possible

## Additional Resources

- [React Native Documentation](https://reactnative.dev/)
- [Expo Documentation](https://docs.expo.dev/)
- [Firebase Documentation](https://firebase.google.com/docs)
- [Zustand Documentation](https://github.com/pmndrs/zustand)
- [NativeWind Documentation](https://www.nativewind.dev/)

## Getting Help

- **GitHub Issues**: For bugs and feature requests
- **GitHub Discussions**: For questions and general discussion
- **Pull Requests**: For code contributions

Thank you for contributing to making VibeCode Expense Tracker better! 🚀

# Lexia Mobile App

This is the mobile application for the Lexia English Learning Platform, built with React Native and Expo.

**Sprint**: 4 / 8 | **Status**: 🔵 In Development | **Target**: iOS + Android

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm 9+
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (Mac) or Android Emulator

### Installation

1.  **Install dependencies**:

    ```bash
    npm install
    ```

2.  **Run the app**:

    ```bash
    # Start Expo dev server
    npm start

    # Run on iOS Simulator (Mac only)
    npm run ios

    # Run on Android Emulator
    npm run android
    ```

3.  **Run tests**:

    ```bash
    # Run all tests
    npm test

    # Watch mode
    npm run test:watch

    # Coverage report
    npm run test:coverage
    ```

4.  **Linting & Formatting**:

    ```bash
    # Check lint errors
    npm run lint

    # Fix lint errors
    npm run lint:fix

    # Format code
    npm run format
    ```

---

## 📁 Project Structure

```
lexia-mobile/
├── app/                    # Screen components (Auth, Tabs)
│   ├── auth/              # Login, Register screens
│   ├── tabs/              # Tab navigation screens
│   ├── courses/           # Course-related screens
│   └── lessons/           # Lesson viewer screens
├── components/            # Reusable UI components
│   ├── ui/                # Base UI components
│   ├── auth/              # Auth-specific components
│   └── courses/           # Course-specific components
├── services/              # API clients and utilities
│   ├── api.ts             # Axios client with interceptors
│   ├── authService.ts     # Authentication API calls
│   └── courseService.ts   # Course API calls
├── store/                 # State management (Zustand)
│   ├── authStore.ts       # Auth state
│   └── appStore.ts        # Global app state
├── types/                 # TypeScript definitions
│   ├── api.ts             # API types (User, Course, Lesson)
│   └── queryKeys.ts       # React Query keys
├── hooks/                 # Custom React hooks
├── utils/                 # Utility functions
├── tests/                 # Test utilities and fixtures
│   └── utils/             # Test helpers
├── __tests__/             # Test files
└── docs/                  # Documentation
```

---

## ✨ Features

### Authentication

- ✅ Login with email/password
- ✅ Register new account
- ✅ JWT token management (access + refresh)
- ✅ Auto-login on app launch
- ✅ Biometric authentication (TouchID/FaceID) - **Optional**

### Navigation

- ✅ Tab navigation (Home, Courses, Progress, Profile)
- ✅ Stack navigation for detail screens
- ✅ Auth gate (splash → login/main)

### Core Screens

- ✅ **Home**: Dashboard with stats and "Continue Learning"
- ✅ **Courses**: List with search/filter, infinite scroll
- ✅ **Course Detail**: Sections, lessons, enroll button
- ✅ **Lesson Viewer**: Markdown, audio, quiz, speaking
- ✅ **Progress**: Charts, streak calendar, statistics
- ✅ **Profile**: User info, settings, logout

### Offline Support

- ✅ React Query caching (persist across app restarts)
- ✅ Offline banner when disconnected
- ✅ Queued mutations when offline
- ✅ Download lessons for offline viewing

---

## 🛠️ Tech Stack

### Core

- **Framework**: React Native (Expo SDK 50+)
- **Language**: TypeScript (Strict mode)
- **Navigation**: React Navigation (Stack + Tabs)
- **State Management**: Zustand (with AsyncStorage persistence)

### Data & API

- **API Client**: Axios (with interceptors)
- **Data Fetching**: React Query (TanStack Query v5)
- **Form Validation**: Zod + React Hook Form
- **Storage**: AsyncStorage

### UI & Styling

- **UI Library**: React Native Paper (Material Design)
- **Icons**: React Native Vector Icons
- **Charts**: react-native-chart-kit
- **Markdown**: react-native-markdown-display
- **Images**: react-native-fast-image (lazy loading)
- **Toasts**: react-native-toast-message

### Media

- **Audio/Video**: expo-av
- **Notifications**: expo-notifications
- **Biometric Auth**: expo-local-authentication

### Testing

- **Test Runner**: Jest
- **Component Testing**: React Native Testing Library
- **Coverage**: ≥60% global, ≥80% services

### Developer Tools

- **Linting**: ESLint (TypeScript rules)
- **Formatting**: Prettier
- **Network Detection**: @react-native-community/netinfo

---

## 🔐 Security

### Token Management

- Access tokens stored in AsyncStorage
- Refresh tokens hashed before storage
- Automatic token refresh on 401
- Logout clears all AsyncStorage data

### API Security

- JWT Bearer authentication
- Axios interceptors add Authorization header
- Network errors retry 3 times (exponential backoff)
- Timeout: 30 seconds

### Best Practices

- No sensitive data in logs
- No hardcoded API keys (use .env)
- Biometric auth optional (fallback to password)

---

## 📊 Testing

### Run Tests

```bash
# All tests
npm test

# Watch mode (recommended during development)
npm run test:watch

# Coverage report
npm run test:coverage

# CI mode (for GitHub Actions)
npm run test:ci
```

### Coverage Thresholds

- **Global**: 60% (branches, functions, lines, statements)
- **Services**: 80% (critical business logic)
- **Stores**: 80% (state management)

### Test Structure

```
__tests__/
├── components/          # Component tests
├── services/           # API client tests
├── store/              # Store tests
└── integration/        # Integration tests
```

---

## 🌐 Environment Configuration

Create `.env` file in project root:

```env
# API Configuration
API_URL=http://localhost:8088/api/v1

# Expo Configuration
EXPO_PROJECT_ID=your-project-id

# Optional: Analytics, Sentry, etc.
```

---

## 📱 Platform Support

### iOS

- **Minimum Version**: iOS 13.0+
- **Tested On**: iPhone SE, iPhone 12, iPad Pro
- **Features**: TouchID, FaceID, Push Notifications

### Android

- **Minimum Version**: Android 10 (API 29)+
- **Tested On**: Pixel 5, Samsung Galaxy S21
- **Features**: Fingerprint, Push Notifications

---

## 🚧 Development Workflow

### Branch Strategy

- `main`: Production-ready code
- `dev`: Development branch
- `feature/*`: Feature branches

### Commit Convention

```bash
# Format: <type>(<scope>): <subject>

feat(auth): add biometric login
fix(courses): resolve search filter bug
test(lessons): add lesson viewer tests
docs(readme): update setup instructions
```

### Before Committing

```bash
# 1. Lint code
npm run lint

# 2. Format code
npm run format

# 3. Run tests
npm test

# 4. Build check
npm run build
```

---

## 📚 Documentation

- **Sprint Plan**: `backend/docs/plan/sprint-4-plan.md`
- **Offline Strategy**: `backend/docs/implement/sprint-4/offline-strategy.md`
- **Setup Tasks**: `backend/docs/implement/sprint-4/setup-tasks-a6-a8.md`
- **API Specification**: `backend/docs/context/API-SPECIFICATION.md`

---

## 🐛 Troubleshooting

### "Metro bundler failed to start"

```bash
# Clear cache and restart
expo start -c
```

### "Unable to resolve module"

```bash
# Reinstall dependencies
rm -rf node_modules
npm install
```

### "Tests are failing"

```bash
# Clear Jest cache
npm test -- --clearCache
```

### "ESLint errors"

```bash
# Auto-fix linting issues
npm run lint:fix
```

---

## 📈 Performance Targets

- **App Launch**: <3 seconds (iPhone 12)
- **60fps Scrolling**: Course list (100+ items)
- **Memory Usage**: <200MB
- **Bundle Size**: <50MB (release build)
- **Network**: Retry 3 times on failure

---

## 🤝 Contributing

1. Read Sprint 4 plan
2. Pick a task from `docs/plan/sprint-4-plan.md`
3. Create feature branch: `git checkout -b feature/task-name`
4. Implement with tests (≥80% coverage for services)
5. Run quality checks: `npm run lint && npm test`
6. Commit with conventional format
7. Push and create PR to `dev` branch

---

## 📞 Support

- **Issues**: GitHub Issues
- **Docs**: `backend/docs/`
- **API**: http://localhost:8088/swagger-ui.html

---

**Last Updated**: November 23, 2025  
**Version**: 1.0.0  
**Sprint**: 4 / 8

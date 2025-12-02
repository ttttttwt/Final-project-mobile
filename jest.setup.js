/**
 * Jest Setup File
 * Runs before each test suite
 */

// Polyfill for TextEncoder/TextDecoder (needed for some libraries)
const util = require('util');
global.TextEncoder = util.TextEncoder;
global.TextDecoder = util.TextDecoder;

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Mock expo-status-bar
jest.mock('expo-status-bar', () => ({
  StatusBar: 'StatusBar',
}));

// Mock react-native-vector-icons
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => {
  const React = require('react');
  return (props) => React.createElement('Icon', { ...props, testID: `icon-${props.name}` });
});
jest.mock('react-native-vector-icons/MaterialIcons', () => {
  const React = require('react');
  return (props) => React.createElement('Icon', { ...props, testID: `icon-${props.name}` });
});

// Mock react-native-paper
jest.mock('react-native-paper', () => {
  const React = require('react');
  const { View, Text: RNText } = require('react-native');
  return {
    Provider: ({ children }) => React.createElement('Provider', null, children),
    DefaultTheme: {},
    configureFonts: jest.fn(),
    Button: (props) => React.createElement(View, { ...props, testID: props.testID || 'button' }, props.children),
    TextInput: 'TextInput',
    Text: (props) => React.createElement(RNText, props, props.children),
    Title: 'Title',
    Paragraph: 'Paragraph',
    Card: 'Card',
    Avatar: 'Avatar',
    List: 'List',
    Divider: 'Divider',
    ActivityIndicator: 'ActivityIndicator',
    Portal: ({ children }) => React.createElement('Portal', null, children),
    Dialog: 'Dialog',
    IconButton: 'IconButton',
    FAB: 'FAB',
    Snackbar: 'Snackbar',
    Surface: (props) => React.createElement(View, { ...props, testID: props.testID || 'surface' }, props.children),
    Chip: (props) => React.createElement(View, { ...props, testID: props.testID || 'chip' }, props.children),
    Badge: 'Badge',
  };
});

// Mock NetInfo with default export
jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    addEventListener: jest.fn(() => jest.fn()),
    fetch: jest.fn(() => Promise.resolve({ isConnected: true, isInternetReachable: true })),
    useNetInfo: jest.fn(() => ({ isConnected: true, isInternetReachable: true })),
  },
  addEventListener: jest.fn(() => jest.fn()),
  fetch: jest.fn(() => Promise.resolve({ isConnected: true, isInternetReachable: true })),
  useNetInfo: jest.fn(() => ({ isConnected: true, isInternetReachable: true })),
}));

// Mock react-native-svg for charts
jest.mock('react-native-svg', () => ({
  Svg: 'Svg',
  Circle: 'Circle',
  Rect: 'Rect',
  Path: 'Path',
  G: 'G',
  Text: 'Text',
  Line: 'Line',
  Defs: 'Defs',
  LinearGradient: 'LinearGradient',
  Stop: 'Stop',
}));

// Mock react-native-chart-kit
jest.mock('react-native-chart-kit', () => ({
  LineChart: 'LineChart',
  BarChart: 'BarChart',
  PieChart: 'PieChart',
  ProgressChart: 'ProgressChart',
  ContributionGraph: 'ContributionGraph',
}));

// Mock react-native-markdown-display
jest.mock('react-native-markdown-display', () => 'Markdown');

// Mock react-native-fast-image
jest.mock('react-native-fast-image', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: ({ source, ...props }) => React.createElement('Image', { source, ...props }),
    priorities: {
      low: 'low',
      normal: 'normal',
      high: 'high',
    },
    resizeMode: {
      contain: 'contain',
      cover: 'cover',
      stretch: 'stretch',
      center: 'center',
    },
  };
});

// Mock React Navigation
jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  return {
    ...actualNav,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
      reset: jest.fn(),
      setOptions: jest.fn(),
    }),
    useRoute: () => ({
      params: {},
    }),
    useFocusEffect: jest.fn(),
  };
});

// Silence console warnings in tests
global.console = {
  ...console,
  warn: jest.fn(),
  error: jest.fn(),
};

// Set test timeout
jest.setTimeout(10000);

/**
 * 🚀 LEXIA Mobile App Entry Point
 *
 * This is the main entry point for the React Native application.
 * Polyfills must be imported BEFORE any other code to ensure
 * compatibility with libraries that depend on them.
 */

// 🔧 Polyfills for WebSocket/STOMP compatibility
// SockJS requires TextEncoder/TextDecoder which may not be available in React Native
import 'text-encoding';

import { registerRootComponent } from 'expo';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

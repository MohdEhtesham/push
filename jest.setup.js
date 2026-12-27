/* global jest */
// The phone's storage, kept in memory for the tests.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Native parts the tests have no phone for.
jest.mock('@react-native-community/geolocation', () => ({
  getCurrentPosition: jest.fn((_ok, failed) =>
    failed(new Error('no GPS in the tests')),
  ),
}));
jest.mock('react-native-safe-area-context', () => {
  const { createContext } = require('react');
  const insets = { top: 24, right: 0, bottom: 0, left: 0 };
  const frame = { x: 0, y: 0, width: 360, height: 780 };
  const Through = ({ children }) => children;
  return {
    SafeAreaProvider: Through,
    SafeAreaView: Through,
    SafeAreaInsetsContext: createContext(insets),
    SafeAreaFrameContext: createContext(frame),
    useSafeAreaInsets: () => insets,
    useSafeAreaFrame: () => frame,
    initialWindowMetrics: { insets, frame },
  };
});

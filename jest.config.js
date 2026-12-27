module.exports = {
  preset: 'react-native',
  // The first test of a file that draws the whole app is slow on a busy computer.
  testTimeout: 30000,
  setupFiles: ['./jest.setup.js'],
  // These ship as ES modules, which Jest cannot read as they are.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native[^/]*|@react-native[^/]*|@react-navigation|react-redux|@reduxjs|immer|adhan)/)',
  ],
};

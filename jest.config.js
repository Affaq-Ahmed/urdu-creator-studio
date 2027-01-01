/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Real CanvasKit (Skia + HarfBuzz shaping) in Node, so rendering tests use real text layout.
  testEnvironment: '@shopify/react-native-skia/jestEnv.js',
  setupFiles: ['@shopify/react-native-skia/jestSetup.js'],
  setupFilesAfterEnv: ['<rootDir>/jest.skiaRealm.js'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@shopify/react-native-skia)',
  ],
  testMatch: ['**/?(*.)test.[jt]s?(x)'],
  testPathIgnorePatterns: ['/node_modules/', '/android/', '/ios/'],
};

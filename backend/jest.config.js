/**
 * jest.config.js
 */
module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  forceExit: true,
  testTimeout: 15000,
  clearMocks: true,
  // Prevent Jest from transforming node_modules (faster startup)
  transformIgnorePatterns: ['/node_modules/'],
  // Explicitly tell Jest we have no transforms (pure CJS, no Babel needed)
  transform: {},
};

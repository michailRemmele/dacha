module.exports = {
  transform: {
    '^.+\\.(ts|tsx)$': [
      'ts-jest',
      { diagnostics: { exclude: ['**/packages/dacha/src/**'] } },
    ],
  },
  moduleNameMapper: {
    '^dacha-workbench$': '<rootDir>/src/index.ts',
    '^dacha$': '<rootDir>/../dacha/src/index.ts',
    '^pixi\\.js$': '<rootDir>/../dacha/jest/pixi-stub.cjs',
    '\\.css$': '<rootDir>/css-module-stub.js',
  },
  testEnvironment: './FixJSDOMEnvironment.js',
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/e2e/'],
};

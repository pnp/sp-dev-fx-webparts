// Unit tests for the pure scoring logic (services/scoring.ts).
// Deliberately separate from SPFx's `gulp test`: tests live in /tests (outside src),
// so the SPFx bundle/lint never see them, and ts-jest compiles against tsconfig.jest.json.
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.jest.json' }]
  }
};

module.exports = {
  options: {
    tsConfig: { fileName: 'tsconfig.json' },
    baseDir: '.',
    includeOnly: '^src',
    doNotFollow: { path: 'node_modules' },
    reporterOptions: { dot: {} }
  },
  forbidden: [
    { name: 'no-cycles', severity: 'warn', from: {}, to: { circular: true } },
    { name: 'not-to-dev-dep', from: { path: '^src/.*' }, to: { dependencyTypes: ['npm-dev', 'npm-peer'] } }
  ]
};


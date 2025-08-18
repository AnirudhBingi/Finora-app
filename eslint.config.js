const expo = require('eslint-config-expo');

module.exports = [
  {
    ...expo,
    ignores: ['/dist/*', 'rootStore.example.ts', 'nativewind-env.d.ts'],
    rules: {
      ...expo.rules,
      'import/first': 'off',
    },
  },
];

// Lint rules. The engine-purity block is the important one: it keeps battles deterministic
// so replays (and later multiplayer) give identical results on every device.
import js from '@eslint/js';
import globals from 'globals';

const engineMessage = (what, use) => `${what} breaks determinism in the engine. ${use}`;

export default [
  { ignores: ['index.html', 'cannae-v1.html', 'node_modules/', 'verify-out/'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
    rules: {
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
      'no-empty': ['error', { allowEmptyCatch: false }],
    },
  },
  {
    files: ['src/**/*.js'], languageOptions: { globals: globals.browser },
    rules: {
      // troop types are data: what kind of troops a unit is comes from TYPES[type].cls, never its name
      'no-restricted-syntax': ['error', { selector: "CallExpression[callee.property.name='endsWith'][callee.object.property.name='type']", message: 'Classify troops with isInf/isCav (TYPES[type].cls), not by the type name.' }],
    },
  },
  { files: ['scripts/**', 'test/**', 'verify/**', 'eslint.config.js'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  {
    // The battle engine and the Mythical General campaign: pure, deterministic, no page access.
    files: ['src/engine.js', 'src/campaign.js'],
    languageOptions: { globals: {} },
    rules: {
      'no-restricted-properties': ['error',
        { object: 'Math', property: 'random', message: engineMessage('Math.random', 'Use b.rng (seeded mulberry32).') },
        ...['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'sinh', 'cosh', 'tanh', 'exp', 'expm1', 'log', 'log1p', 'log2', 'log10', 'pow', 'cbrt', 'hypot'].map((p) => ({
          object: 'Math', property: p,
          message: engineMessage(`Math.${p} (its precision differs between browsers)`, 'Use dsin, dcos, datan2 or dhyp from this file, or plain + − × ÷ and Math.sqrt.'),
        })),
      ],
      'no-restricted-globals': ['error',
        ...['Date', 'performance', 'window', 'document', 'localStorage', 'setTimeout', 'setInterval', 'requestAnimationFrame', 'crypto', 'navigator'].map((name) => ({
          name, message: engineMessage(name, 'The engine may only read the battle state and the tick counter.'),
        })),
      ],
      'no-restricted-syntax': ['error',
        { selector: "BinaryExpression[operator='**']", message: engineMessage('The ** operator', 'Multiply it out (x * x).') },
        { selector: "AssignmentExpression[operator='**=']", message: engineMessage('The **= operator', 'Multiply it out.') },
        { selector: "ImportDeclaration", message: 'The engine imports nothing, so it stays pure and portable.' },
      ],
    },
  },
  {
    // the campaign may use the engine (its armies, its seeded random numbers) and nothing else
    files: ['src/campaign.js'],
    rules: {
      'no-restricted-syntax': ['error',
        { selector: "BinaryExpression[operator='**']", message: engineMessage('The ** operator', 'Multiply it out (x * x).') },
        { selector: "ImportDeclaration[source.value!='./engine.js']", message: 'The campaign imports only the engine, so it stays pure and testable without a page.' },
      ],
    },
  },
];

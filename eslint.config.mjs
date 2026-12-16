import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
export default [
  {ignores:['dist/**']},
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {files:['**/*.mjs','test/**/*.js'],languageOptions:{globals:globals.node}},
  {files:['public/**/*.js'],languageOptions:{globals:globals.browser}}
];

import globals from "globals";
import js from "@eslint/js";

export default [
  { ignores: ["tests/acceptance/scenarios/support/**/invalid-syntax.test.js"] },
  js.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.nodeBuiltin,
      },

      ecmaVersion: 2023,
      sourceType: "module",
    },

    rules: {
      "no-unused-vars": ["error", {
        varsIgnorePattern: "^_",
        argsIgnorePattern: "^_",
      }],

      indent: ["error", 2, {
        SwitchCase: 1,
      }],

      "linebreak-style": ["error", "unix"],
      semi: ["error", "always"],
    },
  },
  {
    files: ["**/*.cjs"],
    languageOptions: { sourceType: "commonjs" },
  },
];

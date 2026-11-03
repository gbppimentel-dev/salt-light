import globals from "globals";
import js from "@eslint/js";
import react from "eslint-plugin-react";
import hooks from "eslint-plugin-react-hooks";
import unused from "eslint-plugin-unused-imports";

export default [
  { ignores: ["node_modules/**", "dist/**", "dev-dist/**", "android/**", "ios/**", "coverage/**"] },
  {
    files: ["src/**/*.{js,jsx}"],
    ...js.configs.recommended,
    ...react.configs.flat.recommended,
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaVersion: "latest", sourceType: "module", ecmaFeatures: { jsx: true } },
    },
    settings: { react: { version: "detect" } },
    plugins: { react, "react-hooks": hooks, "unused-imports": unused },
    rules: {
      "no-unused-vars": "off",
      "no-undef": "error",
      "no-unreachable": "error",
      "react/jsx-uses-vars": "error",
      "react/jsx-uses-react": "error",
      "react/jsx-no-undef": "error",
      "unused-imports/no-unused-imports": "error",
      "react/prop-types": "off",
      "react/react-in-jsx-scope": "off",
      "react-hooks/rules-of-hooks": "error",
      "react/no-unknown-property": ["error", { ignore: ["cmdk-input-wrapper", "toast-close"] }],
    },
  },
];

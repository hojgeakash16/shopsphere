import js from "@eslint/js";
export default [js.configs.recommended, { ignores: ["node_modules/**", "dist/**", "coverage/**"], languageOptions: { ecmaVersion: "latest", sourceType: "module" }, rules: { "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }] } }];

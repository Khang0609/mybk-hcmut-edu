import js from "@eslint/js";
import globals from "globals";

export default [
  {
    ignores: ["node_modules/**", "error-logs/**", "*.db", "*.db-*"]
  },
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.node
      }
    },
    rules: {
      // Chống God File & hàm quá dài
      "max-lines": ["warn", { max: 300, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["warn", { max: 60, skipBlankLines: true, skipComments: true }],
      "max-depth": ["warn", 4],
      "complexity": ["warn", 12],

      // Chống cú pháp cũ & lỗi ngầm
      "no-var": "error",
      "prefer-const": "error",
      "eqeqeq": ["error", "always"],
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],

      // Cấm một số API/pattern cũ hoặc nguy hiểm
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-restricted-properties": [
        "error",
        {
          object: "document",
          property: "write",
          message: "Tránh dùng document.write() (API cũ, chặn render)."
        }
      ]
    }
  }
];

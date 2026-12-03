const { defineConfig } = require("eslint/config");
const expo = require("eslint-config-expo/flat");
module.exports = defineConfig([
  expo,
  {
    ignores: [
      "node_modules/**",
      ".reference/**",
      ".scaffold/**",
      "android/**",
      "dist/**",
      "artifacts/**",
    ],
  },
  { rules: { "import/no-unresolved": "off" } },
]);

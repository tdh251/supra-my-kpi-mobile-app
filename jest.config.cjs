module.exports = {
  preset: "jest-expo",
  resolver: "react-native-reanimated/jest/resolver",
  moduleNameMapper: {
    "^lucide-react-native$":
      "<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js",
  },
  testMatch: ["**/tests/**/*.test.[jt]s?(x)"],
  setupFilesAfterEnv: ["<rootDir>/tests/setup.ts"],
  collectCoverageFrom: [
    "src/utils/*.ts",
    "src/services/attendanceApi.ts",
    "src/stores/kpiStore.ts",
  ],
};

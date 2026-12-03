import { MD3DarkTheme, MD3LightTheme } from "react-native-paper";
export const lightTheme = {
  ...MD3LightTheme,
  roundness: 4,
  colors: {
    ...MD3LightTheme.colors,
    primary: "#2563EB",
    secondary: "#1D4ED8",
    background: "#F4F6FB",
    surface: "#FFFFFF",
    surfaceVariant: "#EAF0FA",
    outline: "#DCE4F1",
    onSurface: "#172033",
    onSurfaceVariant: "#5E7091",
    error: "#DC2626",
  },
};
export const darkTheme = {
  ...MD3DarkTheme,
  roundness: 4,
  colors: {
    ...MD3DarkTheme.colors,
    primary: "#93B4FF",
    secondary: "#93B4FF",
    background: "#101827",
    surface: "#1D293B",
    surfaceVariant: "#293950",
    outline: "#35455C",
    onSurface: "#F3F6FC",
    onSurfaceVariant: "#B7C4D8",
    error: "#FFB4AB",
  },
};

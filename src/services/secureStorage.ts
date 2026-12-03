import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
const KEY = "my-kpi-api-token";
let webToken = "";
// Browser preview keeps credentials in RAM; Android uses Keystore.
export const readToken = async () =>
  Platform.OS === "web"
    ? webToken
    : ((await SecureStore.getItemAsync(KEY)) ?? "");
export async function writeToken(token: string) {
  if (Platform.OS === "web") {
    webToken = token;
    return;
  }
  if (token) await SecureStore.setItemAsync(KEY, token);
  else await SecureStore.deleteItemAsync(KEY);
}

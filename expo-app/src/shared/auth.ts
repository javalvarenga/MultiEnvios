import AsyncStorage from "@react-native-async-storage/async-storage";

export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem("@multienvios_token");
}

export async function setToken(token: string): Promise<void> {
  await AsyncStorage.setItem("@multienvios_token", token);
}

export async function clearToken(): Promise<void> {
  await AsyncStorage.removeItem("@multienvios_token");
}

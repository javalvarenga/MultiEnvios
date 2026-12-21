import { api } from "./client";

export interface CourierSettings {
  courier: string;
  isEnabled: boolean;
  config: any;
}

/**
 * Obtiene la configuración de los couriers (GET /settings).
 */
export async function fetchCourierSettings(): Promise<CourierSettings[]> {
  const { data } = await api.get<CourierSettings[]>("/settings");
  return data;
}

/**
 * Actualiza la configuración de un courier (PUT /settings/:courier).
 */
export async function updateCourierSettings(
  courier: string,
  isEnabled: boolean,
  config: any,
): Promise<CourierSettings> {
  const { data } = await api.put<CourierSettings>(`/settings/${courier}`, {
    isEnabled,
    config,
  });
  return data;
}

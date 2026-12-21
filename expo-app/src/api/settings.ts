import { api } from "./client";

export interface CourierSettings {
  courier: string;
  isEnabled: boolean;
  config: any;
}

/**
 * Obtiene la configuración de los couriers (GET /settings).
 * El backend ya filtra por isEnabled.
 */
export async function fetchCourierSettings(): Promise<CourierSettings[]> {
  const { data } = await api.get<CourierSettings[]>("/settings");
  return data;
}

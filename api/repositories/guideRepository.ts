import { callRows, callProcedure } from "../db/client.js";
import type { Guide, GuideRecipient, GuideParcel, CourierType } from "../models/types.js";

interface GuideRow {
  id: string;
  userId: string;
  trackingNumber: string;
  courier: string;
  /** Columna real de `guides`: `courier_id` (ver 20250523000001_add_courier_id_to_guides.sql). */
  courier_id: number;
  /**
   * mysql2 entrega las columnas JSON ya parseadas (objeto) con `pool.query`;
   * llegan como string solo si el pool se configura con `jsonStrings`.
   */
  recipient: GuideRecipient | string;
  parcel: GuideParcel | string;
  status: string;
  cost: number;
  pdf: Buffer;
  createdAt: Date;
  isCancelled: number;
}

/**
 * Normaliza una columna JSON al objeto que consume la API. Acepta la forma
 * ya parseada por mysql2 y la cadena (misma logica que
 * SettingsRepository.parseJsonColumn para `integration_settings.config`).
 */
function parseJsonColumn<T>(value: T | string): T {
  if (typeof value === "string") return JSON.parse(value) as T;
  return value;
}

function toGuide(row: GuideRow): Guide {
  return {
    id: row.id,
    userId: row.userId,
    trackingNumber: row.trackingNumber,
    courier: row.courier as CourierType,
    courierId: Number(row.courier_id),
    recipient: parseJsonColumn<GuideRecipient>(row.recipient),
    parcel: parseJsonColumn<GuideParcel>(row.parcel),
    status: row.status,
    cost: Number(row.cost),
    pdf: row.pdf ?? Buffer.alloc(0),
    createdAt: new Date(row.createdAt).toISOString(),
    isCancelled: Boolean(row.isCancelled),
  };
}

export const guideRepository = {
  async create(guide: Guide): Promise<Guide> {
    await callProcedure(
      "CALL sp_CreateGuide(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        guide.id,
        guide.userId,
        guide.trackingNumber,
        guide.courier,
        guide.courierId,
        JSON.stringify(guide.recipient),
        JSON.stringify(guide.parcel),
        guide.status,
        guide.cost,
        guide.pdf,
      ],
    );
    return guide;
  },

  async findById(id: string): Promise<Guide | undefined> {
    // Correccion (guideRepository.ts:56): `query` devolvía el arreglo de
    // resultsets del CALL y `rows[0]` era la lista de filas, no una fila (misma
    // causa que SettingsRepository.find). `callRows` toma el primer resultset.
    const rows = await callRows<GuideRow>(
      "CALL sp_GetGuideById(?)",
      [id],
    );
    return rows[0] ? toGuide(rows[0]) : undefined;
  },

  async findByUser(userId: string): Promise<Guide[]> {
    // Correccion (guideRepository.ts:64): misma causa que `findById`.
    const rows = await callRows<GuideRow>(
      "CALL sp_GetGuidesByUser(?)",
      [userId],
    );
    return rows.map(toGuide);
  },

  async update(guide: Guide): Promise<Guide> {
    await callProcedure(
      "CALL sp_UpdateGuide(?, ?, ?, ?, ?)",
      [guide.id, guide.trackingNumber, guide.status, guide.isCancelled ? 1 : 0, guide.pdf],
    );
    return guide;
  },

  async deleteById(id: string, userId: string): Promise<boolean> {
    const result = await callProcedure(
      "CALL sp_DeleteGuide(?, ?)",
      [id, userId],
    );
    return result.affectedRows > 0;
  },
};
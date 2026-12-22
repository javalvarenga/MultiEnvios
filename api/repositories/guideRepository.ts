import { callRows, callProcedure } from "../db/client.js";
import type { Guide, GuideRecipient, GuideParcel, CourierType } from "../models/types.js";

interface GuideRow {
  id: string;
  userId: string;
  trackingNumber: string;
  courier: string;
  courierId: number;
  recipient: string;
  parcel: string;
  status: string;
  cost: number;
  pdf: Buffer;
  createdAt: Date;
  isCancelled: number;
}

function toGuide(row: GuideRow): Guide {
  return {
    id: row.id,
    userId: row.userId,
    trackingNumber: row.trackingNumber,
    courier: row.courier as CourierType,
    courierId: Number(row.courierId),
    recipient: JSON.parse(row.recipient) as GuideRecipient,
    parcel: JSON.parse(row.parcel) as GuideParcel,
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
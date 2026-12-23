import type { Response } from "express";
import type { AuthedRequest } from "../middleware/auth.js";
import {
  createGuide,
  getGuide,
  listGuides,
  cancelGuide,
  deleteGuide,
  isValidCourier,
  courierExists,
} from "../services/guideService.js";
import type { Guide, GuideInput, CourierType } from "../models/types.js";
import { normalizeCourier } from "../models/couriers.js";

type SafeGuide = Omit<Guide, "pdf"> & { pdfSize: number };

function toSafeGuide(guide: Guide): SafeGuide {
  const { pdf: _pdf, ...rest } = guide;
  return { ...rest, pdfSize: guide.pdf.length };
}

export async function createGuideHandler(req: AuthedRequest, res: Response): Promise<void> {
  const { courier, courierId, recipient, parcel } = (req.body ?? {}) as Partial<GuideInput>;

  if (!courier || typeof courier !== "string") {
    res.status(400).json({ error: "El courier es requerido y debe ser valido" });
    return;
  }
 
  const normalizedCourier = courier.trim().toLowerCase().replace(/\s+/g, "_");
 
  if (!isValidCourier(normalizedCourier)) {
    res.status(400).json({ error: "El courier es requerido y debe ser valido" });
    return;
  }

  // Correccion (guideController.ts:30): el id del courier se silenciaba con
  // `?? 1` y cualquier valor se persistia como valido sin comprobar que el
  // courier existiera. Ahora se exige un id entero positivo y que el courier
  // tenga fila en `integration_settings` (identificado por su nombre).
  if (typeof courierId !== "number" || !Number.isInteger(courierId) || courierId < 1) {
    res.status(400).json({ error: "El courier es requerido y debe ser valido" });
    return;
  }
  if (!(await courierExists(normalizedCourier))) {
    res.status(400).json({ error: "El courier no existe" });
    return;
  }

  if (!recipient || typeof recipient !== "object") {
    res.status(400).json({ error: "Los datos del destinatario son requeridos" });
    return;
  }

  const { name, phone, department, municipality, town, address, reference } = recipient;

  if (!name || typeof name !== "string") {
    res.status(400).json({ error: "El nombre del destinatario es requerido" });
    return;
  }
  if (!phone || typeof phone !== "string") {
    res.status(400).json({ error: "El telefono del destinatario es requerido" });
    return;
  }
  if (!department || typeof department !== "string") {
    res.status(400).json({ error: "El departamento es requerido" });
    return;
  }
  if (!municipality || typeof municipality !== "string") {
    res.status(400).json({ error: "El municipio es requerido" });
    return;
  }
  if (!town || typeof town !== "string") {
    res.status(400).json({ error: "El poblado es requerido" });
    return;
  }
  if (!address || typeof address !== "string") {
    res.status(400).json({ error: "La direccion es requerida" });
    return;
  }
  if (reference !== undefined && typeof reference !== "string") {
    res.status(400).json({ error: "La referencia debe ser texto" });
    return;
  }

  if (!parcel || typeof parcel !== "object") {
    res.status(400).json({ error: "Los datos del pedido son requeridos" });
    return;
  }

  const {
    description,
    quantity,
    codAmount,
    weight,
    type,
  } = parcel;

  if (!description || typeof description !== "string") {
    res.status(400).json({ error: "La descripcion del pedido es requerida" });
    return;
  }
  if (typeof quantity !== "number" || quantity < 1) {
    res.status(400).json({ error: "La cantidad debe ser un numero valido (minimo 1)" });
    return;
  }
  if (typeof codAmount !== "number" || codAmount < 0) {
    res.status(400).json({ error: "El valor contra entrega debe ser un numero valido" });
    return;
  }
  if (typeof weight !== "number" || weight <= 0) {
    res.status(400).json({ error: "El peso debe ser un numero valido mayor a 0" });
    return;
  }
  if (!type || typeof type !== "string") {
    res.status(400).json({ error: "El tipo de envio es requerido" });
    return;
  }

  try {
    const guide = await createGuide(req.userId!, {
      courier: normalizedCourier as CourierType,
      courierId,
      recipient: { name, phone, department, municipality, town, address, reference },
      parcel: { description, quantity, codAmount, weight, type },
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="guide-${guide.trackingNumber}.pdf"`,
    );
    res.setHeader("X-Guide-Id", guide.id);
    res.status(201).send(guide.pdf);
  } catch (err) {
    console.error("createGuide error:", err);
    res.status(500).json({ error: "Error al crear la guia" });
  }
}

export async function getGuideHandler(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const guide = await getGuide(req.params.id);
    if (!guide || guide.userId !== req.userId) {
      res.status(404).json({ error: "Guia no encontrada" });
      return;
    }

    const accept = req.headers.accept ?? "";
    if (accept.includes("application/pdf")) {
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="guide-${guide.trackingNumber}.pdf"`,
      );
      res.status(200).send(guide.pdf);
      return;
    }

    res.json(toSafeGuide(guide));
  } catch (err) {
    console.error("getGuide error:", err);
    res.status(500).json({ error: "Error al obtener la guia" });
  }
}

export async function listGuidesHandler(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const guides = await listGuides(req.userId!);
    res.json(guides.map(toSafeGuide));
  } catch (err) {
    console.error("listGuides error:", err);
    res.status(500).json({ error: "Error al listar las guias" });
  }
}

export async function cancelGuideHandler(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const guide = await cancelGuide(req.params.id, req.userId!);
    if (!guide) {
      res.status(404).json({ error: "Guia no encontrada" });
      return;
    }
    res.status(200).json(toSafeGuide(guide));
  } catch (err) {
    console.error("cancelGuide error:", err);
    res.status(500).json({ error: "Error al cancelar la guia" });
  }
}

export async function deleteGuideHandler(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const deleted = await deleteGuide(req.params.id, req.userId!);
    if (!deleted) {
      res.status(404).json({ error: "Guia no encontrada" });
      return;
    }
    res.status(204).send();
  } catch (err) {
    console.error("deleteGuide error:", err);
    res.status(500).json({ error: "Error al eliminar la guia" });
  }
}
import { randomUUID } from "node:crypto";
import { shipmentRepository } from "../repositories/shipmentRepository.js";
import { userRepository } from "../repositories/userRepository.js";
import type { Shipment, Package } from "../models/types.js";

const SHIPMENT_COST = 25;

export interface ShipmentInput {
  recipientName: string;
  department: string;
  municipality: string;
  town: string;
  address: string;
  packages: Array<Omit<Package, "id">>;
}

export async function createShipment(
  userId: string,
  input: ShipmentInput,
): Promise<Shipment> {
  const packagesWithIds: Package[] = input.packages.map((pkg) => ({
    ...pkg,
    id: randomUUID(),
  }));

  const shipment: Shipment = {
    id: randomUUID(),
    userId,
    recipientName: input.recipientName,
    department: input.department,
    municipality: input.municipality,
    town: input.town,
    address: input.address,
    packages: packagesWithIds,
    status: "pending",
    cost: SHIPMENT_COST,
    createdAt: new Date().toISOString(),
  };
  await userRepository.updateBalance(userId, -SHIPMENT_COST);
  return shipmentRepository.create(shipment);
}

export async function listShipments(userId: string): Promise<Shipment[]> {
  return shipmentRepository.findByUser(userId);
}
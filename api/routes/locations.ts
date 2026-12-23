import { Router } from "express";
import { listLocations } from "../data/locations.js";

export const locationsRouter = Router();

/** Devuelve el catalogo departamento -> municipios para los selects de Nuevo Envio. */
locationsRouter.get("/", (_req, res) => {
  res.json(listLocations());
});

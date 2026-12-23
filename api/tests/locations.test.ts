import { describe, it, expect } from "vitest";
import { LOCATIONS, listLocations, listMunicipalities } from "../data/locations.js";

/**
 * El catalogo alimenta los selects en cascada de "Nuevo Envio" (web y expo).
 * Debe cubrir los 22 departamentos y no repetir municipios dentro de un
 * mismo departamento, para que cada opcion del selector sea unica.
 */
describe("locations - catalogo de departamentos y municipios", () => {
  it("debe listar los 22 departamentos sin repetir", () => {
    const names = listLocations().map((d) => d.name);
    expect(names).toHaveLength(22);
    expect(new Set(names).size).toBe(22);
  });

  it("no debe repetir municipios dentro de un mismo departamento", () => {
    for (const department of LOCATIONS) {
      const unique = new Set(department.municipalities);
      expect(unique.size, department.name).toBe(department.municipalities.length);
    }
  });

  it("cada municipio debe tener nombre sin espacios en los extremos", () => {
    for (const department of LOCATIONS) {
      for (const municipality of department.municipalities) {
        expect(municipality, `${department.name}/${municipality}`).toBe(municipality.trim());
      }
    }
  });

  it("debe devolver los municipios de un departamento y vacio si no existe", () => {
    expect(listMunicipalities("Guatemala")).toContain("Mixco");
    expect(listMunicipalities("Inexistente")).toEqual([]);
  });
});

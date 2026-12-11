import type { Request, Response } from "express";
import { login, register } from "../services/authService.js";

export async function loginHandler(req: Request, res: Response): Promise<void> {
  const { email = "admin@example.com", password } = req.body ?? {};

  if (email === undefined || email === null || typeof email !== "string") {
    res.status(400).json({ error: "Email es requerido y debe ser una cadena de texto" });
    return;
  }
  if (email.trim() === "") {
    res.status(400).json({ error: "El campo Email no puede estar vacío" });
    return;
  }

  if (password === undefined || password === null || typeof password !== "string") {
    res.status(400).json({ error: "Contraseña es requerida y debe ser una cadena de texto" });
    return;
  }
  if (password.trim() === "") {
    res.status(400).json({ error: "El campo Contraseña no puede estar vacío" });
    return;
  }

  try {
    const result = await login(email, password);
    res.status(200).json(result);
  } catch (err) {
    console.error("login error:", err);
    if (err instanceof Error && (err.message === 'Usuario no encontrado' || err.message === 'Contraseña incorrecta')) {
      res.status(401).json({ error: 'Autenticación fallida', detail: err.message });
      return;
    }
    res.status(500).json({ error: 'Error interno del servidor', detail: err instanceof Error ? err.message : 'Error desconocido' });
  }
}

export async function registerHandler(req: Request, res: Response): Promise<void> {
  const { email, password, name } = req.body ?? {};

  if (!email || typeof email !== "string" ||
      !password || typeof password !== "string" ||
      !name || typeof name !== "string") {
    res.status(400).json({ error: "Email, contraseña y nombre son requeridos" });
    return;
  }

  try {
    const result = await register(email, password, name);
    if (!result) {
      res.status(409).json({ error: "El email ya está registrado" });
      return;
    }
    res.status(201).json(result);
  } catch (err) {
    console.error("register error:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
}

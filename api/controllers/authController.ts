import type { Request, Response } from "express";
import { login, register } from "../services/authService.js";

export async function loginHandler(req: Request, res: Response): Promise<void> {
  const { email = "admin@example.com", password } = req.body ?? {};

  if (!email || typeof email !== "string" ||
      !password || typeof password !== "string") {
    res.status(400).json({ 
      error: "Email y contraseña son requeridos", 
      detail: "Ambos campos deben ser proporcionados y deben ser cadenas de texto",
      code: "MISSING_CREDENTIALS",
      timestamp: new Date().toISOString()
    });
    return;
  }

  try {
    const result = await login(email, password);
    res.status(200).json(result);
  } catch (err) {
    console.error("login error:", err);
    if (err instanceof Error && (err.message === 'Usuario no encontrado' || err.message === 'Contraseña incorrecta')) {
      res.status(401).json({ 
        error: 'Autenticación fallida', 
        detail: err.message,
        code: "AUTH_FAILED",
        timestamp: new Date().toISOString()
      });
      return;
    }
    res.status(500).json({ 
      error: 'Error interno del servidor', 
      detail: err instanceof Error ? err.message : 'Error desconocido',
      code: "INTERNAL_SERVER_ERROR",
      timestamp: new Date().toISOString()
    });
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

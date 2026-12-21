import type { Request, Response } from "express";
import { login, register } from "../services/authService.js";

export async function loginHandler(req: Request, res: Response): Promise<void> {
  const { email = "admin@example.com", password } = req.body ?? {};

  if (email === undefined) {
    res.status(400).json({ error: "Email es requerido", detail: "El campo email es obligatorio" });
    return;
  }
  if (typeof email !== "string") {
    res.status(400).json({ error: "Email debe ser una cadena", detail: "El formato del email es incorrecto" });
    return;
  }
  if (email.trim() === "") {
    res.status(400).json({ error: "Email no puede estar vacío", detail: "El email proporcionado no contiene caracteres" });
    return;
  }

  if (password === undefined) {
    res.status(400).json({ error: "Contraseña es requerida", detail: "El campo password es obligatorio" });
    return;
  }
  if (typeof password !== "string") {
    res.status(400).json({ error: "Contraseña debe ser una cadena", detail: "El formato de la contraseña es incorrecto" });
    return;
  }
  if (password.trim() === "") {
    res.status(400).json({ error: "Contraseña no puede estar vacía", detail: "La contraseña proporcionada no contiene caracteres" });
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

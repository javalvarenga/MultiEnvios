import { describe, it, afterEach } from "vitest";
import { loginHandler } from "../controllers/authController.js";
import type { Request, Response } from "express";
import assert from "node:assert";
import { userRepository } from "../repositories/userRepository.js";

// Mock de Response de Express
const createMockResponse = () => {
  const res: { statusCode?: number; body?: unknown } & Record<string, any> = {};
  res.status = (code: number) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data: unknown) => {
    res.body = data;
    return res;
  };
  return res;
};

const createMockRequest = (body: unknown): Request => ({
  body,
} as Request);

const mockUser = {
  id: "1",
  email: "admin@example.com",
  password: "password123",
  name: "Admin",
  balance: 100,
};

// Mock del repositorio para evitar depender de la DB en el test de flujo
const originalFindByEmail = userRepository.findByEmail;

afterEach(() => {
  (userRepository.findByEmail as unknown) = originalFindByEmail;
});

describe("authController - loginHandler", () => {
  it("should return 200 and a token with valid credentials", async () => {
    (userRepository.findByEmail as unknown) = async (email: string) =>
      email === mockUser.email ? mockUser : undefined;

    const req = createMockRequest({ email: mockUser.email, password: mockUser.password });
    const res = createMockResponse();

    await loginHandler(req, res as Response);

    assert.strictEqual(res.statusCode, 200, "Should return 200");
    const body = res.body as { token?: string; user?: { email: string } };
    assert.ok(body.token, "Should return a token");
    assert.strictEqual(body.user?.email, mockUser.email, "Should return correct user");
  });

  it("should return 401 with a wrong password", async () => {
    (userRepository.findByEmail as unknown) = async (email: string) =>
      email === mockUser.email ? mockUser : undefined;

    const req = createMockRequest({ email: mockUser.email, password: "wrongpassword" });
    const res = createMockResponse();

    await loginHandler(req, res as Response);

    assert.strictEqual(res.statusCode, 401, "Should return 401");
    // El mensaje del controlador usa acentos: se compara en NFC para no
    // depender de la normalizacion Unicode de cada archivo fuente.
    assert.strictEqual(
      String((res.body as { error?: string }).error).normalize("NFC"),
      "Autenticación fallida".normalize("NFC"),
      "Should return auth failed error",
    );
  });
});

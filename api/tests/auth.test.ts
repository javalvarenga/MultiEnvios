import { loginHandler } from "../controllers/authController.js";
import type { Request, Response } from "express";
import assert from "node:assert";
import { userRepository } from "../repositories/userRepository.js";

// Mock de Response de Express
const createMockResponse = () => {
  const res: any = {};
  res.status = (code: number) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data: any) => {
    res.body = data;
    return res;
  };
  return res;
};

const createMockRequest = (body: any): Request => ({
  body,
} as Request);

// Mock del repositorio para evitar depender de la DB en el test de flujo
const originalFindByEmail = userRepository.findByEmail;

async function testLoginSuccess() {
  console.log("Testing login success with admin@example.com...");
  
  // Setup mock
  (userRepository.findByEmail as any) = async (email: string) => {
    if (email === "admin@example.com") {
      return {
        id: "1",
        email: "admin@example.com",
        password: "password123",
        name: "Admin",
        balance: 100,
      };
    }
    return undefined;
  };

  const req = createMockRequest({
    email: "admin@example.com",
    password: "password123",
  });
  const res = createMockResponse();

  await loginHandler(req, res as Response);

  assert.strictEqual(res.statusCode, 200, "Should return 200");
  assert.ok(res.body.token, "Should return a token");
  assert.strictEqual(res.body.user.email, "admin@example.com", "Should return correct user");
  console.log("✅ Login success test passed");
}

async function testLoginFailure() {
  console.log("Testing login failure with wrong password...");
  
  (userRepository.findByEmail as any) = async (email: string) => {
    if (email === "admin@example.com") {
      return {
        id: "1",
        email: "admin@example.com",
        password: "password123",
        name: "Admin",
        balance: 100,
      };
    }
    return undefined;
  };

  const req = createMockRequest({
    email: "admin@example.com",
    password: "wrongpassword",
  });
  const res = createMockResponse();

  await loginHandler(req, res as Response);

  assert.strictEqual(res.statusCode, 401, "Should return 401");
  assert.strictEqual(res.body.error, "Autenticación fallida", "Should return auth failed error");
  console.log("✅ Login failure test passed");
}

(async () => {
  try {
    await testLoginSuccess();
    await testLoginFailure();
    // Restaurar original
    (userRepository.findByEmail as any) = originalFindByEmail;
    console.log("\nAll tests passed successfully!");
    process.exit(0);
  } catch (error) {
    (userRepository.findByEmail as any) = originalFindByEmail;
    console.error("\nTest failed:", error);
    process.exit(1);
  }
})();

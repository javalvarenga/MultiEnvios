import { describe, it, expect, vi, beforeEach } from "vitest";
import { upsertSettingsHandler } from "../controllers/settingsController.js";
import { settingsRepository } from "../repositories/SettingsRepository.js";
import type { Response } from "express";
import type { AuthedRequest } from "../middleware/auth.js";

vi.mock("../repositories/SettingsRepository.js", () => ({
  settingsRepository: {
    upsert: vi.fn(),
  },
}));

describe("settingsController - upsertSettingsHandler", () => {
  let mockRequest: Partial<AuthedRequest>;
  let mockResponse: Partial<Response>;
  let jsonMock: any;
  let statusMock: any;

  beforeEach(() => {
    vi.clearAllMocks();
    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });
    mockResponse = {
      json: jsonMock,
      status: statusMock,
    };
  });

  it("should call settingsRepository.upsert and return 200 when valid data is provided", async () => {
    const courier = "caex";
    const body = {
      isEnabled: true,
      config: { apiKey: "12345", secret: "abcde" },
    };

    mockRequest = {
      params: { courier },
      body: body,
    };

    const expectedSaved = {
      courier,
      ...body,
    };

    (settingsRepository.upsert as any).mockResolvedValue(expectedSaved);

    await upsertSettingsHandler(mockRequest as AuthedRequest, mockResponse as Response);

    expect(settingsRepository.upsert).toHaveBeenCalledWith(expectedSaved);
    expect(jsonMock).toHaveBeenCalledWith(expectedSaved);
    expect(statusMock).not.toHaveBeenCalled();
  });

  it("should return 400 if isEnabled is not a boolean", async () => {
    mockRequest = {
      params: { courier: "caex" },
      body: { isEnabled: "true", config: {} },
    };

    await upsertSettingsHandler(mockRequest as AuthedRequest, mockResponse as Response);

    expect(statusMock).toHaveBeenCalledWith(400);
    expect(jsonMock).toHaveBeenCalledWith({ error: "isEnabled debe ser un valor booleano" });
    expect(settingsRepository.upsert).not.toHaveBeenCalled();
  });

  it("should return 400 if config is not an object", async () => {
    mockRequest = {
      params: { courier: "caex" },
      body: { isEnabled: true, config: "not-an-object" },
    };

    await upsertSettingsHandler(mockRequest as AuthedRequest, mockResponse as Response);

    expect(statusMock).toHaveBeenCalledWith(400);
    expect(jsonMock).toHaveBeenCalledWith({ error: "config debe ser un objeto" });
    expect(settingsRepository.upsert).not.toHaveBeenCalled();
  });

  it("should return 500 if repository throws an error", async () => {
    mockRequest = {
      params: { courier: "caex" },
      body: { isEnabled: true, config: {} },
    };

    (settingsRepository.upsert as any).mockRejectedValue(new Error("DB Error"));

    await upsertSettingsHandler(mockRequest as AuthedRequest, mockResponse as Response);

    expect(statusMock).toHaveBeenCalledWith(500);
    expect(jsonMock).toHaveBeenCalledWith({ error: "Error al guardar la configuracion" });
  });
});

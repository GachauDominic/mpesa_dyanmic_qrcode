jest.mock("../../src/services/auth.service", () => ({
  login: jest.fn(),
  registerAdminService: jest.fn(),
}));

jest.mock("bcryptjs", () => ({
  __esModule: true,
  default: { hash: jest.fn().mockResolvedValue("hashed-password") },
}));

import request from "supertest";
import bcrypt from "bcryptjs";
import { createApp } from "../../src/app";
import { login, registerAdminService } from "../../src/services/auth.service";

const app = createApp();
const mockedLogin = jest.mocked(login);
const mockedRegister = jest.mocked(registerAdminService);

describe("auth controller routes", () => {
  beforeEach(() => jest.clearAllMocks());

  it("registers an admin and hashes the password before calling the service", async () => {
    const admin = {
      id: "admin-1",
      firstName: "Amina",
      lastName: "Kariuki",
      email: "amina@example.com",
      role: "SUPER_ADMIN",
    };
    mockedRegister.mockResolvedValue([admin] as never);

    const response = await request(app).post("/api/auth/register").send({
      email: admin.email,
      password: "strong-password",
      firstName: admin.firstName,
      lastName: admin.lastName,
    });

    expect(response.status).toBe(201);
    expect(response.body.data).toEqual(admin);
    expect(bcrypt.hash).toHaveBeenCalledWith("strong-password", 10);
    expect(mockedRegister).toHaveBeenCalledWith({
      email: admin.email,
      firstName: admin.firstName,
      lastName: admin.lastName,
      passwordHash: "hashed-password",
    });
  });

  it("rejects invalid login input without calling the service", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "not-an-email", password: "" });

    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
    expect(mockedLogin).not.toHaveBeenCalled();
  });

  it("returns the service result for valid login input", async () => {
    mockedLogin.mockResolvedValue({
      adminFirstName: "Amina",
      token: "signed-token",
    });

    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "amina@example.com", password: "strong-password" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      message: "Login was successful",
      result: { adminFirstName: "Amina", token: "signed-token" },
    });
    expect(mockedLogin).toHaveBeenCalledWith(
      "amina@example.com",
      "strong-password",
    );
  });
});

jest.mock("../../src/db/client", () => ({
  db: {
    insert: jest.fn(),
    select: jest.fn(),
  },
}));

jest.mock("bcryptjs", () => ({
  __esModule: true,
  default: { compare: jest.fn() },
}));

jest.mock("jsonwebtoken", () => ({
  __esModule: true,
  default: { sign: jest.fn() },
}));

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "../../src/db/client";
import { login, registerAdminService } from "../../src/services/auth.service";
import { UnauthorizedError } from "../../src/lib/errors";

const mockedDb = db as unknown as {
  insert: jest.Mock;
  select: jest.Mock;
};

describe("auth service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("registers an admin and returns the inserted row", async () => {
    const admin = {
      id: "admin-1",
      email: "admin@example.com",
      firstName: "Amina",
      lastName: "Kariuki",
      passwordHash: "hashed-password",
      role: "SUPER_ADMIN" as const,
      createdAt: new Date("2026-01-01T00:00:00Z"),
    };
    const returning = jest.fn().mockResolvedValue([admin]);
    const values = jest.fn().mockReturnValue({ returning });
    mockedDb.insert.mockReturnValue({ values });

    await expect(registerAdminService(admin)).resolves.toEqual([admin]);
    expect(mockedDb.insert).toHaveBeenCalledTimes(1);
    expect(values).toHaveBeenCalledWith(admin);
  });

  it("returns an admin name and signed token for valid credentials", async () => {
    const admin = {
      id: "admin-1",
      email: "admin@example.com",
      firstName: "Amina",
      passwordHash: "hashed-password",
      role: "SUPER_ADMIN",
    };
    const where = jest.fn().mockResolvedValue([admin]);
    const from = jest.fn().mockReturnValue({ where });
    mockedDb.select.mockReturnValue({ from });
    jest.mocked(bcrypt.compare).mockResolvedValue(true as never);
    jest.mocked(jwt.sign).mockReturnValue("signed-token" as never);

    await expect(login(admin.email, "correct-password")).resolves.toEqual({
      adminFirstName: "Amina",
      token: "signed-token",
    });
    expect(bcrypt.compare).toHaveBeenCalledWith(
      "correct-password",
      "hashed-password",
    );
    expect(jwt.sign).toHaveBeenCalledWith(
      { adminId: "admin-1", role: "SUPER_ADMIN" },
      expect.any(String),
      { expiresIn: "12h" },
    );
  });

  it("rejects an unknown email", async () => {
    const where = jest.fn().mockResolvedValue([]);
    mockedDb.select.mockReturnValue({ from: () => ({ where }) });

    await expect(
      login("missing@example.com", "password"),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    expect(bcrypt.compare).not.toHaveBeenCalled();
  });

  it("rejects an incorrect password", async () => {
    const where = jest.fn().mockResolvedValue([
      {
        id: "admin-1",
        email: "admin@example.com",
        firstName: "Amina",
        passwordHash: "hashed-password",
        role: "SUPER_ADMIN",
      },
    ]);
    mockedDb.select.mockReturnValue({ from: () => ({ where }) });
    jest.mocked(bcrypt.compare).mockResolvedValue(false as never);

    await expect(
      login("admin@example.com", "wrong-password"),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    expect(jwt.sign).not.toHaveBeenCalled();
  });
});

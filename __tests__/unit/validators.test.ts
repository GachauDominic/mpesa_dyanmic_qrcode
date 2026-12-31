import {
  generateQrSchema,
  loginSchema,
  registerAdminSchema,
} from "../../src/validators/schemas";

describe("request schemas", () => {
  it("accepts a valid login and rejects an invalid email", () => {
    expect(
      loginSchema.safeParse({ email: "admin@example.com", password: "secret" })
        .success,
    ).toBe(true);
    expect(
      loginSchema.safeParse({ email: "not-an-email", password: "secret" })
        .success,
    ).toBe(false);
  });

  it("requires non-empty names and password when registering an admin", () => {
    expect(
      registerAdminSchema.safeParse({
        email: "admin@example.com",
        password: "secret",
        firstName: "Amina",
        lastName: "Kariuki",
      }).success,
    ).toBe(true);
    expect(
      registerAdminSchema.safeParse({
        email: "admin@example.com",
        password: "secret",
        firstName: "",
        lastName: "Kariuki",
      }).success,
    ).toBe(false);
  });

  it("accepts a valid QR request and rejects a non-positive amount", () => {
    const validRequest = {
      merchantId: "550e8400-e29b-41d4-a716-446655440000",
      amount: 250,
      channelType: "PAYBILL",
    };

    expect(generateQrSchema.safeParse(validRequest).success).toBe(true);
    expect(generateQrSchema.safeParse({ ...validRequest, amount: 0 }).success).toBe(false);
  });
});

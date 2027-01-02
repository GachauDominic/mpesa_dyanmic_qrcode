import jwt from "jsonwebtoken";
import request from "supertest";

jest.mock("../../src/services/qr.service", () => ({
  generateQrForMerchant: jest.fn(),
  getQrById: jest.fn(),
  getQrImageById: jest.fn(),
}));

import { createApp } from "../../src/app";
import {
  generateQrForMerchant,
  getQrById,
  getQrImageById,
} from "../../src/services/qr.service";

const app = createApp();
const mockedGenerate = jest.mocked(generateQrForMerchant);
const mockedGetQr = jest.mocked(getQrById);
const mockedGetImage = jest.mocked(getQrImageById);
const token = jwt.sign(
  { adminId: "admin-1", role: "SUPER_ADMIN" },
  process.env.JWT_SECRET!,
);

describe("QR controller routes", () => {
  beforeEach(() => jest.clearAllMocks());

  it("validates QR generation input before calling the service", async () => {
    const response = await request(app)
      .post("/api/qr/generate")
      .set("Authorization", `Bearer ${token}`)
      .send({ merchantId: "bad-id", amount: 0 });

    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
    expect(mockedGenerate).not.toHaveBeenCalled();
  });

  it("generates a QR for valid input", async () => {
    const result = {
      id: "qr-1",
      refNo: "ref-1",
      amount: 250,
      channel: "TILL",
      status: "PENDING",
      qrCodeDataUri: "data:image/png;base64,abc",
    } as const;
    mockedGenerate.mockResolvedValue(result);

    const response = await request(app)
      .post("/api/qr/generate")
      .set("Authorization", `Bearer ${token}`)
      .send({
        merchantId: "550e8400-e29b-41d4-a716-446655440000",
        amount: 250,
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual(result);
    expect(mockedGenerate).toHaveBeenCalledWith({
      merchantId: "550e8400-e29b-41d4-a716-446655440000",
      amount: 250,
    });
  });

  it("returns a QR by id", async () => {
    const result = { id: "qr-1", status: "PAID" };
    mockedGetQr.mockResolvedValue(result as never);

    const response = await request(app)
      .get("/api/qr/qr-1")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(result);
    expect(mockedGetQr).toHaveBeenCalledWith("qr-1");
  });

  it("returns QR image bytes as PNG", async () => {
    mockedGetImage.mockResolvedValue(Buffer.from("png-bytes"));

    const response = await request(app)
      .get("/api/qr/qr-1/image")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toMatch(/image\/png/);
    expect(response.body).toEqual(Buffer.from("png-bytes"));
    expect(mockedGetImage).toHaveBeenCalledWith("qr-1");
  });
});

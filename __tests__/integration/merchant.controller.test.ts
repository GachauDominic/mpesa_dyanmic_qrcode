jest.mock("../../src/services/merchant.service", () => ({
  createMerchant: jest.fn(),
  addMerchantChannel: jest.fn(),
}));

import jwt from "jsonwebtoken";
import request from "supertest";
import { createApp } from "../../src/app";
import {
  addMerchantChannel,
  createMerchant,
} from "../../src/services/merchant.service";

const app = createApp();
const mockedCreateMerchant = jest.mocked(createMerchant);
const mockedAddChannel = jest.mocked(addMerchantChannel);
const token = jwt.sign(
  { adminId: "admin-1", role: "SUPER_ADMIN" },
  process.env.JWT_SECRET!,
);

describe("merchant controller routes", () => {
  beforeEach(() => jest.clearAllMocks());

  it("requires authentication to create a merchant", async () => {
    const response = await request(app).post("/api/merchants").send({
      businessName: "Kiboko Shop",
      channelType: "TILL",
      cpi: "123456",
    });

    expect(response.status).toBe(401);
    expect(mockedCreateMerchant).not.toHaveBeenCalled();
  });

  it("creates a merchant for an authenticated super admin", async () => {
    const result = {
      merchantId: "merchant-1",
      businessName: "Kiboko Shop",
      channel: { type: "TILL", cpi: "123456" },
    } as const;
    mockedCreateMerchant.mockResolvedValue(result);

    const response = await request(app)
      .post("/api/merchants")
      .set("Authorization", `Bearer ${token}`)
      .send({
        businessName: "Kiboko Shop",
        channelType: "TILL",
        cpi: "123456",
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual(result);
    expect(mockedCreateMerchant).toHaveBeenCalledWith({
      businessName: "Kiboko Shop",
      channelType: "TILL",
      cpi: "123456",
    });
  });

  it("adds a channel to the merchant in the route", async () => {
    const result = {
      id: "channel-2",
      channelType: "PAYBILL",
      cpi: "654321",
      isDefault: true,
    } as const;
    mockedAddChannel.mockResolvedValue(result);

    const response = await request(app)
      .post("/api/merchants/merchant-1/channels")
      .set("Authorization", `Bearer ${token}`)
      .send({ channelType: "PAYBILL", cpi: "654321", isDefault: true });

    expect(response.status).toBe(201);
    expect(response.body).toEqual(result);
    expect(mockedAddChannel).toHaveBeenCalledWith({
      merchantId: "merchant-1",
      channelType: "PAYBILL",
      cpi: "654321",
      isDefault: true,
    });
  });
});

jest.mock("../../src/db/client", () => ({
  db: {
    select: jest.fn(),
    insert: jest.fn(),
  },
}));

jest.mock("../../src/lib/daraja/qr", () => ({
  generateDynamicQr: jest.fn(),
  toDataUri: jest.fn((base64: string) => `data:image/png;base64,${base64}`),
}));

import { db } from "../../src/db/client";
import { generateDynamicQr } from "../../src/lib/daraja/qr";
import {
  generateQrForMerchant,
  getQrById,
  getQrImageById,
} from "../../src/services/qr.service";
import { BadRequestError, NotFoundError } from "../../src/lib/errors";

const mockedDb = db as unknown as {
  select: jest.Mock;
  insert: jest.Mock;
};

function mockSelectRows(...rowSets: unknown[][]) {
  for (const rows of rowSets) {
    const where = jest.fn().mockResolvedValue(rows);
    mockedDb.select.mockReturnValueOnce({ from: () => ({ where }) });
  }
}

describe("QR service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("generates a Daraja QR, stores it, and returns a data URI", async () => {
    const merchant = { id: "merchant-1", businessName: "Kiboko Shop" };
    const channel = {
      id: "channel-1",
      merchantId: merchant.id,
      channelType: "TILL",
      cpi: "123456",
      isDefault: true,
    };
    const saved = {
      id: "qr-1",
      refNo: "ORDER-1",
      amount: 250,
      status: "PENDING",
    };
    mockSelectRows([merchant], [channel]);
    jest.mocked(generateDynamicQr).mockResolvedValue({
      ResponseCode: "00",
      RequestID: "request-1",
      ResponseDescription: "Success",
      QRCode: "cXItY29kZQ==",
    });
    const returning = jest.fn().mockResolvedValue([saved]);
    const values = jest.fn().mockReturnValue({ returning });
    mockedDb.insert.mockReturnValue({ values });

    await expect(
      generateQrForMerchant({
        merchantId: "merchant-1",
        amount: 250,
        refNo: "ORDER-1",
      }),
    ).resolves.toEqual({
      id: "qr-1",
      refNo: "ORDER-1",
      amount: 250,
      channel: "TILL",
      status: "PENDING",
      qrCodeDataUri: "data:image/png;base64,cXItY29kZQ==",
    });
    expect(generateDynamicQr).toHaveBeenCalledWith({
      MerchantName: "Kiboko Shop",
      RefNo: "ORDER-1",
      Amount: 250,
      TrxCode: "BG",
      CPI: "123456",
      Size: "300",
    });
  });

  it("reports a missing merchant", async () => {
    mockSelectRows([]);

    await expect(
      generateQrForMerchant({ merchantId: "missing", amount: 250 }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(generateDynamicQr).not.toHaveBeenCalled();
  });

  it("requires a channel when the merchant has no default", async () => {
    mockSelectRows([{ id: "merchant-1", businessName: "Kiboko Shop" }], []);

    await expect(
      generateQrForMerchant({ merchantId: "merchant-1", amount: 250 }),
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  it("returns the saved QR summary", async () => {
    const qr = {
      id: "qr-1",
      refNo: "ORDER-1",
      amount: 250,
      status: "PAID",
      paidAt: new Date("2026-01-01T00:00:00Z"),
    };
    mockSelectRows([qr]);

    await expect(getQrById("qr-1")).resolves.toEqual(qr);
  });

  it("returns the decoded QR image bytes", async () => {
    mockSelectRows([{ qrImageBase64: Buffer.from("qr image").toString("base64") }]);

    await expect(getQrImageById("qr-1")).resolves.toEqual(Buffer.from("qr image"));
  });
});

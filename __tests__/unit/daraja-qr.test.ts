jest.mock("../../src/lib/daraja/auth", () => ({ getDarajaAccessToken: jest.fn() }));
import { generateDynamicQr, toDataUri } from "../../src/lib/daraja/qr";
import { getDarajaAccessToken } from "../../src/lib/daraja/auth";
import { CHANNEL_TO_TRX_CODE } from "../../src/lib/daraja/types";

describe("Daraja QR helpers", () => {
  beforeEach(() => jest.clearAllMocks());
  it("formats the returned base64 as a PNG data URI", () => {
    expect(toDataUri("aGVsbG8=")).toBe("data:image/png;base64,aGVsbG8=");
  });

  it("maps each supported channel to its Daraja transaction code", () => {
    expect(CHANNEL_TO_TRX_CODE).toEqual({
      TILL: "BG",
      PAYBILL: "PB",
      POCHI: "SB",
      SEND_MONEY: "SM",
    });
  });

  it("posts a QR request with a bearer token and returns Daraja's response", async () => {
    jest.mocked(getDarajaAccessToken).mockResolvedValue("access-token");
    const response = { ResponseCode: "00", RequestID: "req-1", ResponseDescription: "OK", QRCode: "abc" };
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => response } as Response);
    const payload = { MerchantName: "Shop", RefNo: "ref-1", Amount: 50, TrxCode: "BG" as const, CPI: "123", Size: "300" };
    await expect(generateDynamicQr(payload)).resolves.toEqual(response);
    expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining("/mpesa/qrcode/v1/generate"), {
      method: "POST",
      headers: { Authorization: "Bearer access-token", "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  });

  it("includes the Daraja response body when QR generation fails", async () => {
    jest.mocked(getDarajaAccessToken).mockResolvedValue("access-token");
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 400, json: async () => ({ error: "bad request" }) } as Response);
    await expect(generateDynamicQr({ MerchantName: "Shop", RefNo: "r", Amount: 1, TrxCode: "BG", CPI: "1", Size: "300" }))
      .rejects.toThrow('Daraja Dynamic QR failed (400): {"error":"bad request"}');
  });
});

import { toDataUri } from "../../src/lib/daraja/qr";
import { CHANNEL_TO_TRX_CODE } from "../../src/lib/daraja/types";

describe("Daraja QR helpers", () => {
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
});

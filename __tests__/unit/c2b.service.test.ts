jest.mock("../../src/db/client", () => ({
  db: {
    select: jest.fn(),
    update: jest.fn(),
    insert: jest.fn(),
  },
}));

import { db } from "../../src/db/client";
import {
  buildValidationResponse,
  recordConfirmation,
} from "../../src/services/c2b.service";

const mockedDb = db as unknown as {
  select: jest.Mock;
  update: jest.Mock;
  insert: jest.Mock;
};

describe("C2B service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("accepts validation requests", () => {
    expect(buildValidationResponse()).toEqual({
      ResultCode: 0,
      ResultDesc: "Accepted",
    });
  });

  it("marks the matching pending QR as paid and stores the confirmation", async () => {
    const qr = { id: "qr-1" };
    const limit = jest.fn().mockResolvedValue([qr]);
    const orderBy = jest.fn().mockReturnValue({ limit });
    const where = jest.fn().mockReturnValue({ orderBy });
    mockedDb.select.mockReturnValue({ from: () => ({ where }) });
    const updateWhere = jest.fn().mockResolvedValue(undefined);
    const set = jest.fn().mockReturnValue({ where: updateWhere });
    mockedDb.update.mockReturnValue({ set });
    const values = jest.fn().mockResolvedValue(undefined);
    mockedDb.insert.mockReturnValue({ values });

    await recordConfirmation({
      TransID: "ABC123",
      TransAmount: "250.00",
      MSISDN: "254700000000",
      BillRefNumber: "ORDER-1",
    });

    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({ status: "PAID", paidAt: expect.any(Date) }),
    );
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        qrRequestId: "qr-1",
        mpesaReceiptNumber: "ABC123",
        transAmount: 250,
        msisdn: "254700000000",
      }),
    );
  });

  it("stores confirmations without a QR match", async () => {
    const values = jest.fn().mockResolvedValue(undefined);
    mockedDb.insert.mockReturnValue({ values });

    await recordConfirmation({ TransID: "ABC124", TransAmount: "100.50" });

    expect(mockedDb.select).not.toHaveBeenCalled();
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ qrRequestId: null, transAmount: 101 }),
    );
  });
});

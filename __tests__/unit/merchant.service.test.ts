jest.mock("../../src/db/client", () => ({
  db: {
    select: jest.fn(),
    transaction: jest.fn(),
  },
}));

import { db } from "../../src/db/client";
import {
  addMerchantChannel,
  createMerchant,
} from "../../src/services/merchant.service";
import { BadRequestError } from "../../src/lib/errors";

const mockedDb = db as unknown as {
  select: jest.Mock;
  transaction: jest.Mock;
};

function mockSelectRows(rows: unknown[]) {
  const where = jest.fn().mockResolvedValue(rows);
  mockedDb.select.mockReturnValue({ from: () => ({ where }) });
  return where;
}

describe("merchant service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("creates a merchant and its default channel in one transaction", async () => {
    mockSelectRows([]);
    const merchant = { id: "merchant-1", businessName: "Kiboko Shop" };
    const channel = {
      id: "channel-1",
      merchantId: merchant.id,
      channelType: "TILL",
      cpi: "123456",
      isDefault: true,
    };
    const insertReturning = jest
      .fn()
      .mockResolvedValueOnce([merchant])
      .mockResolvedValueOnce([channel]);
    const values = jest.fn().mockReturnValue({ returning: insertReturning });
    const tx = { insert: jest.fn().mockReturnValue({ values }) };
    mockedDb.transaction.mockImplementation((callback: (transaction: typeof tx) => unknown) =>
      callback(tx),
    );

    await expect(
      createMerchant({ businessName: "Kiboko Shop", channelType: "TILL", cpi: "123456" }),
    ).resolves.toEqual({
      merchantId: "merchant-1",
      businessName: "Kiboko Shop",
      channel: { type: "TILL", cpi: "123456" },
    });
    expect(mockedDb.transaction).toHaveBeenCalledTimes(1);
    expect(tx.insert).toHaveBeenCalledTimes(2);
  });

  it("rejects a duplicate business name", async () => {
    mockSelectRows([{ id: "existing", businessName: "Kiboko Shop" }]);

    await expect(
      createMerchant({ businessName: "Kiboko Shop", channelType: "TILL", cpi: "123456" }),
    ).rejects.toBeInstanceOf(BadRequestError);
    expect(mockedDb.transaction).not.toHaveBeenCalled();
  });

  it("rejects a duplicate CPI for the merchant", async () => {
    mockSelectRows([{ id: "channel-1", cpi: "123456" }]);

    await expect(
      addMerchantChannel({
        merchantId: "merchant-1",
        channelType: "PAYBILL",
        cpi: "123456",
      }),
    ).rejects.toBeInstanceOf(BadRequestError);
    expect(mockedDb.transaction).not.toHaveBeenCalled();
  });

  it("clears the existing default before adding a new default channel", async () => {
    mockSelectRows([]);
    const channel = {
      id: "channel-2",
      channelType: "PAYBILL",
      cpi: "654321",
      isDefault: true,
    };
    const returning = jest.fn().mockResolvedValue([channel]);
    const values = jest.fn().mockReturnValue({ returning });
    const where = jest.fn().mockResolvedValue(undefined);
    const set = jest.fn().mockReturnValue({ where });
    const tx = {
      update: jest.fn().mockReturnValue({ set }),
      insert: jest.fn().mockReturnValue({ values }),
    };
    mockedDb.transaction.mockImplementation((callback: (transaction: typeof tx) => unknown) =>
      callback(tx),
    );

    await expect(
      addMerchantChannel({
        merchantId: "merchant-1",
        channelType: "PAYBILL",
        cpi: "654321",
        isDefault: true,
      }),
    ).resolves.toEqual(channel);
    expect(tx.update).toHaveBeenCalledTimes(1);
    expect(tx.insert).toHaveBeenCalledTimes(1);
  });
});

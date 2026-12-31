jest.mock("../../src/services/c2b.service", () => ({
  buildValidationResponse: jest.fn(),
  recordConfirmation: jest.fn(),
}));

import request from "supertest";
import { createApp } from "../../src/app";
import {
  buildValidationResponse,
  recordConfirmation,
} from "../../src/services/c2b.service";

const app = createApp();
const mockedValidation = jest.mocked(buildValidationResponse);
const mockedConfirmation = jest.mocked(recordConfirmation);

describe("C2B controller routes", () => {
  beforeEach(() => jest.clearAllMocks());

  it("returns the Daraja validation response", async () => {
    mockedValidation.mockReturnValue({ ResultCode: 0, ResultDesc: "Accepted" });

    const response = await request(app)
      .post("/api/mpesa/c2b/validation")
      .send({ TransID: "ABC123" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ResultCode: 0, ResultDesc: "Accepted" });
    expect(mockedValidation).toHaveBeenCalledTimes(1);
  });

  it("records a confirmation and acknowledges it", async () => {
    const payload = {
      TransID: "ABC123",
      TransAmount: "250.00",
      MSISDN: "254700000000",
      BillRefNumber: "ORDER-1",
    };
    mockedConfirmation.mockResolvedValue(undefined);

    const response = await request(app)
      .post("/api/mpesa/c2b/confirmation")
      .send(payload);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      ResultCode: 0,
      ResultDesc: "Confirmation received successfully",
    });
    expect(mockedConfirmation).toHaveBeenCalledWith(payload);
  });
});

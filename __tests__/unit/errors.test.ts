import {
  BadRequestError,
  ForbiddenError,
  HttpError,
  NotFoundError,
  UnauthorizedError,
} from "../../src/lib/errors";

describe("HTTP errors", () => {
  it.each([
    [new BadRequestError("Bad input"), 400, "Bad input"],
    [new UnauthorizedError(), 401, "Unauthorized"],
    [new ForbiddenError(), 403, "Forbidden"],
    [new NotFoundError(), 404, "Not found"],
  ])("sets status and message", (error, status, message) => {
    expect(error).toBeInstanceOf(HttpError);
    expect(error.status).toBe(status);
    expect(error.message).toBe(message);
  });
});

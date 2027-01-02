describe("Daraja access token", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.resetModules();
    global.fetch = jest.fn();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it("fetches and caches a token until the safety margin", async () => {
    const fetchMock = jest.mocked(global.fetch);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: "token-1", expires_in: "3600" }),
    } as Response);
    const { getDarajaAccessToken } = await import("../../src/lib/daraja/auth");

    await expect(getDarajaAccessToken()).resolves.toBe("token-1");
    await expect(getDarajaAccessToken()).resolves.toBe("token-1");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/oauth/v1/generate?grant_type=client_credentials"),
      expect.objectContaining({ headers: { Authorization: expect.stringMatching(/^Basic /) } }),
    );
  });

  it("refreshes expired tokens and reports OAuth failures", async () => {
    const fetchMock = jest.mocked(global.fetch);
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: "old", expires_in: "1" }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: "new", expires_in: "3600" }) } as Response);
    const { getDarajaAccessToken } = await import("../../src/lib/daraja/auth");
    await expect(getDarajaAccessToken()).resolves.toBe("old");
    await expect(getDarajaAccessToken()).resolves.toBe("new");
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401, text: async () => "denied" } as Response);
    jest.resetModules();
    const freshAuth = await import("../../src/lib/daraja/auth");
    await expect(freshAuth.getDarajaAccessToken()).rejects.toThrow("Daraja OAuth failed (401): denied");
  });
});

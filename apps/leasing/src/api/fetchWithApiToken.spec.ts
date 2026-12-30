import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiTokenKeyName, leasingTokenizedFetchModule } from "@/auth/constants";
import { MissingApiTokenError, UntrustedApiOriginError } from "./errors";
import { fetchWithApiToken } from "./fetchWithApiToken";
import {
  ApiTokensClientError,
  createApiTokensClientErrorSignal,
  createApiTokensClientEventSignal,
  createBeacon,
  createOidcClientEventSignal,
} from "hds-react";

const beacon = createBeacon();

describe("fetchWithApiToken", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_URL", "https://example.test/v1");
    leasingTokenizedFetchModule.connect(beacon);
  });

  afterEach(() => {
    leasingTokenizedFetchModule.getTracker().dispose();
    beacon.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("preserves the body and request headers and uses the HDS bearer token", async () => {
    vi.spyOn(
      leasingTokenizedFetchModule.getTracker(),
      "getTokens",
    ).mockReturnValue({
      [apiTokenKeyName]: "hds-token",
    });
    const fetchMock = vi.fn(async (input: Request, init: RequestInit) => {
      const request = new Request(input, init);
      expect(request.method).toBe("POST");
      expect(request.headers.get("Authorization")).toBe("Bearer hds-token");
      expect(request.headers.get("Accept-Language")).toBe("fi");
      expect(request.headers.get("Content-Type")).toBe("application/json");
      expect(await request.text()).toBe("{}");
      return new Response(null, { status: 204 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await fetchWithApiToken(
      new Request("https://example.test/api", {
        method: "POST",
        headers: {
          Authorization: "Bearer previous-token",
          "Accept-Language": "fi",
          "Content-Type": "application/json",
        },
        body: "{}",
      }),
    );

    expect(response.status).toBe(204);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("does not send a protected request when the leasing token is missing", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchWithApiToken(new Request("https://example.test/api")),
    ).rejects.toThrow(MissingApiTokenError);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never sends the token to a host other than the API", async () => {
    vi.spyOn(
      leasingTokenizedFetchModule.getTracker(),
      "getTokens",
    ).mockReturnValue({ [apiTokenKeyName]: "hds-token" });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchWithApiToken(new Request("https://other.test/file.pdf")),
    ).rejects.toThrow(UntrustedApiOriginError);
    await expect(
      fetchWithApiToken(new Request("http://example.test/api")),
    ).rejects.toThrow(UntrustedApiOriginError);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps the previous API token available during OIDC renewal", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    beacon.emit(
      createApiTokensClientEventSignal({
        type: "API_TOKENS_UPDATED",
        data: { [apiTokenKeyName]: "previous-token" },
      }),
    );
    beacon.emit(createOidcClientEventSignal({ type: "USER_RENEWAL_STARTED" }));
    beacon.emit(
      createApiTokensClientEventSignal({ type: "API_TOKENS_REMOVED" }),
    );

    await fetchWithApiToken(
      new Request("https://example.test/save", {
        method: "POST",
        body: "draft",
      }),
    );

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(
      new Headers(fetchMock.mock.calls[0][1].headers).get("Authorization"),
    ).toBe("Bearer previous-token");
  });

  it("lets HDS queue concurrent requests during API-token renewal and use the renewed token", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    beacon.emit(createOidcClientEventSignal({ type: "USER_RENEWAL_STARTED" }));
    beacon.emit(
      createApiTokensClientEventSignal({ type: "API_TOKENS_REMOVED" }),
    );
    beacon.emit(
      createApiTokensClientEventSignal({ type: "API_TOKENS_RENEWAL_STARTED" }),
    );

    const requests = [
      fetchWithApiToken(
        new Request("https://example.test/save", {
          method: "POST",
          body: "draft",
        }),
      ),
      fetchWithApiToken(new Request("https://example.test/download")),
    ];
    await Promise.resolve();
    expect(fetchMock).not.toHaveBeenCalled();

    beacon.emit(
      createApiTokensClientEventSignal({
        type: "API_TOKENS_UPDATED",
        data: { [apiTokenKeyName]: "renewed-token" },
      }),
    );
    await Promise.all(requests);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const [, init] of fetchMock.mock.calls) {
      expect(new Headers(init.headers).get("Authorization")).toBe(
        "Bearer renewed-token",
      );
    }
    expect(await fetchMock.mock.calls[0][0].text()).toBe("draft");
  });

  it("does not send a queued request with the old token after API-token renewal fails", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    beacon.emit(
      createApiTokensClientEventSignal({
        type: "API_TOKENS_UPDATED",
        data: { [apiTokenKeyName]: "previous-token" },
      }),
    );
    beacon.emit(
      createApiTokensClientEventSignal({ type: "API_TOKENS_RENEWAL_STARTED" }),
    );
    const request = fetchWithApiToken(new Request("https://example.test/save"));
    const assertion = expect(request).rejects.toThrow(MissingApiTokenError);
    beacon.emit(
      createApiTokensClientErrorSignal(
        new ApiTokensClientError("denied", "API_TOKEN_FETCH_FAILED"),
      ),
    );

    await assertion;
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

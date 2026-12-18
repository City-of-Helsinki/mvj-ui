import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiTokenKeyName, leasingTokenizedFetchModule } from "@/auth/constants";
import { MissingApiTokenError, UntrustedApiOriginError } from "./errors";
import { fetchWithApiToken } from "./fetchWithApiToken";

describe("fetchWithApiToken", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_URL", "https://example.test/v1");
  });

  afterEach(() => {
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
});

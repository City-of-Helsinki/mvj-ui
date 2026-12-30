import { act, renderHook } from "@testing-library/react";
import {
  ApiTokensClientError,
  createApiTokensClientErrorSignal,
  createApiTokensClientEventSignal,
} from "hds-react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import useAuth from "./useAuth";
import { apiTokenKeyName, automaticLoginStorageKey } from "./constants";

const mocks = vi.hoisted(() => ({
  useAuthenticatedUser: vi.fn(),
  getStoredApiTokens: vi.fn(),
  isRenewing: vi.fn(),
  isOidcRenewing: vi.fn(),
  apiTokensSignal: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  setRedirectUrl: vi.fn(),
}));

vi.mock("hds-react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("hds-react")>()),
  useAuthenticatedUser: mocks.useAuthenticatedUser,
  useApiTokens: () => ({
    getStoredApiTokens: mocks.getStoredApiTokens,
    isRenewing: mocks.isRenewing,
  }),
  useApiTokensClientTracking: () => [mocks.apiTokensSignal(), vi.fn(), {}],
  useOidcClientTracking: () => [
    undefined,
    vi.fn(),
    {
      login: mocks.login,
      logout: mocks.logout,
      getState: () => "NO_SESSION",
      isRenewing: mocks.isOidcRenewing,
    },
  ],
}));

vi.mock("@/root/routes", () => ({
  Routes: { LEASES: "leases" },
  getRouteById: () => "/leases",
}));

vi.mock("@/util/storage", () => ({
  setRedirectUrlToSessionStorage: mocks.setRedirectUrl,
}));

const user = { profile: { name: "Test User" } };
const tokens = { [apiTokenKeyName]: "test-api-token" };

describe("useAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    mocks.useAuthenticatedUser.mockReturnValue(null);
    mocks.getStoredApiTokens.mockReturnValue([null, null]);
    mocks.isRenewing.mockReturnValue(false);
    mocks.isOidcRenewing.mockReturnValue(false);
    mocks.apiTokensSignal.mockReturnValue(undefined);
  });

  it("reports a failed API token exchange for a signed-in user", () => {
    mocks.useAuthenticatedUser.mockReturnValue(user);
    const failure = createApiTokensClientErrorSignal(
      new ApiTokensClientError("denied", "API_TOKEN_FETCH_FAILED"),
    );
    mocks.apiTokensSignal.mockReturnValue(failure);
    const { result, rerender } = renderHook(() => useAuth("/leases"));

    expect(result.current.apiTokenFailed).toBe(true);
    expect(result.current.canRenderProtectedApp).toBe(false);

    mocks.apiTokensSignal.mockReturnValue(
      createApiTokensClientEventSignal({ type: "API_TOKENS_UPDATED" }),
    );
    mocks.getStoredApiTokens.mockReturnValue([null, tokens]);
    rerender();
    expect(result.current.apiTokenFailed).toBe(false);
    expect(result.current.canRenderProtectedApp).toBe(true);
  });

  it("does not report a token failure when nobody is signed in", () => {
    mocks.apiTokensSignal.mockReturnValue(
      createApiTokensClientErrorSignal(
        new ApiTokensClientError("denied", "API_TOKEN_FETCH_FAILED"),
      ),
    );
    const { result } = renderHook(() => useAuth("/leases"));

    expect(result.current.apiTokenFailed).toBe(false);
  });

  it("tries no-prompt login only once per tab and saves the full return URL", () => {
    const path = "/leases/42?tab=rent#details";
    const { unmount } = renderHook(() => useAuth(path));
    expect(mocks.setRedirectUrl).toHaveBeenCalledWith(path);
    expect(mocks.login).toHaveBeenCalledExactlyOnceWith({ prompt: "none" });
    unmount();

    renderHook(() => useAuth(path));
    expect(mocks.login).toHaveBeenCalledTimes(1);
  });

  it("skips the callback route, saved sessions and in-progress OIDC renewal", () => {
    renderHook(() => useAuth("/callback?error=login_required")).unmount();

    mocks.useAuthenticatedUser.mockReturnValue(user);
    renderHook(() => useAuth("/leases")).unmount();

    mocks.useAuthenticatedUser.mockReturnValue(null);
    mocks.isOidcRenewing.mockReturnValue(true);
    renderHook(() => useAuth("/leases"));

    expect(mocks.login).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(automaticLoginStorageKey)).toBeNull();
  });

  it("does not automatically sign in again after explicit logout", () => {
    mocks.useAuthenticatedUser.mockReturnValue(user);
    const { result, rerender } = renderHook(() => useAuth("/leases"));
    act(() => result.current.logout());

    mocks.useAuthenticatedUser.mockReturnValue(null);
    rerender();

    expect(mocks.logout).toHaveBeenCalledOnce();
    expect(mocks.login).not.toHaveBeenCalled();
  });

  it("requires both the HDS user and the leasing audience token", () => {
    const { result, rerender } = renderHook(useAuth);
    expect(result.current.canRenderProtectedApp).toBe(false);

    mocks.useAuthenticatedUser.mockReturnValue(user);
    mocks.getStoredApiTokens.mockReturnValue([null, { other: "test-token" }]);
    rerender();
    expect(result.current.canRenderProtectedApp).toBe(false);

    mocks.getStoredApiTokens.mockReturnValue([null, tokens]);
    rerender();
    expect(result.current.canRenderProtectedApp).toBe(true);

    mocks.useAuthenticatedUser.mockReturnValue(null);
    rerender();
    expect(result.current.canRenderProtectedApp).toBe(false);
  });

  it("keeps an open session mounted during renewal, but returns to login after failure", () => {
    mocks.useAuthenticatedUser.mockReturnValue(user);
    mocks.getStoredApiTokens.mockReturnValue([null, tokens]);
    const { result, rerender } = renderHook(useAuth);

    mocks.getStoredApiTokens.mockReturnValue([null, null]);
    mocks.isRenewing.mockReturnValue(true);
    rerender();
    expect(result.current.canRenderProtectedApp).toBe(true);

    mocks.isRenewing.mockReturnValue(false);
    mocks.apiTokensSignal.mockReturnValue(
      createApiTokensClientErrorSignal(
        new ApiTokensClientError("denied", "API_TOKEN_FETCH_FAILED"),
      ),
    );
    rerender();
    expect(result.current.canRenderProtectedApp).toBe(false);
    expect(result.current.apiTokenFailed).toBe(true);

    mocks.getStoredApiTokens.mockReturnValue([null, tokens]);
    mocks.apiTokensSignal.mockReturnValue(
      createApiTokensClientEventSignal({ type: "API_TOKENS_UPDATED" }),
    );
    rerender();
    expect(result.current.canRenderProtectedApp).toBe(true);
    expect(result.current.apiTokenFailed).toBe(false);

    mocks.useAuthenticatedUser.mockReturnValue(null);
    rerender();
    expect(result.current.canRenderProtectedApp).toBe(false);
  });

  it("stores the return path and delegates login and logout to HDS", () => {
    const { result } = renderHook(useAuth);

    act(() => result.current.login("/leases/42"));
    expect(mocks.setRedirectUrl).toHaveBeenCalledWith("/leases/42");
    act(() => result.current.login("/callback?error=denied"));
    expect(mocks.setRedirectUrl).toHaveBeenLastCalledWith("/leases");
    expect(mocks.login).toHaveBeenCalledTimes(2);

    act(() => result.current.logout());
    expect(mocks.logout).toHaveBeenCalledOnce();
  });
});

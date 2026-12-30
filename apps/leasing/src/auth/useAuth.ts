import { useEffect, useCallback, useState } from "react";
import {
  isApiTokensFetchFailedErrorSignal,
  isApiTokensUpdatedSignal,
  isInvalidApiTokensErrorSignal,
  useApiTokens,
  useOidcClientTracking,
  useApiTokensClientTracking,
  useAuthenticatedUser,
  oidcClientStates,
  type OidcClient,
} from "hds-react";
import { setRedirectUrlToSessionStorage } from "@/util/storage";
import { Routes, getRouteById } from "@/root/routes";
import {
  apiTokenKeyName,
  automaticLoginState,
  automaticLoginStorageKey,
} from "@/auth/constants";

const useAuth = (redirectPath?: string) => {
  const [oidcSignal, , oidcClient] = useOidcClientTracking();
  const { login: oidcLogin, logout: oidcLogout } = oidcClient;
  const isCallbackRoute = Boolean(redirectPath?.startsWith("/callback"));
  const authenticatedUser = useAuthenticatedUser();
  const [apiTokensSignal] = useApiTokensClientTracking();
  const { getStoredApiTokens, isRenewing } = useApiTokens();
  const [, apiTokens] = getStoredApiTokens();
  const hasApiToken = Boolean(apiTokens?.[apiTokenKeyName]);
  const renewing = isRenewing();
  const [apiTokenFetchFailed, setApiTokenFetchFailed] = useState(false);

  useEffect(() => {
    if (!apiTokensSignal) return;
    if (
      isApiTokensFetchFailedErrorSignal(apiTokensSignal) ||
      isInvalidApiTokensErrorSignal(apiTokensSignal)
    ) {
      setApiTokenFetchFailed(true);
    } else if (isApiTokensUpdatedSignal(apiTokensSignal)) {
      setApiTokenFetchFailed(false);
    }
  }, [apiTokensSignal]);

  const hasApiAccess = Boolean(authenticatedUser) && hasApiToken;
  const [hadApiAccess, setHadApiAccess] = useState(hasApiAccess);
  // HDS clears the stored token during renewal, so remember earlier access.
  if ((!authenticatedUser || !renewing) && hadApiAccess !== hasApiAccess) {
    setHadApiAccess(hasApiAccess);
  }

  const canRenderProtectedApp =
    Boolean(authenticatedUser) && (hasApiToken || (renewing && hadApiAccess));
  const apiTokenFailed =
    apiTokenFetchFailed && Boolean(authenticatedUser) && !hasApiToken;

  useEffect(() => {
    if (
      !redirectPath ||
      isCallbackRoute ||
      authenticatedUser ||
      oidcClient.isRenewing() ||
      oidcClient.getState() !== oidcClientStates.NO_SESSION
    ) {
      return;
    }

    tryAutomaticLogin(oidcLogin, redirectPath);
  }, [
    authenticatedUser,
    oidcClient,
    oidcLogin,
    oidcSignal,
    redirectPath,
    isCallbackRoute,
  ]);

  const login = useCallback(
    (redirectPath: string) => {
      const state = oidcClient.getState();
      if (
        isCallbackRoute ||
        (state !== oidcClientStates.NO_SESSION &&
          state !== oidcClientStates.VALID_SESSION) ||
        oidcClient.isRenewing()
      )
        return;
      skipAutomaticLogin();
      setRedirectUrlToSessionStorage(
        !redirectPath || redirectPath.startsWith("/callback")
          ? getRouteById(Routes.LEASES)
          : redirectPath,
      );
      oidcLogin();
    },
    [oidcClient, isCallbackRoute, oidcLogin],
  );

  const logout = useCallback(() => {
    skipAutomaticLogin();
    oidcLogout();
  }, [oidcLogout]);

  const isOidcLoggingIn =
    isCallbackRoute ||
    oidcClient.getState() === oidcClientStates.LOGGING_IN ||
    oidcClient.getState() === oidcClientStates.HANDLING_LOGIN_CALLBACK;

  return {
    canRenderProtectedApp,
    apiTokenFailed,
    authenticatedUser,
    login,
    logout,
    isOidcLoggingIn,
  };
};

const tryAutomaticLogin = (
  login: OidcClient["login"],
  redirectPath: string,
) => {
  try {
    if (sessionStorage.getItem(automaticLoginStorageKey)) return;
    sessionStorage.setItem(
      automaticLoginStorageKey,
      automaticLoginState.PENDING,
    );
  } catch {
    return;
  }

  setRedirectUrlToSessionStorage(redirectPath);
  // Attempt to login that doesn't require user action
  login({ prompt: "none" });
};

const skipAutomaticLogin = () => {
  try {
    sessionStorage.setItem(automaticLoginStorageKey, automaticLoginState.DONE);
  } catch {
    return;
  }
};

export default useAuth;

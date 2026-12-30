import React from "react";
import { useNavigate } from "react-router";
import { LoginCallbackHandler, isHandlingLoginCallbackError } from "hds-react";
import type { OidcClientError } from "hds-react";
import { getRedirectUrlFromSessionStorage } from "@/util/storage";
import { getRouteById, Routes } from "@/root/routes";
import { automaticLoginStorageKey } from "@/auth/constants";

const completeAutomaticLogin = () => {
  try {
    if (sessionStorage.getItem(automaticLoginStorageKey) !== "pending") {
      return false;
    }
    sessionStorage.setItem(automaticLoginStorageKey, "done");
    return true;
  } catch {
    return false;
  }
};

const interactionRequiredErrors = [
  "login_required",
  "interaction_required",
  "consent_required",
  "account_selection_required",
];

const CallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const returnToRequestedPage = () => {
    navigate(
      getRedirectUrlFromSessionStorage() || getRouteById(Routes.LEASES),
      {
        replace: true,
      },
    );
  };
  const onSuccess = () => {
    completeAutomaticLogin();
    returnToRequestedPage();
  };
  const onError = (error: OidcClientError) => {
    // "HANDLING_LOGIN_CALLBACK cannot be handled by a callback" is a known error in HDS
    // https://hds.hel.fi/components/login/api/#logincallbackhandler
    if (isHandlingLoginCallbackError(error)) {
      return;
    }
    if (completeAutomaticLogin()) {
      const originalError = error.originalError;
      if (
        !originalError ||
        !("error" in originalError) ||
        typeof originalError.error !== "string" ||
        !interactionRequiredErrors.includes(originalError.error)
      ) {
        console.error("Login Callback Error:", error);
      }
      returnToRequestedPage();
      return;
    }
    console.error("Login Callback Error:", error);
    returnToRequestedPage();
  };

  return (
    <LoginCallbackHandler onError={onError} onSuccess={onSuccess}>
      <div></div>
    </LoginCallbackHandler>
  );
};

export default CallbackPage;

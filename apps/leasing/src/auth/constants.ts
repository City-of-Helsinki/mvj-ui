import { createTokenizedFetchModule, type LoginProviderProps } from "hds-react";
import { MissingApiTokenError } from "@/api/errors";

export const automaticLoginStorageKey = "leasing.automaticLogin";

export const automaticLoginState = {
  PENDING: "pending",
  DONE: "done",
} as const;

export const apiTokenKeyName: string =
  import.meta.env.VITE_TUNNISTUS_OIDC_API_AUDIENCE || "mvj-api";

export const leasingTokenizedFetchModule = createTokenizedFetchModule({
  keepTokensWhileRenewing: false,
  tokenSetter: (headers, apiTokens) => {
    const apiToken = apiTokens[apiTokenKeyName];
    if (!apiToken) throw new MissingApiTokenError();

    if (headers instanceof Headers) headers.delete("Authorization");
    return { Authorization: `Bearer ${apiToken}` };
  },
});

// Tunnistus SSO
const loginProviderTunnistusProperties: LoginProviderProps = {
  userManagerSettings: {
    authority:
      import.meta.env.VITE_TUNNISTUS_OIDC_AUTHORITY_URL ||
      "https://tunnistus.hel.fi/auth/realms/helsinki-tunnistus",
    client_id: import.meta.env.VITE_TUNNISTUS_OIDC_CLIENT_ID || "",
    scope: import.meta.env.VITE_TUNNISTUS_OIDC_SCOPE || "openid profile",
    redirect_uri: `${location.origin}/callback`,
  },
  apiTokensClientSettings: {
    url:
      import.meta.env.VITE_TUNNISTUS_OIDC_API_TOKEN_URL ||
      "https://tunnistus.hel.fi/auth/realms/helsinki-tunnistus/protocol/openid-connect/token",
    queryProps: {
      grantType: "urn:ietf:params:oauth:grant-type:uma-ticket",
      permission: "#access",
    },
    audiences: [apiTokenKeyName],
  },
  sessionPollerSettings: { pollIntervalInMs: 300000 }, // 300000ms = 5min
  modules: [leasingTokenizedFetchModule],
};

export const loginProviderProperties = loginProviderTunnistusProperties;

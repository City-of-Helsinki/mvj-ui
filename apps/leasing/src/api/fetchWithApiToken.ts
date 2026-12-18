import { leasingTokenizedFetchModule } from "@/auth/constants";
import { UntrustedApiOriginError } from "@/api/errors";

const getApiOrigin = (): string =>
  new URL(import.meta.env.VITE_API_URL || "/", location.origin).origin;

export const fetchWithApiToken = async (
  request: Request,
): Promise<Response> => {
  // The bearer token must never reach a host other than the API.
  const { origin } = new URL(request.url);
  if (origin !== getApiOrigin()) throw new UntrustedApiOriginError(origin);

  return leasingTokenizedFetchModule.tokenizedFetch(request, {
    headers: new Headers(request.headers),
  });
};

import { fetchWithApiToken } from "@/api/fetchWithApiToken";
import { UI_ACCEPT_LANGUAGE_VALUE } from "@/api/constants";
import type { ApiSyncResponse } from "./types";
import type { ApiResponse } from "types";

const callApiAsync = async <T = ApiResponse>(
  request: Request,
): Promise<ApiSyncResponse<T>> => {
  request.headers.set("Accept-Language", UI_ACCEPT_LANGUAGE_VALUE);

  if (
    request.method === "PATCH" ||
    request.method === "POST" ||
    request.method === "PUT"
  ) {
    request.headers.set("Content-Type", "application/json");
  }

  const response = await fetchWithApiToken(request);
  const bodyAsJson = await response.json();
  return {
    response,
    bodyAsJson,
  };
};

export default callApiAsync;

import { call } from "redux-saga/effects";
import { fetchWithApiToken } from "@/api/fetchWithApiToken";
import { UI_ACCEPT_LANGUAGE_VALUE } from "@/api/constants";

function* callApi(request: Request): Generator<any, any, any> {
  request.headers.set("Accept-Language", UI_ACCEPT_LANGUAGE_VALUE);

  if (
    request.method === "PATCH" ||
    request.method === "POST" ||
    request.method === "PUT"
  ) {
    request.headers.set("Content-Type", "application/json");
  }

  const response = yield call(fetchWithApiToken, request);
  const status = response.status;

  switch (status) {
    case 204:
      return {
        response,
      };

    case 500:
      return {
        response,
        bodyAsJson: {
          exception: response.status,
          message: response.statusText,
        },
      };
  }

  const bodyAsJson = yield call([response, response.json]);
  return {
    response,
    bodyAsJson,
  };
}

export default callApi;

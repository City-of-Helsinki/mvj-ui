import { call, put } from "redux-saga/effects";
import { receiveError } from "@/api/slice";
import { fetchWithApiToken } from "@/api/fetchWithApiToken";
import { UI_ACCEPT_LANGUAGE_VALUE } from "@/api/constants";

function* callUploadRequest(request: Request): Generator<any, any, any> {
  request.headers.set("Accept-Language", UI_ACCEPT_LANGUAGE_VALUE);
  const response = yield call(fetchWithApiToken, request);
  const status = response.status;
  const bodyAsJson = yield call([response, response.json]);

  if (status === 500) {
    yield put(receiveError(bodyAsJson));
  }

  return {
    response,
    bodyAsJson,
  };
}

export default callUploadRequest;

import { all, call, fork, put, takeLatest } from "redux-saga/effects";
import { SubmissionError } from "redux-form";
import { receiveError } from "@/api/slice";
import { fetchSingleLeaseAfterEdit } from "@/leases/slice";
import { createRelatedLease, deleteReleatedLease } from "./requests";
import type {
  CreateRelatedLeasePayload,
  DeleteRelatedLeasePayload,
} from "./types";

function* createReleatedLeaseSaga({
  payload,
}: {
  payload: CreateRelatedLeasePayload;
}): Generator<any, any, any> {
  try {
    const {
      response: { status: statusCode },
      bodyAsJson: bodyDelete,
    } = yield call(createRelatedLease, payload);

    switch (statusCode) {
      case 201:
        yield put(
          fetchSingleLeaseAfterEdit({
            leaseId: payload.from_lease,
            successMessage: "Vuokraustunnusten välinen liitos luotu",
          }),
        );
        break;

      default:
        yield put(receiveError(new SubmissionError({ ...bodyDelete })));
        break;
    }
  } catch (error) {
    console.error('Failed to create related lease with error "%s"', error);
    yield put(receiveError(error));
  }
}

function* deleteReleatedLeaseSaga({
  payload,
}: {
  payload: DeleteRelatedLeasePayload;
}): Generator<any, any, any> {
  try {
    const {
      response: { status: statusCode },
      bodyAsJson: bodyDelete,
    } = yield call(deleteReleatedLease, payload.id);

    switch (statusCode) {
      case 204:
        yield put(
          fetchSingleLeaseAfterEdit({
            leaseId: payload.leaseId,
            successMessage: "Vuokraustunnusten välinen liitos poistettu",
          }),
        );
        break;

      default:
        yield put(receiveError(new SubmissionError({ ...bodyDelete })));
        break;
    }
  } catch (error) {
    console.error('Failed to delete related lease with error "%s"', error);
    yield put(receiveError(error));
  }
}

export default function* (): Generator<any, any, any> {
  yield all([
    fork(function* (): Generator<any, any, any> {
      yield takeLatest("mvj/relatedLease/CREATE", createReleatedLeaseSaga);
      yield takeLatest("mvj/relatedLease/DELETE", deleteReleatedLeaseSaga);
    }),
  ]);
}

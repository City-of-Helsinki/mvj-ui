import { all, call, fork, put, select, takeLatest } from "redux-saga/effects";
import { SubmissionError } from "redux-form";
import {
  createContact as createContactAction,
  createContactOnModal as createContactOnModalAction,
  editContact as editContactAction,
  editContactOnModal as editContactOnModalAction,
  fetchAttributes as fetchAttributesAction,
  fetchContacts as fetchContactsAction,
  fetchSingleContact as fetchSingleContactAction,
  hideContactModal,
  hideEditMode,
  receiveAttributes,
  receiveMethods,
  attributesNotFound,
  receiveContacts,
  receiveContactModalSettings,
  receiveSingleContact,
  singleContactNotFound,
  notFound,
} from "@/contacts/slice";
import { navigateTo } from "@/root/navigationService";
import { receiveError } from "@/api/slice";
import { displayUIMessage } from "@/util/helpers";
import {
  createContact,
  editContact,
  fetchAttributes,
  fetchContacts,
  fetchSingleContact,
} from "./requests";
import { getRouteById, Routes } from "@/root/routes";
import { getContactModalSettings } from "./selectors";

function* fetchAttributesSaga(): Generator<any, any, any> {
  try {
    const {
      response: { status: statusCode },
      bodyAsJson,
    } = yield call(fetchAttributes);

    switch (statusCode) {
      case 200: {
        const attributes = bodyAsJson.fields;
        const methods = bodyAsJson.methods;
        yield put(receiveAttributes(attributes));
        yield put(receiveMethods(methods));
        break;
      }

      default:
        yield put(attributesNotFound());
        break;
    }
  } catch (error) {
    console.error('Failed to fetch contact attributes with error "%s"', error);
    yield put(attributesNotFound());
    yield put(receiveError(error));
  }
}

function* fetchContactsSaga({
  payload: params,
}: ReturnType<typeof fetchContactsAction>): Generator<any, any, any> {
  try {
    const {
      response: { status: statusCode },
      bodyAsJson,
    } = yield call(fetchContacts, params);

    switch (statusCode) {
      case 200:
        yield put(receiveContacts(bodyAsJson));
        break;

      case 401:
      case 404:
      case 500:
        yield put(notFound());
        break;
    }
  } catch (error) {
    console.error('Failed to fetch contacts with error "%s"', error);
    yield put(notFound());
    yield put(receiveError(error));
  }
}

function* fetchSingleContactSaga({
  payload: id,
}: ReturnType<typeof fetchSingleContactAction>): Generator<any, any, any> {
  try {
    const {
      response: { status: statusCode },
      bodyAsJson,
    } = yield call(fetchSingleContact, id);

    switch (statusCode) {
      case 200:
        yield put(receiveSingleContact(bodyAsJson));
        break;

      case 404:
        yield put(singleContactNotFound());
        break;

      default:
        yield put(notFound());
        yield put(receiveError(new SubmissionError({ ...bodyAsJson })));
        break;
    }
  } catch (error) {
    console.error('Failed to fetch contact with error "%s"', error);
    yield put(notFound());
    yield put(receiveError(error));
  }
}

function* createContactSaga({
  payload: contact,
}: ReturnType<typeof createContactAction>): Generator<any, any, any> {
  try {
    const {
      response: { status: statusCode },
      bodyAsJson,
    } = yield call(createContact, contact);

    switch (statusCode) {
      case 201:
        yield call(
          navigateTo,
          `${getRouteById(Routes.CONTACTS)}/${bodyAsJson.id}`,
        );
        displayUIMessage({
          title: "",
          body: "Asiakas luotu",
        });
        break;

      case 400:
        yield put(notFound());
        yield put(receiveError(new SubmissionError({ ...bodyAsJson })));
        break;

      case 500:
        yield put(notFound());
        yield put(receiveError(new Error(bodyAsJson)));
        break;
    }
  } catch (error) {
    console.error('Failed to create contact with error "%s"', error);
    yield put(notFound());
    yield put(receiveError(error));
  }
}

function* editContactSaga({
  payload: contact,
}: ReturnType<typeof editContactAction>): Generator<any, any, any> {
  try {
    const {
      response: { status: statusCode },
      bodyAsJson,
    } = yield call(editContact, contact);

    switch (statusCode) {
      case 200:
        yield put(receiveSingleContact(bodyAsJson));
        yield put(hideEditMode());
        displayUIMessage({
          title: "",
          body: "Asiakas tallennettu",
        });
        break;

      case 400:
        yield put(notFound());
        yield put(receiveError(new SubmissionError({ ...bodyAsJson })));
        break;

      case 500:
        yield put(notFound());
        yield put(receiveError(new Error(bodyAsJson)));
        break;
    }
  } catch (error) {
    console.error('Failed to edit contact with error "%s"', error);
    yield put(notFound());
    yield put(receiveError(error));
  }
}

function* createContactOnModalSaga({
  payload: contact,
}: ReturnType<typeof createContactOnModalAction>): Generator<any, any, any> {
  try {
    const contactModalSettings = yield select(getContactModalSettings);
    const {
      response: { status: statusCode },
      bodyAsJson,
    } = yield call(createContact, contact);

    switch (statusCode) {
      case 201:
        yield put(
          receiveContactModalSettings({
            ...contactModalSettings,
            contact: bodyAsJson,
          }),
        );
        yield put(receiveSingleContact(bodyAsJson));
        yield put(hideContactModal());
        displayUIMessage({
          title: "",
          body: "Asiakas luotu",
        });
        break;

      case 400:
        yield put(notFound());
        yield put(receiveError(new SubmissionError({ ...bodyAsJson })));
        break;

      case 500:
        yield put(notFound());
        yield put(receiveError(new Error(bodyAsJson)));
        break;
    }
  } catch (error) {
    console.error('Failed to create contact with error "%s"', error);
    yield put(notFound());
    yield put(receiveError(error));
  }
}

function* editContactOnModalSaga({
  payload: contact,
}: ReturnType<typeof editContactOnModalAction>): Generator<any, any, any> {
  try {
    const contactModalSettings = yield select(getContactModalSettings);
    const {
      response: { status: statusCode },
      bodyAsJson,
    } = yield call(editContact, contact);

    switch (statusCode) {
      case 200:
        yield put(
          receiveContactModalSettings({
            ...contactModalSettings,
            contact: bodyAsJson,
          }),
        );
        yield put(receiveSingleContact(bodyAsJson));
        yield put(hideContactModal());
        displayUIMessage({
          title: "",
          body: "Asiakas tallennettu",
        });
        break;

      case 400:
        yield put(notFound());
        yield put(receiveError(new SubmissionError({ ...bodyAsJson })));
        break;

      case 500:
        yield put(notFound());
        yield put(receiveError(new Error(bodyAsJson)));
        break;
    }
  } catch (error) {
    console.error('Failed to edit contact with error "%s"', error);
    yield put(notFound());
    yield put(receiveError(error));
  }
}

export default function* (): Generator<any, any, any> {
  yield all([
    fork(function* (): Generator<any, any, any> {
      yield takeLatest(fetchAttributesAction, fetchAttributesSaga);
      yield takeLatest(fetchContactsAction, fetchContactsSaga);
      yield takeLatest(fetchSingleContactAction, fetchSingleContactSaga);
      yield takeLatest(createContactAction, createContactSaga);
      yield takeLatest(editContactAction, editContactSaga);
      yield takeLatest(createContactOnModalAction, createContactOnModalSaga);
      yield takeLatest(editContactOnModalAction, editContactOnModalSaga);
    }),
  ]);
}

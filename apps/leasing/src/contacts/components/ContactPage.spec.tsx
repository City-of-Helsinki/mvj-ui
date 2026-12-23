import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router";
import createSagaMiddleware from "redux-saga";
import rootReducer from "@/root/rootReducer";
import contactsSaga from "@/contacts/saga";
import { fetchSingleContact } from "@/contacts/requests";
import { receiveMethods } from "@/contacts/slice";
import ContactPage from "./ContactPage";

vi.mock("@/contacts/requests", () => ({
  fetchAttributes: vi.fn(),
  fetchContacts: vi.fn(),
  fetchSingleContact: vi.fn(),
  createContact: vi.fn(),
  editContact: vi.fn(),
}));

const Navigation = () => {
  const navigate = useNavigate();
  return (
    <button onClick={() => navigate("/asiakkaat/2")}>Other customer</button>
  );
};

const renderPage = () => {
  const sagaMiddleware = createSagaMiddleware();
  const store = configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        thunk: false,
        serializableCheck: false,
        immutableCheck: false,
      }).concat(sagaMiddleware),
  });
  store.dispatch(receiveMethods({}));
  const task = sagaMiddleware.run(contactsSaga);
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/asiakkaat/1"]}>
        <Navigation />
        <Routes>
          <Route path="/asiakkaat/:contactId" element={<ContactPage />} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  return { store, task };
};

describe("ContactPage", () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("shows a 404 for a missing customer and loads another customer on navigation", async () => {
    let resolveMissing: (value: object) => void;
    const missingResponse = new Promise((resolve) => {
      resolveMissing = resolve;
    });
    vi.mocked(fetchSingleContact).mockImplementation(function* (id) {
      if (id === 1) return yield missingResponse;
      return { response: { status: 200 }, bodyAsJson: { id: 2 } };
    });
    const { store, task } = renderPage();

    expect(store.getState().contact.isFetching).toBe(true);
    await act(async () => {
      resolveMissing({ response: { status: 404 }, bodyAsJson: {} });
    });
    expect(await screen.findByRole("heading", { name: "404" })).toBeTruthy();
    expect(store.getState().contact.isFetching).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Other customer" }));
    await waitFor(() =>
      expect(store.getState().contact.currentContact.id).toBe(2),
    );
    expect(screen.queryByRole("heading", { name: "404" })).toBeNull();
    expect(fetchSingleContact).toHaveBeenCalledWith(2);
    task.cancel();
  });

  it("reports other HTTP failures without showing a 404", async () => {
    vi.mocked(fetchSingleContact).mockImplementation(function* () {
      return yield Promise.resolve({
        response: { status: 401 },
        bodyAsJson: { detail: "Unauthorized" },
      });
    });
    const { store, task } = renderPage();

    await waitFor(() => expect(store.getState().api.error).toBeTruthy());
    expect(store.getState().contact.isFetching).toBe(false);
    expect(screen.queryByRole("heading", { name: "404" })).toBeNull();
    task.cancel();
  });

  it("clears the previous customer when navigating to a missing customer", async () => {
    let resolveMissing: (value: object) => void;
    const missingResponse = new Promise((resolve) => {
      resolveMissing = resolve;
    });
    vi.mocked(fetchSingleContact).mockImplementation(function* (id) {
      if (id === 2) return yield missingResponse;
      return { response: { status: 200 }, bodyAsJson: { id: 1 } };
    });
    const { store, task } = renderPage();

    await waitFor(() =>
      expect(store.getState().contact.currentContact.id).toBe(1),
    );
    fireEvent.click(screen.getByRole("button", { name: "Other customer" }));
    expect(store.getState().contact.isFetching).toBe(true);
    expect(store.getState().contact.currentContact.id).toBeUndefined();
    await act(async () => {
      resolveMissing({ response: { status: 404 }, bodyAsJson: {} });
    });
    expect(await screen.findByRole("heading", { name: "404" })).toBeTruthy();
    task.cancel();
  });
});

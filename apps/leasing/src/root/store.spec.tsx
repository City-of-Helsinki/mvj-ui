import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { connect, Provider } from "react-redux";
import { put, takeEvery } from "redux-saga/effects";
import { afterEach, describe, expect, it, vi } from "vitest";
import { receiveLessors } from "@/lessor/actions";
import { getLessorList } from "@/lessor/selectors";
import { receiveMethods } from "@/contacts/slice";
import { useAppDispatch, useAppSelector } from "./hooks";
import rootReducer from "./rootReducer";
import store from "./store";
import type { RootState } from "./types";

vi.mock("./rootSaga", () => ({
  default: function* () {
    yield takeEvery(
      "test/receiveLessors",
      function* (action: ReturnType<typeof receiveLessors>) {
        yield put(receiveLessors(action.payload));
      },
    );
  },
}));

describe("Redux upgrade compatibility", () => {
  afterEach(() => {
    cleanup();
    store.dispatch(receiveLessors([]));
  });

  it("dispatches legacy actions and updates both hook and connected consumers", () => {
    const HookConsumer = () => {
      const dispatch = useAppDispatch();
      const lessors = useAppSelector(getLessorList);
      return (
        <button onClick={() => dispatch(receiveLessors([{ id: 1 }]))}>
          Hook count: {lessors.length}
        </button>
      );
    };
    const ConnectedConsumer = connect((state: RootState) => ({
      count: getLessorList(state, undefined).length,
    }))(({ count }: { count: number }) => <p>Connected count: {count}</p>);

    render(
      <Provider store={store}>
        <HookConsumer />
        <ConnectedConsumer />
      </Provider>,
    );

    act(() => screen.getByRole("button", { name: "Hook count: 0" }).click());

    expect(screen.getByRole("button", { name: "Hook count: 1" })).toBeTruthy();
    expect(screen.getByText("Connected count: 1")).toBeTruthy();
    expect(store.getState().lessor.list).toEqual([{ id: 1 }]);
  });

  it("passes actions through saga middleware to legacy reducers", () => {
    const action = { type: "test/receiveLessors", payload: [{ id: 2 }] };

    expect(store.dispatch(action)).toBe(action);
    expect(store.getState().lessor.list).toEqual(action.payload);
  });

  it("handles Toolkit actions alongside legacy reducers without mutating state", () => {
    const previousState = store.getState();
    const previousMethods = previousState.contact.methods;
    const action = receiveMethods({});

    expect(typeof action.type).toBe("string");
    expect(store.dispatch(action)).toBe(action);
    expect(store.getState().contact.methods).toEqual({});
    expect(previousState.contact.methods).toBe(previousMethods);
    expect(store.getState().contact).not.toBe(previousState.contact);
  });

  it("initializes omitted state slices from partial preloaded state", () => {
    const preloadedStore = configureStore({
      reducer: rootReducer,
      preloadedState: { lessor: { list: [{ id: 3 }] } },
    });

    expect(preloadedStore.getState().lessor.list).toEqual([{ id: 3 }]);
    expect(preloadedStore.getState().api).toEqual(store.getState().api);
  });

  it("rejects non-string action types at dispatch", () => {
    expect(() => Reflect.apply(store.dispatch, store, [{ type: 123 }])).toThrow(
      /string/,
    );
  });
});

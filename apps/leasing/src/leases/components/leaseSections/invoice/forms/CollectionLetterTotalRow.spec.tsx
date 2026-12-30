import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { Form } from "react-final-form";
import { afterEach, describe, expect, it, vi } from "vitest";
import rootReducer from "@/root/rootReducer";
import { receivePenaltyInterestByInvoice } from "@/penaltyInterest/actions";
import { formatNumber } from "@/util/helpers";
import CollectionLetterTotalRow from "./CollectionLetterTotalRow";

describe("CollectionLetterTotalRow", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("keeps selection stable and updates totals for Redux and form changes", () => {
    const warn = vi.spyOn(console, "warn");
    const store = configureStore({ reducer: rootReducer });
    const renderRow = (invoice: number) => (
      <Provider store={store}>
        <Form initialValues={{ invoices: [{ invoice }] }} onSubmit={() => {}}>
          {() => (
            <CollectionLetterTotalRow
              fields={["invoices[0]"]}
              selectedInvoices={[{ collection_charge: "5" }]}
            />
          )}
        </Form>
      </Provider>
    );
    const { container, rerender } = render(renderRow(1));
    const total = () => container.querySelector("strong")?.textContent;

    expect(total()).toBe(`${formatNumber(5)} €`);

    act(() => {
      store.dispatch(
        receivePenaltyInterestByInvoice({
          invoiceId: 1,
          penaltyInterest: {
            outstanding_amount: 100,
            total_interest_amount: 10,
          },
        }),
      );
    });

    expect(total()).toBe(`${formatNumber(115)} €`);
    expect(screen.getByText(`${formatNumber(100)} €`)).toBeTruthy();

    rerender(renderRow(2));

    expect(total()).toBe(`${formatNumber(5)} €`);
    expect(warn).not.toHaveBeenCalled();
  });
});

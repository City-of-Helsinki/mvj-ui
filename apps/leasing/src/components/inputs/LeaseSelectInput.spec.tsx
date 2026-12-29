import React from "react";
import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import LeaseSelectInput from "./LeaseSelectInput";
import { fetchLeases } from "@/leases/requestsAsync";
import {
  companyIdentifierValidator,
  personalIdentifierValidator,
} from "@/util/identifierValidators";

const { selectProps } = vi.hoisted(() => ({ selectProps: vi.fn() }));

vi.mock("@/components/form/AsyncSelect", () => ({
  default: (props) => {
    selectProps(props);
    return null;
  },
}));
vi.mock("@/leases/requestsAsync", () => ({ fetchLeases: vi.fn() }));
vi.mock("@/root/store", () => ({ default: { getState: () => ({}) } }));
vi.mock("@/leases/selectors", () => ({ getAttributes: () => ({}) }));
vi.mock("@/leases/helpers", () => ({
  getContentLeaseIdentifier: (lease) => lease.identifier.identifier,
}));
vi.mock("@/util/helpers", () => ({
  getFieldOptions: () => [],
  getLabelOfOption: () => "Voimassa",
}));

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

it("searches leases and excludes identifiers already in the history graph", async () => {
  vi.useFakeTimers();
  vi.mocked(fetchLeases).mockResolvedValue([
    { id: 1, identifier: { identifier: "A1100-1" } },
    { id: 2, identifier: { identifier: "A1100-2" } },
  ]);
  render(
    <LeaseSelectInput
      name="related-lease"
      onChange={vi.fn()}
      leaseHistoryItems={[{ lease: { id: 1 } }]}
      serviceUnit={{ id: 1 } as any}
    />,
  );
  const callback = vi.fn();
  await act(async () => {
    selectProps.mock.lastCall[0].getOptions("A1100", callback);
    await vi.advanceTimersByTimeAsync(500);
  });
  expect(fetchLeases).toHaveBeenCalledExactlyOnceWith({
    succinct: true,
    identifier: "A1100",
    limit: 10,
  });
  expect(callback).toHaveBeenCalledWith([
    { value: 2, label: "A1100-2, Voimassa", type: "lease" },
  ]);
});

describe("collateral identifier validation", () => {
  it("preserves business identifier validation", () => {
    expect(companyIdentifierValidator("0112038-9")).toBeUndefined();
    expect(companyIdentifierValidator("0112038-0")).toBeTruthy();
  });

  it("preserves personal identifier validation", () => {
    expect(personalIdentifierValidator("131052-308T")).toBeUndefined();
    expect(personalIdentifierValidator("131052-308A")).toBeTruthy();
  });
});

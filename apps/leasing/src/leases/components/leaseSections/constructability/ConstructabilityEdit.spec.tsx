import React from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { createForm } from "final-form";
import arrayMutators from "final-form-arrays";
import { afterEach, expect, it, vi } from "vitest";
import ConstructabilityEdit from "./ConstructabilityEdit";

const { state } = vi.hoisted(() => ({
  state: {
    lease: {
      attributes: {},
      current: { lease_areas: [{ id: 1 }] },
      isSaveClicked: false,
    },
    usersPermissions: { usersPermissions: [] },
  },
}));

vi.mock("@/root/hooks", () => ({
  useAppSelector: (selector) => selector(state),
}));
vi.mock("@/leases/helpers", () => ({
  getContentConstructabilityAreas: (lease) => lease.lease_areas,
}));
vi.mock("@/util/helpers", () => ({ getFieldOptions: () => [] }));
vi.mock("./SendEmail", () => ({ default: () => null }));
vi.mock("@/components/content/Title", () => ({
  default: ({ children }) => <h1>{children}</h1>,
}));
vi.mock("./ConstructabilityItemEdit", () => ({
  default: ({ errors }) => (
    <div data-testid="area-errors">
      {errors?.lease_areas?.[0]?.identifier || "No errors"}
    </div>
  ),
}));

afterEach(cleanup);

it("provides its own form context and passes reactive validation errors to areas", async () => {
  const form = createForm({
    onSubmit: vi.fn(),
    initialValues: { lease_areas: [{ id: 1, identifier: "" }] },
    mutators: { ...arrayMutators },
    validate: (values) =>
      values.lease_areas[0].identifier
        ? {}
        : { lease_areas: [{ identifier: "Identifier required" }] },
  });

  render(<ConstructabilityEdit formApi={form} />);
  await waitFor(() => {
    expect(screen.getByTestId("area-errors").textContent).toBe(
      "Identifier required",
    );
  });
  act(() => form.change("lease_areas[0].identifier", "Area 1"));
  await waitFor(() => {
    expect(screen.getByTestId("area-errors").textContent).toBe("No errors");
  });
});

import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { createForm } from "final-form";
import arrayMutators from "final-form-arrays";
import { Form } from "react-final-form";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import LeaseAreaEdit from "./LeaseAreaEdit";

const { state } = vi.hoisted(() => ({
  state: {
    lease: { attributes: {}, isSaveClicked: false, collapseStates: {} },
    usersPermissions: { usersPermissions: [] },
  },
}));

vi.mock("@/root/hooks", () => ({
  useAppDispatch: () => vi.fn(),
  useAppSelector: (selector) => selector(state),
}));
vi.mock("@/app/ModalContext", () => ({
  ActionTypes: {},
  ModalConsumer: ({ children }) => children({ modalDispatch: vi.fn() }),
}));
vi.mock("@/components/authorization/Authorization", () => ({
  default: ({ children }) => children,
}));
vi.mock("@/components/collapse/Collapse", () => ({
  default: ({ children, headerTitle, hasErrors }) => (
    <section aria-label={headerTitle} data-has-errors={!!hasErrors}>
      {children}
    </section>
  ),
}));
vi.mock("@/components/form/final-form/FormField", () => ({
  default: () => null,
}));
vi.mock("@/components/form/FormTextTitle", () => ({ default: () => null }));
vi.mock("@/components/content/SubTitle", () => ({
  default: ({ children }) => <h2>{children}</h2>,
}));
vi.mock("./CustomDetailedPlanEdit", () => ({ default: () => null }));
vi.mock("./PlotItemEdit", () => ({
  default: ({ field, plotId, geometry }) => (
    <div
      data-testid="editable-plot"
      data-plot-id={plotId}
      data-geometry={JSON.stringify(geometry)}
    >
      {field}
    </div>
  ),
}));
vi.mock("./PlotItem", () => ({
  default: ({ plot }) => <div>{plot.identifier}</div>,
}));
vi.mock("./PlanUnitItem", () => ({ default: () => null }));
vi.mock("./PlanUnitItemEdit", () => ({ default: () => null }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  state.lease.isSaveClicked = false;
});

it("keys plot rows by field path and passes current plot values after removal", () => {
  const consoleError = vi.spyOn(console, "error");
  const area = {
    id: 1,
    addresses: [],
    plots_current: [
      { id: 10, identifier: "Plot A" },
      { id: 11, identifier: "Plot B" },
    ],
    plots_contract: [
      { id: 12, geometry: { type: "MultiPolygon", coordinates: [] } },
      { id: 13, geometry: null },
    ],
    plan_units_current: [],
    plan_units_contract: [],
    plan_units_pending: [],
  };
  const form = createForm({
    onSubmit: vi.fn(),
    initialValues: { lease_areas: [area] },
    mutators: { ...arrayMutators },
  });
  render(
    <MemoryRouter>
      <Form form={form} onSubmit={form.submit}>
        {() => (
          <LeaseAreaEdit
            formApi={form}
            field="lease_areas[0]"
            savedArea={area}
            areaId={1}
            isActive
          />
        )}
      </Form>
    </MemoryRouter>,
  );
  expect(screen.getByText("Plot A")).toBeTruthy();
  expect(screen.getByText("Plot B")).toBeTruthy();
  expect(screen.getByText("lease_areas[0].plots_contract[0]")).toBeTruthy();
  const editablePlots = screen.getAllByTestId("editable-plot");
  expect(editablePlots[0].getAttribute("data-plot-id")).toBe("12");
  expect(editablePlots[0].getAttribute("data-geometry")).toBe(
    JSON.stringify(area.plots_contract[0].geometry),
  );
  expect(editablePlots[1].getAttribute("data-plot-id")).toBe("13");
  act(() => form.mutators.remove("lease_areas[0].plots_contract", 0));
  const remainingPlots = screen.getAllByTestId("editable-plot");
  expect(remainingPlots).toHaveLength(1);
  expect(remainingPlots[0].textContent).toBe(
    "lease_areas[0].plots_contract[0]",
  );
  expect(remainingPlots[0].getAttribute("data-plot-id")).toBe("13");
  expect(remainingPlots[0].getAttribute("data-geometry")).toBe("null");
  expect(
    consoleError.mock.calls.filter((args) =>
      args.some(
        (argument) =>
          typeof argument === "string" && /unique.*key|same key/.test(argument),
      ),
    ),
  ).toEqual([]);
});

it.each([false, true])(
  "shows nested validation errors only on affected sections when save clicked is %s",
  (isSaveClicked) => {
    state.lease.isSaveClicked = isSaveClicked;
    const area = {
      plots_contract: [{}],
      plan_units_contract: [{}],
      custom_detailed_plan: {},
    };
    const form = createForm({
      onSubmit: vi.fn(),
      initialValues: { lease_areas: [area] },
      mutators: { ...arrayMutators },
      validate: () => ({
        lease_areas: [
          {
            plots_contract: [{ identifier: "Required" }],
            plan_units_contract: [{ identifier: "Required" }],
            custom_detailed_plan: { identifier: "Required" },
          },
        ],
      }),
    });
    const view = (
      <MemoryRouter>
        <Form form={form} onSubmit={form.submit}>
          {() => (
            <LeaseAreaEdit
              formApi={form}
              field="lease_areas[0]"
              savedArea={area}
              areaId={1}
              isActive
            />
          )}
        </Form>
      </MemoryRouter>
    );
    render(view);
    for (const title of [
      "Kiinteistöt / määräalat sopimuksessa",
      "Kaavayksiköt sopimuksessa",
      "Oma muu alue",
    ]) {
      expect(
        screen
          .getByRole("region", { name: title })
          .getAttribute("data-has-errors"),
      ).toBe(String(isSaveClicked));
    }
    for (const title of [
      "Kiinteistöt / määräalat nykyhetkellä",
      "Kaavayksiköt nykyhetkellä",
      "Vireillä olevat kaavayksiköt",
    ]) {
      expect(
        screen
          .getByRole("region", { name: title })
          .getAttribute("data-has-errors"),
      ).toBe("false");
    }
  },
);

it.each([undefined, null, {}, { type: "MultiPolygon", coordinates: [] }])(
  "matches area and plot map-link visibility to available geometry: %j",
  async (geometry) => {
    const { default: ActualPlotItemEdit } =
      await vi.importActual<typeof import("./PlotItemEdit")>("./PlotItemEdit");
    const area = { geometry };
    const form = createForm({
      onSubmit: vi.fn(),
      initialValues: { lease_areas: [area] },
      mutators: { ...arrayMutators },
    });
    render(
      <MemoryRouter
        initialEntries={["/vuokraus/example?lease_area=1&plan_unit=2&tab=0"]}
      >
        <Form form={form} onSubmit={form.submit}>
          {() => (
            <>
              <LeaseAreaEdit
                formApi={form}
                field="lease_areas[0]"
                savedArea={area}
                areaId={1}
                isActive
              />
              <ActualPlotItemEdit
                field="lease_areas[0].plots_contract[0]"
                plotId={12}
                geometry={geometry}
                onRemove={vi.fn()}
                plotsData={[]}
              />
            </>
          )}
        </Form>
      </MemoryRouter>,
    );
    const links = screen.queryAllByRole("link", { name: "Karttalinkki" });
    if (geometry && Object.keys(geometry).length) {
      expect(links).toHaveLength(2);
      const plotUrl = new URL(
        links[1].getAttribute("href"),
        "http://localhost",
      );
      expect(plotUrl.searchParams.get("plot")).toBe("12");
      expect(plotUrl.searchParams.get("tab")).toBe("7");
      expect(plotUrl.searchParams.has("lease_area")).toBe(false);
      expect(plotUrl.searchParams.has("plan_unit")).toBe(false);
    } else {
      expect(links).toHaveLength(0);
    }
  },
);

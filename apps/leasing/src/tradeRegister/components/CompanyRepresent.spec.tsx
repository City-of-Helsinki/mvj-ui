import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  ryyti: false,
  companyRepresent: {} as Record<string, unknown>,
}));

vi.mock("@/featureFlags", () => ({
  get FLAG_TRADE_REGISTER_RYYTI() {
    return state.ryyti;
  },
}));
vi.mock("@/root/hooks", () => ({
  useAppDispatch: () => vi.fn(),
  useAppSelector: (selector: (value: object) => unknown) => selector({}),
}));
vi.mock("@/tradeRegister/selectors", () => ({
  getCollapseStateByKey: () => undefined,
  getCompanyRepresentById: () => state.companyRepresent,
  getIsFetchingCompanyRepresentById: () => false,
}));
vi.mock("@/components/collapse/Collapse", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));
vi.mock("@/components/tooltip/UIDataTooltip", () => ({ default: () => null }));

import CompanyRepresent from "./CompanyRepresent";

afterEach(cleanup);

describe("CompanyRepresent natural person names", () => {
  it("displays Ryyti full names in both representative sections", () => {
    state.ryyti = true;
    state.companyRepresent = {
      body: [
        {
          type: "HAL",
          _value_1: [{ naturalPerson: { name: "von Kugelgentes Kaisa" } }],
        },
      ],
      representation: [
        {
          rule: "NIMO",
          group: { naturalPerson: [{ name: "De la Cruz Maria" }] },
        },
      ],
    };

    render(<CompanyRepresent businessId="1234567-8" />);

    expect(screen.getByText("von Kugelgentes Kaisa")).toBeTruthy();
    expect(screen.getByText("De la Cruz Maria")).toBeTruthy();
    expect(screen.getAllByText("Nimi")).toHaveLength(2);
    expect(screen.queryByText("Etunimi")).toBeNull();
    expect(screen.queryByText("Sukunimi")).toBeNull();
  });

  it("keeps separate names for legacy data", () => {
    state.ryyti = false;
    state.companyRepresent = {
      body: [
        {
          type: "HAL",
          _value_1: [
            {
              naturalPerson: { firstname: "Kaisa", surname: "von Kugelgentes" },
            },
          ],
        },
      ],
    };

    render(<CompanyRepresent businessId="1234567-8" />);

    expect(screen.getByText("Etunimi")).toBeTruthy();
    expect(screen.getByText("Kaisa")).toBeTruthy();
    expect(screen.getByText("Sukunimi")).toBeTruthy();
    expect(screen.getByText("von Kugelgentes")).toBeTruthy();
    expect(screen.queryByText("Nimi")).toBeNull();
  });
});

import React from "react";
import { createForm } from "final-form";
import arrayMutators from "final-form-arrays";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createEmptyPartiesFormValues } from "@/landUse/api/landUseFormValues";
import { updateParties } from "@/landUse/api/landUseApi";
import { landUseTokenizedFetchModule } from "@/landUse/auth/constants";
import {
  LandUseParties,
  type LandUsePartiesFormValues,
} from "@/landUse/components/tabs/LandUseParties";

vi.mock("@/landUse/api/useLandUseMetadata", () => ({
  useLandUseMetadata: () => ({
    data: {
      party_types: [
        { value: "company", label: "Yritys" },
        { value: "person", label: "Yksityishenkilö" },
      ],
      countries: [{ value: "DE", label: "Saksa" }],
      languages: [
        { value: "fi", label: "suomi" },
        { value: "sv", label: "ruotsi" },
        { value: "en", label: "englanti" },
      ],
    },
  }),
}));

vi.mock("@/landUse/hooks/useTableOfContents", () => ({
  useTocEntries: vi.fn(),
}));

vi.mock("@/landUse/auth/constants", () => ({
  landUseTokenizedFetchModule: { tokenizedFetch: vi.fn() },
}));

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("LandUseParties", () => {
  it.each([
    ["company", "Y-tunnus", "business_id"],
    ["person", "Henkilötunnus", "national_identification_number"],
  ])(
    "sends cleared %s party, contact, billing and recipient fields",
    async (partyType, idLabel, idField) => {
      const initialValues = createEmptyPartiesFormValues();
      const entry = initialValues.parties[0];
      entry.party.details = {
        ...entry.party.details,
        partyType,
        name: "Party",
        ...(partyType === "person"
          ? { nationalIdentificationNumber: "123" }
          : { businessId: "123" }),
        phone: "123",
      };
      entry.contactPersons = [
        { name: "Contact", phone: "123", email: "a@b.fi" },
      ];
      entry.billingDetails = {
        ovtCode: "ovt",
        sapCustomerNumber: "sap",
        reference: "ref",
      };
      entry.invoiceRecipient = { details: { ...entry.party.details } };
      const form = createForm<LandUsePartiesFormValues>({
        onSubmit: () => {},
        initialValues,
        mutators: { ...arrayMutators },
      });
      const fetch = vi.mocked(landUseTokenizedFetchModule.tokenizedFetch);
      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [],
      } as Response);

      render(<LandUseParties form={form} isEditMode />);
      for (const label of ["Nimi", "Puhelinnumero", idLabel]) {
        for (const input of screen.getAllByLabelText(label)) {
          fireEvent.change(input, { target: { value: "" } });
        }
      }
      for (const label of [
        "Sähköposti",
        "Ovt-tunnus",
        "SAP-asiakasnumero",
        "Asiakkaan viite",
      ]) {
        for (const input of screen.getAllByLabelText(label)) {
          fireEvent.change(input, { target: { value: "" } });
        }
      }

      await updateParties("1", form.getState().values);
      const body = fetch.mock.lastCall?.[1]?.body;
      expect(typeof body).toBe("string");
      const [payload] = JSON.parse(body as string);
      expect(payload).toMatchObject({
        name: "",
        [idField]: "",
        phone: "",
        contact_persons: [{ name: "", phone: "", email: "" }],
        billing_details: {
          ovt_code: "",
          sap_customer_number: "",
          customer_reference: "",
        },
        invoice_recipient: { name: "", [idField]: "", phone: "" },
      });
    },
  );

  it("sends a cleared billing field without changing the others", async () => {
    const initialValues = createEmptyPartiesFormValues();
    initialValues.parties[0].billingDetails = {
      ovtCode: "ovt",
      sapCustomerNumber: "sap",
      reference: "ref",
    };
    const form = createForm<LandUsePartiesFormValues>({
      onSubmit: () => {},
      initialValues,
      mutators: { ...arrayMutators },
    });
    const fetch = vi.mocked(landUseTokenizedFetchModule.tokenizedFetch);
    fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [],
    } as Response);
    render(<LandUseParties form={form} isEditMode />);

    fireEvent.change(screen.getByLabelText("SAP-asiakasnumero"), {
      target: { value: "" },
    });
    await updateParties("1", form.getState().values);
    const body = fetch.mock.lastCall?.[1]?.body;
    expect(typeof body).toBe("string");
    const [payload] = JSON.parse(body as string);
    expect(payload.billing_details).toEqual({
      ovt_code: "ovt",
      sap_customer_number: "",
      customer_reference: "ref",
    });
  });

  it.each(["company", "person"])(
    "selects and clears code-valued language/country for both %s recipients",
    async (partyType) => {
      const initialValues = createEmptyPartiesFormValues();
      const details = { ...initialValues.parties[0].party.details, partyType };
      initialValues.parties[0].party.details = details;
      initialValues.parties[0].invoiceRecipient = { details: { ...details } };
      const form = createForm<LandUsePartiesFormValues>({
        onSubmit: () => {},
        initialValues,
        mutators: { ...arrayMutators },
      });
      render(<LandUseParties form={form} isEditMode />);
      for (const language of ["suomi", "ruotsi", "englanti"]) {
        for (const control of screen.getAllByRole("combobox", {
          name: /Kieli/,
        })) {
          fireEvent.click(control);
          fireEvent.click(
            await screen.findByRole("option", { name: language }),
          );
        }
      }
      for (const control of screen.getAllByRole("combobox", { name: /Maa/ })) {
        fireEvent.click(control);
        fireEvent.click(await screen.findByRole("option", { name: "Saksa" }));
      }
      expect(form.getState().values.parties[0]).toMatchObject({
        party: { details: { language: "en", country: "DE" } },
        invoiceRecipient: { details: { language: "en", country: "DE" } },
      });
      for (const control of screen.getAllByRole("button", {
        name: /Poista nykyinen valinta/,
      })) {
        fireEvent.click(control);
      }
      const cleared = form.getState().values.parties[0];
      expect(cleared.party.details.language).toBeUndefined();
      expect(cleared.party.details.country).toBeUndefined();
      expect(cleared.invoiceRecipient?.details.language).toBeUndefined();
      expect(cleared.invoiceRecipient?.details.country).toBeUndefined();
    },
  );

  it.each([
    ["company", "Y-tunnus", "Henkilötunnus"],
    ["person", "Henkilötunnus", "Y-tunnus"],
  ])(
    "shows contact details when selecting %s",
    (partyType, label, otherLabel) => {
      const form = createForm<LandUsePartiesFormValues>({
        onSubmit: () => {},
        initialValues: createEmptyPartiesFormValues(),
        mutators: { ...arrayMutators },
      });

      render(<LandUseParties form={form} isEditMode />);

      expect(screen.queryByLabelText(label)).toBeNull();

      act(() => {
        form.change(
          "parties",
          form.getState().values.parties.map((partyEntry) => ({
            ...partyEntry,
            party: {
              details: { ...partyEntry.party.details, partyType },
            },
          })),
        );
      });

      expect(screen.getByLabelText(label)).toBeTruthy();
      expect(screen.queryByLabelText(otherLabel)).toBeNull();
      expect(screen.getAllByLabelText("Puhelinnumero")).toHaveLength(2);
      expect(screen.getAllByLabelText("Sähköposti")).toHaveLength(2);
    },
  );

  it.each(["company", "person"])(
    "uses metadata country labels for %s parties and invoice recipients",
    (partyType) => {
      const initialValues = createEmptyPartiesFormValues();
      const details = {
        ...initialValues.parties[0].party.details,
        partyType,
        country: "DE",
      };
      initialValues.parties[0].party.details = details;
      initialValues.parties[0].invoiceRecipient = { details: { ...details } };
      const form = createForm<LandUsePartiesFormValues>({
        onSubmit: () => {},
        initialValues,
        mutators: { ...arrayMutators },
      });

      const { rerender } = render(<LandUseParties form={form} isEditMode />);

      expect(screen.getAllByText("Saksa")).toHaveLength(2);

      rerender(<LandUseParties form={form} isEditMode={false} />);

      expect(
        screen
          .getAllByLabelText<HTMLInputElement>("Maa")
          .map((input) => input.value),
      ).toEqual(["Saksa", "Saksa"]);
    },
  );
});

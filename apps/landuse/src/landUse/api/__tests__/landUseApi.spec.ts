import { beforeEach, describe, expect, it, vi } from "vitest";
import { createForm } from "final-form";
import {
  callApiGet,
  callApiGetAllPages,
  callApiPatch,
  callApiPut,
} from "@/landUse/api/fetchClient";
import {
  getCompensations,
  getLandPolicyPrograms,
  getLandUseUiMetadata,
  getSiteIntendedUses,
  getSiteTenureTypes,
  getDecisions,
  getPreparers,
  getAsemakaavat,
  getAuthorizedSignatories,
  getLandUseList,
  getSummary,
  getCollaterals,
  getParties,
  updateParties,
  getContracts,
  getBilling,
  getPaymentSchedule,
  updatePaymentSchedule,
  updateDecisions,
  updateContracts,
  updateSummary,
  updateCollaterals,
  updateCompensations,
} from "@/landUse/api/landUseApi";
import type {
  AgreementStatusCode,
  LandUseUiMetadata,
} from "@/landUse/api/landUseTypes";
import type { LandUseCompensationsFormValues } from "@/landUse/components/tabs/LandUseCompensations";
import {
  createEmptySummaryFormValues,
  createEmptyPartyEntry,
} from "@/landUse/api/landUseFormValues";

vi.mock("@/landUse/api/fetchClient", () => ({
  callApiGet: vi.fn(),
  callApiGetAllPages: vi.fn(),
  callApiPatch: vi.fn(),
  callApiPut: vi.fn(),
}));

const mockGet = vi.mocked(callApiGet);
const mockGetAllPages = vi.mocked(callApiGetAllPages);

describe("land use API contract adapters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const agreement = {
      id: 1,
      identifier: "MA123-1",
      district: null,
      is_promotion_area: false,
      status: "",
      estimated_presentation_year: null,
      estimated_payment_year: null,
      detailed_plan_sites: [],
      includes_housing_obligations: false,
      obligations_deadline: null,
      authorized_signatory: null,
      detailed_plan: null,
      addresses: [],
      preparers: [],
      collateral_multiplier: null,
    };
    mockGet.mockResolvedValue(agreement);
    vi.mocked(callApiPatch).mockResolvedValue(agreement);
    vi.mocked(callApiPut).mockResolvedValue(agreement);
  });

  it("reads summary fields from the agreement resource", async () => {
    mockGet.mockResolvedValueOnce({
      id: 1,
      identifier: "M-1",
      district: null,
      status: "draft",
      detailed_plan_sites: [],
      addresses: [],
      preparers: [],
    });

    const result = await getSummary("1");
    expect(result.identifier).toBe("M-1");
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith("agreements/1/summary/");
  });

  it("fetches collateral data from its dedicated endpoint", async () => {
    mockGet.mockResolvedValueOnce({ collateral_multiplier: "1.25" });
    await expect(getCollaterals("1")).resolves.toEqual({
      korotuskerroin: "1.25",
    });
    expect(mockGet).toHaveBeenCalledWith("agreements/1/collaterals/");
  });

  it("replaces collateral data through its dedicated endpoint", async () => {
    vi.mocked(callApiPut).mockResolvedValueOnce({
      collateral_multiplier: "1.50",
    });
    await expect(
      updateCollaterals("1", { korotuskerroin: "1.50" }),
    ).resolves.toEqual({
      korotuskerroin: "1.50",
    });
    expect(callApiPut).toHaveBeenCalledWith("agreements/1/collaterals/", {
      collateral_multiplier: "1.50",
    });
    expect(callApiPatch).not.toHaveBeenCalled();
    expect(mockGet).not.toHaveBeenCalled();
  });

  it("maps list status codes separately from status labels", async () => {
    mockGetAllPages.mockResolvedValue([
      {
        id: 1,
        identifier: "MA123-1",
        district: null,
        party: "List party",
        zoning_plan_number: "12345",
        site: "List site",
        is_promotion_area: true,
        status: "in_progress",
        status_label: "Vireillä",
        estimated_presentation_year: null,
        estimated_payment_year: null,
      },
    ]);

    await expect(getLandUseList()).resolves.toEqual([
      {
        id: 1,
        identifier: "MA123-1",
        party: "List party",
        zoningPlanNumber: "12345",
        site: "List site",
        projectArea: true,
        negotiationPhase: "in_progress",
        negotiationPhaseLabel: "Vireillä",
      },
    ]);
  });

  it("keeps client row keys out of party and decision write payloads", async () => {
    const party = createEmptyPartyEntry();
    expect(party.id).toBeUndefined();
    expect(party.clientKey).toBeTruthy();
    expect(createEmptyPartyEntry().clientKey).not.toBe(party.clientKey);
    vi.mocked(callApiPut).mockResolvedValue([]);
    await updateParties("1", { parties: [party] });
    const partyPayload = vi.mocked(callApiPut).mock.lastCall?.[1] as object[];
    expect(partyPayload[0]).not.toHaveProperty("id");
    expect(partyPayload[0]).not.toHaveProperty("clientKey");

    mockGetAllPages.mockResolvedValue([]);
    await updateDecisions("1", {
      decisions: [
        {
          clientKey: crypto.randomUUID(),
          title: "New decision",
          paatospvm: "",
          diaarinumero: "",
          huomautus: "",
          ehdot: [],
        },
      ],
    });
    const decisionPayload = vi.mocked(callApiPut).mock
      .lastCall?.[1] as object[];
    expect(decisionPayload[0]).not.toHaveProperty("id");
    expect(decisionPayload[0]).not.toHaveProperty("clientKey");
  });

  it.each(["fi", "sv", "en", ""])(
    "preserves language %j and country codes for both recipients",
    async (language) => {
      const details = {
        id: 73,
        party_type: "company",
        name: "Actual party",
        national_identification_number: "",
        business_id: "1234567-1",
        language,
        country: language ? "DE" : "",
        street_address: "",
        postal_code: "",
        city: "",
        care_of: "",
        phone: "",
        email: "",
        note: "",
      };
      const party = {
        ...details,
        role: "land_owner",
        contact_persons: [],
        billing_details: null,
        invoice_recipient: { ...details, id: 89 },
      };
      mockGetAllPages.mockResolvedValue([party]);
      vi.mocked(callApiPut).mockResolvedValue([party]);
      const values = await getParties("1");
      expect(values.parties[0].party.details.language).toBe(
        language || undefined,
      );
      await expect(updateParties("1", values)).resolves.toMatchObject(values);
      expect(callApiPut).toHaveBeenCalledWith("agreements/1/parties/", [
        expect.objectContaining({
          id: 73,
          language,
          country: language ? "DE" : "",
          invoice_recipient: expect.objectContaining({
            language,
            country: language ? "DE" : "",
          }),
        }),
      ]);
    },
  );

  it("retains all collateral subtype details and contract/change identities", async () => {
    const codes = [
      "mortgage_deed",
      "cash_deposit",
      "personal_guarantee",
      "deposit_pledge",
      "other",
    ];
    const collaterals = codes.map((collateral_type, index) => ({
      id: 80 + index,
      collateral_type,
      parties: [73],
      document_type: "electronic",
      target: "property",
      property_identifiers: ["91-1-1-1"],
      institution_identifier: "FAC-1",
      mortgage_document_number: "DEED-1",
      mortgage_deed_date: "2024-02-29",
      subordinate_pledgee_name: "Pledgee",
      subordinate_pledgee_business_id: "123",
      pledgor_name: "Guarantor",
      pledgor_business_id: "456",
      pledgor_national_identification_number: "ID-1",
      guarantee_number: "G-1",
      account_number: "FI123",
      paid_at_date: "2026-01-01",
      third_party_pledgor_name: "Third party",
      third_party_pledgor_business_id: "789",
      start_date: "2026-01-01",
      end_date: null,
      amount: "123.45",
      returned_date: "2026-02-01",
      marked_returned_by: "Actual officer",
      additional_information: "Details",
    }));
    mockGetAllPages.mockResolvedValue([
      {
        id: 91,
        title: "Contract",
        contract_number: "C-91",
        contract_type: "other",
        signing_date: "2026-01-01",
        signing_deadline: null,
        first_call_sent: null,
        second_call_sent: null,
        third_call_sent: null,
        executor: null,
        decision: 51,
        signing_note: "",
        contract_changes: [
          { id: 92, contract_number: "Change", decision: 52, description: "" },
        ],
        mortgage_document_collaterals: [collaterals[0]],
        financial_guarantee_collaterals: [collaterals[1]],
        self_debtor_guarantee_collaterals: [collaterals[2]],
        pledge_of_funds_collaterals: [collaterals[3]],
        other_collaterals: [collaterals[4]],
      },
    ]);
    const contract = (await getContracts("1")).contracts?.[0];
    expect(contract).toMatchObject({
      id: "91",
      paatos: "51",
      muutokset: [{ id: "92", paatos: "52" }],
    });
    expect(
      contract?.vakuudet.map((collateral) => collateral.collateralType),
    ).toEqual(codes);
    expect(contract?.vakuudet[0]).toMatchObject({
      id: "80",
      osapuolet: ["73"],
      vakuusasiakirjanLaji: "electronic",
      kiinteistoVaiLaitos: "property",
      kiinteistotunnukset: ["91-1-1-1"],
      laitostunnus: "FAC-1",
      panttikirjanNumero: "DEED-1",
      panttikirjanPaivays: "29.02.2024",
      jalkipanttaus: true,
      jalkipantinSaajanNimi: "Pledgee",
      vierasvelkapanttaus: true,
      antajanNimi: "Guarantor",
      takausnumero: "G-1",
      tilinumero: "FI123",
      maara: "123.45",
      palautettuPvm: "01.02.2026",
      merkitsijaPalautus: "Actual officer",
    });
  });

  it.each(["land_use_compensation", "penalty"])(
    "keeps invoice type %s and all item codes",
    async (invoice_type) => {
      const items = [
        "land_use_compensation",
        "increase",
        "interest",
        "penalty",
      ].map((item_type) => ({
        id: 10,
        item_type,
        description: item_type,
        line_text: `Line text ${item_type}`,
        amount: "0.10",
      }));
      mockGetAllPages.mockResolvedValue([
        {
          id: 1,
          recipient_party: 73,
          invoice_type,
          status: "paid",
          due_date: "2024-02-29",
          invoice_identifier: 1_000_000_000,
          bill_text: "Maankäyttösopimus: MA123-1",
          installment_sequence_number: 1,
          installment_count_total: 1,
          total_amount: "0.40",
          remaining_amount: "0.00",
          source_payment_schedule_installment: 42,
          recipient_snapshot: {
            name: "Historical recipient",
            party_type: "company",
            business_id: "1234567-8",
            street_address: "Historic street 1",
            postal_code: "00100",
            city: "Helsinki",
            ovt_code: "OVT-1",
            sap_customer_number: "SAP-1",
            customer_reference: "REF-1",
          },
          items,
          payments: [
            {
              id: 20,
              paid_amount: "0.40",
              paid_date: "2024-03-01",
              filing_code: "LEDGER-1",
            },
          ],
        },
      ]);
      const invoice = (await getBilling("1")).invoices?.[0];
      expect(invoice).toMatchObject({
        id: "1",
        sourceInstallmentId: "42",
        invoiceNumber: 1_000_000_000,
        billText: "Maankäyttösopimus: MA123-1",
        recipientPartyIndex: "73",
        type: invoice_type,
        status: "paid",
        dueDate: "29.02.2024",
        totalAmount: "0.40",
        remainingAmount: "0.00",
        recipientSnapshot: {
          name: "Historical recipient",
          streetAddress: "Historic street 1",
        },
        payments: [{ id: "20", paidAmount: "0.40", paidDate: "01.03.2024" }],
      });
      expect(invoice?.invoiceItems?.map((item) => item.itemType)).toEqual(
        items.map((item) => item.item_type),
      );
      expect(invoice?.invoiceItems?.map((item) => item.lineText)).toEqual(
        items.map((item) => item.line_text),
      );
    },
  );

  it("omits locked schedules when saving a new schedule", async () => {
    mockGetAllPages.mockResolvedValue([]);
    const schedule = {
      id: "12",
      recipientPartyIndex: "73",
      contractIndex: "91",
      status: "approved" as const,
      rejectedReason: null,
      signedDate: "",
      korotusProsentti: "",
      korkoPeruskorko: "",
      korkoMarginaali: "",
      daysInYear: "365",
      installments: [],
    };

    await updatePaymentSchedule("1", {
      paymentSchedules: [
        schedule,
        { ...schedule, id: "13", status: "pending_approval" },
        {
          ...schedule,
          id: undefined,
          clientKey: "new-schedule",
          status: "draft",
        },
      ],
    });

    expect(callApiPut).toHaveBeenCalledWith("agreements/1/payment-schedules/", [
      expect.objectContaining({
        recipient_party: 73,
        contract: 91,
        installments: [],
      }),
    ]);
    expect(vi.mocked(callApiPut).mock.calls[0][1][0]).not.toHaveProperty("id");
  });

  it("writes cleared optional payment-schedule dates and amounts as null", async () => {
    mockGetAllPages.mockResolvedValue([
      {
        id: 12,
        created_at: "2026-01-01T00:00:00Z",
        recipient_party: 73,
        contract: 91,
        status: "draft",
        rejected_reason: "",
        signing_date: "2026-01-01",
        increase_percentage: "2.00",
        base_interest_rate: "3.00",
        interest_margin: "1.00",
        installments: [
          {
            id: 42,
            installment_sequence_number: 1,
            installment_count_total: 1,
            due_date: "2026-02-01",
            interest_calculation_period_start_date: "2026-01-01",
            interest_calculation_period_end_date: "2026-02-01",
            items: [],
          },
        ],
      },
    ]);
    const form = createForm({
      onSubmit: () => {},
      initialValues: await getPaymentSchedule("1"),
    });
    for (const name of [
      "paymentSchedules[0].signedDate",
      "paymentSchedules[0].korotusProsentti",
      "paymentSchedules[0].korkoPeruskorko",
      "paymentSchedules[0].korkoMarginaali",
      "paymentSchedules[0].installments[0].dueDate",
      "paymentSchedules[0].installments[0].laskentajaksonAlkupvm",
      "paymentSchedules[0].installments[0].laskentajaksonLoppupvm",
    ])
      form.change(name, undefined);
    await updatePaymentSchedule("1", form.getState().values);
    const payload = JSON.parse(
      JSON.stringify(vi.mocked(callApiPut).mock.lastCall?.[1]),
    );
    expect(payload).toEqual([
      expect.objectContaining({
        id: 12,
        signing_date: null,
        increase_percentage: null,
        base_interest_rate: null,
        interest_margin: null,
        installments: [
          expect.objectContaining({
            id: 42,
            due_date: null,
            interest_calculation_period_start_date: null,
            interest_calculation_period_end_date: null,
          }),
        ],
      }),
    ]);
  });

  it("keeps schedule relationship IDs and normalizes installment API dates", async () => {
    const items = ["land_use_compensation", "increase", "interest"].map(
      (item_type) => ({
        item_type,
        description: "",
        line_text: item_type === "land_use_compensation" ? "Preview text" : "",
        amount: "100.00",
      }),
    );
    mockGetAllPages.mockResolvedValue([
      {
        id: 1,
        created_at: "2024-02-28T12:34:56Z",
        recipient_party: 73,
        contract: 91,
        status: "draft",
        rejected_reason: "",
        signing_date: "2024-02-28",
        increase_percentage: null,
        base_interest_rate: null,
        interest_margin: null,
        bill_text_preview: "Maankäyttösopimus: MA123-1",
        installments: [
          {
            installment_sequence_number: 1,
            installment_count_total: 1,
            due_date: "2024-03-01",
            interest_calculation_period_start_date: "2024-02-28",
            interest_calculation_period_end_date: "2024-03-01",
            items,
          },
        ],
      },
    ]);
    const schedule = (await getPaymentSchedule("1")).paymentSchedules?.[0];
    expect(schedule).toMatchObject({
      createdAt: "28.02.2024",
      recipientPartyIndex: "73",
      contractIndex: "91",
      billTextPreview: "Maankäyttösopimus: MA123-1",
      installments: [
        {
          recipientPartyIndex: "73",
          contractIndex: "91",
          dueDate: "01.03.2024",
          laskentajaksonAlkupvm: "28.02.2024",
          laskentajaksonLoppupvm: "01.03.2024",
          type: "land_use_compensation",
        },
      ],
    });
    expect(mockGetAllPages).toHaveBeenCalledTimes(1);
    expect(
      schedule?.installments[0].items?.map((item) => item.itemType),
    ).toEqual(items.map((item) => item.item_type));
    expect(
      schedule?.installments[0].items?.map((item) => item.lineText),
    ).toEqual(items.map((item) => item.line_text));
  });

  it("uses linked invoice data instead of changed schedule installment data", async () => {
    mockGetAllPages.mockResolvedValue([
      {
        id: 1,
        created_at: "2024-02-28T12:34:56Z",
        recipient_party: 73,
        contract: 91,
        status: "approved",
        signing_date: null,
        installments: [
          {
            id: 42,
            installment_sequence_number: 1,
            installment_count_total: 1,
            due_date: "2026-12-31",
            items: [
              {
                item_type: "interest",
                description: "Changed",
                amount: "999.00",
              },
            ],
            invoice: {
              id: 5,
              invoice_identifier: 1000000000,
              payments: [],
              installment_sequence_number: 1,
              installment_count_total: 1,
              due_date: null,
              invoice_type: "land_use_compensation",
              status: "waiting_to_be_sent",
              recipient_snapshot: {
                name: "Original recipient",
                party_type: "company",
                business_id: "1234567-8",
                street_address: "Original street 1",
                postal_code: "00100",
                city: "Helsinki",
                sap_customer_number: "SAP-OLD",
                ovt_code: "OVT-OLD",
                customer_reference: "REF-OLD",
              },
              items: [
                {
                  id: 10,
                  item_type: "land_use_compensation",
                  description: "Original",
                  amount: "100.00",
                },
              ],
            },
          },
        ],
      },
    ]);

    const installment = (await getPaymentSchedule("1")).paymentSchedules?.[0]
      .installments[0];

    expect(installment).toMatchObject({
      id: "42",
      dueDate: "31.12.2026",
      items: [{ description: "Changed", amountExcludingVat: "999.00" }],
      invoice: {
        id: "5",
        invoiceNumber: 1000000000,
        dueDate: "",
        status: "waiting_to_be_sent",
        recipientSnapshot: {
          name: "Original recipient",
          streetAddress: "Original street 1",
          isCompany: true,
          sapCustomerNumber: "SAP-OLD",
          ovtCode: "OVT-OLD",
          reference: "REF-OLD",
        },
        invoiceItems: [
          { description: "Original", amountExcludingVat: "100.00" },
        ],
      },
    });
    expect(installment).not.toHaveProperty("invoiceNumber");
    expect(installment).not.toHaveProperty("invoiceItems");
    expect(installment).not.toHaveProperty("recipientSnapshot");
    await updatePaymentSchedule("1", {
      paymentSchedules: [
        {
          id: "1",
          recipientPartyIndex: "73",
          contractIndex: "91",
          status: "draft",
          rejectedReason: null,
          signedDate: "",
          korotusProsentti: "",
          korkoPeruskorko: "",
          korkoMarginaali: "",
          daysInYear: "365",
          installments: [installment!],
        },
      ],
    });
    expect(callApiPut).toHaveBeenLastCalledWith(
      "agreements/1/payment-schedules/",
      [expect.objectContaining({ installments: [] })],
    );
  });

  it("converts edited decision dates and clears them without changing codes", async () => {
    const decision = {
      id: 51,
      title: "Decision",
      decision_maker: "city_board",
      decision_type: "land_use_agreement_approval",
      decision_date: "2024-02-29",
      section: null,
      diary_number: "",
      note: "",
      conditions: [
        {
          id: 1,
          condition_type: "other",
          supervision_date: "2026-01-01",
          supervised_date: null,
          note: "",
        },
      ],
    };
    mockGetAllPages.mockResolvedValue([decision]);
    const values = await getDecisions("1");
    expect(values.decisions?.[0].paatospvm).toBe("29.02.2024");
    await updateDecisions("1", values);
    expect(callApiPut).toHaveBeenLastCalledWith("agreements/1/decisions/", [
      expect.objectContaining({
        decision_date: "2024-02-29",
        decision_maker: "city_board",
        decision_type: "land_use_agreement_approval",
        conditions: [
          expect.objectContaining({
            condition_type: "other",
            supervision_date: "2026-01-01",
            supervised_date: null,
          }),
        ],
      }),
    ]);
    values.decisions![0].paatospvm = "";
    await updateDecisions("1", values);
    expect(callApiPut).toHaveBeenLastCalledWith("agreements/1/decisions/", [
      expect.objectContaining({ decision_date: null }),
    ]);
    values.decisions![0].paatospvm = "31.02.2026";
    vi.mocked(callApiPut).mockClear();
    await updateDecisions("1", values);
    expect(callApiPut).toHaveBeenCalledWith("agreements/1/decisions/", [
      expect.objectContaining({ decision_date: "2026-02-31" }),
    ]);
  });

  it("writes cleared decision and condition text as empty strings", async () => {
    mockGetAllPages.mockResolvedValue([
      {
        id: 51,
        title: "Title",
        decision_maker: "",
        decision_type: "",
        decision_date: null,
        section: null,
        diary_number: "Diary",
        note: "Note",
        conditions: [
          {
            condition_type: "other",
            supervision_date: null,
            supervised_date: null,
            note: "Condition",
          },
        ],
      },
    ]);
    const form = createForm({
      onSubmit: () => {},
      initialValues: await getDecisions("1"),
    });
    for (const name of [
      "decisions[0].title",
      "decisions[0].diaarinumero",
      "decisions[0].huomautus",
      "decisions[0].ehdot[0].note",
    ])
      form.change(name, undefined);
    await updateDecisions("1", form.getState().values);
    const payload = JSON.parse(
      JSON.stringify(vi.mocked(callApiPut).mock.lastCall?.[1]),
    );
    expect(payload).toEqual([
      expect.objectContaining({
        title: "",
        diary_number: "",
        note: "",
        conditions: [
          expect.objectContaining({ condition_type: "other", note: "" }),
        ],
      }),
    ]);
  });

  it("writes cleared contract, change and collateral text with the correct blank values", async () => {
    mockGetAllPages.mockResolvedValue([
      {
        id: 91,
        title: "Title",
        contract_number: "Contract",
        contract_type: "other",
        signing_note: "Note",
        executor: "Executor",
        contract_changes: [
          {
            id: 92,
            contract_number: "Change",
            executor: "Executor",
            description: "Note",
          },
        ],
        mortgage_document_collaterals: [
          {
            id: 81,
            collateral_type: "mortgage_document",
            parties: [],
            mortgage_document_number: "Document",
            institution_identifier: "Institution",
          },
        ],
        financial_guarantee_collaterals: [],
        self_debtor_guarantee_collaterals: [],
        pledge_of_funds_collaterals: [],
        other_collaterals: [
          {
            id: 80,
            collateral_type: "other",
            parties: [],
            additional_information: "Info",
          },
        ],
      },
    ]);
    const form = createForm({
      onSubmit: () => {},
      initialValues: await getContracts("1"),
    });
    for (const name of [
      "contracts[0].title",
      "contracts[0].sopimusnumero",
      "contracts[0].toimeenpanija",
      "contracts[0].huomautus",
      "contracts[0].muutokset[0].sopimusnumero",
      "contracts[0].muutokset[0].toimeenpanija",
      "contracts[0].muutokset[0].huomautus",
      "contracts[0].vakuudet[0].panttikirjanNumero",
      "contracts[0].vakuudet[0].laitostunnus",
      "contracts[0].vakuudet[1].lisatiedot",
    ])
      form.change(name, undefined);
    await updateContracts("1", form.getState().values);
    const payload = JSON.parse(
      JSON.stringify(vi.mocked(callApiPut).mock.lastCall?.[1]),
    );
    expect(payload).toEqual([
      expect.objectContaining({
        id: 91,
        title: "",
        contract_number: "",
        executor: "",
        signing_note: "",
        contract_changes: [
          expect.objectContaining({
            id: 92,
            contract_number: "",
            executor: "",
            description: "",
          }),
        ],
        mortgage_document_collaterals: [
          expect.objectContaining({
            id: 81,
            mortgage_document_number: "",
            institution_identifier: null,
          }),
        ],
        other_collaterals: [
          expect.objectContaining({ id: 80, additional_information: "" }),
        ],
      }),
    ]);
  });

  it("writes cleared compensation descriptions and site identifiers", async () => {
    mockGet.mockImplementation(async (path) =>
      path.endsWith("sites/")
        ? {
            agreement_sites: [
              {
                id: 41,
                identifier: "Site",
                tenure_types: [{ id: 23, name: "Tenure" }],
                has_housing_obligation: false,
              },
            ],
          }
        : {
            land_compensation_description: "Land",
            other_compensation_description: "Other",
          },
    );
    const form = createForm<LandUseCompensationsFormValues>({
      onSubmit: () => {},
      initialValues: await getCompensations("1"),
    });
    form.change("maakorvausSelite", undefined);
    form.change("muuSelite", undefined);
    const siteForm = createForm<
      LandUseCompensationsFormValues["sites"][number]
    >({
      onSubmit: () => {},
      initialValues: form.getState().values.sites[0],
    });
    siteForm.change("kohteenTunnus", undefined);
    form.change("sites", [siteForm.getState().values]);
    await updateCompensations("1", form.getState().values);
    const payload = JSON.parse(
      JSON.stringify(vi.mocked(callApiPut).mock.lastCall?.[1]),
    );
    expect(payload).toEqual(
      expect.objectContaining({
        compensation: expect.objectContaining({
          land_compensation_description: "",
          other_compensation_description: "",
        }),
        sites: [
          expect.objectContaining({
            id: 41,
            identifier: "",
            tenure_types: [23],
          }),
        ],
      }),
    );
  });

  it.each(["sr1", "sr2", "sr3", ""])(
    "round-trips preservation designation %j",
    async (designation) => {
      const site = {
        id: 41,
        identifier: "SITE-41",
        area_m2: null,
        floor_area_kem2: null,
        intended_use: null,
        tenure_types: [],
        preservation_designation: designation || null,
        has_housing_obligation: false,
        unit_price_euro_per_kem2: null,
      };
      mockGet.mockImplementation(async (path) =>
        path.endsWith("sites/") ? { agreement_sites: [site] } : null,
      );
      const values = await getCompensations("1");
      expect(values.sites[0].suojeltu).toBe(designation || undefined);
      await updateCompensations("1", values);
      expect(callApiPut).toHaveBeenCalledWith(
        "agreements/1/compensation-with-sites/",
        expect.objectContaining({
          sites: [
            expect.objectContaining({
              preservation_designation: designation || null,
            }),
          ],
        }),
      );
      expect((await getCompensations("1")).sites[0].suojeltu).toBe(
        designation || undefined,
      );
    },
  );

  it("rejects prototype preservation codes before any write", async () => {
    mockGet
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ agreement_sites: [] });
    const values = await getCompensations("1");
    values.sites = [
      {
        id: "41",
        kohteenTunnus: "",
        pintaAlaM2: "",
        kem2: "",
        kayttotarkoitus: undefined,
        hallintamuoto: [],
        suojeltu: "-",
        amVelvoite: false,
      },
    ];
    await expect(updateCompensations("1", values)).rejects.toThrow(
      "Invalid preservation designation",
    );
    expect(callApiPut).not.toHaveBeenCalled();
  });

  it.each(["", "   ", "\t"])("writes blank years %j as null", async (year) => {
    await updateSummary("1", {
      ...createEmptySummaryFormValues(),
      arvioituEsittelyvuosi: year,
      arvioituMaksuvuosi: year,
    });
    expect(callApiPut).toHaveBeenCalledWith(
      "agreements/1/summary/",
      expect.objectContaining({
        estimated_presentation_year: null,
        estimated_payment_year: null,
      }),
    );
  });

  it.each(["2026x", "2e3", "2026.5", "-2026"])(
    "rejects malformed year %j before writing",
    async (year) => {
      await expect(
        updateSummary("1", {
          ...createEmptySummaryFormValues(),
          arvioituMaksuvuosi: year,
        }),
      ).rejects.toThrow("Invalid year");
      expect(callApiPut).not.toHaveBeenCalled();
    },
  );

  it("retains summary lookup IDs and free-text agreement type through save and reload", async () => {
    const plan = {
      id: 73,
      plan_number: "0012345",
      processing_stage: "effective",
      approval_date: "2026-01-10",
      effective_date: "2026-02-15",
      approver: "Plan approver",
      diary_number: "HEL-73",
    };
    const signatory = { id: 42, name: "Actual signatory" };
    const preparer = {
      preparer: 89,
      preparer_name: "Actual officer",
      preparer_email: "officer@example.com",
    };
    const agreement = {
      id: 1,
      identifier: "091-01-1",
      district: null,
      is_promotion_area: false,
      status: "draft",
      estimated_presentation_year: 2026,
      estimated_payment_year: 2027,
      detailed_plan_sites: [],
      includes_housing_obligations: false,
      obligations_deadline: null,
      authorized_signatory: signatory,
      detailed_plan: plan,
      addresses: [],
      preparers: [preparer],
    };
    mockGetAllPages
      .mockResolvedValueOnce([plan])
      .mockResolvedValueOnce([signatory]);
    await expect(getAsemakaavat()).resolves.toEqual([plan]);
    await expect(getAuthorizedSignatories()).resolves.toEqual([signatory]);
    expect(mockGetAllPages).toHaveBeenNthCalledWith(1, "detailed-plans/");
    expect(mockGetAllPages).toHaveBeenNthCalledWith(
      2,
      "authorized-signatories/",
    );
    mockGet.mockResolvedValueOnce(agreement);
    vi.mocked(callApiPut).mockResolvedValueOnce(agreement);

    const values = await getSummary("1");
    expect(values).toMatchObject({
      detailedPlanId: 73,
      asemakaavanNumero: "0012345",
      asemakaavanKasittelyvaihe: "effective",
      toimivaltainenPaattaja: "42",
      valmistelijat: [
        { value: "89", name: "Actual officer", email: "officer@example.com" },
      ],
    });
    expect(await updateSummary("1", values)).toEqual(values);
    expect(mockGet).toHaveBeenCalledTimes(1);
    const payload = vi.mocked(callApiPut).mock.lastCall?.[1];
    expect(payload).toMatchObject({
      detailed_plan: 73,
      authorized_signatory: 42,
      preparers: [{ preparer: 89 }],
    });
    expect(payload).not.toHaveProperty("processing_stage");
    expect(payload).not.toHaveProperty("approval_date");
    if (typeof payload !== "object" || payload === null) {
      throw new Error("Expected an agreement update payload");
    }
    mockGet.mockResolvedValueOnce({
      ...agreement,
      ...payload,
      detailed_plan: plan,
      authorized_signatory: signatory,
      preparers: [preparer],
    });
    await expect(getSummary("1")).resolves.toEqual(values);

    await updateSummary("1", createEmptySummaryFormValues());
    expect(callApiPut).toHaveBeenLastCalledWith(
      "agreements/1/summary/",
      expect.objectContaining({
        detailed_plan: null,
        authorized_signatory: null,
        preparers: [],
      }),
    );
  });

  it.each<AgreementStatusCode | "">([
    "draft",
    "in_progress",
    "negotiation",
    "decision",
    "signature",
    "no_agreement",
    "",
  ])(
    "preserves summary status '%s' through GET, unchanged save, and GET",
    async (status) => {
      const agreement = {
        id: 1,
        identifier: "091-01-1",
        is_promotion_area: false,
        status,
        estimated_presentation_year: null,
        estimated_payment_year: null,
        detailed_plan_sites: [],
        includes_housing_obligations: false,
        obligations_deadline: null,
        authorized_signatory: null,
        detailed_plan: null,
        addresses: [],
        preparers: [],
      };
      mockGet.mockResolvedValueOnce(agreement);
      vi.mocked(callApiPut).mockResolvedValueOnce(agreement);

      const values = await getSummary("1");
      expect(values.tila).toBe(status || undefined);
      expect(values.arvioituEsittelyvuosi).toBe("");
      expect(values.arvioituMaksuvuosi).toBe("");

      expect((await updateSummary("1", values)).tila).toBe(status || undefined);
      expect(mockGet).toHaveBeenCalledTimes(1);

      expect(callApiPut).toHaveBeenLastCalledWith(
        "agreements/1/summary/",
        expect.objectContaining({
          status,
          estimated_presentation_year: null,
          estimated_payment_year: null,
        }),
      );
      const savedPayload = vi.mocked(callApiPut).mock.lastCall?.[1];
      if (typeof savedPayload !== "object" || savedPayload === null) {
        throw new Error("Expected an agreement update payload");
      }
      mockGet.mockResolvedValueOnce({ ...agreement, ...savedPayload });

      expect((await getSummary("1")).tila).toBe(status || undefined);
      expect(mockGet).toHaveBeenNthCalledWith(1, "agreements/1/summary/");
      expect(mockGet).toHaveBeenNthCalledWith(2, "agreements/1/summary/");
    },
  );

  it("saves signatory, addresses, and preparers using backend field names and IDs", async () => {
    const values = {
      ...createEmptySummaryFormValues(),
      toimivaltainenPaattaja: "17",
      osoitteet: [
        {
          katuosoite: "Testikatu 1",
          postinumero: "00100",
          kaupunki: "Helsinki",
        },
        { katuosoite: "", postinumero: "", kaupunki: "" },
      ],
      valmistelijat: [{ value: "23" }, { value: undefined }],
    };

    await updateSummary("1", values);

    expect(callApiPut).toHaveBeenLastCalledWith(
      "agreements/1/summary/",
      expect.objectContaining({
        authorized_signatory: 17,
        addresses: [
          {
            street_address: "Testikatu 1",
            postal_code: "00100",
            city: "Helsinki",
          },
        ],
        preparers: [{ preparer: 23 }],
      }),
    );

    await updateSummary("1", createEmptySummaryFormValues());

    expect(callApiPut).toHaveBeenLastCalledWith(
      "agreements/1/summary/",
      expect.objectContaining({
        authorized_signatory: null,
        addresses: [],
        preparers: [],
      }),
    );
  });

  it("loads real preparer IDs and names from the shared user API", async () => {
    mockGetAllPages.mockResolvedValue([
      { id: 23, username: "preparer", first_name: "Test", last_name: "User" },
      { id: 24, username: "another", first_name: "", last_name: "" },
    ]);

    await expect(getPreparers()).resolves.toEqual([
      { id: 23, name: "Test User" },
      { id: 24, name: "another" },
    ]);
    expect(mockGetAllPages).toHaveBeenCalledWith("officer/", {
      apiNamespace: "",
    });
  });

  it("loads backend metadata and named lookup DTOs without replacing codes or IDs", async () => {
    const metadata: LandUseUiMetadata = {
      agreement_statuses: [{ value: "draft", label: "Luonnos" }],
      detailed_plan_processing_stages: [
        { value: "effective", label: "Lainvoimainen" },
      ],
      party_types: [{ value: "company", label: "Yritys" }],
      agreement_party_roles: [{ value: "land_owner", label: "Maanomistaja" }],
      contract_types: [
        { value: "land_use_agreement", label: "Maankäyttösopimus" },
      ],
      collateral_types: [{ value: "mortgage_document", label: "Panttirja" }],
      collateral_document_categories: [
        { value: "electronic", label: "Sähköinen" },
      ],
      mortgage_deed_collateral_targets: [
        { value: "property", label: "Kiinteistö" },
      ],
      decision_makers: [{ value: "city_board", label: "Kaupunginhallitus" }],
      decision_types: [
        { value: "land_use_agreement_approval", label: "Hyväksyminen" },
      ],
      decision_condition_types: [{ value: "other", label: "Muu" }],
      invoice_types: [
        { value: "land_use_compensation", label: "Maankäyttökorvaus" },
      ],
      invoice_statuses: [{ value: "open", label: "Avoin" }],
      invoice_item_types: [
        { value: "land_use_compensation", label: "Maankäyttökorvaus" },
      ],
      payment_schedule_statuses: [{ value: "draft", label: "Luonnos" }],
      payment_schedule_item_types: [
        { value: "land_use_compensation", label: "Maankäyttökorvaus" },
      ],
      preservation_designations: [
        { value: "sr1", label: "SR1" },
        { value: "sr2", label: "SR2" },
        { value: "sr3", label: "SR3" },
      ],
      languages: [{ value: "fi", label: "suomi" }],
      countries: [{ value: "DE", label: "Saksa" }],
    };
    mockGet.mockResolvedValue(metadata);
    mockGetAllPages
      .mockResolvedValueOnce([{ id: 17, name: "Asuinkerrostalot" }])
      .mockResolvedValueOnce([{ id: 23, name: "Pitkä korkotuki" }])
      .mockResolvedValueOnce([
        {
          id: 31,
          name: "MAPO 2030",
          default_discount_percentage: "12.50",
        },
      ]);

    await expect(getLandUseUiMetadata()).resolves.toEqual(metadata);
    await expect(getSiteIntendedUses()).resolves.toEqual([
      { id: 17, name: "Asuinkerrostalot" },
    ]);
    await expect(getSiteTenureTypes()).resolves.toEqual([
      { id: 23, name: "Pitkä korkotuki" },
    ]);
    await expect(getLandPolicyPrograms()).resolves.toEqual([
      {
        id: 31,
        name: "MAPO 2030",
        default_discount_percentage: "12.50",
      },
    ]);

    expect(mockGet).toHaveBeenCalledWith("ui-metadata/");
    expect(mockGetAllPages).toHaveBeenNthCalledWith(1, "site-intended-uses/");
    expect(mockGetAllPages).toHaveBeenNthCalledWith(2, "site-tenure-types/");
    expect(mockGetAllPages).toHaveBeenNthCalledWith(3, "land-policy-programs/");
  });

  it("maps serializer-shaped site and decision values without losing IDs, decimals, or nulls", async () => {
    mockGet
      .mockResolvedValueOnce({
        excel_calculation_url: null,
        monetary_compensation: "100.25",
        land_compensation: null,
        other_compensation: "0.00",
        total_compensation: "100.25",
        base_price: "0.10",
        land_compensation_description: "",
        other_compensation_description: "",
        value_before_detailed_plan_proposal: null,
        demolition_or_other_deduction: null,
        land_use_compensation: "100.25",
        land_policy_program: { id: 31, name: "MAPO 2030" },
        land_policy_program_discount_percentage: "12.50",
        public_areas_m2: null,
        public_areas_acquisition_value: null,
      })
      .mockResolvedValueOnce({
        agreement_sites: [
          {
            id: 41,
            identifier: "SITE-41",
            area_m2: "123.45",
            floor_area_kem2: null,
            intended_use: { id: 17, name: "Asuinkerrostalot" },
            tenure_types: [{ id: 23, name: "Pitkä korkotuki" }],
            preservation_designation: "sr3",
            has_housing_obligation: false,
            unit_price_euro_per_kem2: "0.01",
          },
        ],
      });
    mockGetAllPages.mockResolvedValue([
      {
        id: 51,
        title: "Päätös",
        decision_maker: "city_board",
        decision_date: null,
        section: 12,
        decision_type: "land_use_agreement_approval",
        diary_number: "HEL-51",
        note: "",
        conditions: [
          {
            id: 61,
            condition_type: "other",
            supervision_date: null,
            supervised_date: null,
            note: "",
          },
        ],
      },
    ]);

    const compensations = await getCompensations("agreement-1");
    const decisions = await getDecisions("agreement-1");

    expect(compensations.sites[0]).toMatchObject({
      id: "41",
      kayttotarkoitusId: 17,
      hallintamuotoIds: [23],
      suojeltu: "sr3",
      pintaAlaM2: "123.45",
    });
    expect(compensations).toMatchObject({
      rahakorvaus: "100.25",
      maakorvaus: "",
      maankayttokorvaus: "100.25",
      maapoliittinenOhjelmaId: 31,
      huojennusProsentti: "12.50",
    });
    expect(decisions.decisions[0]).toMatchObject({
      id: "51",
      paattaja: "city_board",
      pykala: "12",
      paatoksenTyyppi: "land_use_agreement_approval",
      ehdot: [{ conditionType: "other" }],
    });
    expect(mockGet).toHaveBeenNthCalledWith(
      1,
      "agreements/agreement-1/compensation/",
    );
    expect(mockGet).toHaveBeenNthCalledWith(2, "agreements/agreement-1/sites/");
    expect(mockGetAllPages).toHaveBeenCalledWith(
      "agreements/agreement-1/decisions/",
    );
  });

  it.each([
    { sites: undefined, expectedSites: [] },
    {
      sites: [{ id: "site-1", kohteenTunnus: "New site", amVelvoite: false }],
      expectedSites: [
        expect.objectContaining({
          identifier: "New site",
          tenure_types: [],
          unit_price_euro_per_kem2: null,
        }),
      ],
    },
  ])(
    "saves compensation with missing collection values: $sites",
    async ({ sites, expectedSites }) => {
      mockGet
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ agreement_sites: [] });
      vi.mocked(callApiPut).mockResolvedValue(undefined);

      await updateCompensations("agreement-1", {
        rahakorvaus: "100",
        sites,
      } as LandUseCompensationsFormValues);

      expect(callApiPut).toHaveBeenCalledWith(
        "agreements/agreement-1/compensation-with-sites/",
        expect.objectContaining({
          compensation: expect.objectContaining({
            monetary_compensation: "100",
          }),
          sites: expectedSites,
        }),
      );
    },
  );

  it("writes decimal values as exact strings and preserves blanks as null", async () => {
    mockGet
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ agreement_sites: [] });
    vi.mocked(callApiPut).mockResolvedValue(undefined);
    const values = {
      sites: [],
      rahakorvaus: "999999999999999999.99",
      maakorvaus: "",
      muuKorvaus: "0.10",
      maankayttokorvausYhteensa: "999999999999999999.99",
      perushinta: "12.30",
      maakorvausSelite: "",
      muuSelite: "",
      excelLaskelmaUrl: "",
      kaavaehdotustaEdeltavaArvo: "",
      perustietotaulukkoRowsBySiteId: {},
      purkuTaiMuuVahennys: 0,
      maankayttokorvaus: "999999999999999999.99",
      maapoliittinenOhjelmaId: null,
      maapoliittinenOhjelma: undefined,
      huojennusProsentti: "12.50",
      yleisetAlueetNeliot: "",
      yleisetAlueetHankinnanArvo: "0.01",
    } as LandUseCompensationsFormValues;

    await updateCompensations("agreement-1", values);

    expect(callApiPut).toHaveBeenCalledWith(
      "agreements/agreement-1/compensation-with-sites/",
      expect.objectContaining({
        compensation: expect.objectContaining({
          monetary_compensation: "999999999999999999.99",
          land_compensation: null,
          other_compensation: "0.10",
          total_compensation: "999999999999999999.99",
          base_price: "12.30",
          value_before_detailed_plan_proposal: null,
          land_use_compensation: "999999999999999999.99",
          land_policy_program_discount_percentage: "12.50",
          public_areas_m2: null,
          public_areas_acquisition_value: "0.01",
        }),
        sites: [],
      }),
    );
  });
});

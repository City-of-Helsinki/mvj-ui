import { describe, expect, it } from "vitest";
import {
  areAllInvoicesInScheduleSent,
  getSchedulesPendingInvoiceReview,
} from "@/landUse/utils/invoiceReview";
import {
  INVOICE_STATUSES,
  INVOICE_STATUSES_ALLOWED_BEFORE_SAP_EXPORT,
  PAYMENT_SCHEDULE_STATUSES,
  type Invoice,
  type PaymentScheduleInstallmentInvoice,
} from "@/landUse/options";
import {
  getMissingPaymentScheduleFieldLabels,
  type PaymentScheduleEntry,
  validateRequiredInstallmentField,
} from "@/landUse/components/tabs/LandUsePaymentSchedule";

const createInvoice = (installmentNumber: string, id?: string): Invoice => ({
  id,
  recipientPartyIndex: "0",
  contractIndex: "0",
  installmentNumber,
  installmentTotal: "2",
  signedDate: "2026-01-20",
  asemakaavanLainvoimaisuusPvm: "2026-02-20",
  dueDate: "2026-04-15",
  laskentajaksonAlkupvm: "",
  laskentajaksonLoppupvm: "",
  invoiceNumber: undefined,
  type: "land_use_compensation",
  status: INVOICE_STATUSES.DRAFT,
  billedAmount: "",
  remainingAmount: "",
  invoiceItems: [],
});

const createInstallmentInvoice = (
  overrides: Partial<PaymentScheduleInstallmentInvoice> = {},
): PaymentScheduleInstallmentInvoice => {
  const invoice = createInvoice("1");

  return {
    id: invoice.id,
    recipientSnapshot: invoice.recipientSnapshot,
    recipientPartyIndex: invoice.recipientPartyIndex,
    installmentNumber: invoice.installmentNumber,
    installmentTotal: invoice.installmentTotal,
    dueDate: invoice.dueDate,
    invoiceNumber: invoice.invoiceNumber,
    type: invoice.type,
    status: invoice.status,
    billedAmount: invoice.billedAmount,
    remainingAmount: invoice.remainingAmount,
    invoiceItems: invoice.invoiceItems,
    payments: invoice.payments,
    ...overrides,
  };
};

const createSchedule = (): PaymentScheduleEntry & {
  installments: (NonNullable<PaymentScheduleEntry["installments"]>[number] & {
    id: string;
  })[];
} => ({
  id: "schedule-1",
  recipientPartyIndex: "0",
  contractIndex: "0",
  status: PAYMENT_SCHEDULE_STATUSES.DRAFT,
  rejectedReason: null,
  signedDate: "2026-01-20",
  korotusProsentti: "",
  korkoPeruskorko: "",
  korkoMarginaali: "",
  daysInYear: "365",
  installments: [
    { ...createInvoice("1"), id: "installment-1", items: [] },
    { ...createInvoice("2"), id: "installment-2", items: [] },
  ],
});

describe("invoice review workflow", () => {
  it("requires a non-empty installment field value", () => {
    expect(validateRequiredInstallmentField("")).toBe("Pakollinen tieto");
    expect(validateRequiredInstallmentField("   ")).toBe("Pakollinen tieto");
    expect(validateRequiredInstallmentField("2026-04-15")).toBeUndefined();
    expect(validateRequiredInstallmentField(0)).toBeUndefined();
  });

  it("lists required party and installment fields missing before invoicing", () => {
    const schedule = createSchedule();

    expect(
      getMissingPaymentScheduleFieldLabels(schedule, {
        name: "",
        streetAddress: "",
        city: "Helsinki", // correct
        postalCode: "",
        ovtCode: "", // not required
        reference: "", // not required
        sapCustomerNumber: "",
        businessId: "",
        isCompany: true, // correct
      }),
    ).toEqual([
      "Nimi",
      "Y-tunnus",
      "Katuosoite",
      "Postinumero",
      "Korotusprosentti %",
      "Korko %",
      "Koron marginaali %",
      "Erä 1: Korotuksen alkupäivä",
      "Erä 1: Korotuksen loppupäivä",
      "Erä 1: Maksurivit",
      "Erä 2: Korotuksen alkupäivä",
      "Erä 2: Korotuksen loppupäivä",
      "Erä 2: Maksurivit",
    ]);
  });

  it("derives review rows only from schedules pending approval", () => {
    const pendingSchedule = {
      ...createSchedule(),
      status: PAYMENT_SCHEDULE_STATUSES.PENDING_APPROVAL,
    };
    const draftSchedule = { ...createSchedule(), id: "schedule-2" };

    expect(
      getSchedulesPendingInvoiceReview([pendingSchedule, draftSchedule]),
    ).toEqual([pendingSchedule]);
  });

  it("blocks transitions only when every existing installment invoice was sent", () => {
    const schedule = createSchedule();
    const withInstallments = (installments: typeof schedule.installments) => ({
      ...schedule,
      installments,
    });

    expect(areAllInvoicesInScheduleSent(schedule)).toBe(false);
    expect(
      areAllInvoicesInScheduleSent(
        // Only one installment is sent, another is unsent
        withInstallments([
          {
            ...schedule.installments[0],
            invoice: createInstallmentInvoice({ sentAt: "2026-11-18" }),
          },
          schedule.installments[1],
        ]),
      ),
    ).toBe(false);
    expect(
      areAllInvoicesInScheduleSent(
        // All installments are sent
        withInstallments([
          {
            ...schedule.installments[0],
            invoice: createInstallmentInvoice({ sentAt: "2026-11-18" }),
          },
          {
            ...schedule.installments[1],
            invoice: createInstallmentInvoice({ sentAt: "2026-11-18" }),
          },
        ]),
      ),
    ).toBe(true);
    expect(
      areAllInvoicesInScheduleSent(
        withInstallments([
          {
            ...schedule.installments[0],
            invoice: createInstallmentInvoice({ sentAt: "2026-11-18" }),
          },
          {
            ...schedule.installments[1],
            invoice: createInstallmentInvoice({
              sentAt: undefined,
              status: INVOICE_STATUSES.WAITING_TO_BE_SENT,
            }),
          },
        ]),
      ),
    ).toBe(false);
    for (const invoiceStatus of Object.values(INVOICE_STATUSES)) {
      if (INVOICE_STATUSES_ALLOWED_BEFORE_SAP_EXPORT.has(invoiceStatus))
        continue;
      expect(
        areAllInvoicesInScheduleSent(
          withInstallments([
            {
              ...schedule.installments[0],
              invoice: createInstallmentInvoice({ status: invoiceStatus }),
            },
            {
              ...schedule.installments[1],
              invoice: createInstallmentInvoice({ status: invoiceStatus }),
            },
          ]),
        ),
      ).toBe(true);
    }
    expect(
      areAllInvoicesInScheduleSent(
        withInstallments([
          {
            ...schedule.installments[0],
            invoice: createInstallmentInvoice({
              status: INVOICE_STATUSES.WAITING_TO_BE_SENT,
            }),
          },
          schedule.installments[1],
        ]),
      ),
    ).toBe(false);
  });
}, 10_000);

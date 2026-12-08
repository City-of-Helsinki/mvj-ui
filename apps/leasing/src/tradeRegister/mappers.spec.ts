import { describe, expect, it } from "vitest";
import {
  mapRyytiNotificationsToCompanyNotice,
  mapRyytiStructuredExtractToCompanyExtended,
  mapRyytiStructuredExtractToCompanyNoticeFallback,
  mapRyytiStructuredExtractToCompanyRepresent,
} from "./mappers";

describe("tradeRegister mappers", () => {
  describe("mapStructuredExtractToCompanyExtended", () => {
    it("maps key company and contact fields", () => {
      const result = mapRyytiStructuredExtractToCompanyExtended({
        extractDetails: {
          reportTime: "2026-01-02T00:00:00Z",
          extractType: "TRADE_REGISTER_EXTRACT",
          personalId: false,
          originalRegister: { code: "KR" },
        },
        companyDetails: {
          businessId: "1234567-8",
          tradeRegisterNumber: "1.234.567",
          name: "Test Company Oy",
          registerTime: "2026-01-01T00:00:00Z",
          companyFormCode: { code: "OY" },
          companyStatusCode: { code: "R" },
        },
        contactDetails: {
          internetAddress: "https://example.com",
          emailAddress: "test@example.com",
          telephoneNumber: "+358123",
          mobilePhoneNumber: "+358456",
          faxNumber: "+358789",
          companyAddress: {
            postalAddress: {
              coAddress: "c/o Test",
              streetName: "Street",
              houseNumber: "1",
              flatNumber: "1",
              stair: "A",
              structuredAddress: true,
              postcode: { code: "00100" },
              city: "Helsinki",
              countryCode: { code: "FI" },
            },
            streetAddress: {
              streetName: "Visit",
              houseNumber: "2",
              postcode: { code: "00200" },
              city: "Espoo",
              countryCode: { code: "FI" },
            },
          },
        },
        registryEntryList: [
          {
            "@type": "KOTI",
            municipalCode: { code: "091" },
            startTime: "2025-01-01T00:00:00Z",
          },
          {
            "@type": "TAL",
            businessLine: "Software development",
            convertedRegistryEntryText: "Other description\n",
            startTime: "2025-01-01T00:00:00Z",
          },
          {
            "@type": "ISAN",
            bodyRemoved: 0,
            managerList: [{ name: "Example Manager", holdertype: 1 }],
          },
          {
            "@type": "TILTAR",
            notSelected: 0,
            auditorList: [{ name: "Example Auditor", holdertype: 1 }],
          },
          {
            "@type": "OPO",
            amount: 1000,
            startTime: "2025-01-01T00:00:00Z",
          },
          {
            "@type": "OSLUKU",
            count: 100,
            startTime: "2025-01-01T00:00:00Z",
          },
        ],
        companyNameHistoryList: [
          {
            name: "Old Name Oy",
            startDate: "2020-01-01",
            endDate: "2021-01-01",
          },
        ],
        naturalPersonList: [
          {
            lastName: "Meikalainen",
            firstName: "Matti",
            dateOfBirth: "1980-02-01",
            homeMunicipalCode: { code: "091" },
          },
        ],
        hasRegisteredBeneficiary: false,
        companySituationList: [{ phaseCode: { code: "PALA" } }],
      });

      expect(result?.businessId).to.equal("1234567-8");
      expect(result?.registrationNumber).to.equal("1.234.567");
      expect(result?.companyName?.name).to.equal("Test Company Oy");
      expect(result?.companyName?.lineOfBusiness?.value).to.equal(
        "Software development",
      );
      expect(result?.contactInformation?.email).to.equal("test@example.com");
      expect(result?.contactInformation?.phone?.number).to.deep.equal([
        "+358123",
        "+358456",
      ]);
      expect(result?.domicile?.code).to.equal("091");
      expect(result?.shareCapital?.value).to.equal(1000);
      expect(result?.shareCapital?.amountOfShares).to.equal(100);
    });

    it("maps text-only share capital without inferring numeric values", () => {
      const result = mapRyytiStructuredExtractToCompanyExtended({
        registryEntryList: [
          {
            "@type": "OPO",
            convertedRegistryEntryText:
              "Osakepääoma 18.869,12 euroa, täysin maksettu.\nOsakkeet 1.000 kpl.\n",
            startTime: "2010-07-02T21:00:00.000Z",
          },
        ],
      });

      expect(result?.shareCapital).to.deep.equal({
        amountOfShares: null,
        currency: null,
        value: null,
        paidValue: null,
        nominalValue: null,
        text: "Osakepääoma 18.869,12 euroa, täysin maksettu.\nOsakkeet 1.000 kpl.",
        registrationDate: "2010-07-02T21:00:00.000Z",
        expirationDate: null,
      });
    });

    it("preserves share capital registry text and structured values", () => {
      const result = mapRyytiStructuredExtractToCompanyExtended({
        registryEntryList: [
          {
            "@type": "OPO",
            convertedRegistryEntryText: "Old entry",
            startTime: "2009-01-01T00:00:00Z",
          },
          {
            "@type": "OPO",
            amount: 0,
            convertedRegistryEntryText:
              "Osakepääoma 18.869,12 euroa, täysin maksettu.\nOsakkeet 1.000 kpl.\n",
            startTime: "2010-07-02T21:00:00.000Z",
          },
          { "@type": "OSLUKU", count: 0 },
          { "@type": "NIMAR", nominalValue: 0 },
        ],
      });

      expect(result?.shareCapital).to.deep.equal({
        amountOfShares: 0,
        currency: null,
        value: 0,
        paidValue: null,
        nominalValue: 0,
        text: "Osakepääoma 18.869,12 euroa, täysin maksettu.\nOsakkeet 1.000 kpl.",
        registrationDate: "2010-07-02T21:00:00.000Z",
        expirationDate: null,
      });
    });

    it("falls back to registry text for the latest business line", () => {
      const result = mapRyytiStructuredExtractToCompanyExtended({
        registryEntryList: [
          {
            "@type": "TAL",
            businessLine: "Older business line",
            startTime: "2003-01-01T00:00:00Z",
          },
          {
            "@type": "TAL",
            convertedRegistryEntryText: "First line\nsecond line.\n",
            startTime: "2004-01-01T00:00:00Z",
          },
        ],
      });

      expect(result?.companyName.lineOfBusiness.value).to.equal(
        "First line\nsecond line.",
      );
    });

    it("maps the latest domicile registry text when no municipal code is available", () => {
      const result = mapRyytiStructuredExtractToCompanyExtended({
        registryEntryList: [
          {
            "@type": "KOTIM",
            municipalCode: { code: "091" },
            startTime: "2003-08-24T21:00:00.000Z",
          },
          {
            "@type": "KOTI",
            targetAreaCode: {
              code: "KOTI",
              codeClass: "kal",
              subjectMatter: "Kaupparekisteri",
            },
            convertedRegistryEntryText: "Helsinki.\n",
            startTime: "2004-08-24T21:00:00.000Z",
          },
        ],
      });

      expect(result?.domicile).to.deep.equal({
        code: "Helsinki.",
        registrationDate: "2004-08-24T21:00:00.000Z",
        expirationDate: null,
      });
    });
  });

  describe("mapNotificationsToCompanyNotice", () => {
    it("maps notice values correctly from pending and handled notifications", () => {
      const result = mapRyytiNotificationsToCompanyNotice({
        pendingNotifications: [
          {
            notificationType: { code: "M" },
            notificationRecordNumber: "2026/1",
            notificationArrivalTimestamp: "2026-01-02T00:00:00Z",
            notificationState: { code: "V" },
          },
        ],
        handledNotifications: [
          {
            notificationType: { code: "H" },
            notificationRecordNumber: "2026/2",
            notificationArrivalTimestamp: "2026-01-01T00:00:00Z",
            notificationClosingTimestamp: "2026-01-05T00:00:00Z",
            notificationState: { code: "R" },
          },
        ],
      });

      expect(result.notice.length).to.equal(2);
      expect(result.notice[0].type).to.equal("M");
      expect(result.notice[0].recordNumber).to.equal("2026/1");
      expect(result.notice[0].latestPhaseName).to.equal("V");
      expect(result.notice[1].type).to.equal("H");
      expect(result.notice[1].recordNumber).to.equal("2026/2");
      expect(result.notice[1].latestPhaseName).to.equal("R");
    });
  });

  describe("mapStructuredExtractToCompanyNoticeFallback", () => {
    it("maps fallback notices from SELAS entries", () => {
      const result = mapRyytiStructuredExtractToCompanyNoticeFallback({
        registryEntryList: [
          {
            "@type": "SELAS",
            notificationTypeCode: { code: "M" },
            matterTypeCode: { code: "SOME" },
            startTime: "2026-01-01T00:00:00Z",
            endTime: "2026-01-02T00:00:00Z",
          },
        ],
      });

      expect(result.notice.length).to.equal(1);
      expect(result.notice[0].type).to.equal("M");
      expect(result.notice[0].arrivalDate).to.equal("2026-01-01T00:00:00Z");
    });
  });

  describe("mapStructuredExtractToCompanyRepresent", () => {
    it("preserves full names for body and grouped representatives", () => {
      const result = mapRyytiStructuredExtractToCompanyRepresent({
        naturalPersonList: [
          {
            lastName: "von Kugelgentes",
            firstName: "Kaisa",
            dateOfBirth: "1953-05-03",
          },
        ],
        registryEntryList: [
          {
            managerList: [{ holdertype: 1, name: "von Kugelgentes Kaisa" }],
            groupedPersonList: [{ name: "von Kugelgentes Kaisa" }],
          },
        ],
      });
      expect(result?.body[0]._value_1[0].naturalPerson).to.include({
        name: "von Kugelgentes Kaisa",
      });
      expect(result?.representation[0].group.naturalPerson[0]).to.include({
        name: "von Kugelgentes Kaisa",
      });
    });

    it("preserves responsible persons and ambiguous names without splitting", () => {
      const result = mapRyytiStructuredExtractToCompanyRepresent({
        naturalPersonList: [
          { lastName: "von Kugelgentes", firstName: "Kaisa" },
          { lastName: "De la", firstName: "Cruz Maria" },
          { lastName: "De la Cruz", firstName: "Maria" },
        ],
        registryEntryList: [
          {
            managerList: [
              {
                holdertype: 2,
                name: "Management Oy",
                respName: "  von   Kugelgentes Kaisa  ",
              },
            ],
            personList: [
              { name: "De la Cruz Maria" },
              { name: "Unknown Person" },
            ],
          },
        ],
      });
      expect(result?.body[0]._value_1[0].naturalPerson).to.include({
        name: "De la Cruz Maria",
      });
      expect(result?.body[0]._value_1[1].naturalPerson).to.include({
        name: "Unknown Person",
      });
      expect(result?.body[0]._value_1[3].naturalPerson).to.include({
        name: "  von   Kugelgentes Kaisa  ",
      });
    });

    it("maps managers, auditors and responsible persons into decision makers", () => {
      const result = mapRyytiStructuredExtractToCompanyRepresent({
        registryEntryList: [
          {
            "@type": "ISAN",
            managerList: [
              {
                holdertype: 2,
                name: "Management Oy",
                identification: "1234567-8",
                register: { code: "FIN" },
                rolecode: { code: "IS" },
                respName: "Meikalainen Maija",
                respId: "29.05.1972",
                respRolecode: { code: "PIS" },
              },
            ],
          },
          {
            "@type": "TILTAR",
            auditorList: [
              {
                holdertype: 3,
                name: "Audit Oy",
                rolecode: { code: "T" },
                rolecodeSro: { code: "PTI" },
                respName: "Testinen Teppo",
              },
              {
                holdertype: 1,
                name: "Sijainen Sanni",
                rolecode: { code: "VT" },
              },
              { notSelected: 1 },
            ],
          },
        ],
      });

      expect(result?.body[0].type).to.equal("ISAN");
      expect(result?.body[0]._value_1[0].juristicPerson).to.include({
        role: "IS",
        name: "Management Oy",
        businessId: "1234567-8",
        register: "FIN",
      });
      expect(result?.body[0]._value_1[1].naturalPerson).to.include({
        role: "PIS",
        name: "Meikalainen Maija",
        dateOfBirth: "1972-05-29",
      });
      expect(result?.body[1].type).to.equal("TILTAR");
      expect(result?.body[1]._value_1).to.have.length(3);
      expect(result?.body[1]._value_1[0].juristicPerson).to.include({
        role: "T",
        name: "Audit Oy",
      });
      expect(result?.body[1]._value_1[1].naturalPerson).to.include({
        role: "PTI",
        name: "Testinen Teppo",
      });
      expect(result?.body[1]._value_1[2].naturalPerson).to.include({
        role: "VT",
        name: "Sijainen Sanni",
      });
    });

    it("preserves names in body and representation groups", () => {
      const result = mapRyytiStructuredExtractToCompanyRepresent({
        registryEntryList: [
          {
            personList: [
              { name: "  Meikalainen   Matti  Antero  " },
              { name: "Single" },
              { name: "   " },
              { name: null },
            ],
            groupedPersonList: [{ name: "Testinen Teppo" }],
          },
        ],
      });

      expect(
        result?.body[0]._value_1.map((item) => item.naturalPerson),
      ).to.deep.equal([
        {
          role: null,
          name: "  Meikalainen   Matti  Antero  ",
          dateOfBirth: null,
        },
        { role: null, name: "Single", dateOfBirth: null },
        { role: null, name: "   ", dateOfBirth: null },
        { role: null, name: null, dateOfBirth: null },
      ]);
      expect(result?.representation[0].group.naturalPerson[0]).to.include({
        name: "Testinen Teppo",
      });
    });

    it("maps body and representation sections", () => {
      const result = mapRyytiStructuredExtractToCompanyRepresent({
        registryEntryList: [
          {
            "@type": "EDU",
            personList: [
              {
                rolecode: { code: "PJ" },
                identification: "01.02.1980",
                name: "Matti Meikalainen",
              },
            ],
          },
          {
            "@type": "NIMO",
            groupedPersonList: [
              {
                representingWayCode: { code: "NIMO01" },
                groupnumber: 1,
                identification: "02.03.1985",
                name: "Teppo Testinen",
              },
            ],
          },
          {
            "@type": "NIML",
            registerEntryText: "Legal text",
            startTime: "2026-01-01T00:00:00Z",
          },
        ],
        juridicPersonList: [],
      });

      expect(result?.body.length).to.be.greaterThan(0);
      expect(result?.representation.length).to.equal(1);
      expect(result?.legalRepresentation.length).to.equal(1);
      expect(result?.legalRepresentation[0].text).to.equal("Legal text");
    });
  });
});

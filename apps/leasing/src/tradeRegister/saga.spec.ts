import { afterEach, describe, expect, it, vi } from "vitest";
import { runSaga, stdChannel } from "redux-saga";
import {
  dismissNotification,
  getNotificationQueue,
} from "@/components/notification/notificationService";
import {
  fetchRyytiNotifications,
  fetchRyytiStructuredTradeRegisterExtract,
} from "@/tradeRegister/requests";
import {
  companyNoticeNotFoundById,
  fetchTradeRegisterCompanyNoticeById,
  receiveTradeRegisterCompanyNoticeById,
} from "@/tradeRegister/actions";
import tradeRegisterSaga from "@/tradeRegister/saga";

vi.mock("@/featureFlags", () => ({ FLAG_TRADE_REGISTER_RYYTI: true }));
vi.mock("./requests", () => ({
  fetchRyytiNotifications: vi.fn(),
  fetchRyytiStructuredTradeRegisterExtract: vi.fn(),
}));

const businessId = "1234567-8";
const structuredQueryResult = {
  registryEntryList: [
    {
      "@type": "SELAS",
      startTime: "2026-01-01",
      notificationTypeCode: { code: "M" },
    },
  ],
};

const runFetch = async () => {
  const actions: Array<{ type: string; payload: any }> = [];
  const channel = stdChannel();
  const task = runSaga(
    {
      channel,
      dispatch: (action) => actions.push(action),
      getState: () => ({
        tradeRegister: {
          companyExtendedById: {},
          companyNoticeById: {},
          companyRepresentById: {},
        },
      }),
    },
    tradeRegisterSaga,
  );
  try {
    channel.put(fetchTradeRegisterCompanyNoticeById(businessId));
    await vi.waitFor(() =>
      expect(
        actions.some(
          (action) =>
            action.type === receiveTradeRegisterCompanyNoticeById({}).type ||
            action.type === companyNoticeNotFoundById(businessId).type,
        ),
      ).toBe(true),
    );
    return actions;
  } finally {
    task.cancel();
    await task.toPromise();
  }
};

describe("Ryyti trade register saga", () => {
  afterEach(() => {
    getNotificationQueue().forEach(({ id }) => dismissNotification(id));
    vi.restoreAllMocks();
    vi.resetAllMocks();
  });

  it.each([500, 404])(
    "queues an error for notifications HTTP %i and uses the structured fallback",
    async (status) => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      vi.mocked(fetchRyytiNotifications).mockImplementation(function* () {
        yield Promise.resolve();
        return { response: { status } };
      });
      vi.mocked(fetchRyytiStructuredTradeRegisterExtract).mockImplementation(
        function* () {
          yield Promise.resolve();
          return {
            response: { status: 200 },
            bodyAsJson: { queryResult: structuredQueryResult },
          };
        },
      );

      const actions = await runFetch();

      expect(getNotificationQueue()).toMatchObject([
        {
          type: "error",
          body: "Kaupparekisterin vireillä olevien ilmoitusten haku epäonnistui.",
        },
      ]);
      expect(actions).toContainEqual(
        receiveTradeRegisterCompanyNoticeById({
          [businessId]: {
            notice: [
              {
                type: "M",
                recordNumber: null,
                arrivalDate: "2026-01-01",
                latestPhaseArrivalDate: "2026-01-01",
                latestPhaseName: null,
              },
            ],
          },
        }),
      );
    },
  );

  it("queues an error when the notifications request throws, without losing the structured result", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("Network failure");
    vi.mocked(fetchRyytiNotifications).mockImplementation(function* () {
      yield Promise.resolve();
      throw error;
    });
    vi.mocked(fetchRyytiStructuredTradeRegisterExtract).mockImplementation(
      function* () {
        yield Promise.resolve();
        return {
          response: { status: 200 },
          bodyAsJson: { queryResult: structuredQueryResult },
        };
      },
    );

    const actions = await runFetch();

    expect(getNotificationQueue()).toMatchObject([{ type: "error" }]);
    expect(actions).toContainEqual(
      expect.objectContaining({ type: "mvj/api/receiveError", payload: error }),
    );
    expect(actions).toContainEqual(
      expect.objectContaining({
        type: receiveTradeRegisterCompanyNoticeById({}).type,
      }),
    );
  });

  it("uses notifications without an error when the request succeeds", async () => {
    vi.mocked(fetchRyytiNotifications).mockImplementation(function* () {
      yield Promise.resolve();
      return {
        response: { status: 200 },
        bodyAsJson: {
          queryResult: {
            pendingNotifications: [{ notificationRecordNumber: "123" }],
          },
        },
      };
    });
    vi.mocked(fetchRyytiStructuredTradeRegisterExtract).mockImplementation(
      function* () {
        yield Promise.resolve();
        return {
          response: { status: 200 },
          bodyAsJson: { queryResult: structuredQueryResult },
        };
      },
    );

    const actions = await runFetch();

    expect(getNotificationQueue()).toHaveLength(0);
    expect(actions).toContainEqual(
      expect.objectContaining({
        type: receiveTradeRegisterCompanyNoticeById({}).type,
        payload: {
          [businessId]: {
            notice: [expect.objectContaining({ recordNumber: "123" })],
          },
        },
      }),
    );
  });

  it.each([500, 404])(
    "queues an extract error for HTTP %i while keeping successful notifications",
    async (status) => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      vi.mocked(fetchRyytiNotifications).mockImplementation(function* () {
        yield Promise.resolve();
        return {
          response: { status: 200 },
          bodyAsJson: {
            queryResult: {
              pendingNotifications: [{ notificationRecordNumber: "123" }],
            },
          },
        };
      });
      vi.mocked(fetchRyytiStructuredTradeRegisterExtract).mockImplementation(
        function* () {
          yield Promise.resolve();
          return { response: { status } };
        },
      );

      const actions = await runFetch();

      expect(getNotificationQueue()).toMatchObject([
        { type: "error", body: "Kaupparekisteriotteen haku epäonnistui." },
      ]);
      expect(actions).toContainEqual(
        expect.objectContaining({
          type: receiveTradeRegisterCompanyNoticeById({}).type,
          payload: {
            [businessId]: {
              notice: [expect.objectContaining({ recordNumber: "123" })],
            },
          },
        }),
      );
    },
  );

  it("queues an extract error on a thrown request and keeps successful notifications", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("Network failure");
    vi.mocked(fetchRyytiNotifications).mockImplementation(function* () {
      yield Promise.resolve();
      return {
        response: { status: 200 },
        bodyAsJson: {
          queryResult: {
            pendingNotifications: [{ notificationRecordNumber: "123" }],
          },
        },
      };
    });
    vi.mocked(fetchRyytiStructuredTradeRegisterExtract).mockImplementation(
      function* () {
        yield Promise.resolve();
        throw error;
      },
    );

    const actions = await runFetch();

    expect(getNotificationQueue()).toMatchObject([
      { type: "error", body: "Kaupparekisteriotteen haku epäonnistui." },
    ]);
    expect(actions).toContainEqual(
      expect.objectContaining({ type: "mvj/api/receiveError", payload: error }),
    );
    expect(actions).toContainEqual(
      expect.objectContaining({
        type: receiveTradeRegisterCompanyNoticeById({}).type,
        payload: {
          [businessId]: {
            notice: [expect.objectContaining({ recordNumber: "123" })],
          },
        },
      }),
    );
  });

  it("queues separate errors when both Ryyti requests fail", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(fetchRyytiNotifications).mockImplementation(function* () {
      yield Promise.resolve();
      return { response: { status: 500 } };
    });
    vi.mocked(fetchRyytiStructuredTradeRegisterExtract).mockImplementation(
      function* () {
        yield Promise.resolve();
        return { response: { status: 500 } };
      },
    );

    await runFetch();

    expect(getNotificationQueue()).toMatchObject([
      {
        type: "error",
        body: "Kaupparekisterin vireillä olevien ilmoitusten haku epäonnistui.",
      },
      { type: "error", body: "Kaupparekisteriotteen haku epäonnistui." },
    ]);
  });
});

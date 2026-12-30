import { afterEach, describe, expect, it, vi } from "vitest";
import { runSaga, stdChannel } from "redux-saga";
import {
  fetchReceivableTypes,
  receivableTypesNotFound,
  receiveReceivableTypes,
} from "./actions";
import { fetchReceivableTypes as fetchReceivableTypesRequest } from "./requests";
import leaseCreateChargeSaga from "./saga";

vi.mock("./requests", () => ({
  fetchAttributes: vi.fn(),
  fetchReceivableTypes: vi.fn(),
}));

const runFetch = async (currentLease: unknown) => {
  const actions: unknown[] = [];
  const channel = stdChannel();
  const task = runSaga(
    {
      channel,
      dispatch: (action) => actions.push(action),
      getState: () => ({ lease: { current: currentLease } }),
    },
    leaseCreateChargeSaga,
  );
  try {
    channel.put(fetchReceivableTypes());
    await vi.waitFor(() => expect(actions).toHaveLength(1));
    return actions;
  } finally {
    task.cancel();
    await task.toPromise();
  }
};

describe("Receivable types saga", () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it.each([undefined, null, {}, { service_unit: null }, { service_unit: {} }])(
    "skips the request when the lease has no service unit ID: %j",
    async (lease) => {
      const actions = await runFetch(lease);

      expect(fetchReceivableTypesRequest).not.toHaveBeenCalled();
      expect(actions).toEqual([receivableTypesNotFound()]);
    },
  );

  it("uses the service unit from the running saga's store", async () => {
    const receivableTypes = [{ id: 12 }];
    vi.mocked(fetchReceivableTypesRequest).mockImplementation(function* () {
      yield Promise.resolve();
      return {
        response: { status: 200 },
        bodyAsJson: { results: receivableTypes },
      };
    });

    const actions = await runFetch({ service_unit: { id: 42 } });

    expect(fetchReceivableTypesRequest).toHaveBeenCalledWith(42);
    expect(actions).toEqual([receiveReceivableTypes(receivableTypes)]);
  });

  it("clears the fetching state when the API returns 401", async () => {
    vi.mocked(fetchReceivableTypesRequest).mockImplementation(function* () {
      yield Promise.resolve();
      return { response: { status: 401 } };
    });

    const actions = await runFetch({ service_unit: { id: 42 } });

    expect(actions).toEqual([receivableTypesNotFound()]);
  });
});

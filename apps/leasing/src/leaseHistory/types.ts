import type { RelatedLease } from "@/leases/types";
import type { LeaseHistoryStates } from "@/leaseHistory/enums";

export type HistoryLeaseNode = {
  key: string;
  lease: RelatedLease;
  relatedLeaseId?: number;
  serviceUnitId: number | null;
  serviceUnitName: string;
  startDate: string | null;
  endDate: string | null;
  active: boolean;
  state: HistoryState;
  successorIds: number[];
  predecessorIds: number[];
};

export type HistoryChain = {
  key: string;
  nodes: HistoryLeaseNode[];
};

export type HistoryServiceUnitGroup = {
  serviceUnitId: number | null;
  serviceUnitName: string;
  chains: HistoryChain[];
};

export type HistoryState =
  (typeof LeaseHistoryStates)[keyof typeof LeaseHistoryStates];

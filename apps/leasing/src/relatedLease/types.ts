import type { Action } from "types";
import type { LeaseId } from "@/leases/types";
export type CreateRelatedLeasePayload = {
  from_lease: LeaseId;
  to_lease: LeaseId;
};
export type DeleteRelatedLeasePayload = {
  id: number;
  leaseId: LeaseId;
};
export type CreateRelatedLeaseAction = Action<
  string,
  CreateRelatedLeasePayload
>;
export type DeleteRelatedLeaseAction = Action<
  string,
  DeleteRelatedLeasePayload
>;

import type { Action, Attributes } from "types";
import type { ReceivableType } from "@/leases/types";
export type LeaseCreateChargeState = {
  attributes: Attributes;
  isFetchingAttributes: boolean;
  receivableTypes: ReceivableType[];
  isFetchingReceivableTypes: boolean;
};
export type FetchAttributesAction = Action<string, void>;
export type ReceiveAttributesAction = Action<string, Attributes>;
export type AttributesNotFoundAction = Action<string, void>;
export type FetchReceivableTypesAction = Action<string, void>;
export type ReceiveReceivableTypesAction = Action<string, ReceivableType[]>;
export type ReceivableTypesNotFoundAction = Action<string, void>;

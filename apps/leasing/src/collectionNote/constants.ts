import type { CollectionStageOption } from "./types";
import { CollectionNoteFieldPaths, CollectionStageOptions } from "./enums";

type CollectionStageField =
  | typeof CollectionNoteFieldPaths.SENT_DATE
  | typeof CollectionNoteFieldPaths.POSTPONE_DATE
  | typeof CollectionNoteFieldPaths.INSPECTION_DATE
  | typeof CollectionNoteFieldPaths.ENTIRE_LEASE;

/**
 * Collection note stages that utilize sent date field
 */
export const stagesWithSentDate: CollectionStageOption[] = [
  CollectionStageOptions.RISK_OF_DEMOLITION,
  CollectionStageOptions.RISK_OF_DEMOLITION_AND_LITIGATION,
  CollectionStageOptions.RISK_OF_LITIGATION,
  CollectionStageOptions.RISK_OF_TERMINATION_AND_LITIGATION,
  CollectionStageOptions.SIMPLE_PAYMENT_REMINDER,
  CollectionStageOptions.PAYMENT_DEMAND,
  CollectionStageOptions.BANKRUPTCY_OR_REORGANIZATION,
];

/**
 * Defines which collection note stages utilize each field
 */
export const stagesByField: Record<
  CollectionStageField,
  CollectionStageOption[]
> = {
  [CollectionNoteFieldPaths.SENT_DATE]: stagesWithSentDate,
  [CollectionNoteFieldPaths.POSTPONE_DATE]: [
    CollectionStageOptions.PAYMENT_DEFERRAL,
  ],
  [CollectionNoteFieldPaths.INSPECTION_DATE]: [
    CollectionStageOptions.CONTRACT_CHANGE,
  ],
  [CollectionNoteFieldPaths.ENTIRE_LEASE]: [
    CollectionStageOptions.CONTRACT_CHANGE,
  ],
};

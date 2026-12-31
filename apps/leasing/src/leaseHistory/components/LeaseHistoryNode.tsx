import React from "react";
import LeaseHistoryItem from "@/leaseHistory/components/LeaseHistoryItem";
import type { HistoryLeaseNode } from "@/leaseHistory/types";

type Props = {
  node: HistoryLeaseNode;
  stateOptions: Array<Record<string, any>>;
  onDeleteRelatedLease?: (id: number) => void;
};

const LeaseHistoryNode = ({
  node,
  stateOptions,
  onDeleteRelatedLease,
}: Props) => {
  const leaseItem = {
    deleteId: node.relatedLeaseId,
    lease: node.lease,
    startDate: node.startDate,
    endDate: node.endDate,
    active: node.active,
    state: node.state,
    onDelete: onDeleteRelatedLease,
  };

  return (
    <LeaseHistoryItem
      key={node.key}
      {...leaseItem}
      stateOptions={stateOptions}
    />
  );
};

export default LeaseHistoryNode;

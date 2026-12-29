import React from "react";
import { debounce } from "lodash-es";
import AsyncSelect from "@/components/form/AsyncSelect";
import { getContentLeaseIdentifier } from "@/leases/helpers";
import { fetchLeases } from "@/leases/requestsAsync";
import { getLabelOfOption, getFieldOptions } from "@/util/helpers";
import { getAttributes as getLeaseAttributes } from "@/leases/selectors";
import store from "@/root/store";
import { LeaseFieldPaths } from "@/leases/enums";
import type { Lease } from "@/leases/types";
import type { UserServiceUnit } from "@/usersPermissions/types";

type Props = {
  disabled?: boolean;
  name: string;
  onBlur?: (...args: Array<any>) => any;
  onChange: (...args: Array<any>) => any;
  placeholder?: string;
  leaseHistoryItems: Array<Record<string, any>>;
  serviceUnit: UserServiceUnit;
  value?: Record<string, any>;
};

const LeaseSelectInput = ({
  disabled,
  name,
  onBlur,
  onChange,
  placeholder,
  leaseHistoryItems,
  serviceUnit,
  value,
}: Props) => {
  const leaseAttributes = getLeaseAttributes(store.getState());

  const getHistoryItemOptions = (
    leases: Array<Lease>,
  ): Array<Record<string, any>> => {
    const filterOutExisting = (item) =>
      leaseHistoryItems.find(
        (leaseHistoryItem) => item.id === leaseHistoryItem.lease.id,
      )
        ? false
        : true;

    const options = leases.filter(filterOutExisting).map((lease) => {
      const stateOptions = getFieldOptions(
        leaseAttributes,
        LeaseFieldPaths.STATE,
      );
      return {
        value: lease.id,
        label: `${getContentLeaseIdentifier(lease) || ""}, ${getLabelOfOption(stateOptions, lease.state) || ""}`,
        type: "lease",
      };
    });
    return options.sort((a, b) =>
      a.label && b.label && a.label > b.label ? 1 : -1,
    );
  };

  const getHistoryItems = debounce(
    async (inputValue: string, callback: (...args: Array<any>) => any) => {
      const leases = await fetchLeases({
        succinct: true,
        identifier: inputValue,
        limit: 10,
      });
      callback(getHistoryItemOptions(leases));
    },
    500,
  );
  const input = {
    name,
    onBlur,
    onChange,
    value,
  };
  return (
    <AsyncSelect
      disabled={disabled}
      displayError={false}
      getOptions={getHistoryItems}
      input={input}
      isDirty={false}
      placeholder={placeholder}
    />
  );
};

export default LeaseSelectInput;

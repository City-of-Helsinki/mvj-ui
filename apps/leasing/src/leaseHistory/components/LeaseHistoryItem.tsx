import React from "react";
import { useAppSelector } from "@/root/hooks";
import classNames from "classnames";
import { ActionTypes, ModalConsumer } from "@/app/ModalContext";
import AccordionIcon from "@/components/icons/AccordionIcon";
import CircleIcon from "@/components/icons/CircleIcon";
import DiamondIcon from "@/components/icons/DiamondIcon";
import Authorization from "@/components/authorization/Authorization";
import ExternalLink from "@/components/links/ExternalLink";
import FormText from "@/components/form/FormText";
import RemoveButton from "@/components/form/RemoveButton";
import { ConfirmationModalTexts } from "@/enums";
import { LeaseHistoryStates } from "@/leaseHistory/enums";
import { ButtonColors } from "@/components/enums";
import { UsersPermissions } from "@/usersPermissions/enums";
import { getContentLeaseIdentifier, getTitleText } from "@/leases/helpers";
import { formatDate, getLabelOfOption, hasPermissions } from "@/util/helpers";
import { getRouteById, Routes } from "@/root/routes";
import { getUsersPermissions } from "@/usersPermissions/selectors";
import type { HistoryState } from "@/leaseHistory/types";
import type { RelatedLease } from "@/leases/types";

type Props = {
  active?: boolean;
  indented?: boolean;
  state?: HistoryState;
  lease?: RelatedLease;
  deleteId?: number;
  startDate?: string;
  endDate?: string;
  onDelete?: (...args: Array<any>) => any;
  stateOptions: Array<Record<string, any>>;
};

const LeaseHistoryItemIcon = ({
  active = false,
  state,
  indented = false,
}: {
  active: boolean;
  state: HistoryState | undefined;
  indented: boolean;
}) => {
  return (
    <div
      className={classNames("related-leases-item_badge", {
        [`${state}`]: Boolean(state),
        current: active,
        indented,
      })}
    >
      {(() => {
        switch (state) {
          case LeaseHistoryStates.ACTIVE:
            return <CircleIcon />;
          case LeaseHistoryStates.TERMINAL:
            return <DiamondIcon />;
          case LeaseHistoryStates.CONTINUED:
          default:
            return <AccordionIcon />;
        }
      })()}
    </div>
  );
};

const LeaseHistoryItem = ({
  active = false,
  indented = false,
  lease,
  deleteId,
  startDate,
  endDate,
  state,
  onDelete,
  stateOptions,
}: Props) => {
  const titleString = lease ? getContentLeaseIdentifier(lease) : "";
  const MAX_TITLE_LENGTH = 16;
  const title = getTitleText(titleString, MAX_TITLE_LENGTH);
  const externalLinkHref = (() => {
    if (lease)
      return `${getRouteById(Routes.LEASE)}/${lease.identifier.identifier}`;
    return null;
  })();
  const usersPermissions = useAppSelector(getUsersPermissions);
  return (
    <ModalConsumer>
      {({ modalDispatch }) => {
        const handleDelete = () => {
          modalDispatch({
            type: ActionTypes.SHOW_CONFIRMATION_MODAL,
            confirmationFunction: () => onDelete?.(deleteId),
            confirmationModalButtonClassName: ButtonColors.ALERT,
            confirmationModalButtonText:
              ConfirmationModalTexts.DELETE_RELATED_LEASE.BUTTON,
            confirmationModalLabel:
              ConfirmationModalTexts.DELETE_RELATED_LEASE.LABEL,
            confirmationModalTitle:
              ConfirmationModalTexts.DELETE_RELATED_LEASE.TITLE,
          });
        };

        return (
          <div
            className={classNames("related-leases-item", {
              active: active,
              indented: indented,
            })}
          >
            <div className="related-leases-item_wrapper">
              {indented && <div className="connection-line" />}
              <LeaseHistoryItemIcon
                active={active}
                state={state}
                indented={indented}
              />
              <div className="related-leases-item_info">
                <p className="identifier">
                  {active ? (
                    title
                  ) : externalLinkHref ? (
                    <ExternalLink href={externalLinkHref} text={title || ""} />
                  ) : (
                    title
                  )}
                </p>
                {(startDate || endDate) && (
                  <FormText>
                    {startDate ? formatDate(startDate) : ""} {"- "}
                    {endDate ? formatDate(endDate) : ""}
                  </FormText>
                )}
                <FormText className="type">
                  {lease ? getLabelOfOption(stateOptions, lease.state) : ""}
                </FormText>
                <Authorization
                  allow={hasPermissions(
                    usersPermissions,
                    UsersPermissions.DELETE_LEASE_HISTORY_ITEM,
                  )}
                >
                  {Boolean(onDelete) && Boolean(deleteId) && (
                    <RemoveButton
                      className="related-leases-item_remove-button"
                      onClick={handleDelete}
                      title="Poista liitos"
                    />
                  )}
                </Authorization>
              </div>
            </div>
          </div>
        );
      }}
    </ModalConsumer>
  );
};

export default LeaseHistoryItem;

import { useFormState } from "react-final-form";
import React, { ReactElement, useEffect, useMemo } from "react";
import { useAppDispatch, useAppSelector } from "@/root/hooks";
import { FieldArray } from "react-final-form-arrays";
import { Row, Column } from "@/components/grid/Grid";
import { debounce, get, isEmpty } from "lodash-es";
import { ActionTypes, ModalConsumer } from "@/app/ModalContext";
import ActionButtonWrapper from "@/components/form/ActionButtonWrapper";
import AddButtonSecondary from "@/components/form/AddButtonSecondary";
import Authorization from "@/components/authorization/Authorization";
import BoxContentWrapper from "@/components/content/BoxContentWrapper";
import BoxItem from "@/components/content/BoxItem";
import BoxItemContainer from "@/components/content/BoxItemContainer";
import Collapse from "@/components/collapse/Collapse";
import CollapseHeaderSubtitle from "@/components/collapse/CollapseHeaderSubtitle";
import CollateralEdit from "./CollateralEdit";
import DecisionLink from "@/components/links/DecisionLink";
import FormField from "@/components/form/final-form/FormField";
import FormText from "@/components/form/FormText";
import FormTextTitle from "@/components/form/FormTextTitle";
import KtjLink from "@/components/ktj/KtjLink";
import RemoveButton from "@/components/form/RemoveButton";
import {
  receiveCollapseStates,
  fetchLeasesForContractNumbers,
} from "@/leases/slice";
import {
  ConfirmationModalTexts,
  FieldTypes,
  FormNames,
  ViewModes,
} from "@/enums";
import { ButtonColors } from "@/components/enums";
import {
  LeaseContractChangesFieldPaths,
  LeaseContractChangesFieldTitles,
  LeaseContractCollateralsFieldPaths,
  LeaseContractCollateralsFieldTitles,
  LeaseContractsFieldPaths,
  LeaseContractsFieldTitles,
} from "@/leases/enums";
import { UsersPermissions } from "@/usersPermissions/enums";
import { getDecisionById, getLeasesWithContractNumber } from "@/leases/helpers";
import { getUiDataLeaseKey } from "@/uiData/helpers";
import {
  formatDate,
  getFieldAttributes,
  getFieldOptions,
  getLabelOfOption,
  hasPermissions,
  isFieldAllowedToRead,
} from "@/util/helpers";
import {
  getAttributes,
  getCollapseStateByKey,
  getCurrentLease,
  getIsSaveClicked,
  getIsFetchingLeasesForContractNumbers,
  getLeasesForContractNumbers,
} from "@/leases/selectors";
import { getUsersPermissions } from "@/usersPermissions/selectors";
import WarningContainer from "@/components/content/WarningContainer";
import WarningField from "@/components/form/WarningField";
import { useFieldValue } from "@/components/helpers";
import type { Attributes } from "types";
import type { Lease } from "@/leases/types";
import type { UsersPermissions as UsersPermissionsType } from "@/usersPermissions/types";
type ContractChangesProps = {
  attributes: Attributes;
  collapseState: boolean;
  currentLease: Lease;
  decisionOptions: Array<Record<string, any>>;
  errors: Record<string, any> | null | undefined;
  fields: any;
  isSaveClicked: boolean;
  onCollapseToggle: (...args: Array<any>) => any;
  title: string;
  usersPermissions: UsersPermissionsType;
  contractNumberReadOnlyRenderer: (value: any) => ReactElement;
};

const ContractChanges: React.FC<ContractChangesProps> = ({
  attributes,
  collapseState,
  currentLease,
  decisionOptions,
  errors,
  fields,
  fields: { name },
  isSaveClicked,
  onCollapseToggle,
  title,
  usersPermissions,
  contractNumberReadOnlyRenderer,
}: ContractChangesProps): ReactElement => {
  const handleCollapseToggle = (val) => {
    onCollapseToggle(val);
  };

  const handleAdd = () => {
    fields.push({});
  };

  const decisionReadOnlyRenderer = (value) => {
    return (
      <DecisionLink
        decision={getDecisionById(currentLease, value)}
        decisionOptions={decisionOptions}
      />
    );
  };

  const contractChangeErrors = get(errors, name);
  return (
    <ModalConsumer>
      {({ modalDispatch }) => {
        return (
          <Collapse
            className="collapse__secondary"
            defaultOpen={collapseState !== undefined ? collapseState : true}
            hasErrors={isSaveClicked && !isEmpty(contractChangeErrors)}
            headerTitle={title}
            onToggle={handleCollapseToggle}
            enableUiDataEdit
            uiDataKey={getUiDataLeaseKey(
              LeaseContractChangesFieldPaths.CONTRACT_CHANGES,
            )}
          >
            {!hasPermissions(
              usersPermissions,
              UsersPermissions.ADD_CONTRACTCHANGE,
            ) &&
              (!fields || !fields.length) && (
                <FormText>Ei sopimuksen muutoksia</FormText>
              )}
            {!!fields && !!fields.length && (
              <BoxItemContainer>
                {fields &&
                  !!fields.length &&
                  fields.map((change, index) => {
                    const handleRemove = () => {
                      modalDispatch({
                        type: ActionTypes.SHOW_CONFIRMATION_MODAL,
                        confirmationFunction: () => {
                          fields.remove(index);
                        },
                        confirmationModalButtonClassName: ButtonColors.ALERT,
                        confirmationModalButtonText:
                          ConfirmationModalTexts.DELETE_CONTRACT_CHANGE.BUTTON,
                        confirmationModalLabel:
                          ConfirmationModalTexts.DELETE_CONTRACT_CHANGE.LABEL,
                        confirmationModalTitle:
                          ConfirmationModalTexts.DELETE_CONTRACT_CHANGE.TITLE,
                      });
                    };

                    return (
                      <BoxItem key={index}>
                        <BoxContentWrapper>
                          <ActionButtonWrapper>
                            <Authorization
                              allow={hasPermissions(
                                usersPermissions,
                                UsersPermissions.DELETE_CONTRACTCHANGE,
                              )}
                            >
                              <RemoveButton
                                onClick={handleRemove}
                                title="Poista sopimuksen muutos"
                              />
                            </Authorization>
                          </ActionButtonWrapper>

                          <Row>
                            <Column small={6} medium={4} large={2}>
                              <Authorization
                                allow={isFieldAllowedToRead(
                                  attributes,
                                  LeaseContractChangesFieldPaths.SIGNING_DATE,
                                )}
                              >
                                <FormField
                                  disableTouched={isSaveClicked}
                                  fieldAttributes={getFieldAttributes(
                                    attributes,
                                    LeaseContractChangesFieldPaths.SIGNING_DATE,
                                  )}
                                  name={`${change}.signing_date`}
                                  overrideValues={{
                                    label:
                                      LeaseContractChangesFieldTitles.SIGNING_DATE,
                                  }}
                                  enableUiDataEdit
                                  uiDataKey={getUiDataLeaseKey(
                                    LeaseContractChangesFieldPaths.SIGNING_DATE,
                                  )}
                                />
                              </Authorization>
                            </Column>
                            <Column small={6} medium={4} large={2}>
                              <Authorization
                                allow={isFieldAllowedToRead(
                                  attributes,
                                  LeaseContractChangesFieldPaths.SIGN_BY_DATE,
                                )}
                              >
                                <FormField
                                  disableTouched={isSaveClicked}
                                  fieldAttributes={getFieldAttributes(
                                    attributes,
                                    LeaseContractChangesFieldPaths.SIGN_BY_DATE,
                                  )}
                                  name={`${change}.sign_by_date`}
                                  overrideValues={{
                                    label:
                                      LeaseContractChangesFieldTitles.SIGN_BY_DATE,
                                  }}
                                  enableUiDataEdit
                                  uiDataKey={getUiDataLeaseKey(
                                    LeaseContractChangesFieldPaths.SIGN_BY_DATE,
                                  )}
                                />
                              </Authorization>
                            </Column>
                            <Column small={6} medium={4} large={2}>
                              <Authorization
                                allow={isFieldAllowedToRead(
                                  attributes,
                                  LeaseContractChangesFieldPaths.FIRST_CALL_SENT,
                                )}
                              >
                                <FormField
                                  disableTouched={isSaveClicked}
                                  fieldAttributes={getFieldAttributes(
                                    attributes,
                                    LeaseContractChangesFieldPaths.FIRST_CALL_SENT,
                                  )}
                                  name={`${change}.first_call_sent`}
                                  overrideValues={{
                                    label:
                                      LeaseContractChangesFieldTitles.FIRST_CALL_SENT,
                                  }}
                                  enableUiDataEdit
                                  uiDataKey={getUiDataLeaseKey(
                                    LeaseContractChangesFieldPaths.FIRST_CALL_SENT,
                                  )}
                                />
                              </Authorization>
                            </Column>
                            <Column small={6} medium={4} large={2}>
                              <Authorization
                                allow={isFieldAllowedToRead(
                                  attributes,
                                  LeaseContractChangesFieldPaths.SECOND_CALL_SENT,
                                )}
                              >
                                <FormField
                                  disableTouched={isSaveClicked}
                                  fieldAttributes={getFieldAttributes(
                                    attributes,
                                    LeaseContractChangesFieldPaths.SECOND_CALL_SENT,
                                  )}
                                  name={`${change}.second_call_sent`}
                                  overrideValues={{
                                    label:
                                      LeaseContractChangesFieldTitles.SECOND_CALL_SENT,
                                  }}
                                  enableUiDataEdit
                                  uiDataKey={getUiDataLeaseKey(
                                    LeaseContractChangesFieldPaths.SECOND_CALL_SENT,
                                  )}
                                />
                              </Authorization>
                            </Column>
                            <Column small={6} medium={4} large={2}>
                              <Authorization
                                allow={isFieldAllowedToRead(
                                  attributes,
                                  LeaseContractChangesFieldPaths.THIRD_CALL_SENT,
                                )}
                              >
                                <FormField
                                  disableTouched={isSaveClicked}
                                  fieldAttributes={getFieldAttributes(
                                    attributes,
                                    LeaseContractChangesFieldPaths.THIRD_CALL_SENT,
                                  )}
                                  name={`${change}.third_call_sent`}
                                  overrideValues={{
                                    label:
                                      LeaseContractChangesFieldTitles.THIRD_CALL_SENT,
                                  }}
                                  enableUiDataEdit
                                  uiDataKey={getUiDataLeaseKey(
                                    LeaseContractChangesFieldPaths.THIRD_CALL_SENT,
                                  )}
                                />
                              </Authorization>
                            </Column>
                            <Column small={6} medium={4} large={2}>
                              <Authorization
                                allow={isFieldAllowedToRead(
                                  attributes,
                                  LeaseContractChangesFieldPaths.THIRD_CALL_SENT,
                                )}
                              >
                                <FormField
                                  disableTouched={isSaveClicked}
                                  fieldAttributes={getFieldAttributes(
                                    attributes,
                                    LeaseContractChangesFieldPaths.EXECUTOR,
                                  )}
                                  name={`${change}.executor`}
                                  overrideValues={{
                                    fieldType: FieldTypes.USER,
                                    label:
                                      LeaseContractChangesFieldTitles.EXECUTOR,
                                  }}
                                  enableUiDataEdit
                                  uiDataKey={getUiDataLeaseKey(
                                    LeaseContractChangesFieldPaths.EXECUTOR,
                                  )}
                                />
                              </Authorization>
                            </Column>
                          </Row>
                          <Row>
                            <Column small={6} medium={4} large={2}>
                              <Authorization
                                allow={isFieldAllowedToRead(
                                  attributes,
                                  LeaseContractChangesFieldPaths.DECISION,
                                )}
                              >
                                <FormField
                                  disableTouched={isSaveClicked}
                                  fieldAttributes={getFieldAttributes(
                                    attributes,
                                    LeaseContractChangesFieldPaths.DECISION,
                                  )}
                                  name={`${change}.decision`}
                                  readOnlyValueRenderer={
                                    decisionReadOnlyRenderer
                                  }
                                  overrideValues={{
                                    label:
                                      LeaseContractChangesFieldTitles.DECISION,
                                    options: decisionOptions,
                                  }}
                                  enableUiDataEdit
                                  uiDataKey={getUiDataLeaseKey(
                                    LeaseContractChangesFieldPaths.DECISION,
                                  )}
                                />
                              </Authorization>
                            </Column>
                            <Column small={6} medium={4} large={2}>
                              <Authorization
                                allow={isFieldAllowedToRead(
                                  attributes,
                                  LeaseContractChangesFieldPaths.CONTRACT_NUMBER,
                                )}
                              >
                                <FormField
                                  disableTouched={isSaveClicked}
                                  fieldAttributes={getFieldAttributes(
                                    attributes,
                                    LeaseContractChangesFieldPaths.CONTRACT_NUMBER,
                                  )}
                                  name={`${change}.contract_number`}
                                  readOnlyValueRenderer={
                                    contractNumberReadOnlyRenderer
                                  }
                                  overrideValues={{
                                    label:
                                      LeaseContractChangesFieldTitles.CONTRACT_NUMBER,
                                  }}
                                  enableUiDataEdit
                                  uiDataKey={getUiDataLeaseKey(
                                    LeaseContractChangesFieldPaths.CONTRACT_NUMBER,
                                  )}
                                />
                              </Authorization>
                            </Column>
                            <Column small={6} medium={8} large={8}>
                              <Authorization
                                allow={isFieldAllowedToRead(
                                  attributes,
                                  LeaseContractChangesFieldPaths.DESCRIPTION,
                                )}
                              >
                                <FormField
                                  disableTouched={isSaveClicked}
                                  fieldAttributes={getFieldAttributes(
                                    attributes,
                                    LeaseContractChangesFieldPaths.DESCRIPTION,
                                  )}
                                  name={`${change}.description`}
                                  overrideValues={{
                                    label:
                                      LeaseContractChangesFieldTitles.DESCRIPTION,
                                  }}
                                  enableUiDataEdit
                                  uiDataKey={getUiDataLeaseKey(
                                    LeaseContractChangesFieldPaths.DESCRIPTION,
                                  )}
                                />
                              </Authorization>
                            </Column>
                          </Row>
                        </BoxContentWrapper>
                      </BoxItem>
                    );
                  })}
              </BoxItemContainer>
            )}

            <Authorization
              allow={hasPermissions(
                usersPermissions,
                UsersPermissions.ADD_CONTRACTCHANGE,
              )}
            >
              <Row>
                <Column>
                  <AddButtonSecondary
                    label="Lisää sopimuksen muutos"
                    onClick={handleAdd}
                    style={{
                      marginTop: !fields.length ? 0 : undefined,
                    }}
                  />
                </Column>
              </Row>
            </Authorization>
          </Collapse>
        );
      }}
    </ModalConsumer>
  );
};
type CollateralsProps = {
  collapseState: boolean;
  errors: Record<string, any> | null | undefined;
  fields: any;
  isSaveClicked: boolean;
  onCollapseToggle: (...args: Array<any>) => any;
  title: string;
  usersPermissions: UsersPermissionsType;
};

const Collaterals: React.FC<CollateralsProps> = ({
  collapseState,
  errors,
  fields,
  fields: { name },
  isSaveClicked,
  onCollapseToggle,
  title,
  usersPermissions,
}: CollateralsProps): ReactElement => {
  const handleCollapseToggle = (val) => {
    onCollapseToggle(val);
  };

  const handleAdd = () => {
    fields.push({ property_identifiers: [undefined], form_version: 2 });
  };

  const collateralsErrors = get(errors, name);
  return (
    <ModalConsumer>
      {({ modalDispatch }) => {
        return (
          <Collapse
            className="collapse__secondary"
            defaultOpen={collapseState !== undefined ? collapseState : true}
            hasErrors={isSaveClicked && !isEmpty(collateralsErrors)}
            headerTitle={title}
            onToggle={handleCollapseToggle}
            enableUiDataEdit
            uiDataKey={getUiDataLeaseKey(
              LeaseContractCollateralsFieldPaths.COLLATRALS,
            )}
          >
            {!hasPermissions(
              usersPermissions,
              UsersPermissions.ADD_COLLATERAL,
            ) &&
              (!fields || !fields.length) && <FormText>Ei vakuuksia</FormText>}

            {!!fields.length && (
              <BoxItemContainer>
                {fields &&
                  !!fields.length &&
                  fields.map((field, index) => {
                    const handleRemove = () => {
                      modalDispatch({
                        type: ActionTypes.SHOW_CONFIRMATION_MODAL,
                        confirmationFunction: () => {
                          fields.remove(index);
                        },
                        confirmationModalButtonClassName: ButtonColors.ALERT,
                        confirmationModalButtonText:
                          ConfirmationModalTexts.DELETE_COLLATERAL.BUTTON,
                        confirmationModalLabel:
                          ConfirmationModalTexts.DELETE_COLLATERAL.LABEL,
                        confirmationModalTitle:
                          ConfirmationModalTexts.DELETE_COLLATERAL.TITLE,
                      });
                    };

                    return (
                      <CollateralEdit
                        key={index}
                        field={field}
                        onRemove={handleRemove}
                      />
                    );
                  })}
              </BoxItemContainer>
            )}

            <Authorization
              allow={hasPermissions(
                usersPermissions,
                UsersPermissions.ADD_COLLATERAL,
              )}
            >
              <Row>
                <Column>
                  <AddButtonSecondary
                    label="Lisää vakuus"
                    onClick={handleAdd}
                    style={{
                      marginTop: !fields.length ? 0 : undefined,
                    }}
                  />
                </Column>
              </Row>
            </Authorization>
          </Collapse>
        );
      }}
    </ModalConsumer>
  );
};

type Props = {
  decisionOptions: Array<Record<string, any>>;
  field: string;
  onRemove: (...args: Array<any>) => any;
  onShowContractFileModal: (...args: Array<any>) => any;
  savedContracts: Array<Record<string, any>>;
  contract: Record<string, any>;
};

const formName = FormNames.LEASE_CONTRACTS;

const ContractItemEdit: React.FC<Props> = ({
  decisionOptions,
  field,
  onRemove,
  onShowContractFileModal,
  savedContracts,
  contract,
}) => {
  const { errors } = useFormState({ subscription: { errors: true } });
  const isFetchingLeasesForContractNumbers = useAppSelector((state) =>
    getIsFetchingLeasesForContractNumbers(state),
  );
  const leasesForContractNumbers = useAppSelector((state) =>
    getLeasesForContractNumbers(state),
  );
  const attributes = useAppSelector(getAttributes);
  const currentLease = useAppSelector(getCurrentLease);
  const isSaveClicked = useAppSelector(getIsSaveClicked);
  const usersPermissions = useAppSelector(getUsersPermissions);
  const contractId = contract?.id;
  const contractNumber = useFieldValue(`${field}.contract_number`);

  const dispatch = useAppDispatch();
  const debouncedFetchLeasesForContractNumbers = useMemo(
    () =>
      debounce((contractNumber: string) => {
        dispatch(
          fetchLeasesForContractNumbers({ contract_number: contractNumber }),
        );
      }, 500),
    [dispatch],
  );

  const collateralsCollapseState = useAppSelector(
    (state) =>
      contractId &&
      getCollapseStateByKey(
        state,
        `${ViewModes.EDIT}.${formName}.${contractId}.collaterals`,
      ),
  );

  const contractCollapseState = useAppSelector(
    (state) =>
      contractId &&
      getCollapseStateByKey(
        state,
        `${ViewModes.EDIT}.${formName}.${contractId}.contract`,
      ),
  );

  const contractChangesCollapseState = useAppSelector(
    (state) =>
      contractId &&
      getCollapseStateByKey(
        state,
        `${ViewModes.EDIT}.${formName}.${contractId}.contract_changes`,
      ),
  );

  useEffect(() => {
    if (
      contractNumber &&
      (!contract || contractNumber !== contract.contract_number)
    ) {
      debouncedFetchLeasesForContractNumbers(contractNumber);
    }
    return () => {
      debouncedFetchLeasesForContractNumbers.cancel();
    };
  }, [contractNumber, contract, debouncedFetchLeasesForContractNumbers]);

  const getContractById = (id: number) =>
    id ? savedContracts.find((decision) => decision.id === id) : {};

  const getContractTitle = (
    contract: Record<string, any> | null | undefined,
  ) =>
    contract
      ? `${getLabelOfOption(typeOptions, contract.type) || "-"} ${contract.contract_number || ""}`
      : null;

  const handleCollapseToggle = (val: boolean, field: string) => {
    if (!contractId) return;
    dispatch(
      receiveCollapseStates({
        [ViewModes.EDIT]: {
          [FormNames.LEASE_CONTRACTS]: {
            [contractId]: {
              [field]: val,
            },
          },
        },
      }),
    );
  };

  const handleCollateralsCollapseToggle = (val: boolean) => {
    handleCollapseToggle(val, "collaterals");
  };

  const handleContractCollapseToggle = (val: boolean) => {
    handleCollapseToggle(val, "contract");
  };

  const handleContractChangesCollapseToggle = (val: boolean) => {
    handleCollapseToggle(val, "contract_changes");
  };

  const decisionReadOnlyRenderer = (value) => {
    return (
      <DecisionLink
        decision={getDecisionById(currentLease, value)}
        decisionOptions={decisionOptions}
      />
    );
  };

  const contractNumberReadOnlyRenderer = (value) => {
    const handleShowContractFileModal = () => {
      onShowContractFileModal(value);
    };

    return (
      <FormText>
        {value ? (
          <a
            role="button"
            tabIndex={0}
            onClick={handleShowContractFileModal}
            onKeyDown={(e: React.KeyboardEvent) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleShowContractFileModal();
              }
            }}
          >
            {value}
          </a>
        ) : (
          "-"
        )}
      </FormText>
    );
  };

  const typeOptions = getFieldOptions(
    attributes,
    LeaseContractsFieldPaths.TYPE,
  );
  const contractErrors = get(errors, field);
  const savedContract = getContractById(contractId);

  const leasesWithContractNumber = getLeasesWithContractNumber(
    leasesForContractNumbers,
  );
  return (
    <Collapse
      defaultOpen={
        contractCollapseState !== undefined ? contractCollapseState : true
      }
      hasErrors={isSaveClicked && !isEmpty(contractErrors)}
      headerSubtitles={
        savedContract && (
          <>
            <Column>
              <Authorization
                allow={isFieldAllowedToRead(
                  attributes,
                  LeaseContractsFieldPaths.SIGNING_DATE,
                )}
              >
                <CollapseHeaderSubtitle>
                  {formatDate(savedContract.signing_date) || "-"}
                </CollapseHeaderSubtitle>
              </Authorization>
            </Column>
          </>
        )
      }
      headerTitle={
        <Authorization
          allow={isFieldAllowedToRead(
            attributes,
            LeaseContractsFieldPaths.TYPE,
          )}
        >
          <>{getContractTitle(savedContract) || "-"}</>
        </Authorization>
      }
      onRemove={
        hasPermissions(usersPermissions, UsersPermissions.DELETE_CONTRACT)
          ? onRemove
          : null
      }
      onToggle={handleContractCollapseToggle}
    >
      <BoxContentWrapper>
        <Row>
          <Column small={6} medium={4} large={2}>
            <Authorization
              allow={isFieldAllowedToRead(
                attributes,
                LeaseContractsFieldPaths.TYPE,
              )}
            >
              <FormField
                disableTouched={isSaveClicked}
                fieldAttributes={getFieldAttributes(
                  attributes,
                  LeaseContractsFieldPaths.TYPE,
                )}
                name={`${field}.type`}
                overrideValues={{
                  label: LeaseContractsFieldTitles.TYPE,
                }}
                enableUiDataEdit
                uiDataKey={getUiDataLeaseKey(LeaseContractsFieldPaths.TYPE)}
              />
            </Authorization>
          </Column>
          <Column small={6} medium={4} large={4}>
            <Authorization
              allow={isFieldAllowedToRead(
                attributes,
                LeaseContractsFieldPaths.CONTRACT_NUMBER,
              )}
            >
              <>
                {contractNumber &&
                  leasesWithContractNumber &&
                  contract &&
                  contractNumber !== contract.contract_number && (
                    <WarningContainer>
                      <WarningField
                        meta={{
                          warning: "Sopimusnumero käytössä!",
                        }}
                        showWarning={true}
                      />
                    </WarningContainer>
                  )}
                {!contract && contractNumber && leasesWithContractNumber && (
                  <WarningContainer>
                    <WarningField
                      meta={{
                        warning: "Sopimusnumero käytössä!",
                      }}
                      showWarning={true}
                    />
                  </WarningContainer>
                )}
                <FormField
                  disableTouched={isSaveClicked}
                  fieldAttributes={getFieldAttributes(
                    attributes,
                    LeaseContractsFieldPaths.CONTRACT_NUMBER,
                  )}
                  name={`${field}.contract_number`}
                  readOnlyValueRenderer={contractNumberReadOnlyRenderer}
                  overrideValues={{
                    label: LeaseContractsFieldTitles.CONTRACT_NUMBER,
                  }}
                  enableUiDataEdit
                  uiDataKey={getUiDataLeaseKey(
                    LeaseContractsFieldPaths.CONTRACT_NUMBER,
                  )}
                />
              </>
            </Authorization>
          </Column>
          <Column small={6} medium={4} large={2}>
            <Authorization
              allow={isFieldAllowedToRead(
                attributes,
                LeaseContractsFieldPaths.SIGNING_DATE,
              )}
            >
              <FormField
                disableTouched={isSaveClicked}
                fieldAttributes={getFieldAttributes(
                  attributes,
                  LeaseContractsFieldPaths.SIGNING_DATE,
                )}
                name={`${field}.signing_date`}
                overrideValues={{
                  label: LeaseContractsFieldTitles.SIGNING_DATE,
                }}
                enableUiDataEdit
                uiDataKey={getUiDataLeaseKey(
                  LeaseContractsFieldPaths.SIGNING_DATE,
                )}
              />
            </Authorization>
          </Column>
        </Row>
        <Row>
          <Column small={6} medium={4} large={2}>
            <Authorization
              allow={isFieldAllowedToRead(
                attributes,
                LeaseContractsFieldPaths.SIGN_BY_DATE,
              )}
            >
              <FormField
                disableTouched={isSaveClicked}
                fieldAttributes={getFieldAttributes(
                  attributes,
                  LeaseContractsFieldPaths.SIGN_BY_DATE,
                )}
                name={`${field}.sign_by_date`}
                overrideValues={{
                  label: LeaseContractsFieldTitles.SIGN_BY_DATE,
                }}
                enableUiDataEdit
                uiDataKey={getUiDataLeaseKey(
                  LeaseContractsFieldPaths.SIGN_BY_DATE,
                )}
              />
            </Authorization>
          </Column>
          <Column small={6} medium={4} large={2}>
            <Authorization
              allow={isFieldAllowedToRead(
                attributes,
                LeaseContractsFieldPaths.FIRST_CALL_SENT,
              )}
            >
              <FormField
                disableTouched={isSaveClicked}
                fieldAttributes={getFieldAttributes(
                  attributes,
                  LeaseContractsFieldPaths.FIRST_CALL_SENT,
                )}
                name={`${field}.first_call_sent`}
                overrideValues={{
                  label: LeaseContractsFieldTitles.FIRST_CALL_SENT,
                }}
                enableUiDataEdit
                uiDataKey={getUiDataLeaseKey(
                  LeaseContractsFieldPaths.FIRST_CALL_SENT,
                )}
              />
            </Authorization>
          </Column>
          <Column small={6} medium={4} large={2}>
            <Authorization
              allow={isFieldAllowedToRead(
                attributes,
                LeaseContractsFieldPaths.SECOND_CALL_SENT,
              )}
            >
              <FormField
                disableTouched={isSaveClicked}
                fieldAttributes={getFieldAttributes(
                  attributes,
                  LeaseContractsFieldPaths.SECOND_CALL_SENT,
                )}
                name={`${field}.second_call_sent`}
                overrideValues={{
                  label: LeaseContractsFieldTitles.SECOND_CALL_SENT,
                }}
                enableUiDataEdit
                uiDataKey={getUiDataLeaseKey(
                  LeaseContractsFieldPaths.SECOND_CALL_SENT,
                )}
              />
            </Authorization>
          </Column>
          <Column small={6} medium={4} large={2}>
            <Authorization
              allow={isFieldAllowedToRead(
                attributes,
                LeaseContractsFieldPaths.THIRD_CALL_SENT,
              )}
            >
              <FormField
                disableTouched={isSaveClicked}
                fieldAttributes={getFieldAttributes(
                  attributes,
                  LeaseContractsFieldPaths.THIRD_CALL_SENT,
                )}
                name={`${field}.third_call_sent`}
                overrideValues={{
                  label: LeaseContractsFieldTitles.THIRD_CALL_SENT,
                }}
                enableUiDataEdit
                uiDataKey={getUiDataLeaseKey(
                  LeaseContractsFieldPaths.THIRD_CALL_SENT,
                )}
              />
            </Authorization>
          </Column>
        </Row>
        <Row>
          {contract
            ? contract.is_readjustment_decision && (
                <Column small={6} medium={4} large={2}>
                  <Authorization
                    allow={isFieldAllowedToRead(
                      attributes,
                      LeaseContractsFieldPaths.IS_READJUSTMENT_DECISION,
                    )}
                  >
                    <FormField
                      disableTouched={isSaveClicked}
                      fieldAttributes={getFieldAttributes(
                        attributes,
                        LeaseContractsFieldPaths.IS_READJUSTMENT_DECISION,
                      )}
                      name={`${field}.is_readjustment_decision`}
                      overrideValues={{
                        label:
                          LeaseContractsFieldTitles.IS_READJUSTMENT_DECISION,
                      }}
                      enableUiDataEdit
                      uiDataKey={getUiDataLeaseKey(
                        LeaseContractsFieldPaths.IS_READJUSTMENT_DECISION,
                      )}
                    />
                  </Authorization>
                </Column>
              )
            : null}
          <Column small={6} medium={4} large={2}>
            <Authorization
              allow={isFieldAllowedToRead(
                attributes,
                LeaseContractsFieldPaths.INSTITUTION_IDENTIFIER,
              )}
            >
              <FormField
                disableTouched={isSaveClicked}
                fieldAttributes={getFieldAttributes(
                  attributes,
                  LeaseContractsFieldPaths.INSTITUTION_IDENTIFIER,
                )}
                name={`${field}.institution_identifier`}
                overrideValues={{
                  label: LeaseContractsFieldTitles.INSTITUTION_IDENTIFIER,
                }}
                enableUiDataEdit
                uiDataKey={getUiDataLeaseKey(
                  LeaseContractsFieldPaths.INSTITUTION_IDENTIFIER,
                )}
              />
            </Authorization>
          </Column>
          <Column small={6} medium={4} large={2}>
            <Authorization
              allow={isFieldAllowedToRead(
                attributes,
                LeaseContractsFieldPaths.DECISION,
              )}
            >
              <FormField
                disableTouched={isSaveClicked}
                fieldAttributes={getFieldAttributes(
                  attributes,
                  LeaseContractsFieldPaths.DECISION,
                )}
                name={`${field}.decision`}
                readOnlyValueRenderer={decisionReadOnlyRenderer}
                overrideValues={{
                  label: LeaseContractsFieldTitles.DECISION,
                  options: decisionOptions,
                }}
                enableUiDataEdit
                uiDataKey={getUiDataLeaseKey(LeaseContractsFieldPaths.DECISION)}
              />
            </Authorization>
          </Column>
          <Column small={6} medium={4} large={2}>
            <Authorization
              allow={isFieldAllowedToRead(
                attributes,
                LeaseContractsFieldPaths.INSTITUTION_IDENTIFIER,
              )}
            >
              <>
                <FormTextTitle
                  enableUiDataEdit
                  uiDataKey={getUiDataLeaseKey(
                    LeaseContractsFieldPaths.KTJ_LINK,
                  )}
                >
                  {LeaseContractsFieldTitles.KTJ_LINK}
                </FormTextTitle>
                {savedContract && savedContract.institution_identifier ? (
                  <KtjLink
                    fileKey="vuokraoikeustodistus"
                    fileName="vuokraoikeustodistus"
                    identifier={savedContract.institution_identifier}
                    idKey="kohdetunnus"
                    label="Vuokraoikeustodistus"
                  />
                ) : (
                  <FormText>-</FormText>
                )}
              </>
            </Authorization>
          </Column>
          <Column small={6} medium={4} large={2}>
            <Authorization
              allow={isFieldAllowedToRead(
                attributes,
                LeaseContractsFieldPaths.KTJ_LINK,
              )}
            >
              <>
                <FormTextTitle>
                  {LeaseContractsFieldTitles.ENCUMBRANCE}
                </FormTextTitle>
                {savedContract && savedContract.institution_identifier ? (
                  <KtjLink
                    fileKey="rasitustodistus"
                    fileName="rasitustodistus"
                    identifier={savedContract.institution_identifier}
                    idKey="kohdetunnus"
                    label="Rasitustodistus"
                  />
                ) : (
                  <FormText>-</FormText>
                )}
              </>
            </Authorization>
          </Column>
          <Column small={6} medium={4} large={2}>
            <Authorization
              allow={isFieldAllowedToRead(
                attributes,
                LeaseContractsFieldPaths.EXECUTOR,
              )}
            >
              <FormField
                disableTouched={isSaveClicked}
                fieldAttributes={getFieldAttributes(
                  attributes,
                  LeaseContractsFieldPaths.EXECUTOR,
                )}
                name={`${field}.executor`}
                overrideValues={{
                  fieldType: FieldTypes.USER,
                  label: LeaseContractsFieldTitles.EXECUTOR,
                }}
                enableUiDataEdit
                uiDataKey={getUiDataLeaseKey(LeaseContractsFieldPaths.EXECUTOR)}
              />
            </Authorization>
          </Column>
        </Row>
        <Row>
          <Column small={12}>
            <Authorization
              allow={isFieldAllowedToRead(
                attributes,
                LeaseContractsFieldPaths.SIGNING_NOTE,
              )}
            >
              <FormField
                disableTouched={isSaveClicked}
                fieldAttributes={getFieldAttributes(
                  attributes,
                  LeaseContractsFieldPaths.SIGNING_NOTE,
                )}
                name={`${field}.signing_note`}
                overrideValues={{
                  label: LeaseContractsFieldTitles.SIGNING_NOTE,
                }}
                enableUiDataEdit
                uiDataKey={getUiDataLeaseKey(
                  LeaseContractsFieldPaths.SIGNING_NOTE,
                )}
              />
            </Authorization>
          </Column>
        </Row>
      </BoxContentWrapper>

      <Authorization
        allow={isFieldAllowedToRead(
          attributes,
          LeaseContractChangesFieldPaths.CONTRACT_CHANGES,
        )}
      >
        <FieldArray name={`${field}.contract_changes`}>
          {(fieldArrayProps) => (
            <ContractChanges
              {...fieldArrayProps}
              attributes={attributes}
              collapseState={contractChangesCollapseState}
              currentLease={currentLease}
              decisionOptions={decisionOptions}
              errors={errors}
              isSaveClicked={isSaveClicked}
              onCollapseToggle={handleContractChangesCollapseToggle}
              title={LeaseContractChangesFieldTitles.CONTRACT_CHANGES}
              usersPermissions={usersPermissions}
              contractNumberReadOnlyRenderer={contractNumberReadOnlyRenderer}
            />
          )}
        </FieldArray>
      </Authorization>

      <Authorization
        allow={isFieldAllowedToRead(
          attributes,
          LeaseContractCollateralsFieldPaths.COLLATRALS,
        )}
      >
        <FieldArray name={`${field}.collaterals`}>
          {(fieldArrayProps) => (
            <Collaterals
              {...fieldArrayProps}
              collapseState={collateralsCollapseState}
              errors={errors}
              isSaveClicked={isSaveClicked}
              onCollapseToggle={handleCollateralsCollapseToggle}
              title={LeaseContractCollateralsFieldTitles.COLLATRALS}
              usersPermissions={usersPermissions}
            />
          )}
        </FieldArray>
      </Authorization>
    </Collapse>
  );
};

export default ContractItemEdit;

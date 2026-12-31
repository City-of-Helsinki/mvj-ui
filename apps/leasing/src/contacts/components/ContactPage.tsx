import React, { useEffect, useState, useCallback, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/root/hooks";
import { useNavigate, useParams, useLocation } from "react-router";
import { Form, FormSpy } from "react-final-form";
import { isEmpty } from "lodash-es";
import Authorization from "@/components/authorization/Authorization";
import AuthorizationError from "@/components/authorization/AuthorizationError";
import ConfirmationModal from "@/components/modal/ConfirmationModal";
import ContactAuditLog from "./ContactAuditLog";
import ContactEdit from "./ContactEdit";
import ContactReadonly from "./ContactReadonly";
import ContactLeaseTable from "./ContactLeaseTable";
import ContentContainerHds from "@/components/content/ContentContainerHds";
import ControlButtonBar from "@/components/controlButtons/ControlButtonBar";
import ControlButtons from "@/components/controlButtons/ControlButtons";
import CreditDecisionTemplate from "@/creditDecision/components/CreditDecisionTemplate";
import Divider from "@/components/content/Divider";
import ErrorPage from "@/errorPage/ErrorPage";
import Loader from "@/components/loader/Loader";
import LoaderWrapper from "@/components/loader/LoaderWrapper";
import PageContainerHds from "@/components/content/PageContainerHDS";
import PageNavigationWrapper from "@/components/content/PageNavigationWrapper";
import Tabs, { getAllowedTabIndex } from "@/components/tabs/Tabs";
import TabPane from "@/components/tabs/TabPane";
import TabContent from "@/components/tabs/TabContent";
import Title from "@/components/content/Title";
import TradeRegisterTemplate from "@/tradeRegister/components/TradeRegisterTemplate";
import {
  editContact,
  fetchSingleContact,
  hideEditMode,
  initializeContactForm,
  receiveIsSaveClicked,
  receiveContactFormDirty,
  receiveSingleContact,
  showEditMode,
} from "@/contacts/slice";
import { receiveTopNavigationSettings } from "@/components/topNavigation/actions";
import {
  ConfirmationModalTexts,
  FormNames,
  Methods,
  PermissionMissingTexts,
} from "@/enums";
import {
  ContactFieldPaths,
  ContactFieldTitles,
  ContactTypes,
} from "@/contacts/enums";
import { UsersPermissions } from "@/usersPermissions/enums";
import { clearUnsavedChanges, getContactFullName } from "@/contacts/helpers";
import { getUiDataContactKey } from "@/uiData/helpers";
import {
  hasPermissions,
  getSearchQuery,
  getUrlParams,
  isMethodAllowed,
  scrollToTopPage,
  setPageTitle,
} from "@/util/helpers";
import { getRouteById, Routes } from "@/root/routes";
import {
  getCurrentContact,
  getIsEditMode,
  getIsFetching,
  getIsSingleContactNotFound,
  getIsSaveClicked,
  getIsSaving,
} from "@/contacts/selectors";
import {
  getSessionStorageItem,
  removeSessionStorageItem,
  setSessionStorageItem,
} from "@/util/storage";
import { useContactAttributes } from "@/components/attributes/ContactAttributes";
import { useUiDataList } from "@/components/uiData/UiDataListHook";
import { getUsersPermissions } from "@/usersPermissions/selectors";
import { getUserActiveServiceUnit } from "@/usersPermissions/selectors";

import type { FormApi } from "final-form";
import type { Contact, SetTabDirtyFunction } from "@/contacts/types";
import type { Methods as ContactMethods } from "types";
import type { UsersPermissions as UsersPermissionsType } from "@/usersPermissions/types";

const ContactPageView: React.FC<{
  form: FormApi<Contact>;
  handleSubmit: () => void;
  contact: Contact;
}> = ({ form, handleSubmit, contact }) => {
  const navigate = useNavigate();
  const params = useParams();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { contactMethods } = useContactAttributes();

  const [activeTab, setActiveTab] = useState(0);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
  const [timerAutoSave, setTimerAutoSave] = useState<ReturnType<
    typeof setInterval
  > | null>(null);
  const [dirtyTabs, setDirtyTabs] = useState<Set<number>>(new Set());

  const tabDirtyStateRef = useRef(new Map<number, boolean>());
  const prevContactRef = useRef<Contact | null>(null);
  const prevEditModeRef = useRef<boolean | null>(null);

  const isSaving = useAppSelector(getIsSaving);
  const isContactFormValid = form?.getState()?.valid;
  const isEditMode = useAppSelector(getIsEditMode);
  const isFetching = useAppSelector(getIsFetching);
  const isSingleContactNotFound = useAppSelector(getIsSingleContactNotFound);
  const isSaveClicked = useAppSelector(getIsSaveClicked);
  const usersPermissions = useAppSelector(getUsersPermissions);
  const userActiveServiceUnit = useAppSelector(getUserActiveServiceUnit);

  const contactId = params.contactId;

  useEffect(() => {
    const unsubscribe = form.subscribe(
      ({ dirty }) => dispatch(receiveContactFormDirty(dirty)),
      { dirty: true },
    );
    return () => {
      unsubscribe();
      dispatch(receiveContactFormDirty(false));
    };
  }, [dispatch, form]);

  const setTabDirty = useCallback<SetTabDirtyFunction>((tabId, isDirty) => {
    // Update the map with this tab's dirty state
    tabDirtyStateRef.current.set(tabId, isDirty);

    setDirtyTabs((prevDirtyTabs) => {
      const newDirtyTabs = new Set(prevDirtyTabs);
      if (isDirty) {
        newDirtyTabs.add(tabId);
      } else {
        newDirtyTabs.delete(tabId);
      }
      return newDirtyTabs;
    });
  }, []);

  const isTabDirty = useCallback((tabId: number) => {
    return tabDirtyStateRef.current.get(tabId) || false;
  }, []);

  const setContactPageTitle = useCallback(() => {
    const nameInfo = getContactFullName(contact);
    setPageTitle(`${nameInfo ? `${nameInfo} | ` : ""}Asiakas`);
  }, [contact]);

  const stopAutoSaveTimer = useCallback(() => {
    if (timerAutoSave) {
      clearInterval(timerAutoSave);
      setTimerAutoSave(null);
    }
  }, [timerAutoSave]);

  const saveUnsavedChanges = useCallback(() => {
    console.log("Auto-saving unsaved changes...");
    const isFormDirty = form?.getState()?.dirty;
    if (isFormDirty) {
      setSessionStorageItem(FormNames.CONTACT, form.getState().values);
      setSessionStorageItem("contactId", contactId);
    } else {
      removeSessionStorageItem(FormNames.CONTACT);
      removeSessionStorageItem("contactId");
    }
  }, [form, contactId]);

  const startAutoSaveTimer = useCallback(() => {
    const timer = setInterval(() => saveUnsavedChanges(), 5000);
    setTimerAutoSave(timer);
    return timer;
  }, [saveUnsavedChanges]);

  const handleLeavePage = useCallback(
    (e) => {
      if (form?.getState()?.dirty && isEditMode) {
        e.preventDefault();
        // Legacy support for older browsers
        e.returnValue = true;
      }
    },
    [form, isEditMode],
  );

  const handlePopState = useCallback(() => {
    const query = getUrlParams(location.search);
    const tab = query.tab ? Number(query.tab) : 0;
    // Set correct active tab on back/forward button press
    setActiveTab(tab);
  }, [location.search]);

  useEffect(() => {
    const query = getUrlParams(location.search);
    setContactPageTitle();
    dispatch(receiveIsSaveClicked(false));
    dispatch(
      receiveTopNavigationSettings({
        linkUrl: getRouteById(Routes.CONTACTS),
        pageTitle: "Asiakkaat",
        showSearch: false,
      }),
    );
    if (query.tab) {
      setActiveTab(Number(query.tab));
    }

    dispatch(hideEditMode());
    window.addEventListener("popstate", handlePopState);

    return () => {
      if (
        location.pathname !== `${getRouteById(Routes.CONTACTS)}/${contactId}`
      ) {
        clearUnsavedChanges();
      }

      stopAutoSaveTimer();
      dispatch(receiveSingleContact({} as Contact));
      dispatch(hideEditMode());
      window.removeEventListener("popstate", handlePopState);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    dispatch(hideEditMode());
    dispatch(fetchSingleContact(Number(contactId)));
  }, [contactId, dispatch]);

  useEffect(() => {
    if (form?.getState()?.dirty && isEditMode) {
      window.addEventListener("beforeunload", handleLeavePage);

      return () => {
        window.removeEventListener("beforeunload", handleLeavePage);
      };
    }
  }, [form, isEditMode, handleLeavePage]);

  useEffect(() => {
    const prevContact = prevContactRef.current;
    setContactPageTitle();
    const storedContactId = getSessionStorageItem("contactId");
    const hasUnsavedChanges =
      storedContactId && Number(contactId) === Number(storedContactId);
    if (
      !isEmpty(contact) &&
      hasUnsavedChanges &&
      (prevContact === null || isEmpty(prevContact))
    ) {
      setIsRestoreModalOpen(true);
    }
    prevContactRef.current = contact;
  }, [contact, contactId, setContactPageTitle]);

  useEffect(() => {
    const wasEditMode = prevEditModeRef.current;

    // Update ref with current value for next render
    prevEditModeRef.current = isEditMode;
    if (wasEditMode === true && !isEditMode) {
      stopAutoSaveTimer();
      clearUnsavedChanges();
    }
  }, [isEditMode, stopAutoSaveTimer]);

  useEffect(() => {
    scrollToTopPage();
  }, [activeTab]);

  const cancelRestoreUnsavedChanges = useCallback(() => {
    clearUnsavedChanges();
    setIsRestoreModalOpen(false);
  }, []);

  const restoreUnsavedChanges = useCallback(() => {
    dispatch(showEditMode());
    if (form) {
      form.reset(contact);

      setTimeout(() => {
        const storedContactFormValues: Partial<Contact> = getSessionStorageItem(
          FormNames.CONTACT,
        );
        if (storedContactFormValues) {
          form.batch(() => {
            Object.entries(storedContactFormValues).forEach(
              ([field, value]) => {
                form.change(field as keyof Contact, value);
              },
            );
          });
        }
        startAutoSaveTimer();
      }, 20);
    }
    setIsRestoreModalOpen(false);
  }, [form, contact, dispatch, startAutoSaveTimer]);

  const copyContact = useCallback(() => {
    const contactCopy = { ...contact, id: undefined };
    // Move the copied contact to redux state to persist it
    // when navigating to the new contact page
    dispatch(initializeContactForm(contactCopy));
    dispatch(hideEditMode());
    clearUnsavedChanges();
    return navigate({
      pathname: getRouteById(Routes.CONTACT_NEW),
      search: location.search,
    });
  }, [contact, dispatch, navigate, location.search]);

  const handleBack = useCallback(() => {
    const query = getUrlParams(location.search);
    delete query.tab;
    return navigate({
      pathname: `${getRouteById(Routes.CONTACTS)}`,
      search: getSearchQuery(query),
    });
  }, [navigate, location.search]);

  const handleTabClick = useCallback(
    (tabId) => {
      const query = getUrlParams(location.search);
      setActiveTab(tabId);
      query.tab = tabId;
      return navigate({ ...location, search: getSearchQuery(query) });
    },
    [navigate, location],
  );

  const cancelChanges = useCallback(() => {
    dispatch(hideEditMode());
  }, [dispatch]);

  const saveChanges = useCallback(() => {
    dispatch(receiveIsSaveClicked(true));
    handleSubmit();
  }, [handleSubmit, dispatch]);

  const showEditModeHandler = useCallback(() => {
    dispatch(receiveIsSaveClicked(false));
    if (form) {
      form.reset(contact);
    }
    dispatch(showEditMode());
    startAutoSaveTimer();
  }, [form, contact, dispatch, startAutoSaveTimer]);

  const isServiceUnitSameAsActiveServiceUnit = useCallback(() => {
    return userActiveServiceUnit?.id === contact?.service_unit?.id;
  }, [userActiveServiceUnit, contact]);

  const nameInfo = getContactFullName(contact);

  if (isFetching) {
    return (
      <PageContainerHds>
        <Loader isLoading={true} />
      </PageContainerHds>
    );
  }

  if (isSingleContactNotFound) return <ErrorPage />;

  if (!contactMethods) return null;
  if (!isMethodAllowed(contactMethods, Methods.GET))
    return (
      <PageContainerHds>
        <AuthorizationError text={PermissionMissingTexts.CONTACT} />
      </PageContainerHds>
    );

  const tabs = [
    {
      label: "Perustiedot",
      allow: true,
      isDirty: isTabDirty(0),
      hasError: isSaveClicked && !isContactFormValid,
    },
    {
      label: "Kaupparekisteri",
      allow:
        hasPermissions(usersPermissions, UsersPermissions.VIEW_INVOICE) &&
        !!contact.business_id &&
        contact.type !== ContactTypes.PERSON,
    },
    {
      label: "Asiakastieto",
      allow: hasPermissions(
        usersPermissions,
        UsersPermissions.VIEW_CREDITDECISION,
      ),
    },
    {
      label: "Muutoshistoria",
      allow: hasPermissions(usersPermissions, UsersPermissions.VIEW_CONTACT),
    },
  ];
  const effectiveTab = getAllowedTabIndex(activeTab, tabs);
  const selectedTabIndex =
    effectiveTab >= 0
      ? tabs.slice(0, effectiveTab).filter((tab) => tab.allow).length
      : -1;

  return (
    <>
      <PageNavigationWrapper>
        <ControlButtonBar
          buttonComponent={
            <FormSpy subscription={{ valid: true }}>
              {/* Save button needs valid state */}
              {({ valid }) => {
                return (
                  <ControlButtons
                    allowCopy={
                      isMethodAllowed(contactMethods, Methods.POST) &&
                      isServiceUnitSameAsActiveServiceUnit()
                    }
                    allowEdit={
                      isMethodAllowed(contactMethods, Methods.PATCH) &&
                      isServiceUnitSameAsActiveServiceUnit()
                    }
                    isCopyDisabled={false}
                    isEditMode={isEditMode}
                    isSaveDisabled={isSaveClicked || !valid}
                    onCancel={cancelChanges}
                    onCopy={copyContact}
                    onEdit={showEditModeHandler}
                    onSave={saveChanges}
                    showCommentButton={false}
                    showCopyButton={true}
                  />
                );
              }}
            </FormSpy>
          }
          infoComponent={<h1>{nameInfo}</h1>}
          onBack={handleBack}
        />
        <Tabs
          active={effectiveTab}
          isEditMode={isEditMode}
          tabs={tabs}
          onTabClick={handleTabClick}
        />
      </PageNavigationWrapper>
      <PageContainerHds hasTabs>
        {isSaving && (
          <LoaderWrapper className="overlay-wrapper">
            <Loader isLoading={isSaving} />
          </LoaderWrapper>
        )}
        <Authorization allow={isMethodAllowed(contactMethods, Methods.PATCH)}>
          <ConfirmationModal
            confirmButtonLabel={ConfirmationModalTexts.RESTORE_CHANGES.BUTTON}
            isOpen={isRestoreModalOpen}
            label={ConfirmationModalTexts.RESTORE_CHANGES.LABEL}
            onCancel={cancelRestoreUnsavedChanges}
            onClose={cancelRestoreUnsavedChanges}
            onSave={restoreUnsavedChanges}
            title={ConfirmationModalTexts.RESTORE_CHANGES.TITLE}
          />
        </Authorization>

        <ContactPageContent
          form={form}
          activeTab={effectiveTab}
          selectedTabIndex={selectedTabIndex}
          setTabDirty={setTabDirty}
          isEditMode={isEditMode}
          contact={contact}
          contactId={contactId}
          contactMethods={contactMethods}
          usersPermissions={usersPermissions}
        ></ContactPageContent>
      </PageContainerHds>
    </>
  );
};

const ContactPageContent: React.FC<{
  form: FormApi<Contact>;
  setTabDirty: SetTabDirtyFunction;
  activeTab: number;
  selectedTabIndex: number;
  isEditMode: boolean;
  contact: Contact;
  contactId: string;
  contactMethods: ContactMethods;
  usersPermissions: UsersPermissionsType;
}> = ({
  form,
  setTabDirty,
  activeTab,
  selectedTabIndex,
  isEditMode,
  contact,
  contactId,
  contactMethods,
  usersPermissions,
}) => {
  return (
    <TabContent active={activeTab} selectedIndex={selectedTabIndex}>
      <TabPane>
        <ContentContainerHds>
          <Title
            enableUiDataEdit={isEditMode}
            uiDataKey={getUiDataContactKey(ContactFieldPaths.BASIC_INFO)}
          >
            {ContactFieldTitles.BASIC_INFO}
          </Title>
          <Divider />
          {isEditMode ? (
            <Authorization
              allow={isMethodAllowed(contactMethods, Methods.PATCH)}
              errorComponent={
                <AuthorizationError text={PermissionMissingTexts.GENERAL} />
              }
            >
              <ContactEdit
                form={form}
                tabId={activeTab}
                setTabDirty={setTabDirty}
              />
            </Authorization>
          ) : (
            <ContactReadonly contact={contact} />
          )}
          <ContactLeaseTable contact={contact} />
        </ContentContainerHds>
      </TabPane>

      <TabPane>
        <ContentContainerHds>
          <Authorization
            allow={hasPermissions(
              usersPermissions,
              UsersPermissions.VIEW_INVOICE,
            )}
            errorComponent={
              <AuthorizationError text={PermissionMissingTexts.GENERAL} />
            }
          >
            {!!contact.business_id && contact.type !== ContactTypes.PERSON && (
              <>
                <Title
                  enableUiDataEdit={isEditMode}
                  uiDataKey={getUiDataContactKey(
                    ContactFieldPaths.TRADE_REGISTER,
                  )}
                >
                  {ContactFieldTitles.TRADE_REGISTER}
                </Title>
                <Divider />
                <TradeRegisterTemplate businessId={contact.business_id} />
              </>
            )}
          </Authorization>
        </ContentContainerHds>
      </TabPane>

      <TabPane>
        <ContentContainerHds>
          <Authorization
            allow={hasPermissions(
              usersPermissions,
              UsersPermissions.VIEW_CREDITDECISION,
            )}
            errorComponent={
              <AuthorizationError text={PermissionMissingTexts.GENERAL} />
            }
          >
            <>
              <Title
                enableUiDataEdit={isEditMode}
                uiDataKey={getUiDataContactKey(
                  ContactFieldPaths.CREDIT_DECISION,
                )}
              >
                {ContactFieldTitles.CREDIT_DECISION}
              </Title>
              <Divider />
              <CreditDecisionTemplate
                contactType={contact.type}
                contactId={contactId}
              />
            </>
          </Authorization>
        </ContentContainerHds>
      </TabPane>

      <TabPane>
        <ContentContainerHds>
          <Authorization
            allow={hasPermissions(
              usersPermissions,
              UsersPermissions.VIEW_CONTACT,
            )}
            errorComponent={
              <AuthorizationError text={PermissionMissingTexts.GENERAL} />
            }
          >
            <>
              <Title
                enableUiDataEdit={isEditMode}
                uiDataKey={getUiDataContactKey(ContactFieldPaths.AUDIT_LOG)}
              >
                {ContactFieldTitles.AUDIT_LOG}
              </Title>
              <Divider />
              <ContactAuditLog contactId={contactId} />
            </>
          </Authorization>
        </ContentContainerHds>
      </TabPane>
    </TabContent>
  );
};

const ContactPage: React.FC = () => {
  // Fetch ui data and attributes if needed
  useUiDataList();
  const dispatch = useAppDispatch();
  const contact = useAppSelector(getCurrentContact);

  const handleFormSubmit = useCallback(
    (values: Contact) => {
      dispatch(editContact(values));
    },
    [dispatch],
  );

  return (
    <Form
      onSubmit={handleFormSubmit}
      initialValues={contact}
      keepDirtyOnReinitialize={true}
    >
      {({ form, handleSubmit }) => (
        <ContactPageView
          contact={contact}
          form={form}
          handleSubmit={handleSubmit}
        />
      )}
    </Form>
  );
};

export default ContactPage;

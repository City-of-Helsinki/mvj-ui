import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createForm } from "final-form";
import arrayMutators from "final-form-arrays";
import { Breadcrumb, Notification, NotificationSize } from "hds-react";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import LandUseNotFoundPage from "@/landUse/components/LandUseNotFoundPage";
import {
  approvePaymentSchedule,
  getBilling,
  getCollaterals,
  getCompensations,
  getContracts,
  getDecisions,
  getMonitoring,
  getParties,
  getPaymentSchedule,
  rejectPaymentSchedule,
  returnPaymentScheduleToDraft,
  submitPaymentSchedule,
  updateCompensations,
  updateCollaterals,
  updateContracts,
  updateDecisions,
  updatePaymentSchedule,
  updateParties,
  updateSummary,
  getSummary,
  getUserPermissions,
} from "@/landUse/api/landUseApi";
import { DEFAULT_KOROTUSKERROIN } from "@/landUse/constants";
import { useCalculateActivePageSection } from "@/landUse/hooks/useCalculateActivePageSection";
import {
  getTocScrollTarget,
  TableOfContentsProvider,
} from "@/landUse/hooks/useTableOfContents";
import {
  INVOICE_ITEM_TYPES,
  INVOICE_STATUSES,
  type Invoice,
  type InvoiceItem,
} from "@/landUse/options";
import { parseLandUseNumericValueOrZero } from "@/landUse/utils/number";
import { areAllInvoicesInScheduleSent } from "@/landUse/utils/invoiceReview";
import { getLanduseApiErrorMessage } from "@/landUse/api/fetchClient";
import {
  showLanduseApiErrorNotification,
  showLanduseInfoNotification,
  showLanduseSuccessNotification,
} from "@/landUse/notifications/notificationService";
import type {
  SectionEntry,
  SideNavigationTab,
} from "@/landUse/components/SideNavigation";
import { SideNavigation } from "@/landUse/components/SideNavigation";
import {
  LandUseCollaterals,
  type LandUseCollateralsFormValues,
} from "@/landUse/components/tabs/LandUseCollaterals";
import {
  calculateMaankayttokorvausYhteensa,
  LandUseCompensations,
  type LandUseCompensationsFormValues,
} from "@/landUse/components/tabs/LandUseCompensations";
import {
  LandUseContracts,
  type LandUseContractsFormValues,
} from "@/landUse/components/tabs/LandUseContracts";
import {
  LandUseDecisions,
  type LandUseDecisionsFormValues,
} from "@/landUse/components/tabs/LandUseDecisions";
import {
  LandUseBilling,
  type LandUseBillingFormValues,
  type BillingParty,
  type BillingSchedule,
} from "@/landUse/components/tabs/LandUseBilling";
import {
  LandUsePaymentSchedule,
  type PaymentScheduleEntry,
  type LandUsePaymentScheduleFormValues,
} from "@/landUse/components/tabs/LandUsePaymentSchedule";
import {
  LandUseMonitoring,
  type LandUseMonitoringFormValues,
} from "@/landUse/components/tabs/LandUseMonitoring";
import {
  LandUseParties,
  type LandUsePartiesFormValues,
} from "@/landUse/components/tabs/LandUseParties";
import {
  LandUseSummary,
  type LandUseSummaryFormValues,
} from "@/landUse/components/tabs/LandUseSummary";

interface FormState {
  dirty: boolean;
  valid: boolean;
}

export type FormKey =
  | "summary"
  | "parties"
  | "compensations"
  | "collaterals"
  | "monitoring"
  | "decisions"
  | "contracts"
  | "paymentSchedule"
  | "billing";

interface TabConfig {
  label: string;
  queryKey: FormKey;
  hasForm: boolean;
  formKey?: FormKey;
}

const TABS_CONFIG: TabConfig[] = [
  {
    label: "Perustiedot",
    queryKey: "summary",
    hasForm: true,
    formKey: "summary",
  },
  {
    label: "Osapuolet",
    queryKey: "parties",
    hasForm: true,
    formKey: "parties",
  },
  {
    label: "Korvaukset",
    queryKey: "compensations",
    hasForm: true,
    formKey: "compensations",
  },
  {
    label: "Vakuustarve",
    queryKey: "collaterals",
    hasForm: true,
    formKey: "collaterals",
  },
  {
    label: "Päätökset",
    queryKey: "decisions",
    hasForm: true,
    formKey: "decisions",
  },
  {
    label: "Sopimukset ja vakuudet",
    queryKey: "contracts",
    hasForm: true,
    formKey: "contracts",
  },
  {
    label: "Maksusuunnitelmat",
    queryKey: "paymentSchedule",
    hasForm: true,
    formKey: "paymentSchedule",
  },
  {
    label: "Laskutus ja reskontra",
    queryKey: "billing",
    hasForm: true,
    formKey: "billing",
  },
  {
    label: "Valvonta",
    queryKey: "monitoring",
    hasForm: true,
    formKey: "monitoring",
  },
];

const TAB_QUERY_PARAM = "tab";

const TAB_PERMISSIONS: Record<FormKey, string[]> = {
  summary: ["landuseagreement"],
  parties: ["tab_parties"],
  compensations: ["tab_compensation", "tab_sites"],
  collaterals: ["landuseagreement"],
  monitoring: ["landuseagreement"],
  decisions: ["tab_decisions"],
  contracts: ["tab_contracts"],
  paymentSchedule: ["tab_payment_schedules"],
  billing: ["tab_invoices"],
};

const getTabQueryKeyFromIndex = (tabIndex: number): string => {
  return TABS_CONFIG[tabIndex]?.queryKey ?? TABS_CONFIG[0].queryKey;
};

const getTabIndexFromQueryKey = (queryKey: string): number => {
  return TABS_CONFIG.findIndex((tab) => tab.queryKey === queryKey);
};

const getActiveTabFromSearch = (search: string): number => {
  const tabValue = new URLSearchParams(search).get(TAB_QUERY_PARAM);

  if (!tabValue) {
    return 0;
  }

  const tabIndexFromKey = getTabIndexFromQueryKey(tabValue);
  if (tabIndexFromKey >= 0) {
    return tabIndexFromKey;
  }

  const tabIndex = Number(tabValue);

  if (
    Number.isInteger(tabIndex) &&
    tabIndex >= 0 &&
    tabIndex < TABS_CONFIG.length
  ) {
    return tabIndex;
  }

  return 0;
};

export const calculatePaidMaankayttokorvaus = (
  invoices: Pick<Invoice, "status" | "invoiceItems">[],
) => {
  const isMaankayttokorvausItem = (item: InvoiceItem) =>
    item.itemType === INVOICE_ITEM_TYPES.MAANKAYTTOKORVAUS;

  return invoices
    .filter((invoice) => invoice.status === INVOICE_STATUSES.PAID)
    .flatMap((invoice) => invoice.invoiceItems ?? [])
    .filter(isMaankayttokorvausItem)
    .reduce(
      (sum, item) =>
        sum + parseLandUseNumericValueOrZero(item.amountExcludingVat),
      0,
    );
};

// Initial form state
const initialFormState: FormState = { dirty: false, valid: true };

const LandUseDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const agreementId = id ?? "";
  const [activeTab, setActiveTab] = useState(() =>
    getActiveTabFromSearch(location.search),
  );
  const [isEditMode, setIsEditMode] = useState(false);
  const [isSaveClicked, setIsSaveClicked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [sectionEntries, setSectionEntries] = useState<SectionEntry[]>([]);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const permissionsQuery = useQuery({
    queryKey: ["land-use", "user-permissions"],
    queryFn: getUserPermissions,
  });
  const hasPermission = (codename: string) =>
    permissionsQuery.isSuccess &&
    permissionsQuery.data.permissions.some(
      (permission) =>
        permission.app === "landuse" && permission.codename === codename,
    );
  const canViewTab = (key: FormKey) =>
    TAB_PERMISSIONS[key].every((permission) =>
      hasPermission(`view_${permission}`),
    );
  const canChangeTab = (key: FormKey) =>
    TAB_PERMISSIONS[key].every((permission) =>
      hasPermission(`change_${permission}`),
    );
  const canEdit = TABS_CONFIG.some(
    (tab) => canViewTab(tab.queryKey) && canChangeTab(tab.queryKey),
  );

  useCalculateActivePageSection(
    contentRef,
    sectionEntries.map((entry) => entry.id),
    setActiveSectionId,
  );

  /** Form state tracking for each tab.
   * Is necessary, because react-final-form's FormApi's dirty state is unreliable:
   * Whenever user navigates to a different tab, the form fields are unregistered,
   * and final-form's dirty state resets to false.
   * Apparently final-form requires all the fields to be registered at the same
   * time for dirty state to work, which is not possible with our tabbed UI.
   */
  const [formStates, setFormStates] = useState<Record<string, FormState>>({
    summary: { ...initialFormState },
    parties: { ...initialFormState },
    compensations: { ...initialFormState },
    collaterals: { ...initialFormState },
    monitoring: { ...initialFormState },
    decisions: { ...initialFormState },
    contracts: { ...initialFormState },
    paymentSchedule: { ...initialFormState },
    billing: { ...initialFormState },
  });

  const resetFormStates = () => {
    setFormStates((prev) => {
      const newState: Record<string, FormState> = {};
      Object.keys(prev).forEach((key) => {
        newState[key] = initialFormState;
      });
      return newState;
    });
  };

  const markFormSaved = (formKey: FormKey) => {
    setFormStates((previous) => ({
      ...previous,
      [formKey]: { ...initialFormState },
    }));
  };

  const summaryQuery = useQuery({
    queryKey: ["land-use", agreementId, "summary"],
    queryFn: () => getSummary(agreementId),
    enabled: Boolean(agreementId) && hasPermission("view_landuseagreement"),
    refetchOnWindowFocus: false,
  });

  const canLoadAgreementData = Boolean(agreementId) && summaryQuery.isSuccess;

  const isAgreementMissing =
    summaryQuery.isError &&
    (summaryQuery.error as { status?: number }).status === 404;

  const partiesQuery = useQuery({
    queryKey: ["land-use", agreementId, "parties"],
    queryFn: () => getParties(agreementId),
    enabled: canLoadAgreementData && canViewTab("parties"),
    refetchOnWindowFocus: false,
  });

  const compensationsQuery = useQuery({
    queryKey: ["land-use", agreementId, "compensations"],
    queryFn: () => getCompensations(agreementId),
    enabled: canLoadAgreementData && canViewTab("compensations"),
    refetchOnWindowFocus: false,
  });

  const collateralsQuery = useQuery({
    queryKey: ["land-use", agreementId, "collaterals"],
    queryFn: () => getCollaterals(agreementId),
    enabled: canLoadAgreementData && canViewTab("collaterals"),
    refetchOnWindowFocus: false,
  });

  const monitoringQuery = useQuery({
    queryKey: ["land-use", agreementId, "monitoring"],
    queryFn: () => getMonitoring(agreementId),
    enabled: canLoadAgreementData && canViewTab("monitoring"),
    refetchOnWindowFocus: false,
  });

  const decisionsQuery = useQuery({
    queryKey: ["land-use", agreementId, "decisions"],
    queryFn: () => getDecisions(agreementId),
    enabled: canLoadAgreementData && canViewTab("decisions"),
    refetchOnWindowFocus: false,
  });

  const contractsQuery = useQuery({
    queryKey: ["land-use", agreementId, "contracts"],
    queryFn: () => getContracts(agreementId),
    enabled: canLoadAgreementData && canViewTab("contracts"),
    refetchOnWindowFocus: false,
  });

  const paymentScheduleQuery = useQuery({
    queryKey: ["land-use", agreementId, "paymentSchedule"],
    queryFn: () => getPaymentSchedule(agreementId),
    enabled: canLoadAgreementData && canViewTab("paymentSchedule"),
    refetchOnWindowFocus: false,
  });

  const billingQuery = useQuery({
    queryKey: ["land-use", agreementId, "billing"],
    queryFn: () => getBilling(agreementId),
    enabled: canLoadAgreementData && canViewTab("billing"),
    refetchOnWindowFocus: false,
  });

  // Create form APIs using useMemo to ensure stable references
  const summaryFormApi = useMemo(
    () =>
      createForm<LandUseSummaryFormValues>({
        onSubmit: () => {}, // Submitted in LanduseDetailPage.handleSaveClick
        mutators: { ...arrayMutators },
      }),
    [],
  );

  const partiesFormApi = useMemo(
    () =>
      createForm<LandUsePartiesFormValues>({
        onSubmit: () => {}, // Submitted in LanduseDetailPage.handleSaveClick
        mutators: { ...arrayMutators },
      }),
    [],
  );

  const compensationsFormApi = useMemo(
    () =>
      createForm<LandUseCompensationsFormValues>({
        onSubmit: () => {}, // Submitted in LanduseDetailPage.handleSaveClick
        mutators: { ...arrayMutators },
      }),
    [],
  );

  const collateralsFormApi = useMemo(
    () =>
      createForm<LandUseCollateralsFormValues>({
        onSubmit: () => {}, // Submitted in LanduseDetailPage.handleSaveClick
        mutators: { ...arrayMutators },
      }),
    [],
  );

  const monitoringFormApi = useMemo(
    () =>
      createForm<LandUseMonitoringFormValues>({
        onSubmit: () => {}, // Submitted in LanduseDetailPage.handleSaveClick
        mutators: { ...arrayMutators },
      }),
    [],
  );

  const decisionsFormApi = useMemo(
    () =>
      createForm<LandUseDecisionsFormValues>({
        onSubmit: () => {}, // Submitted in LanduseDetailPage.handleSaveClick
        mutators: { ...arrayMutators },
      }),
    [],
  );

  const contractsFormApi = useMemo(
    () =>
      createForm<LandUseContractsFormValues>({
        onSubmit: () => {}, // Submitted in LanduseDetailPage.handleSaveClick
        mutators: { ...arrayMutators },
      }),
    [],
  );

  const paymentScheduleFormApi = useMemo(
    () =>
      createForm<LandUsePaymentScheduleFormValues>({
        onSubmit: () => {}, // Submitted in LanduseDetailPage.handleSaveClick
        mutators: { ...arrayMutators },
      }),
    [],
  );

  const billingFormApi = useMemo(
    () =>
      createForm<LandUseBillingFormValues>({
        onSubmit: () => {}, // Submitted in LanduseDetailPage.handleSaveClick
        mutators: { ...arrayMutators },
      }),
    [],
  );

  // Collection of all form APIs for easy iteration
  const formApis = useMemo(
    () => ({
      summary: summaryFormApi,
      parties: partiesFormApi,
      compensations: compensationsFormApi,
      collaterals: collateralsFormApi,
      monitoring: monitoringFormApi,
      decisions: decisionsFormApi,
      contracts: contractsFormApi,
      paymentSchedule: paymentScheduleFormApi,
      billing: billingFormApi,
    }),
    [
      summaryFormApi,
      partiesFormApi,
      compensationsFormApi,
      collateralsFormApi,
      monitoringFormApi,
      decisionsFormApi,
      contractsFormApi,
      paymentScheduleFormApi,
      billingFormApi,
    ],
  );

  // Subscribe to form state changes
  useEffect(() => {
    const unsubscribes: (() => void)[] = [];

    Object.entries(formApis).forEach(([key, formApi]) => {
      const unsubscribe = formApi.subscribe(
        (state) => {
          setFormStates((prev) => ({
            ...prev,
            [key]: {
              dirty: (prev[key]?.dirty ?? false) || state.dirty,
              valid: state.valid,
            },
          }));
        },
        { dirty: true, valid: true },
      );
      unsubscribes.push(unsubscribe);
    });

    return () => {
      unsubscribes.forEach((unsubscribe) => unsubscribe());
    };
  }, [formApis]);

  useEffect(() => {
    if (summaryQuery.data) {
      summaryFormApi.initialize(summaryQuery.data);
    }
  }, [summaryFormApi, summaryQuery.data, agreementId]);

  useEffect(() => {
    if (partiesQuery.data) {
      partiesFormApi.initialize(partiesQuery.data);
    }
  }, [
    partiesFormApi,
    partiesQuery.data,
    partiesQuery.dataUpdatedAt,
    agreementId,
  ]);

  useEffect(() => {
    if (compensationsQuery.data) {
      compensationsFormApi.initialize({
        ...compensationsQuery.data,
        // Initializing the calculated value here is necessary to avoid
        // dirtying the initial form state.
        maankayttokorvausYhteensa: calculateMaankayttokorvausYhteensa(
          compensationsQuery.data,
        ),
      });
    }
  }, [
    compensationsFormApi,
    compensationsQuery.data,
    compensationsQuery.dataUpdatedAt,
    agreementId,
  ]);

  useEffect(() => {
    if (collateralsQuery.data) {
      collateralsFormApi.initialize(collateralsQuery.data);
    }
  }, [collateralsFormApi, collateralsQuery.data, agreementId]);

  useEffect(() => {
    if (monitoringQuery.data) {
      monitoringFormApi.initialize(monitoringQuery.data);
    }
  }, [
    monitoringFormApi,
    monitoringQuery.data,
    monitoringQuery.dataUpdatedAt,
    agreementId,
  ]);

  useEffect(() => {
    if (decisionsQuery.data) {
      decisionsFormApi.initialize(decisionsQuery.data);
    }
  }, [
    decisionsFormApi,
    decisionsQuery.data,
    decisionsQuery.dataUpdatedAt,
    agreementId,
  ]);

  useEffect(() => {
    if (contractsQuery.data) {
      contractsFormApi.initialize(contractsQuery.data);
    }
  }, [
    contractsFormApi,
    contractsQuery.data,
    contractsQuery.dataUpdatedAt,
    agreementId,
  ]);

  useEffect(() => {
    if (paymentScheduleQuery.data) {
      paymentScheduleFormApi.initialize(paymentScheduleQuery.data);
    }
  }, [
    paymentScheduleFormApi,
    paymentScheduleQuery.data,
    paymentScheduleQuery.dataUpdatedAt,
    agreementId,
  ]);

  useEffect(() => {
    if (billingQuery.data) {
      billingFormApi.initialize(billingQuery.data);
    }
  }, [
    billingFormApi,
    billingQuery.data,
    billingQuery.dataUpdatedAt,
    agreementId,
  ]);

  // Check if any form is dirty
  const isAnyFormDirty = useCallback(() => {
    return Object.values(formStates).some((state) => state.dirty);
  }, [formStates]);

  // Check if all forms are valid
  const areAllFormsValid = useCallback(() => {
    return Object.values(formStates).every((state) => state.valid);
  }, [formStates]);

  // Unsaved changes warning on page unload
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isAnyFormDirty()) {
        e.preventDefault();
        e.returnValue = "";
        return "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isAnyFormDirty]);

  const handleEditClick = () => {
    if (!canEdit) return;
    setIsEditMode(true);
  };

  const handleSetTabDirty = useCallback((formKey: FormKey) => {
    setFormStates((prev) => ({
      ...prev,
      [formKey]: {
        dirty: true,
        valid: prev[formKey]?.valid ?? true,
      },
    }));
  }, []);

  const summaryMutation = useMutation({
    mutationFn: (values: LandUseSummaryFormValues) =>
      updateSummary(agreementId, values),
    onSuccess: (data) => {
      summaryFormApi.initialize(data);
      queryClient.setQueryData(["land-use", agreementId, "summary"], data);
      queryClient.invalidateQueries({ queryKey: ["land-use", "list"] });
      queryClient.invalidateQueries({
        queryKey: ["land-use", agreementId, "paymentSchedule"],
      });
    },
  });

  const partiesMutation = useMutation({
    mutationFn: (values: LandUsePartiesFormValues) =>
      updateParties(agreementId, values),
    onSuccess: (data) => {
      queryClient.setQueryData(["land-use", agreementId, "parties"], data);
    },
  });

  const compensationsMutation = useMutation({
    mutationFn: (values: LandUseCompensationsFormValues) =>
      updateCompensations(agreementId, values),
    onSuccess: (data) => {
      queryClient.setQueryData(
        ["land-use", agreementId, "compensations"],
        data,
      );
    },
  });

  const decisionsMutation = useMutation({
    mutationFn: (values: LandUseDecisionsFormValues) =>
      updateDecisions(agreementId, values),
    onSuccess: (data) => {
      queryClient.setQueryData(["land-use", agreementId, "decisions"], data);
    },
  });

  const contractsMutation = useMutation({
    mutationFn: (values: LandUseContractsFormValues) =>
      updateContracts(agreementId, values),
    onSuccess: (data) => {
      queryClient.setQueryData(["land-use", agreementId, "contracts"], data);
    },
  });

  const paymentScheduleMutation = useMutation({
    mutationFn: (values: LandUsePaymentScheduleFormValues) =>
      updatePaymentSchedule(agreementId, values),
    onSuccess: (data) => {
      queryClient.setQueryData(
        ["land-use", agreementId, "paymentSchedule"],
        data,
      );
    },
  });

  const collateralsMutation = useMutation({
    mutationFn: (values: LandUseCollateralsFormValues) =>
      updateCollaterals(agreementId, values),
    onSuccess: (data) => {
      collateralsFormApi.initialize(data);
      queryClient.setQueryData(["land-use", agreementId, "collaterals"], data);
    },
  });

  const handleSaveClick = async () => {
    if (isSaving) {
      return;
    }
    setIsSaveClicked(true);

    if (!agreementId) {
      return;
    }

    // Check if all forms are valid
    if (!areAllFormsValid()) {
      console.log("Some forms have validation errors");
      return;
    }

    setIsSaving(true);
    let hasSavedChanges = false;
    try {
      if (canChangeTab("summary") && formStates.summary?.dirty) {
        await summaryMutation.mutateAsync(
          summaryFormApi.getState().values as LandUseSummaryFormValues,
        );
        markFormSaved("summary");
        hasSavedChanges = true;
      }
      if (canChangeTab("parties") && formStates.parties?.dirty) {
        await partiesMutation.mutateAsync(
          partiesFormApi.getState().values as LandUsePartiesFormValues,
        );
        markFormSaved("parties");
        hasSavedChanges = true;
      }
      if (canChangeTab("compensations") && formStates.compensations?.dirty) {
        await compensationsMutation.mutateAsync(
          compensationsFormApi.getState()
            .values as LandUseCompensationsFormValues,
        );
        markFormSaved("compensations");
        hasSavedChanges = true;
      }
      if (canChangeTab("decisions") && formStates.decisions?.dirty) {
        await decisionsMutation.mutateAsync(
          decisionsFormApi.getState().values as LandUseDecisionsFormValues,
        );
        markFormSaved("decisions");
        hasSavedChanges = true;
      }
      if (canChangeTab("contracts") && formStates.contracts?.dirty) {
        await contractsMutation.mutateAsync(
          contractsFormApi.getState().values as LandUseContractsFormValues,
        );
        markFormSaved("contracts");
        hasSavedChanges = true;
      }
      if (
        canChangeTab("paymentSchedule") &&
        formStates.paymentSchedule?.dirty
      ) {
        await paymentScheduleMutation.mutateAsync(
          paymentScheduleFormApi.getState()
            .values as LandUsePaymentScheduleFormValues,
        );
        markFormSaved("paymentSchedule");
        hasSavedChanges = true;
      }
      if (canChangeTab("collaterals") && formStates.collaterals?.dirty) {
        await collateralsMutation.mutateAsync(
          collateralsFormApi.getState().values as LandUseCollateralsFormValues,
        );
        markFormSaved("collaterals");
        hasSavedChanges = true;
      }
      setIsSaveClicked(false);
      setIsEditMode(false);
      if (hasSavedChanges) {
        showLanduseSuccessNotification("Tallennus onnistui.");
      } else {
        showLanduseInfoNotification("Ei muutoksia.");
      }
    } catch (error) {
      showLanduseApiErrorNotification(error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscardClick = () => {
    // Reset all forms to their initial values
    Object.values(formApis).forEach((formApi) => {
      formApi.reset();
    });

    setIsSaveClicked(false);
    setIsEditMode(false);
    resetFormStates();
  };

  useEffect(() => {
    const tabFromSearch = getActiveTabFromSearch(location.search);
    setActiveTab((prevActiveTab) =>
      prevActiveTab === tabFromSearch ? prevActiveTab : tabFromSearch,
    );
  }, [location.search]);

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const tabFromUrl = searchParams.get(TAB_QUERY_PARAM);
    const activeTabQueryKey = getTabQueryKeyFromIndex(activeTab);

    if (tabFromUrl === activeTabQueryKey) {
      return;
    }

    searchParams.set(TAB_QUERY_PARAM, activeTabQueryKey);
    const search = searchParams.toString();
    navigate({ search: search ? `?${search}` : "" }, { replace: true });
  }, [activeTab, location.search, navigate]);

  const handleTabClick = useCallback((tabIndex: number) => {
    setActiveTab(tabIndex);
    window.scrollTo({ top: 0, left: 0 });
  }, []);

  // Reset the active section highlight whenever the mounted tab changes.
  // Tabs publish their own entries through the table-of-contents context.
  useEffect(() => {
    setActiveSectionId(null);
  }, [activeTab]);

  const handleTocClick = useCallback((id: string) => {
    const target = document.getElementById(id);
    if (target) {
      getTocScrollTarget(target).scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      setActiveSectionId(id);
    }
  }, []);

  const sideNavigationTabs: SideNavigationTab[] = TABS_CONFIG.map(
    (tabConfig) => {
      const formState = tabConfig.formKey
        ? formStates[tabConfig.formKey]
        : null;
      return {
        label: tabConfig.label,
        disabled: !canViewTab(tabConfig.queryKey),
        isDirty: formState?.dirty ?? false,
        hasError: isSaveClicked && formState ? !formState.valid : false,
      };
    },
  );

  if (isAgreementMissing) {
    return (
      <LandUseNotFoundPage
        agreementId={agreementId}
        onBackToList={() => navigate("/")}
      />
    );
  }

  const pageError = permissionsQuery.isError
    ? getLanduseApiErrorMessage(permissionsQuery.error)
    : permissionsQuery.isSuccess && !hasPermission("view_landuseagreement")
      ? "Ei käyttöoikeutta maankäyttösopimukseen."
      : summaryQuery.isError
        ? getLanduseApiErrorMessage(summaryQuery.error)
        : null;

  if (!pageError && summaryQuery.isPending) {
    return (
      <div className="landuse-detail">
        <div className="landuse-detail__content">Ladataan...</div>
      </div>
    );
  }

  const sitesWithAmVelvoite = (compensationsQuery.data?.sites ?? []).filter(
    (site) => site.amVelvoite === true,
  );

  const activeParties =
    ((partiesFormApi.getState().values as LandUsePartiesFormValues)?.parties ??
      partiesQuery.data?.parties) ||
    [];

  const billingParties: BillingParty[] = activeParties.map((activeParty) => ({
    id: activeParty.id,
    party: {
      details: {
        name: activeParty.party.details?.name,
        partyType: activeParty.party.details?.partyType,
        streetAddress: activeParty.party.details?.streetAddress,
        city: activeParty.party.details?.city,
        postalCode: activeParty.party.details?.postalCode,
        ...(activeParty.party.details?.partyType === "company" &&
        "businessId" in activeParty.party.details
          ? { businessId: activeParty.party.details?.businessId }
          : {}),
      },
    },
    billingDetails: {
      ovtCode: activeParty.billingDetails?.ovtCode,
      reference: activeParty.billingDetails?.reference,
      sapCustomerNumber: activeParty.billingDetails?.sapCustomerNumber,
    },
    ...(activeParty.invoiceRecipient
      ? {
          invoiceRecipient: {
            details: {
              name: activeParty.invoiceRecipient?.details?.name,
              partyType: activeParty.invoiceRecipient?.details?.partyType,
              streetAddress:
                activeParty.invoiceRecipient?.details?.streetAddress,
              city: activeParty.invoiceRecipient?.details?.city,
              postalCode: activeParty.invoiceRecipient?.details?.postalCode,
              ...(activeParty.invoiceRecipient?.details?.partyType ===
                "company" &&
              "businessId" in activeParty.invoiceRecipient.details
                ? {
                    businessId:
                      activeParty.invoiceRecipient?.details?.businessId,
                  }
                : {}),
            },
          },
        }
      : {}),
  }));

  const billingPaymentSchedules: PaymentScheduleEntry[] =
    (
      paymentScheduleFormApi.getState()
        .values as LandUsePaymentScheduleFormValues
    ).paymentSchedules ??
    paymentScheduleQuery.data?.paymentSchedules ??
    [];

  const handleSendToInvoicing = async (schedule: PaymentScheduleEntry) => {
    if (isSaving || !canChangeTab("paymentSchedule") || !schedule.id) return;
    setIsSaving(true);
    try {
      const values = paymentScheduleFormApi.getState()
        .values as LandUsePaymentScheduleFormValues;
      await paymentScheduleMutation.mutateAsync(values);
      markFormSaved("paymentSchedule");
      await submitPaymentSchedule(schedule.id);
      setIsEditMode(false);
      showLanduseSuccessNotification(
        "Maksusuunnitelma lähetetty tarkastettavaksi.",
      );
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["land-use", agreementId, "paymentSchedule"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["land-use", agreementId, "billing"],
        }),
      ]);
    } catch (error) {
      showLanduseApiErrorNotification(error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReturnScheduleToDraft = async (
    schedule: PaymentScheduleEntry,
  ): Promise<void> => {
    if (isSaving || !canChangeTab("paymentSchedule") || !schedule.id) return;
    setIsSaving(true);
    try {
      await returnPaymentScheduleToDraft(schedule.id);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["land-use", agreementId, "paymentSchedule"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["land-use", agreementId, "billing"],
        }),
      ]);
      showLanduseSuccessNotification(
        "Maksusuunnitelma palautettu luonnokseksi.",
      );
    } catch (error) {
      showLanduseApiErrorNotification(error);
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeclineSchedule = async (
    schedule: BillingSchedule,
    rejectedReason: string,
  ) => {
    if (isSaving || !hasPermission("approve_paymentschedule")) return;
    setIsSaving(true);
    try {
      await rejectPaymentSchedule(schedule.id, rejectedReason);
      showLanduseSuccessNotification("Maksusuunnitelma hylätty.");
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["land-use", agreementId, "paymentSchedule"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["land-use", agreementId, "billing"],
        }),
      ]);
    } catch (error) {
      showLanduseApiErrorNotification(error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAcceptSchedule = async (schedule: BillingSchedule) => {
    if (isSaving || !hasPermission("approve_paymentschedule")) return;
    setIsSaving(true);
    try {
      await approvePaymentSchedule(schedule.id);
      showLanduseSuccessNotification("Maksusuunnitelma hyväksytty.");
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["land-use", agreementId, "paymentSchedule"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["land-use", agreementId, "billing"],
        }),
      ]);
    } catch (error) {
      showLanduseApiErrorNotification(error);
    } finally {
      setIsSaving(false);
    }
  };

  const renderActiveTabPanel = () => {
    const activeTabKey = TABS_CONFIG[activeTab]?.queryKey;
    if (!activeTabKey || !canViewTab(activeTabKey)) return null;
    const isCurrentTabEditable =
      isEditMode &&
      canChangeTab(activeTabKey) &&
      (activeTabKey === "summary" ||
        activeTabKey === "parties" ||
        activeTabKey === "compensations" ||
        activeTabKey === "decisions" ||
        activeTabKey === "collaterals" ||
        activeTabKey === "contracts" ||
        activeTabKey === "paymentSchedule");
    switch (activeTabKey) {
      case "summary":
        return (
          <LandUseSummary
            form={summaryFormApi}
            isEditMode={isCurrentTabEditable}
          />
        );
      case "parties":
        return (
          <LandUseParties
            form={partiesFormApi}
            isEditMode={isCurrentTabEditable}
          />
        );
      case "compensations":
        return (
          <LandUseCompensations
            form={compensationsFormApi}
            isEditMode={isCurrentTabEditable}
            onSetTabDirty={handleSetTabDirty}
          />
        );
      case "collaterals":
        return (
          <LandUseCollaterals
            form={collateralsFormApi}
            isEditMode={isCurrentTabEditable}
            sites={sitesWithAmVelvoite}
            perushinta={compensationsQuery.data?.perushinta}
            compensationsRowsBySiteId={
              compensationsQuery.data?.perustietotaulukkoRowsBySiteId ?? {}
            }
            maankayttokorvausYhteensa={
              parseLandUseNumericValueOrZero(
                compensationsQuery.data?.rahakorvaus,
              ) +
              parseLandUseNumericValueOrZero(
                compensationsQuery.data?.maakorvaus,
              ) +
              parseLandUseNumericValueOrZero(
                compensationsQuery.data?.muuKorvaus,
              )
            }
          />
        );
      case "decisions":
        return (
          <LandUseDecisions
            form={decisionsFormApi}
            isEditMode={isCurrentTabEditable}
            parties={activeParties}
          />
        );
      case "contracts":
        return (
          <LandUseContracts
            form={contractsFormApi}
            isEditMode={isCurrentTabEditable}
            parties={activeParties}
            decisions={decisionsQuery.data?.decisions}
          />
        );
      case "monitoring":
        return (
          <LandUseMonitoring
            form={monitoringFormApi}
            isEditMode={false}
            sites={sitesWithAmVelvoite}
            perushinta={compensationsQuery.data?.perushinta}
            compensationsRowsBySiteId={
              compensationsQuery.data?.perustietotaulukkoRowsBySiteId ?? {}
            }
            korotuskerroin={
              collateralsQuery.data?.korotuskerroin != null
                ? parseLandUseNumericValueOrZero(
                    collateralsQuery.data.korotuskerroin,
                  )
                : DEFAULT_KOROTUSKERROIN
            }
            maankayttokorvausYhteensa={
              parseLandUseNumericValueOrZero(
                compensationsQuery.data?.rahakorvaus,
              ) +
              parseLandUseNumericValueOrZero(
                compensationsQuery.data?.maakorvaus,
              ) +
              parseLandUseNumericValueOrZero(
                compensationsQuery.data?.muuKorvaus,
              ) -
              calculatePaidMaankayttokorvaus(billingQuery.data?.invoices ?? [])
            }
            onSetTabDirty={handleSetTabDirty}
          />
        );
      case "paymentSchedule":
        return (
          <LandUsePaymentSchedule
            form={paymentScheduleFormApi}
            isEditMode={isCurrentTabEditable}
            canSubmitSchedules={isCurrentTabEditable}
            parties={activeParties}
            contracts={
              (contractsFormApi.getState().values as LandUseContractsFormValues)
                ?.contracts ??
              contractsQuery.data?.contracts ??
              []
            }
            asemakaavanNumero={
              ((summaryFormApi.getState().values as LandUseSummaryFormValues)
                ?.asemakaavanNumero ??
                summaryQuery.data?.asemakaavanNumero) ||
              ""
            }
            asemakaavanLainvoimaisuusPvm={
              ((summaryFormApi.getState().values as LandUseSummaryFormValues)
                ?.asemakaavanLainvoimaisuusPvm ??
                summaryQuery.data?.asemakaavanLainvoimaisuusPvm) ||
              ""
            }
            agreementIdentifier={agreementId}
            preparers={summaryQuery.data?.valmistelijat}
            onSendToInvoicing={handleSendToInvoicing}
            onReturnToDraft={handleReturnScheduleToDraft}
          />
        );
      case "billing":
        return (
          <LandUseBilling
            form={billingFormApi}
            canReviewSchedules={
              isEditMode && hasPermission("approve_paymentschedule")
            }
            parties={billingParties}
            paymentSchedules={billingPaymentSchedules
              .filter(
                (schedule): schedule is PaymentScheduleEntry & { id: string } =>
                  Boolean(schedule.id),
              )
              .map((schedule) => ({
                id: schedule.id,
                recipientPartyIndex: schedule.recipientPartyIndex,
                status: schedule.status,
                billTextPreview: schedule.billTextPreview,
                allInstallmentInvoicesSent:
                  areAllInvoicesInScheduleSent(schedule),
                installments: schedule.installments
                  .filter((installment) => !installment.invoice)
                  .map((installment) => ({
                    id: installment.id,
                    recipientPartyIndex: installment.recipientPartyIndex,
                    installmentNumber: installment.installmentNumber,
                    installmentTotal: installment.installmentTotal,
                    dueDate: installment.dueDate,
                    type: installment.type,
                    items: installment.items,
                  })),
              }))}
            onAcceptSchedule={handleAcceptSchedule}
            onDeclineSchedule={handleDeclineSchedule}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="landuse-detail">
      <div className="landuse-detail__body">
        <SideNavigation
          title={summaryQuery?.data?.identifier}
          tabs={sideNavigationTabs}
          activeTab={activeTab}
          onTabClick={handleTabClick}
          tocEntries={sectionEntries}
          activeTocId={activeSectionId}
          onTocClick={handleTocClick}
          isEditMode={isEditMode}
          isSaving={isSaving}
          canEdit={canEdit && !pageError && summaryQuery.isSuccess}
          onEditClick={handleEditClick}
          onSaveClick={handleSaveClick}
          onDiscardClick={handleDiscardClick}
        />

        <div className="landuse-detail__main">
          <Breadcrumb
            aria-label="Breadcrumb"
            list={[
              { title: "Maanvuokrausjärjestelmä", path: "/" },
              { title: "Maankäyttösopimukset", path: "/maankayttosopimukset" },
              { title: summaryQuery?.data?.identifier, path: "" },
            ]}
          />
          {pageError && (
            <Notification
              type="error"
              size={NotificationSize.Large}
              label="Tietojen lataaminen epäonnistui"
            >
              {pageError}
            </Notification>
          )}
          <TableOfContentsProvider setEntries={setSectionEntries}>
            <div ref={contentRef}>{!pageError && renderActiveTabPanel()}</div>
          </TableOfContentsProvider>
        </div>
      </div>
    </div>
  );
};

export default LandUseDetailPage;

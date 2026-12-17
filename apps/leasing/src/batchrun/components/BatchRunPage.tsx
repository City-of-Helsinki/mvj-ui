import React, { memo, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/root/hooks";
import { useNavigate, useLocation } from "react-router";
import { isEmpty } from "lodash-es";
import AuthorizationError from "@/components/authorization/AuthorizationError";
import ContentContainer from "@/components/content/ContentContainer";
import Divider from "@/components/content/Divider";
import FullWidthContainer from "@/components/content/FullWidthContainer";
import PageContainer from "@/components/content/PageContainer";
import PageNavigationWrapper from "@/components/content/PageNavigationWrapper";
import JobRuns from "@/batchrun/components/JobRuns";
import Loader from "@/components/loader/Loader";
import ScheduledJobs from "@/batchrun/components/ScheduledJobs";
import Tabs, { getAllowedTabIndex } from "@/components/tabs/Tabs";
import TabContent from "@/components/tabs/TabContent";
import TabPane from "@/components/tabs/TabPane";
import Title from "@/components/content/Title";
import { receiveTopNavigationSettings } from "@/components/topNavigation/actions";
import { PermissionMissingTexts } from "@/enums";
import { UsersPermissions } from "@/usersPermissions/enums";
import {
  getSearchQuery,
  getUrlParams,
  hasPermissions,
  setPageTitle,
} from "@/util/helpers";
import { getRouteById, Routes } from "@/root/routes";
import {
  getIsFetching as getIsFetchingUsersPermissions,
  getUsersPermissions,
} from "@/usersPermissions/selectors";

const BatchJobsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { search } = location;
  const { tab } = getUrlParams(search);
  const activeTab = tab != null ? Number(tab) : 0;

  const isFetchingUsersPermissions = useAppSelector(
    getIsFetchingUsersPermissions,
  );
  const usersPermissions = useAppSelector(getUsersPermissions);

  useEffect(() => {
    setPageTitle("Eräajot");
    dispatch(
      receiveTopNavigationSettings({
        linkUrl: getRouteById(Routes.BATCH_RUN),
        pageTitle: "Eräajot",
        showSearch: false,
      }),
    );
  }, [dispatch]);

  const handleTabClick = (tab: number) => {
    return navigate({
      ...location,
      search: getSearchQuery({ tab }),
    });
  };

  if (isFetchingUsersPermissions)
    return (
      <PageContainer>
        <Loader isLoading={true} />
      </PageContainer>
    );
  if (isEmpty(usersPermissions)) return null;
  if (
    !hasPermissions(usersPermissions, UsersPermissions.VIEW_JOBRUN) &&
    !hasPermissions(usersPermissions, UsersPermissions.VIEW_SCHEDULEDJOB)
  )
    return (
      <PageContainer>
        <AuthorizationError text={PermissionMissingTexts.BATCHRUN} />
      </PageContainer>
    );
  const tabs = [
    { label: "Ajot", allow: true },
    { label: "Ajastukset", allow: true },
  ];
  const effectiveTab = getAllowedTabIndex(activeTab, tabs);
  return (
    <FullWidthContainer>
      <PageNavigationWrapper>
        <Tabs active={effectiveTab} tabs={tabs} onTabClick={handleTabClick} />
      </PageNavigationWrapper>

      <PageContainer hasTabs>
        <TabContent active={effectiveTab}>
          <TabPane>
            <ContentContainer>
              <Title>Ajot</Title>
              <Divider />

              <JobRuns />
            </ContentContainer>
          </TabPane>

          <TabPane>
            <ContentContainer>
              <Title>Ajastukset</Title>
              <Divider />

              <ScheduledJobs />
            </ContentContainer>
          </TabPane>
        </TabContent>
      </PageContainer>
    </FullWidthContainer>
  );
};

export default memo(BatchJobsPage);

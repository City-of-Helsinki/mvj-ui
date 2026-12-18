import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { get } from "lodash-es";
import { useAppDispatch, useAppSelector } from "@/root/hooks";
import { setNavigate } from "@/root/navigationService";
import { ActionTypes, ModalConsumer, ModalProvider } from "@/app/ModalContext";
import ApiErrorModal from "@/api/ApiErrorModal";
import ConfirmationModal from "@/components/modal/ConfirmationModal";
import Loader from "@/components/loader/Loader";
import NotificationCenter from "@/components/notification/NotificationCenter";
import useAuth from "@/auth/useAuth";
import LoginPage from "@shared/login/LoginPage";
import SideMenu from "@/components/sideMenu/SideMenu";
import TopNavigation from "@/components/topNavigation/TopNavigation";
import PageNavigationContext from "@/components/content/PageNavigationContext";
import PageOverlayContext from "@/components/content/PageOverlayContext";
import { Routes, getRouteById } from "@/root/routes";
import { clearError } from "@/api/slice";
import { getError } from "@/api/selectors";
import useActiveServiceUnitSync from "@/usersPermissions/useActiveServiceUnitSync";
import {
  getLinkUrl,
  getPageTitle,
  getShowSearch,
} from "@/components/topNavigation/selectors";
import {
  getUserGroups,
  getUserActiveServiceUnit,
  getUserServiceUnits,
} from "@/usersPermissions/selectors";
import "@/main.scss";

const url = window.location.toString();
const IS_DEVELOPMENT_URL = url.includes("ninja") || url.includes("localhost");
type Props = {
  children: JSX.Element;
};

const App: React.FC<Props> = ({ children }) => {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const [displaySideMenu, setDisplaySideMenu] = useState(false);
  const [displayUserGroups, setDisplayUserGroups] = useState(false);
  const [pageNavigationTarget, setPageNavigationTarget] =
    useState<HTMLDivElement | null>(null);
  const [pageOverlayTarget, setPageOverlayTarget] =
    useState<HTMLElement | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const redirectPath = `${location.pathname}${location.search}${location.hash}`;
  const {
    canRenderProtectedApp,
    apiTokenFailed,
    authenticatedUser,
    login,
    logout,
  } = useAuth(redirectPath);
  const navigate = useNavigate();

  const apiError = useAppSelector(getError);
  const linkUrl = useAppSelector(getLinkUrl);
  const pageTitle = useAppSelector(getPageTitle);
  const showSearch = useAppSelector(getShowSearch);
  const userGroups = useAppSelector(getUserGroups);
  const userServiceUnits = useAppSelector(getUserServiceUnits);
  const userActiveServiceUnit = useAppSelector(getUserActiveServiceUnit);

  useEffect(() => {
    setNavigate(navigate);
  }, [navigate]);

  useActiveServiceUnitSync();

  const handleLogin = () => {
    setIsLoggingIn(true);
    login(redirectPath);
  };

  const toggleSideMenu = () => {
    setDisplaySideMenu(!displaySideMenu);
  };

  const toggleDisplayUserGroups = () => {
    setDisplayUserGroups(!displayUserGroups);
  };

  const handleDismissErrorModal = () => {
    dispatch(clearError());
  };

  const appStyle = IS_DEVELOPMENT_URL ? "app-dev" : "app";

  if (!canRenderProtectedApp) {
    return (
      <div className={appStyle}>
        <NotificationCenter />

        <ApiErrorModal
          data={apiError}
          isOpen={Boolean(apiError)}
          handleDismiss={handleDismissErrorModal}
        />

        <LoginPage
          buttonDisabled={isLoggingIn}
          onLoginClick={handleLogin}
          error={
            apiTokenFailed
              ? {
                  label: "Käyttöoikeuksien haku epäonnistui",
                  message:
                    "Yritä kirjautua uudelleen tai ota yhteyttä ylläpitoon.",
                }
              : undefined
          }
        />
        <Loader isLoading={isLoggingIn} />

        {location.pathname === getRouteById(Routes.CALLBACK) && children}
      </div>
    );
  }

  return (
    <ModalProvider>
      <ModalConsumer>
        {({
          isConfirmationModalOpen,
          confirmationFunction,
          confirmationModalButtonClassName,
          confirmationModalButtonText,
          confirmationModalLabel,
          confirmationModalTitle,
          modalDispatch,
        }) => {
          const handleConfirmation = () => {
            confirmationFunction?.();
            handleHideConfirmationModal();
          };

          const handleHideConfirmationModal = () => {
            modalDispatch({
              type: ActionTypes.HIDE_CONFIRMATION_MODAL,
            });
          };

          return (
            <div className={appStyle}>
              <ApiErrorModal
                data={apiError}
                isOpen={Boolean(apiError)}
                handleDismiss={handleDismissErrorModal}
              />

              <ConfirmationModal
                confirmButtonClassName={confirmationModalButtonClassName}
                confirmButtonLabel={confirmationModalButtonText}
                isOpen={isConfirmationModalOpen}
                label={confirmationModalLabel}
                onCancel={handleHideConfirmationModal}
                onClose={handleHideConfirmationModal}
                onSave={handleConfirmation}
                title={confirmationModalTitle || ""}
              />

              <NotificationCenter />

              <div className="app__navigation-stack">
                <header className="app__header" ref={setPageOverlayTarget}>
                  <TopNavigation
                    isMenuOpen={displaySideMenu}
                    linkUrl={linkUrl}
                    onLogout={logout}
                    pageTitle={pageTitle}
                    showSearch={showSearch}
                    toggleSideMenu={toggleSideMenu}
                    toggleDisplayUserGroups={toggleDisplayUserGroups}
                    displayUserGroups={displayUserGroups}
                    username={get(authenticatedUser, "profile.name")}
                    userServiceUnits={userServiceUnits}
                    userActiveServiceUnit={userActiveServiceUnit}
                  />

                  {displayUserGroups && (
                    <div id="user-groups" className="app__usergroup-list">
                      <strong>Käyttäjäryhmät ja palvelukokonaisuudet</strong>
                      {userGroups &&
                        userGroups.length > 1 &&
                        userGroups.map((group) => {
                          return (
                            <p className="usergroup-list-item" key={group}>
                              {group}
                            </p>
                          );
                        })}
                    </div>
                  )}
                  <SideMenu
                    isOpen={displaySideMenu}
                    onLinkClick={toggleSideMenu}
                  />
                </header>
                <div ref={setPageNavigationTarget} />
              </div>

              <main className="app__content">
                <div className="wrapper">
                  <PageNavigationContext.Provider value={pageNavigationTarget}>
                    <PageOverlayContext.Provider value={pageOverlayTarget}>
                      {children}
                    </PageOverlayContext.Provider>
                  </PageNavigationContext.Provider>
                </div>
              </main>
            </div>
          );
        }}
      </ModalConsumer>
    </ModalProvider>
  );
};

export default App;

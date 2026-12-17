import React, { useEffect, useRef, useState } from "react";
import classNames from "classnames";
import { Link, useLocation, useNavigate } from "react-router";
import { IconAngleDown, IconMenuDots, IconSize } from "hds-react";
import { ActionTypes, ModalConsumer } from "@/app/ModalContext";
import SearchInput from "@/components/inputs/SearchInput";
import UserServiceUnitSelectInput from "@/components/inputs/UserServiceUnitSelectInput";
import { ConfirmationModalTexts } from "@/enums";
import { ButtonColors } from "@/components/enums";
import { hasAnyPageDirtyForms } from "@/util/forms";
import { getSearchQuery, getUrlParams } from "@/util/helpers";
import { getRouteById, Routes } from "@/root/routes";

import type {
  UserServiceUnit,
  UserServiceUnits,
} from "@/usersPermissions/types";

type Props = {
  isMenuOpen: boolean;
  linkUrl: string;
  onLogout: (...args: Array<any>) => any;
  pageTitle: string;
  showSearch: boolean;
  toggleSideMenu: (...args: Array<any>) => any;
  toggleDisplayUserGroups: () => void;
  displayUserGroups: boolean;
  userActiveServiceUnit: UserServiceUnit;
  userServiceUnits: UserServiceUnits;
  username: string;
};
const TopNavigation = ({
  isMenuOpen,
  linkUrl,
  pageTitle,
  showSearch,
  toggleSideMenu,
  toggleDisplayUserGroups,
  displayUserGroups,
  userActiveServiceUnit,
  userServiceUnits,
  username,
  onLogout,
}: Props) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState(
    () => getUrlParams(location.search).search || "",
  );
  const previousPathname = useRef(location.pathname);

  useEffect(() => {
    if (previousPathname.current !== location.pathname) {
      previousPathname.current = location.pathname;
      setSearch(getUrlParams(location.search).search || "");
    }
  }, [location.pathname, location.search]);

  const handleSearchChange = (e: any) => {
    setSearch(e.target.value);
  };
  const moveSearchPage = () => {
    if (search) {
      const query = {
        search: search,
      };
      return navigate({
        pathname: getRouteById(Routes.LEASES),
        search: getSearchQuery(query),
      });
    }
  };

  return (
    <ModalConsumer>
      {({ modalDispatch }) => {
        const handleLinkClick = (e: any) => {
          const hasDirtyPages = hasAnyPageDirtyForms();

          if (hasDirtyPages) {
            const target = e.target;
            e.preventDefault();
            modalDispatch({
              type: ActionTypes.SHOW_CONFIRMATION_MODAL,
              confirmationFunction: () => {
                const relativeUrl = target.href.replace(
                  window.location.origin,
                  "",
                );
                navigate(relativeUrl);
              },
              confirmationModalButtonClassName: ButtonColors.ALERT,
              confirmationModalButtonText:
                ConfirmationModalTexts.CANCEL_CHANGES.BUTTON,
              confirmationModalLabel:
                ConfirmationModalTexts.CANCEL_CHANGES.LABEL,
              confirmationModalTitle:
                ConfirmationModalTexts.CANCEL_CHANGES.TITLE,
            });
          }
        };

        const handleSearch = () => {
          const hasDirtyPages = hasAnyPageDirtyForms();

          if (hasDirtyPages) {
            modalDispatch({
              type: ActionTypes.SHOW_CONFIRMATION_MODAL,
              confirmationFunction: () => {
                moveSearchPage();
              },
              confirmationModalButtonClassName: ButtonColors.ALERT,
              confirmationModalButtonText:
                ConfirmationModalTexts.CANCEL_CHANGES.BUTTON,
              confirmationModalLabel:
                ConfirmationModalTexts.CANCEL_CHANGES.LABEL,
              confirmationModalTitle:
                ConfirmationModalTexts.CANCEL_CHANGES.TITLE,
            });
          } else {
            moveSearchPage();
          }
        };

        const handleSearchKeyUp = (e: any) => {
          if (e.key === "Enter") {
            handleSearch();
          }
        };

        const handleLogout = () => {
          const hasDirtyPages = hasAnyPageDirtyForms();

          if (hasDirtyPages) {
            modalDispatch({
              type: ActionTypes.SHOW_CONFIRMATION_MODAL,
              confirmationFunction: () => {
                onLogout();
              },
              confirmationModalButtonClassName: ButtonColors.ALERT,
              confirmationModalButtonText:
                ConfirmationModalTexts.CANCEL_CHANGES.BUTTON,
              confirmationModalLabel:
                ConfirmationModalTexts.CANCEL_CHANGES.LABEL,
              confirmationModalTitle:
                ConfirmationModalTexts.CANCEL_CHANGES.TITLE,
            });
          } else {
            onLogout();
          }
        };

        return (
          <div className="top-navigation">
            <div className="top-navigation__left-wrapper">
              <button
                type="button"
                className={classNames("top-navigation__title_button", {
                  "is-open": isMenuOpen,
                })}
                onClick={toggleSideMenu}
                aria-label="Avaa tai sulje päävalikko"
                aria-expanded={isMenuOpen}
                aria-controls="main-navigation"
              >
                <span>Maanvuokrausjärjestelmä</span>
                <IconAngleDown
                  className="top-navigation__menu-icon"
                  size={IconSize.Large}
                  aria-hidden="true"
                />
              </button>
              <Link
                className="page-title"
                onClick={handleLinkClick}
                to={linkUrl || ""}
              >
                {pageTitle}
              </Link>
            </div>
            <div className="top-navigation__right-wrapper">
              {!!showSearch && (
                <div className="search">
                  <SearchInput
                    onChange={handleSearchChange}
                    onKeyUp={handleSearchKeyUp}
                    onSubmit={handleSearch}
                    value={search}
                  />
                </div>
              )}

              {!!userServiceUnits?.length && userActiveServiceUnit && (
                <div className="user-service-unit">
                  {userServiceUnits.length > 1 ? (
                    <UserServiceUnitSelectInput
                      userServiceUnits={userServiceUnits}
                      userActiveServiceUnit={userActiveServiceUnit}
                    />
                  ) : (
                    <div className="user-service-unit-text">
                      <div className="service-unit-label">
                        Oma palvelukokonaisuus
                      </div>
                      <div className="service-unit-name">
                        {userActiveServiceUnit.name}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="username-wrapper">
                <p className="username">
                  {username}{" "}
                  <button
                    type="button"
                    className={"user-group-button"}
                    onClick={toggleDisplayUserGroups}
                    aria-label="Käyttäjäryhmät ja palvelukokonaisuudet"
                    aria-expanded={displayUserGroups}
                    aria-controls={
                      displayUserGroups ? "user-groups" : undefined
                    }
                  >
                    <IconMenuDots color="white" size={IconSize.ExtraSmall} />
                  </button>{" "}
                </p>
                <button className="logout-link" onClick={handleLogout}>
                  Kirjaudu ulos
                </button>
              </div>
            </div>
          </div>
        );
      }}
    </ModalConsumer>
  );
};

export default TopNavigation;

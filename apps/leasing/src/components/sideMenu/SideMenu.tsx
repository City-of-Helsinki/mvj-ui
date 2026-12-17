import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import classnames from "classnames";
import { isEmpty } from "lodash-es";
import Authorization from "@/components/authorization/Authorization";
import Loader from "@/components/loader/Loader";
import LoaderWrapper from "@/components/loader/LoaderWrapper";
import SubMenu from "@/components/sideMenu/SubMenu";
import { ActionTypes, ModalConsumer } from "@/app/ModalContext";
import { ConfirmationModalTexts } from "@/enums";
import { ButtonColors } from "@/components/enums";
import { UsersPermissions } from "@/usersPermissions/enums";
import { hasAnyPageDirtyForms } from "@/util/forms";
import { hasPermissions } from "@/util/helpers";
import { getRouteById, Routes } from "@/root/routes";
import { useAppDispatch, useAppSelector } from "@/root/hooks";
import { fetchUsersPermissions } from "@/usersPermissions/slice";
import {
  getIsFetching,
  getUsersPermissions,
} from "@/usersPermissions/selectors";
import { FLAG_LANDUSE } from "@/featureFlags";
type OwnProps = {
  isOpen: boolean;
  onLinkClick: (...args: Array<any>) => any;
};
const SideMenu = ({ isOpen, onLinkClick }: OwnProps) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const isFetchingUsersPermissions = useAppSelector(getIsFetching);
  const usersPermissions = useAppSelector(getUsersPermissions);
  const checkedPermissions = useRef(false);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const previousIsOpen = useRef(isOpen);
  const [transition, setTransition] = useState({
    isClosing: false,
    isOpening: isOpen,
  });
  const [subMenuKey, setSubMenuKey] = useState("");

  useEffect(() => {
    if (checkedPermissions.current) return;
    checkedPermissions.current = true;
    if (!isFetchingUsersPermissions && isEmpty(usersPermissions)) {
      dispatch(fetchUsersPermissions());
    }
  }, [dispatch, isFetchingUsersPermissions, usersPermissions]);

  useLayoutEffect(() => {
    if (previousIsOpen.current !== isOpen) {
      previousIsOpen.current = isOpen;
      setTransition((previous) => ({
        isClosing: !isOpen || previous.isClosing,
        isOpening: isOpen || previous.isOpening,
      }));
      if (isOpen) firstLink.current?.focus();
    }
  }, [isOpen]);

  const transitionEnds = () => {
    setTransition({ isClosing: false, isOpening: false });
  };
  const getSideMenuWidth = () => {
    const menuButton = document.getElementsByClassName(
      "top-navigation__title_button",
    );

    if (menuButton.length) {
      return menuButton[0].clientWidth;
    }

    return null;
  };
  const handleHeaderClick = (key: string) => {
    setSubMenuKey(key);
  };

  const { isClosing, isOpening } = transition;
  const width = getSideMenuWidth();
  return (
    <ModalConsumer>
      {({ modalDispatch }) => {
        const handleClick = (e: any) => {
          const hasDirtyPages = hasAnyPageDirtyForms();
          setSubMenuKey("");

          if (hasDirtyPages) {
            const target = e.target;
            e.preventDefault();
            modalDispatch({
              type: ActionTypes.SHOW_CONFIRMATION_MODAL,
              confirmationFunction: () => {
                const relativeUrl = target.href.replace(location.origin, "");
                navigate(relativeUrl);
                onLinkClick();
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
            onLinkClick();
          }
        };

        return (
          <nav
            id="main-navigation"
            aria-label="Päävalikko"
            onTransitionEnd={transitionEnds}
            className={classnames("side-menu", {
              "is-closing": isClosing,
              "is-menu-open": isOpen,
              "is-opening": isOpening,
            })}
            style={{
              width: width,
            }}
          >
            {isFetchingUsersPermissions && (
              <LoaderWrapper>
                <Loader isLoading={true} />
              </LoaderWrapper>
            )}
            {!isFetchingUsersPermissions && (
              <ul hidden={!isOpen && !isClosing && !isOpening}>
                <Authorization
                  allow={hasPermissions(
                    usersPermissions,
                    UsersPermissions.VIEW_LEASE,
                  )}
                >
                  <li>
                    <Link
                      ref={firstLink}
                      onClick={handleClick}
                      to={getRouteById(Routes.LEASES)}
                    >
                      Vuokraukset
                    </Link>
                  </li>
                </Authorization>

                <Authorization
                  allow={hasPermissions(
                    usersPermissions,
                    UsersPermissions.VIEW_CONTACT,
                  )}
                >
                  <li>
                    <Link
                      onClick={handleClick}
                      to={getRouteById(Routes.CONTACTS)}
                    >
                      Asiakkaat
                    </Link>
                  </li>
                </Authorization>

                <Authorization
                  allow={hasPermissions(
                    usersPermissions,
                    UsersPermissions.VIEW_AREANOTE,
                  )}
                >
                  <li>
                    <Link
                      onClick={handleClick}
                      to={getRouteById(Routes.AREA_NOTES)}
                    >
                      Muistettavat ehdot
                    </Link>
                  </li>
                </Authorization>

                <Authorization
                  allow={hasPermissions(
                    usersPermissions,
                    UsersPermissions.VIEW_BASISOFRENT,
                  )}
                >
                  <li>
                    <Link
                      onClick={handleClick}
                      to={getRouteById(Routes.RENT_BASIS)}
                    >
                      Vuokrausperiaatteet
                    </Link>
                  </li>
                </Authorization>

                <li>
                  <Link
                    onClick={handleClick}
                    to={getRouteById(Routes.LEASE_REPORTS)}
                  >
                    Tilastot ja raportit
                  </Link>
                </li>

                <Authorization
                  allow={hasPermissions(
                    usersPermissions,
                    UsersPermissions.VIEW_INFILLDEVELOPMENTCOMPENSATION,
                  )}
                >
                  <li>
                    <Link
                      style={{
                        color: "#b7b7b7",
                      }}
                      onClick={handleClick}
                      to={getRouteById(Routes.INFILL_DEVELOPMENTS)}
                    >
                      Täydennysrakentamiskorvaukset
                    </Link>
                  </li>
                </Authorization>

                {!import.meta.env.PROD && ( // TODO: Remove this when taking Tonttihaku in use
                  <SubMenu
                    header="Tonttihaut ja kilpailut"
                    isOpen={subMenuKey === "plot"}
                    items={[
                      {
                        allow: hasPermissions(
                          usersPermissions,
                          UsersPermissions.VIEW_PLOTSEARCH,
                        ),
                        onClick: handleClick,
                        text: "Tonttihaut",
                        to: getRouteById(Routes.PLOT_SEARCH),
                      },
                      {
                        allow: hasPermissions(
                          usersPermissions,
                          UsersPermissions.VIEW_ANSWER,
                        ),
                        onClick: handleClick,
                        text: "Tonttihakemukset",
                        to: getRouteById(Routes.PLOT_APPLICATIONS),
                      },
                    ]}
                    menuKey="plot"
                    onHeaderClick={handleHeaderClick}
                  />
                )}

                <Authorization
                  allow={hasPermissions(
                    usersPermissions,
                    UsersPermissions.VIEW_AREASEARCH,
                  )}
                >
                  <li>
                    <Link
                      onClick={handleClick}
                      to={getRouteById(Routes.AREA_SEARCH)}
                    >
                      Aluehaut
                    </Link>
                  </li>
                </Authorization>

                <Authorization
                  allow={
                    hasPermissions(
                      usersPermissions,
                      UsersPermissions.ADD_LEASEBASISOFRENT,
                    ) ||
                    hasPermissions(
                      usersPermissions,
                      UsersPermissions.VIEW_INDEX,
                    ) ||
                    hasPermissions(
                      usersPermissions,
                      UsersPermissions.VIEW_JOBRUN,
                    ) ||
                    hasPermissions(
                      usersPermissions,
                      UsersPermissions.VIEW_SCHEDULEDJOB,
                    ) ||
                    hasPermissions(
                      usersPermissions,
                      UsersPermissions.VIEW_INVOICE,
                    ) ||
                    hasPermissions(
                      usersPermissions,
                      UsersPermissions.VIEW_INVOICENOTE,
                    ) ||
                    hasPermissions(
                      usersPermissions,
                      UsersPermissions.VIEW_LEASEHOLDTRANSFER,
                    )
                  }
                >
                  <SubMenu
                    header="Lisää"
                    isOpen={subMenuKey === "tools"}
                    items={[
                      {
                        allow: hasPermissions(
                          usersPermissions,
                          UsersPermissions.VIEW_INDEX,
                        ),
                        onClick: handleClick,
                        text: "Elinkustannusindeksit",
                        to: getRouteById(Routes.INDEX),
                      },
                      {
                        allow:
                          hasPermissions(
                            usersPermissions,
                            UsersPermissions.VIEW_JOBRUN,
                          ) ||
                          hasPermissions(
                            usersPermissions,
                            UsersPermissions.VIEW_SCHEDULEDJOB,
                          ),
                        onClick: handleClick,
                        text: "Eräajot",
                        to: getRouteById(Routes.BATCH_RUN),
                      },
                      {
                        allow: hasPermissions(
                          usersPermissions,
                          UsersPermissions.VIEW_INVOICE,
                        ),
                        onClick: handleClick,
                        text: "Kaupparekisterihaku",
                        to: getRouteById(Routes.TRADE_REGISTER),
                      },
                      {
                        allow: hasPermissions(
                          usersPermissions,
                          UsersPermissions.VIEW_INVOICENOTE,
                        ),
                        onClick: handleClick,
                        text: "Laskujen tiedotteet",
                        to: getRouteById(Routes.INVOICE_NOTES),
                      },
                      {
                        allow: hasPermissions(
                          usersPermissions,
                          UsersPermissions.VIEW_INVOICE,
                        ),
                        onClick: handleClick,
                        text: "SAP laskut",
                        to: getRouteById(Routes.SAP_INVOICES),
                      },
                      {
                        allow: hasPermissions(
                          usersPermissions,
                          UsersPermissions.ADD_LEASEBASISOFRENT,
                        ),
                        onClick: handleClick,
                        text: "Vuokralaskuri",
                        to: getRouteById(Routes.BASIS_OF_RENT_CALCULATOR),
                      },
                      {
                        allow: hasPermissions(
                          usersPermissions,
                          UsersPermissions.VIEW_LEASEHOLDTRANSFER,
                        ),
                        onClick: handleClick,
                        text: "Vuokraoikeuden siirrot",
                        to: getRouteById(Routes.LEASEHOLD_TRANSFER),
                      },
                      {
                        allow: hasPermissions(
                          usersPermissions,
                          UsersPermissions.VIEW_CREDITDECISION,
                        ),
                        onClick: handleClick,
                        text: "Asiakastieto",
                        to: getRouteById(Routes.CREDIT_DECISION),
                      },
                    ]}
                    menuKey="tools"
                    onHeaderClick={handleHeaderClick}
                  />
                </Authorization>

                {FLAG_LANDUSE && (
                  <>
                    <li aria-hidden="true">
                      <hr />
                    </li>
                    <li>
                      <a href="/maankayttosopimukset/">Maankäyttösopimukset</a>
                    </li>
                  </>
                )}
              </ul>
            )}
          </nav>
        );
      }}
    </ModalConsumer>
  );
};

export default SideMenu;

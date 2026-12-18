import React, { useEffect, useId, useRef } from "react";
import { Link } from "react-router";
import classNames from "classnames";
import { IconAngleDown, IconAngleUp, IconSize } from "hds-react";
import Authorization from "@/components/authorization/Authorization";
import { KeyCodes } from "@/enums";
type Props = {
  header: string;
  isOpen: boolean;
  items: Array<Record<string, any>>;
  menuKey: string;
  onHeaderClick: (...args: Array<any>) => any;
};

const SubMenu = ({ header, isOpen, items, menuKey, onHeaderClick }: Props) => {
  const rootRef = useRef<HTMLLIElement>(null);
  // Links the toggle's aria-controls to this submenu's list.
  const itemsId = useId();

  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      const el = rootRef.current;
      if (isOpen && el && !event.composedPath().includes(el)) {
        onHeaderClick("");
      }
    };
    const onDocumentKeyDown = (event: KeyboardEvent) => {
      if (isOpen && event.keyCode === KeyCodes.ESC) {
        onHeaderClick("");
      }
    };
    window.addEventListener("click", onDocumentClick);
    window.addEventListener("keydown", onDocumentKeyDown);
    return () => {
      window.removeEventListener("click", onDocumentClick);
      window.removeEventListener("keydown", onDocumentKeyDown);
    };
  }, [isOpen, onHeaderClick]);

  const handleHeaderClick = () => {
    onHeaderClick(isOpen ? "" : menuKey);
  };
  return (
    <li
      ref={rootRef}
      className={classNames("side-menu__submenu", {
        "side-menu__submenu--is-open": isOpen,
      })}
    >
      <button
        type="button"
        className="side-menu__submenu_header"
        onClick={handleHeaderClick}
        aria-expanded={isOpen}
        aria-controls={itemsId}
      >
        <span>{header}</span>
        {isOpen ? (
          <IconAngleUp size={IconSize.Small} aria-hidden="true" />
        ) : (
          <IconAngleDown size={IconSize.Small} aria-hidden="true" />
        )}
      </button>
      <ul id={itemsId} className="side-menu__submenu_items">
        {items.map((item, index) => {
          return (
            <Authorization allow={item.allow} key={index}>
              <li>
                <Link onClick={item.onClick} to={item.to}>
                  {item.text}
                </Link>
              </li>
            </Authorization>
          );
        })}
      </ul>
    </li>
  );
};

export default SubMenu;

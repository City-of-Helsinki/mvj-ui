import React, { useEffect, useRef } from "react";
import { Link } from "react-router";
import classNames from "classnames";
import BackIcon from "@/components/icons/BackIcon";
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

  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target;
      const el = rootRef.current;
      if (isOpen && el && target instanceof Node && !el.contains(target)) {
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
  const handleHeaderKeyDown = (e: React.KeyboardEvent<HTMLAnchorElement>) => {
    if (e.keyCode === KeyCodes.ENTER) {
      e.preventDefault();
      handleHeaderClick();
    }
  };

  return (
    <li
      ref={rootRef}
      className={classNames("side-menu__submenu", {
        "side-menu__submenu--is-open": isOpen,
      })}
    >
      <a
        className="side-menu__submenu_header"
        onKeyDown={handleHeaderKeyDown}
        onClick={handleHeaderClick}
        tabIndex={0}
      >
        <span>{header}</span>
        <BackIcon className="icon-small" />
      </a>
      <ul className="side-menu__submenu_items">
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

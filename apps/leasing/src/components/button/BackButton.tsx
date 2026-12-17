import React from "react";
import classNames from "classnames";
import { IconAngleLeft, IconSize } from "hds-react";
import IconButton from "./IconButton";
type Props = {
  className?: string;
  onClick: (...args: Array<any>) => any;
  title?: string;
  type?: string;
};

const BackButton = ({
  className,
  onClick,
  title = "Takaisin",
  type = "button",
}: Props) => (
  <IconButton
    className={classNames("icon-button-component", className)}
    onClick={onClick}
    title={title}
    type={type}
  >
    <IconAngleLeft
      className="back-button-icon"
      size={IconSize.Large}
      aria-hidden="true"
    />
  </IconButton>
);

export default BackButton;

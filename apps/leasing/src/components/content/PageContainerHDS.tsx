import React from "react";
import classNames from "classnames";

type Props = {
  children?: React.ReactNode;
  className?: string;
  hasTabs?: boolean;
};

const PageContainerHDS: React.FC<Props> = ({
  children,
  className,
  hasTabs,
}) => {
  return (
    <div
      className={classNames(
        "content-hds__page-container",
        "foundation-form-reset",
        className,
      )}
      style={{
        paddingTop: hasTabs ? 0 : null,
      }}
    >
      {children}
    </div>
  );
};

export default PageContainerHDS;

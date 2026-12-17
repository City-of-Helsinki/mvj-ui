import React from "react";
import classNames from "classnames";

type Props = {
  children?: React.ReactNode;
  className?: string;
  hasTabs?: boolean;
};

const PageContainer: React.FC<Props> = ({ children, className, hasTabs }) => {
  return (
    <div
      className={classNames("content__page-container", className)}
      style={{
        paddingTop: hasTabs ? 0 : null,
      }}
    >
      {children}
    </div>
  );
};

export default PageContainer;

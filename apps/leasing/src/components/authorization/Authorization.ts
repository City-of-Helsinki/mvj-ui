import type { ReactNode } from "react";

type Props = {
  allow: boolean;
  children?: ReactNode;
  errorComponent?: ReactNode;
};

const Authorization = ({ allow, children, errorComponent }: Props) =>
  allow ? children || null : errorComponent ? errorComponent : null;

export default Authorization;

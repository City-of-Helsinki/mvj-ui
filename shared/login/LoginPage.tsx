import React from "react";
import {
  Button,
  ButtonVariant,
  Koros,
  LoadingSpinner,
  Logo,
  LogoSize,
  Notification,
  logoFi,
} from "hds-react";
import styles from "./LoginPage.module.scss";

type Props = {
  buttonDisabled: boolean;
  onLoginClick: () => void;
  error?: { label: string; message: string };
};

const LoginPage: React.FC<Props> = ({
  buttonDisabled,
  onLoginClick,
  error,
}) => (
  <main className={styles.page}>
    <div className={styles.content}>
      <Logo
        className={styles.logo}
        src={logoFi}
        size={LogoSize.Medium}
        alt="Helsinki"
      />
      <h1 className={styles.title}>Helsingin maanvuokrausjärjestelmä</h1>
      {error && (
        <Notification
          type="error"
          label={error.label}
          notificationAriaLabel="Kirjautumisvirhe"
          aria-live="assertive"
          aria-atomic="true"
          className={styles.error}
        >
          {error.message}
        </Notification>
      )}
      <Button
        iconStart={buttonDisabled ? <LoadingSpinner small /> : null}
        variant={ButtonVariant.Secondary}
        disabled={buttonDisabled}
        onClick={onLoginClick}
      >
        Kirjaudu
      </Button>
    </div>
    <Koros className={styles.koros} type="basic" aria-hidden="true" />
    <div className={styles.footer} aria-hidden="true" />
  </main>
);

export default LoginPage;

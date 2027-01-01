import type * as React from "react";
import { FiCheckCircle, FiUser, FiXCircle } from "react-icons/fi";
import { useTranslation } from "react-i18next";

import { Button } from "@/shared/ui/button";

interface AccountViewProps {
  isLoggedIn: boolean;
  displayName: string | null;
  uid: string;
  signInPending: boolean;
  signOutPending: boolean;
  signOutFailed?: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const AnonymousDataNotice: React.FC = () => {
  const { t } = useTranslation();

  return (
    <section aria-labelledby="account-anonymous-heading" className="rounded-control bg-accent-primary/10 p-4 text-ink">
      <h2 id="account-anonymous-heading" className="text-body font-bold">
        {t("account.anonymousData.title")}
      </h2>
      <p className="mt-1 text-caption">{t("account.anonymousData.risk")}</p>
      <p className="mt-4 text-caption font-bold">{t("account.anonymousData.afterSignIn")}</p>
      <ul className="mt-2 space-y-2 text-caption">
        <li className="flex items-center gap-3 rounded-control border border-border bg-surface p-3">
          <FiCheckCircle aria-hidden="true" className="shrink-0 text-accent-secondary" size={20} />
          <div>
            <p className="text-ink-muted">{t("account.anonymousData.newAccount")}</p>
            <p className="font-bold text-accent-secondary">{t("account.anonymousData.newAccountResult")}</p>
          </div>
        </li>
        <li className="flex items-center gap-3 rounded-control border border-border bg-surface p-3">
          <FiXCircle aria-hidden="true" className="shrink-0 text-danger" size={20} />
          <div>
            <p className="text-ink-muted">{t("account.anonymousData.usedAccount")}</p>
            <p className="font-bold text-danger">{t("account.anonymousData.usedAccountResult")}</p>
          </div>
        </li>
      </ul>
    </section>
  );
};

export const AccountView: React.FC<AccountViewProps> = ({
  isLoggedIn,
  displayName,
  uid,
  signInPending,
  signOutPending,
  signOutFailed = false,
  onSignIn,
  onSignOut,
}) => {
  const { t } = useTranslation();

  return (
    <section className="mx-auto flex w-full max-w-reading flex-col gap-4 text-ink">
      <h1 className="break-words text-title font-bold text-ink">{t("account.title")}</h1>
      {!isLoggedIn && <AnonymousDataNotice />}
      <section
        aria-labelledby="account-profile-heading"
        className="overflow-hidden rounded-surface border border-border bg-surface shadow-surface"
      >
        <div className="flex flex-wrap items-center gap-3 border-b border-border bg-surface-muted/60 p-4">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-primary text-ink-inverse"
          >
            <FiUser size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="account-profile-heading" className="text-body font-bold text-ink">
              {t("account.profile.title")}
            </h2>
            <p className="text-balance text-caption text-ink-muted">{t("account.profile.description")}</p>
          </div>
          {isLoggedIn ? (
            <Button className="max-sm:w-full" variant="quiet" size="sm" loading={signOutPending} onClick={onSignOut}>
              {t("account.profile.signOut")}
            </Button>
          ) : (
            <Button className="max-sm:w-full" variant="primary" size="sm" loading={signInPending} onClick={onSignIn}>
              {t("account.profile.signInWithGoogle")}
            </Button>
          )}
        </div>
        {signOutFailed ? (
          <p role="alert" className="px-4 py-3 text-body text-danger">
            {t("account.toast.signOutFailure")}
          </p>
        ) : null}
        <dl className="divide-y divide-border">
          <div className="flex min-h-touch items-start justify-between gap-4 px-4 py-3">
            <dt className="shrink-0 text-caption font-medium text-ink-muted">{t("account.profile.status")}</dt>
            <dd className="text-right text-caption font-semibold text-ink">
              {isLoggedIn ? t("account.profile.signedInWithGoogle") : t("account.profile.anonymous")}
            </dd>
          </div>
          <div className="flex min-h-touch items-start justify-between gap-4 px-4 py-3">
            <dt className="shrink-0 text-caption font-medium text-ink-muted">{t("account.profile.displayName")}</dt>
            <dd className="min-w-0 break-words text-right text-caption font-semibold text-ink">
              {isLoggedIn ? (displayName ?? t("account.profile.noName")) : t("account.profile.notAvailable")}
            </dd>
          </div>
          <div className="flex min-h-touch items-start justify-between gap-4 px-4 py-3">
            <dt className="shrink-0 text-caption font-medium text-ink-muted">{t("account.profile.userId")}</dt>
            <dd className="min-w-0 select-text break-all text-right text-caption font-semibold text-ink">{uid}</dd>
          </div>
        </dl>
      </section>
    </section>
  );
};

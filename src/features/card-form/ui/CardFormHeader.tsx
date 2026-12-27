import { useTranslation } from "react-i18next";
import { AiOutlineArrowLeft } from "react-icons/ai";

interface CardFormHeaderProps {
  title: string;
  description?: string;
  disabled: boolean;
  onBack: () => void;
}

export const CardFormHeader = ({ title, description, disabled, onBack }: CardFormHeaderProps) => {
  const { t } = useTranslation();
  return (
    <header className="mb-3">
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={disabled}
          aria-label={t("cardForm.back")}
          title={t("cardForm.back")}
          className="-ml-3 inline-flex size-touch shrink-0 items-center justify-center rounded-control text-ink-muted transition-colors duration-fast ease-calm hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
          onClick={onBack}
        >
          <AiOutlineArrowLeft aria-hidden="true" />
        </button>
        <h1 className="min-w-0 break-words text-title font-bold text-ink">{title}</h1>
      </div>
      {description !== undefined && (
        <p className="mt-1 max-w-prose break-words text-caption leading-relaxed text-ink-muted">{description}</p>
      )}
    </header>
  );
};

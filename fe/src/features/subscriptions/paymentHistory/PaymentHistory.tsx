import { useState } from "react";
import { useTranslation } from "react-i18next";
import { pickSupportedLanguage } from "@shared/i18n";
import { undoCoachClientPayment, useMutation, type ApiError, type Payment } from "@api";
import { Button } from "@components/button";
import { ConfirmDialog } from "@components/confirmDialog";
import { Skeleton } from "@components/skeleton";
import { toast } from "@components/toast";
import { formatEuros } from "@utils/money";
import {
  formatShortDate,
  isNumberSpokenWithVowel,
  withDatePreposition,
} from "@utils/romeCalendar";
import "./style.css";

const VISIBLE_PAYMENTS = 5;

type PaymentHistoryProps = {
  athleteId: number;
  /** undefined while loading or after a failed load. */
  payments: Payment[] | undefined;
  isLoading: boolean;
  /** A closed subscription cannot undo payments. */
  isEnded: boolean;
  /** A reload is on its way: `canUndo` may be stale until it arrives. */
  isRefreshing: boolean;
  today: string;
  onChanged: () => void;
  onWriteError: (error: ApiError, fallback: string) => void;
};

export function PaymentHistory({
  athleteId,
  payments,
  isLoading,
  isEnded,
  isRefreshing,
  today,
  onChanged,
  onWriteError,
}: PaymentHistoryProps) {
  const { t, i18n } = useTranslation("subscriptions");
  const language = pickSupportedLanguage([i18n.language]);
  const [isShowingAll, setIsShowingAll] = useState(false);
  const [paymentToUndo, setPaymentToUndo] = useState<Payment | null>(null);

  const undo = useMutation({
    mutationFn: (paymentId: number) => undoCoachClientPayment(athleteId, paymentId),
    onSuccess: () => {
      toast.success(t("history.undone"));
      onChanged();
    },
    onError: (error) => onWriteError(error, t("history.undoFailed")),
  });

  const confirmUndo = () => {
    if (paymentToUndo !== null) {
      undo.mutate(paymentToUndo.id);
    }

    setPaymentToUndo(null);
  };

  const undoMessage =
    paymentToUndo === null
      ? ""
      : t("history.undoMessage", {
          date: withDatePreposition("del", paymentToUndo.paidOn, { language }),
        });

  const allPayments = payments ?? [];
  const visiblePayments = isShowingAll ? allPayments : allPayments.slice(0, VISIBLE_PAYMENTS);
  const hiddenCount = allPayments.length - visiblePayments.length;
  // Italian: "tutti gli 8 pagamenti", "tutti i 9 pagamenti"; English ignores it.
  const showAllArticle = isNumberSpokenWithVowel(allPayments.length) ? "gli" : "i";

  return (
    <section className="payment-history" aria-labelledby="payment-history-title">
      <h2 id="payment-history-title" className="title">
        {t("history.title")}
      </h2>

      {isLoading && payments === undefined ? (
        <div className="loading" role="status">
          <span className="sr-only">{t("history.loading")}</span>
          <Skeleton height="2.5rem" />
          <Skeleton height="2.5rem" />
        </div>
      ) : null}

      {!isLoading && payments === undefined ? (
        <p className="empty">{t("history.unavailable")}</p>
      ) : null}

      {payments !== undefined && payments.length === 0 ? (
        <p className="empty">{t("history.none")}</p>
      ) : null}

      {visiblePayments.length > 0 ? (
        <div className="frame">
          <table>
            <thead>
              <tr>
                <th scope="col">{t("history.date")}</th>
                <th scope="col">{t("history.amount")}</th>
                <th scope="col">{t("history.method")}</th>
                <th scope="col">{t("history.covers")}</th>
                <th scope="col">{t("history.note")}</th>
                <th scope="col">
                  <span className="sr-only">{t("history.actions")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visiblePayments.map((payment) => {
                const canUndo = payment.canUndo && !isEnded;
                const coverage = t("history.coverage", {
                  from: formatShortDate(payment.coversFrom, today, language),
                  to: formatShortDate(payment.coversTo, today, language),
                });

                return (
                  <tr key={payment.id}>
                    <th scope="row" className="paid-on">
                      {formatShortDate(payment.paidOn, today, language)}
                    </th>
                    <td data-label={t("history.amount")} className="number">
                      {formatEuros(payment.amountCents, language)}
                    </td>
                    <td data-label={t("history.method")}>{t(`payment.methods.${payment.method}`)}</td>
                    <td data-label={t("history.covers")}>{coverage}</td>
                    <td data-label={t("history.note")} className="note">
                      {payment.note ?? "—"}
                    </td>
                    <td className="actions">
                      {canUndo ? (
                        <button
                          type="button"
                          className="undo"
                          onClick={() => setPaymentToUndo(payment)}
                          aria-label={t("history.undoNamed", {
                            date: withDatePreposition("del", payment.paidOn, { language }),
                          })}
                          disabled={undo.isPending || isRefreshing}
                        >
                          {t("history.undo")}
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      {hiddenCount > 0 ? (
        <Button variant="ghost" size="sm" onClick={() => setIsShowingAll(true)}>
          {t("history.showAll", { article: showAllArticle, count: allPayments.length })}
        </Button>
      ) : null}

      <ConfirmDialog
        isOpen={paymentToUndo !== null}
        title={t("history.undoTitle")}
        message={undoMessage}
        confirmLabel={t("history.undoConfirm")}
        cancelLabel={t("history.back")}
        onConfirm={confirmUndo}
        onCancel={() => setPaymentToUndo(null)}
      />
    </section>
  );
}

import { useTranslation } from "react-i18next";
import {
  ApiError,
  getCoachInviteCode,
  rotateCoachInviteCode,
  useMutation,
  useQuery,
  type CoachInviteCode,
} from "@api";
import { Button } from "@components/button";
import { toast } from "@components/toast";
import { useTemporaryFlag } from "@utils/useTemporaryFlag";
import { PageHeader } from "@components/pageHeader";
import { CoachCard, CoachCardListSkeleton } from "@pages/coach/coachCard";
import "@pages/coach/style.css";
import "./style.css";

const COPIED_MS = 2000;

export function InviteClientPage() {
  const { t } = useTranslation("coaching");
  const { data: code, isPending, setData: setCode } = useQuery({
    queryFn: async ({ signal }) => (await getCoachInviteCode({ signal })).code,
  });
  const [copied, showCopied] = useTemporaryFlag(COPIED_MS);
  const rotate = useMutation<void, CoachInviteCode>({
    mutationFn: () => rotateCoachInviteCode(),
    onSuccess: (invite) => {
      setCode(invite.code);
      toast.success(t("invite.rotated"));
    },
    onError: (err) => {
      toast.error(ApiError.messageFrom(err, t("invite.rotateFailed")));
    },
  });

  const handleCopy = async () => {
    if (!code) {
      return;
    }

    try {
      await navigator.clipboard.writeText(code);
      showCopied();
    } catch {
      toast.error(t("invite.copyFailed"));
    }
  };

  return (
    <div className="coach-page page-container">
      <PageHeader
        title={t("invite.title")}
        subtitle={t("invite.subtitle")}
      />

      {isPending ? (
        <CoachCardListSkeleton />
      ) : null}

      {!isPending && !code ? (
        <p className="coach-empty">{t("invite.unavailable")}</p>
      ) : null}

      {!isPending && code ? (
        <section className="coach-section">
          <p className="coach-empty invite-code__intro">{t("invite.intro")}</p>
          <CoachCard className="invite-code">
            <p className="coach-empty invite-code__label">{t("invite.label")}</p>
            <p className="invite-code__value">{code}</p>
            <div className="coach-card-actions invite-code__actions">
              <Button
                type="button"
                variant="primary"
                onClick={() => void handleCopy()}
              >
                {copied ? t("invite.copied") : t("invite.copy")}
              </Button>
              <Button
                type="button"
                variant="secondary"
                loading={rotate.isPending}
                onClick={() => rotate.mutate()}
              >
                {t("invite.rotate")}
              </Button>
            </div>
          </CoachCard>
        </section>
      ) : null}
    </div>
  );
}

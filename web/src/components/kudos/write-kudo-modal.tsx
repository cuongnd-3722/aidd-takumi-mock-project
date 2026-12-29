"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useRef, useState, useTransition, type ReactNode } from "react";
import { removeKudoImageAction, sendKudoAction, type PersonOption } from "@/app/(protected)/kudos/actions";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useComingSoon } from "@/hooks/use-coming-soon";
import { useToast } from "@/hooks/use-toast";
import { alertFor, invalidFields, type SendError } from "@/lib/kudo-form";
import type { Hashtag } from "@/server/content";
import { HashtagField } from "./hashtag-field";
import { CloseIcon, SendIcon } from "./icons";
import { ImageField, type KudoImage } from "./image-field";
import { KudoEditor, type KudoBody } from "./kudo-editor";
import { RecipientField } from "./recipient-field";

type WriteKudoModalProps = { open: boolean; onClose(): void; hashtags: Hashtag[]; initialRecipient: PersonOption | null };

const INPUT =
  "h-14 w-full rounded-lg border bg-white px-6 text-base leading-6 font-bold tracking-[0.15px] text-ink placeholder:text-[#999] focus-visible:outline-2 focus-visible:outline-gold-line";

function Row({ label, labelId, required, children }: { label: string; labelId?: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
      <span id={labelId} className="shrink-0 text-[22px] leading-7 font-bold sm:pt-3.5">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-0.5 align-top text-base text-[#cf1322]">
            *
          </span>
        ) : null}
      </span>
      {children}
    </div>
  );
}

export function WriteKudoModal({ open, onClose, hashtags, initialRecipient }: WriteKudoModalProps) {
  const t = useTranslations("kudos.write");
  const router = useRouter();
  const toast = useToast();
  const comingSoon = useComingSoon();
  const ids = { recipient: useId(), title: useId(), hashtag: useId(), image: useId(), nickname: useId(), alert: useId() };
  const discarded = useRef(false);

  const [recipient, setRecipient] = useState<PersonOption | null>(initialRecipient);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState<KudoBody>({ html: "", text: "" });
  const [hashtagIds, setHashtagIds] = useState<number[]>([]);
  const [images, setImages] = useState<KudoImage[]>([]);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [nickname, setNickname] = useState("");
  const [tried, setTried] = useState(false);
  const [sendError, setSendError] = useState<SendError | null>(null);
  const [pending, startTransition] = useTransition();

  const missing = invalidFields({
    recipientId: recipient?.id ?? null,
    title,
    bodyText: body.text,
    hashtagIds,
    imageCount: images.length,
    isAnonymous,
    nickname,
  });
  const uploading = images.some((image) => image.path === null);
  const unavailable = missing.length > 0 || uploading || pending;
  const bad = (field: (typeof missing)[number]) => tried && missing.includes(field);

  const dirty = Boolean(recipient || title || body.text.trim() || hashtagIds.length || images.length || isAnonymous);

  const cancel = () => {
    if (pending) {
      return;
    }
    discarded.current = true;
    for (const image of images) {
      if (image.path) {
        void removeKudoImageAction(image.path);
      }
    }
    onClose();
  };

  const send = () => {
    if (pending || uploading) {
      return;
    }
    if (missing.length > 0) {
      setTried(true);
      return;
    }
    setSendError(null);
    startTransition(async () => {
      const result = await sendKudoAction({
        recipientId: recipient!.id,
        title,
        bodyHtml: body.html,
        hashtagIds,
        imagePaths: images.map((image) => image.path!),
        isAnonymous,
        nickname,
      }).catch(() => ({ ok: false as const, error: "unknown" as const }));
      if (result.ok) {
        onClose();
        toast.show(t("sent"));
        router.refresh();
      } else {
        setSendError(result.error);
      }
    });
  };

  const problem = tried ? alertFor(missing, body.text) : null;
  const alert = problem === "missing" ? t("missing") : problem ? t(`errors.${problem}`) : sendError ? t(`errors.${sendError}`) : null;

  const dismiss = () => {
    if (!dirty) {
      cancel();
    }
  };

  return (
    <Modal open={open} onClose={dismiss} title={t("title")} tone="light" hideClose>
      <form
        noValidate
        className="flex flex-col gap-8"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <Row label={t("recipient")} labelId={ids.recipient} required>
          <RecipientField
            value={recipient}
            onChange={setRecipient}
            invalid={bad("recipient")}
            labelledBy={ids.recipient}
            placeholder={t("recipientPlaceholder")}
            emptyText={t("noPeople")}
          />
        </Row>
        <Row label={t("kudoTitle")} labelId={ids.title} required>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <input
              aria-labelledby={ids.title}
              aria-required="true"
              aria-invalid={bad("title")}
              value={title}
              maxLength={100}
              placeholder={t("kudoTitlePlaceholder")}
              onChange={(event) => setTitle(event.target.value)}
              className={`${INPUT} ${bad("title") ? "border-danger" : "border-gold-line"}`}
            />
            <p className="text-base leading-6 font-bold tracking-[0.15px] whitespace-pre-line text-[#999]">{t("kudoTitleHint")}</p>
          </div>
        </Row>
        <KudoEditor
          onChange={setBody}
          invalid={bad("body")}
          describedBy={ids.alert}
          onStandards={comingSoon.show}
          labels={{
            message: t("message"),
            placeholder: t("messagePlaceholder"),
            toolbar: t("toolbar"),
            bold: t("bold"),
            italic: t("italic"),
            strike: t("strike"),
            orderedList: t("orderedList"),
            link: t("link"),
            quote: t("quote"),
            standards: t("standards"),
            mentionHint: t("mentionHint"),
            mentionList: t("mentionList"),
            cancel: t("cancel"),
            linkTitle: t("linkTitle"),
            linkText: t("linkText"),
            linkUrl: t("linkUrl"),
            linkSave: t("linkSave"),
            linkErrors: {
              textRequired: t("linkErrors.textRequired"),
              textTooLong: t("linkErrors.textTooLong"),
              urlRequired: t("linkErrors.urlRequired"),
              urlInvalid: t("linkErrors.urlInvalid"),
            },
          }}
        />
        <Row label={t("hashtag")} labelId={ids.hashtag} required>
          <HashtagField
            hashtags={hashtags}
            value={hashtagIds}
            onChange={setHashtagIds}
            invalid={bad("hashtags")}
            describedBy={ids.alert}
            labels={{ title: t("hashtag"), list: t("hashtag"), add: t("addHashtag"), max: t("max5"), remove: (name) => t("removeHashtag", { name }) }}
          />
        </Row>
        <Row label={t("image")} labelId={ids.image}>
          <ImageField
            images={images}
            onChange={setImages}
            discarded={discarded}
            labels={{
              title: t("image"),
              add: t("addImage"),
              max: t("max5"),
              uploading: t("uploading"),
              remove: (name) => t("removeImage", { name }),
              type: t("imageType"),
              size: t("imageSize"),
              failed: t("imageFailed"),
            }}
          />
        </Row>
        <div className="flex flex-col gap-4">
          <label className="flex cursor-pointer items-center gap-4 text-[22px] leading-7 font-bold">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(event) => setIsAnonymous(event.target.checked)}
              className="size-6 shrink-0 cursor-pointer appearance-none rounded border border-gold-line bg-white bg-clip-content p-[3px] checked:bg-gold-line focus-visible:outline-2 focus-visible:outline-ink"
            />
            {t("anonymous")}
          </label>
          {isAnonymous ? (
            <Row label={t("nickname")} labelId={ids.nickname} required>
              <input
                aria-labelledby={ids.nickname}
                aria-required="true"
                aria-invalid={bad("nickname")}
                value={nickname}
                maxLength={50}
                placeholder={t("nicknamePlaceholder")}
                onChange={(event) => setNickname(event.target.value)}
                className={`${INPUT} min-w-0 sm:flex-1 ${bad("nickname") ? "border-danger" : "border-gold-line"}`}
              />
            </Row>
          ) : null}
        </div>
        {alert ? (
          <p id={ids.alert} role="alert" className="-my-2 text-base leading-6 font-bold text-danger">
            {alert}
          </p>
        ) : null}
        <div className="flex gap-6">
          <Button variant="outline" size="lg" className="px-6 text-base sm:px-10" aria-disabled={pending} onClick={cancel}>
            {t("cancel")}
            <CloseIcon />
          </Button>
          <Button type="submit" size="lg" aria-disabled={unavailable} className="min-w-0 flex-1">
            {pending ? t("sending") : t("send")}
            <SendIcon />
          </Button>
        </div>
      </form>
    </Modal>
  );
}

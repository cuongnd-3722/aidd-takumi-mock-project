"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useRef, useState, useTransition, type ReactNode } from "react";
import { removeKudoImageAction, sendKudoAction, updateKudoAction, type PersonOption } from "@/app/(protected)/kudos/actions";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useComingSoon } from "@/hooks/use-coming-soon";
import { useToast } from "@/hooks/use-toast";
import { alertFor, invalidFields, type SendError } from "@/lib/kudo-form";
import { removedPaths, sameMembers } from "@/lib/profile";
import type { Hashtag } from "@/server/content";
import type { BoardKudo } from "@/server/kudos";
import { HashtagField } from "./hashtag-field";
import { CloseIcon, SaveIcon, SendIcon } from "./icons";
import { ImageField, type KudoImage } from "./image-field";
import { KudoEditor, type KudoBody } from "./kudo-editor";
import { RecipientField } from "./recipient-field";

type WriteKudoModalProps = {
  open: boolean;
  onClose(): void;
  hashtags: Hashtag[];
  initialRecipient: PersonOption | null;
  editing?: BoardKudo | null;
  onSaved?(id: string): void;
};

const LOCKED =
  "h-14 w-full min-w-0 cursor-not-allowed rounded-lg border border-gold-line bg-[#efe9d2] px-6 text-base leading-6 font-bold tracking-[0.15px] text-[#666] focus-visible:outline-2 focus-visible:outline-gold-line sm:flex-1";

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

export function WriteKudoModal({ open, onClose, hashtags, initialRecipient, editing = null, onSaved }: WriteKudoModalProps) {
  const t = useTranslations("kudos.write");
  const router = useRouter();
  const toast = useToast();
  const comingSoon = useComingSoon();
  const ids = { recipient: useId(), title: useId(), hashtag: useId(), image: useId(), nickname: useId(), alert: useId() };
  const discarded = useRef(false);

  const [recipient, setRecipient] = useState<PersonOption | null>(initialRecipient);
  const [title, setTitle] = useState(editing?.title ?? "");
  const [body, setBody] = useState<KudoBody>({ html: editing?.bodyHtml ?? "", text: editing?.bodyText ?? "" });
  const [hashtagIds, setHashtagIds] = useState<number[]>(() => editing?.hashtags.map((tag) => tag.id) ?? []);
  const [images, setImages] = useState<KudoImage[]>(
    () =>
      editing?.imagePaths.map((path, index) => ({
        key: path,
        name: t("imageName", { index: index + 1 }),
        preview: editing.imageUrls[index],
        path,
        kept: true,
      })) ?? [],
  );
  const [isAnonymous, setIsAnonymous] = useState(editing?.isAnonymous ?? false);
  const [nickname, setNickname] = useState(editing?.isAnonymous ? editing.sender.name : "");
  const [tried, setTried] = useState(false);
  const [sendError, setSendError] = useState<SendError | null>(null);
  const [pending, startTransition] = useTransition();

  const missing = invalidFields({
    recipientId: editing ? editing.recipient.id : (recipient?.id ?? null),
    title,
    bodyText: body.text,
    hashtagIds,
    imageCount: images.length,
    isAnonymous: editing ? false : isAnonymous,
    nickname,
  });
  const uploading = images.some((image) => image.path === null);
  const unavailable = missing.length > 0 || uploading || pending;
  const bad = (field: (typeof missing)[number]) => tried && missing.includes(field);

  const dirty = editing
    ? title !== editing.title ||
      body.html !== editing.bodyHtml ||
      !sameMembers(
        hashtagIds,
        editing.hashtags.map((tag) => tag.id),
      ) ||
      !sameMembers(
        images.map((image) => image.key),
        editing.imagePaths,
      )
    : Boolean(recipient || title || body.text.trim() || hashtagIds.length || images.length || isAnonymous);

  const cancel = () => {
    if (pending) {
      return;
    }
    discarded.current = true;
    for (const image of images) {
      if (image.path && !image.kept) {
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
      const content = { title, bodyHtml: body.html, hashtagIds, imagePaths: images.map((image) => image.path!) };
      const result = await (
        editing
          ? updateKudoAction({ id: editing.id, ...content })
          : sendKudoAction({ recipientId: recipient!.id, ...content, isAnonymous, nickname })
      ).catch(() => ({ ok: false as const, error: "unknown" as const }));
      if (result.ok) {
        for (const path of editing ? removedPaths(editing.imagePaths, content.imagePaths) : []) {
          void removeKudoImageAction(path);
        }
        if (editing) {
          onSaved?.(editing.id);
        }
        onClose();
        toast.show(t(editing ? "saved" : "sent"));
        router.refresh();
      } else {
        setSendError(result.error);
      }
    });
  };

  const problem = tried ? alertFor(missing, body.text) : null;
  const alert = problem === "missing" ? t("missing") : problem ? t(`errors.${problem}`) : sendError ? t(editing && sendError === "unknown" ? "errors.saveFailed" : `errors.${sendError}`) : null;

  const dismiss = () => {
    if (!dirty) {
      cancel();
    }
  };

  return (
    <Modal open={open} onClose={dismiss} title={t(editing ? "editTitle" : "title")} tone="light" hideClose>
      <form
        noValidate
        className="flex flex-col gap-8"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <Row label={t("recipient")} labelId={ids.recipient} required>
          {editing ? (
            <input aria-labelledby={ids.recipient} readOnly value={editing.recipient.name} className={LOCKED} />
          ) : (
            <RecipientField
              value={recipient}
              onChange={setRecipient}
              invalid={bad("recipient")}
              labelledBy={ids.recipient}
              placeholder={t("recipientPlaceholder")}
              emptyText={t("noPeople")}
            />
          )}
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
          initialHtml={editing?.bodyHtml}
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
              disabled={Boolean(editing)}
              onChange={(event) => setIsAnonymous(event.target.checked)}
              className="size-6 shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 appearance-none rounded border border-gold-line bg-white bg-clip-content p-[3px] checked:bg-gold-line focus-visible:outline-2 focus-visible:outline-ink"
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
                readOnly={Boolean(editing)}
                maxLength={50}
                placeholder={t("nicknamePlaceholder")}
                onChange={(event) => setNickname(event.target.value)}
                className={editing ? LOCKED : `${INPUT} min-w-0 sm:flex-1 ${bad("nickname") ? "border-danger" : "border-gold-line"}`}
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
            {editing ? t(pending ? "saving" : "save") : t(pending ? "sending" : "send")}
            {editing ? <SaveIcon /> : <SendIcon />}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

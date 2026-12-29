"use client";

import Mention from "@tiptap/extension-mention";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { SuggestionKeyDownProps, SuggestionProps } from "@tiptap/suggestion";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { searchPeopleAction, type PersonOption } from "@/app/(protected)/kudos/actions";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { formatCounter, KUDO_LIMITS, textLength, validateLink, type LinkErrors } from "@/lib/kudo-form";
import { CloseIcon, LinkIcon, ListIcon, QuoteIcon } from "./icons";
import { PersonList } from "./person-list";

export type KudoBody = { html: string; text: string };

export type EditorLabels = {
  message: string;
  placeholder: string;
  toolbar: string;
  bold: string;
  italic: string;
  strike: string;
  orderedList: string;
  link: string;
  quote: string;
  standards: string;
  mentionHint: string;
  mentionList: string;
  cancel: string;
  linkTitle: string;
  linkText: string;
  linkUrl: string;
  linkSave: string;
  linkErrors: { textRequired: string; textTooLong: string; urlRequired: string; urlInvalid: string };
};

const KudoMention = Mention.extend({
  parseHTML() {
    return [
      {
        tag: "span[data-mention]",
        getAttrs: (element) => ({
          id: element.getAttribute("data-mention"),
          label: (element.textContent ?? "").replace(/^@/, ""),
        }),
      },
    ];
  },
  renderHTML({ node }) {
    return ["span", { "data-mention": node.attrs.id }, `@${node.attrs.label}`];
  },
  renderText({ node }) {
    return `@${node.attrs.label}`;
  },
});

function createPeopleSearch() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let settle: ((people: PersonOption[]) => void) | undefined;
  return (query: string): Promise<PersonOption[]> => {
    clearTimeout(timer);
    settle?.([]);
    settle = undefined;
    const text = query.trim();
    if (!text || text.length > 30 || text.split(/\s+/).length > 4) {
      return Promise.resolve([]);
    }
    return new Promise((resolve) => {
      settle = resolve;
      timer = setTimeout(() => {
        settle = undefined;
        searchPeopleAction(text).then(resolve, () => resolve([]));
      }, 250);
    });
  };
}

type MentionState = { people: PersonOption[]; left: number; top: number; pick(person: PersonOption): void };

const TOOL =
  "flex h-10 flex-1 cursor-pointer sm:w-14 sm:flex-none items-center justify-center border border-gold-line text-ink hover:bg-[#e0d8bd]/60 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-ink aria-pressed:bg-[#e0d8bd]";

type KudoEditorProps = {
  onChange(body: KudoBody): void;
  invalid: boolean;
  describedBy?: string;
  labels: EditorLabels;
  onStandards(): void;
  initialHtml?: string;
};

export function KudoEditor({ onChange, invalid, describedBy, labels, onStandards, initialHtml }: KudoEditorProps) {
  const mentionListId = useId();
  const [mention, setMention] = useState<MentionState | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const mentionRef = useRef<{ state: MentionState | null; index: number }>({ state: null, index: 0 });
  const [count, setCount] = useState(0);
  const [link, setLink] = useState<{ text: string; url: string; selected: string; errors: LinkErrors } | null>(null);
  const [findPeople] = useState(createPeopleSearch);

  const showMention = (props: SuggestionProps<PersonOption> | null) => {
    const rect = props?.clientRect?.();
    const state =
      props && rect
        ? {
            people: props.items,
            left: Math.min(rect.left, window.innerWidth - 320),
            top: rect.bottom + 4,
            pick: (person: PersonOption) => props.command({ id: person.id, label: person.name }),
          }
        : null;
    mentionRef.current = { state, index: 0 };
    setMention(state);
    setMentionIndex(0);
  };

  const onMentionKey = ({ event }: SuggestionKeyDownProps): boolean => {
    const { state, index } = mentionRef.current;
    if (!state) {
      return false;
    }
    if (event.key === "Escape") {
      showMention(null);
      return true;
    }
    if (state.people.length === 0) {
      return false;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const next = (index + (event.key === "ArrowDown" ? 1 : -1) + state.people.length) % state.people.length;
      mentionRef.current.index = next;
      setMentionIndex(next);
      return true;
    }
    if (event.key === "Enter") {
      state.pick(state.people[index]);
      return true;
    }
    return false;
  };

  const handlers = useRef({ showMention, onMentionKey, onChange });
  useEffect(() => {
    handlers.current = { showMention, onMentionKey, onChange };
  });

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: false,
        bulletList: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        underline: false,
        link: { openOnClick: false, autolink: false, protocols: ["http", "https"], HTMLAttributes: { rel: null, target: null } },
      }),
      Placeholder.configure({ placeholder: labels.placeholder }),
      KudoMention.configure({
        suggestion: {
          char: "@",
          allowSpaces: true,
          items: ({ query }) => findPeople(query),
          render: () => ({
            onStart: (props) => handlers.current.showMention(props),
            onUpdate: (props) => handlers.current.showMention(props),
            onKeyDown: (props) => handlers.current.onMentionKey(props),
            onExit: () => handlers.current.showMention(null),
          }),
        },
      }),
    ],
    editorProps: {
      attributes: { role: "textbox", "aria-multiline": "true", "aria-label": labels.message, class: "kudo-body min-h-[168px] outline-none" },
    },
    content: initialHtml,
    onCreate: ({ editor: current }) => setCount(textLength(current.getText({ blockSeparator: "\n" }))),
    onBlur: () => handlers.current.showMention(null),
    onUpdate: ({ editor: current }) => {
      const text = current.getText({ blockSeparator: "\n" });
      setCount(textLength(text));
      handlers.current.onChange({ html: current.getHTML(), text });
    },
  });

  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current?.isActive("bold") ?? false,
      italic: current?.isActive("italic") ?? false,
      strike: current?.isActive("strike") ?? false,
      orderedList: current?.isActive("orderedList") ?? false,
      link: current?.isActive("link") ?? false,
      blockquote: current?.isActive("blockquote") ?? false,
    }),
  });

  const mentionOpen = Boolean(mention && mention.people.length > 0);
  useEffect(() => {
    const dom = editor?.view.dom;
    if (!dom) {
      return;
    }
    const set = (name: string, value: string | undefined) => (value === undefined ? dom.removeAttribute(name) : dom.setAttribute(name, value));
    set("aria-required", "true");
    set("aria-invalid", String(invalid));
    set("aria-describedby", invalid ? describedBy : undefined);
    set("aria-haspopup", "listbox");
    set("aria-expanded", String(mentionOpen));
    set("aria-controls", mentionOpen ? mentionListId : undefined);
    set("aria-activedescendant", mentionOpen ? `${mentionListId}-${mentionIndex}` : undefined);
  }, [editor, invalid, describedBy, mentionOpen, mentionListId, mentionIndex]);

  useEffect(() => {
    if (!mentionOpen) {
      return;
    }
    const close = (event: Event) => {
      if (!(event.target instanceof Element) || event.target.getAttribute("role") !== "listbox") {
        handlers.current.showMention(null);
      }
    };
    window.addEventListener("scroll", close, true);
    return () => window.removeEventListener("scroll", close, true);
  }, [mentionOpen]);

  const tool = (label: string, pressed: boolean | undefined, run: () => void, icon: ReactNode, extra = "") => (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed ?? false}
      onPointerDown={(event) => event.preventDefault()}
      onClick={run}
      className={`${TOOL} ${extra}`}
    >
      {icon}
    </button>
  );

  const openLink = () => {
    if (!editor) {
      return;
    }
    const { from, to } = editor.state.selection;
    const selected = editor.state.doc.textBetween(from, to, " ");
    setLink({ text: selected, url: "", selected, errors: {} });
  };

  const saveLink = () => {
    if (!editor || !link) {
      return;
    }
    const errors = validateLink(link);
    if (errors.text || errors.url) {
      setLink({ ...link, errors });
      return;
    }
    if (link.selected && link.text.trim() === link.selected.trim()) {
      editor.chain().focus().setLink({ href: link.url.trim() }).run();
      setLink(null);
      return;
    }
    editor
      .chain()
      .focus()
      .insertContent({ type: "text", text: link.text.trim(), marks: [{ type: "link", attrs: { href: link.url.trim() } }] })
      .unsetMark("link")
      .run();
    setLink(null);
  };

  const linkError = link?.errors.text
    ? labels.linkErrors[link.errors.text === "required" ? "textRequired" : "textTooLong"]
    : link?.errors.url
      ? labels.linkErrors[link.errors.url === "required" ? "urlRequired" : "urlInvalid"]
      : null;

  const LINK_INPUT =
    "h-14 min-w-0 flex-1 rounded-lg border border-gold-line bg-white px-6 text-base leading-6 font-bold tracking-[0.15px] text-ink focus-visible:outline-2 focus-visible:outline-gold-line aria-invalid:border-danger";

  return (
    <div className="flex flex-col">
      <div role="toolbar" aria-label={labels.toolbar} className="flex flex-wrap">
        {tool(labels.bold, active?.bold, () => editor?.chain().focus().toggleBold().run(), <span className="text-lg font-black">B</span>, "rounded-tl-lg")}
        {tool(labels.italic, active?.italic, () => editor?.chain().focus().toggleItalic().run(), <span className="font-serif text-lg font-bold italic">I</span>, "-ml-px")}
        {tool(labels.strike, active?.strike, () => editor?.chain().focus().toggleStrike().run(), <span className="text-lg font-bold line-through">S</span>, "-ml-px")}
        {tool(labels.orderedList, active?.orderedList, () => editor?.chain().focus().toggleOrderedList().run(), <ListIcon />, "-ml-px")}
        {tool(labels.link, active?.link, openLink, <LinkIcon />, "-ml-px")}
        {tool(labels.quote, active?.blockquote, () => editor?.chain().focus().toggleBlockquote().run(), <QuoteIcon />, "-ml-px rounded-tr-lg sm:rounded-none")}
        <button
          type="button"
          onClick={onStandards}
          className="-mt-px flex h-10 min-w-0 basis-full cursor-pointer items-center justify-center border sm:mt-0 sm:-ml-px sm:flex-1 sm:basis-auto sm:rounded-tr-lg border-gold-line px-4 text-base leading-6 font-bold tracking-[0.15px] whitespace-nowrap text-[#e46060] underline hover:bg-[#e0d8bd]/60 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-ink"
        >
          {labels.standards}
        </button>
      </div>
      <div
        className={`-mt-px rounded-b-lg border bg-white px-6 py-4 text-base leading-6 font-bold tracking-[0.15px] focus-within:outline-2 focus-within:outline-gold-line ${invalid ? "border-danger" : "border-gold-line"}`}
        onClick={() => editor?.commands.focus()}
      >
        <EditorContent editor={editor} />
      </div>
      <div className="mt-1 flex items-start justify-between gap-4 text-base leading-6 font-bold tracking-[0.5px]">
        <p>{labels.mentionHint}</p>
        <p className={count > KUDO_LIMITS.body ? "text-danger" : "text-[#999]"}>
          {formatCounter(count)}
        </p>
      </div>
      {mention ? (
        <PersonList
          id={mentionListId}
          label={labels.mentionList}
          people={mention.people}
          activeIndex={mentionIndex}
          onPick={mention.pick}
          onHover={(index) => {
            mentionRef.current.index = index;
            setMentionIndex(index);
          }}
          className={`fixed w-80 ${mention.people.length === 0 ? "hidden" : ""}`}
          style={{ left: mention.left, top: mention.top }}
        />
      ) : null}
      {link ? (
        <Modal open onClose={() => setLink(null)} title={labels.linkTitle} tone="light" hideClose>
          <div
            className="flex flex-col gap-8"
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing && event.target instanceof HTMLInputElement) {
                event.preventDefault();
                saveLink();
              }
            }}
          >
            <label className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
              <span className="text-[22px] leading-7 font-bold">{labels.linkText}</span>
              <input
                value={link.text}
                aria-invalid={Boolean(link.errors.text)}
                onChange={(event) => setLink({ ...link, text: event.target.value })}
                className={LINK_INPUT}
              />
            </label>
            <label className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
              <span className="text-[22px] leading-7 font-bold">{labels.linkUrl}</span>
              <input
                value={link.url}
                inputMode="url"
                aria-invalid={Boolean(link.errors.url)}
                onChange={(event) => setLink({ ...link, url: event.target.value })}
                className={LINK_INPUT}
              />
            </label>
            {linkError ? (
              <p role="alert" className="-my-4 text-base leading-6 font-bold text-danger">
                {linkError}
              </p>
            ) : null}
            <div className="flex gap-6">
              <Button variant="outline" size="lg" className="px-10 text-base" onClick={() => setLink(null)}>
                {labels.cancel}
                <CloseIcon />
              </Button>
              <Button size="lg" className="flex-1" onClick={saveLink}>
                {labels.linkSave}
                <LinkIcon />
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

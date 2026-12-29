"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  searchPeopleAction,
  type PersonOption,
} from "@/app/(protected)/kudos/actions";
import { ChevronIcon } from "./icons";
import { PersonList } from "./person-list";

type RecipientFieldProps = {
  value: PersonOption | null;
  onChange(person: PersonOption | null): void;
  invalid: boolean;
  required?: boolean;
  plain?: boolean;
  labelledBy: string;
  placeholder: string;
  emptyText: string;
};

export function RecipientField({
  value,
  onChange,
  invalid,
  required = true,
  plain = false,
  labelledBy,
  placeholder,
  emptyText,
}: RecipientFieldProps) {
  const listId = useId();
  const [text, setText] = useState(value?.name ?? "");
  const [people, setPeople] = useState<PersonOption[] | null>(null);
  const [active, setActive] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const request = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const search = (query: string) => {
    clearTimeout(timer.current);
    const id = (request.current += 1);
    setPeople(null);
    if (!query.trim()) {
      return;
    }
    timer.current = setTimeout(async () => {
      const found = await searchPeopleAction(query).catch(() => []);
      if (request.current === id) {
        setPeople(found);
        setActive(0);
      }
    }, 200);
  };

  const pick = (person: PersonOption) => {
    request.current += 1;
    clearTimeout(timer.current);
    setText(person.name);
    setPeople(null);
    onChange(person);
  };

  const open = people !== null;
  return (
    <div
      className="relative min-w-0 flex-1"
      onBlur={() => {
        request.current += 1;
        clearTimeout(timer.current);
        setPeople(null);
      }}
    >
      <input
        role="combobox"
        aria-labelledby={labelledBy}
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          open && people.length > 0 ? `${listId}-${active}` : undefined
        }
        aria-invalid={invalid}
        aria-required={required}
        autoComplete="off"
        value={text}
        placeholder={placeholder}
        onChange={(event) => {
          setText(event.target.value);
          if (value) {
            onChange(null);
          }
          search(event.target.value);
        }}
        onKeyDown={(event) => {
          if (!open || event.nativeEvent.isComposing) {
            return;
          }
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 1 : -1;
            setActive((current) =>
              people.length
                ? (current + step + people.length) % people.length
                : 0,
            );
          } else if (event.key === "Enter" && people[active]) {
            event.preventDefault();
            pick(people[active]);
          } else if (event.key === "Escape") {
            event.preventDefault();
            setPeople(null);
          }
        }}
        className={
          plain
            ? "h-12 w-full bg-transparent text-base leading-6 font-bold tracking-[0.15px] text-white outline-none placeholder:text-white"
            : `h-14 w-full rounded-lg border bg-white pr-12 pl-6 text-base leading-6 font-bold tracking-[0.15px] text-ink placeholder:text-[#999] focus-visible:outline-2 focus-visible:outline-gold-line ${invalid ? "border-danger" : "border-gold-line"}`
        }
      />
      {plain ? null : (
        <ChevronIcon className="pointer-events-none absolute top-4 right-6 text-ink" />
      )}
      {open ? (
        <PersonList
          id={listId}
          label={placeholder}
          people={people}
          activeIndex={active}
          onPick={pick}
          onHover={setActive}
          emptyText={emptyText}
          className="absolute top-full left-0 mt-1"
        />
      ) : null}
    </div>
  );
}

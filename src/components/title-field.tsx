"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { SuggestKind } from "@/config/suggest";
import { suggest, type Suggestion } from "@/lib/suggest";
import { TITLE_MAX } from "@/lib/validation";
import { Field } from "./ui";

const LIST_ID = "title-suggestions";

/** El nombre de lo que se puntúa, con sugerencias que nunca son obligatorias. */
export function TitleField({
  kind,
  defaultValue = "",
}: {
  kind?: SuggestKind;
  defaultValue?: string;
}) {
  const t = useTranslations("review");
  const [value, setValue] = useState(defaultValue);
  const [list, setList] = useState<Suggestion[]>([]);
  const [active, setActive] = useState(-1);
  const search = useRef<{ timer: number; abort: AbortController }>(undefined);
  const open = list.length > 0;

  function stop() {
    window.clearTimeout(search.current?.timer);
    search.current?.abort.abort();
  }
  useEffect(() => stop, []);

  function close() {
    stop();
    setList([]);
    setActive(-1);
  }

  function change(next: string) {
    setValue(next);
    setActive(-1);
    if (!kind) return;
    stop();
    if (!next.trim()) return setList([]);
    const abort = new AbortController();
    const timer = window.setTimeout(
      () =>
        suggest(kind, next, abort.signal, (found) => {
          setList(found);
          setActive(-1);
        }),
      350,
    );
    search.current = { timer, abort };
  }

  function choose(item: Suggestion) {
    setValue(item.title);
    close();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open || event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      // -1 es el texto escrito, sin ninguna sugerencia marcada.
      const step = event.key === "ArrowDown" ? 1 : -1;
      const size = list.length + 1;
      setActive((i) => ((i + 1 + step + size) % size) - 1);
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      choose(list[active]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  }

  const input = {
    label: t("title"),
    name: "title",
    autoComplete: "off",
    maxLength: TITLE_MAX,
  };
  if (!kind) return <Field {...input} defaultValue={defaultValue} />;
  return (
    <div className="relative">
      <Field
        {...input}
        hint={t(kind === "books" ? "suggestHintBooks" : "suggestHint")}
        value={value}
        onChange={(event) => change(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={close}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={LIST_ID}
        aria-activedescendant={active < 0 ? undefined : `${LIST_ID}-${active}`}
      />
      <ul
        id={LIST_ID}
        role="listbox"
        aria-label={t("suggestions")}
        hidden={!open}
        // Debajo del nombre (1,5 rem + 0,375 rem) y del campo (3 rem).
        className="absolute inset-x-0 top-20.5 z-20 max-h-80 overflow-y-auto rounded-xl border border-muted/60 bg-paper py-1 shadow-lg"
      >
        {list.map((item, i) => (
          <li
            key={`${item.title}|${item.detail}`}
            id={`${LIST_ID}-${i}`}
            role="option"
            aria-selected={i === active}
            // Sin esto el campo pierde el foco y la lista se cierra antes.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => choose(item)}
            className={`cursor-pointer px-3.5 py-2 hover:bg-surface ${i === active ? "bg-surface" : ""}`}
          >
            <span className="block font-semibold [overflow-wrap:anywhere]">
              {item.title}
            </span>
            {item.detail && (
              <span className="block text-sm text-muted">{item.detail}</span>
            )}
          </li>
        ))}
      </ul>
      <p role="status" className="sr-only">
        {open && t("suggestCount", { count: list.length })}
      </p>
    </div>
  );
}

"use client";

import { Check, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";
import { saveCategory } from "@/actions/categories";
import { COLOR_CLASS, COLORS } from "@/config/categories";
import { FIELD_TYPES, type CategoryField, type FieldType } from "@/lib/fields";
import type { Visibility } from "@/lib/supabase/types";
import {
  CATEGORY_NAME_MAX,
  FIELD_NAME_MAX,
  FIELDS_MAX,
} from "@/lib/validation";
import { buttonClass, controlClass, Field, FormError } from "./ui";

/** `saved`: ya existe en la base, así que su tipo no se cambia. */
type Draft = Omit<CategoryField, "options"> & {
  options: string;
  saved: boolean;
};

export function CategoryForm({
  id,
  name,
  color,
  visibility,
  fields,
}: {
  id?: string;
  name: string;
  color: string;
  visibility: Visibility;
  fields: CategoryField[];
}) {
  const t = useTranslations("category");
  const tColors = useTranslations("colors");
  const tVisibility = useTranslations("visibility");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const [drafts, setDrafts] = useState<Draft[]>(() =>
    fields.map((f) => ({ ...f, options: f.options.join(", "),
      saved: Boolean(id),
    })),
  );
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const change = (fieldId: string, patch: Partial<Draft>) =>
    setDrafts((list) =>
      list.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)),
    );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set(
      "fields",
      JSON.stringify(
        drafts.map((f) => ({
          id: f.id,
          name: f.name,
          type: f.type,
          options: f.type === "options" ? f.options.split(",") : [],
        })),
      ),
    );
    startTransition(async () => {
      const result = await saveCategory(form);
      setError(result?.error);
    });
  }

  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-7">
      {id && <input type="hidden" name="id" value={id} />}
      <Field
        label={t("name")}
        name="name"
        autoComplete="off"
        maxLength={CATEGORY_NAME_MAX}
        defaultValue={name}
      />
      <fieldset>
        <legend className="mb-2 font-semibold">{tColors("label")}</legend>
        <div className="flex flex-wrap gap-2">
          {COLORS.map((key) => (
            <label
              key={key}
              className={`relative flex size-12 cursor-pointer items-center justify-center rounded-xl has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue ${COLOR_CLASS[key]}`}
            >
              <input
                type="radio"
                name="color"
                value={key}
                defaultChecked={key === color}
                aria-label={tColors(key)}
                className="peer absolute inset-0 cursor-pointer opacity-0"
              />
              <Check
                aria-hidden
                strokeWidth={3}
                className="hidden size-6 peer-checked:block"
              />
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">{tVisibility("label")}</legend>
        <div className="divide-y divide-line rounded-xl border border-muted/60">
          {(["private", "friends", "public"] as const).map((key) => (
            <label
              key={key}
              className="flex cursor-pointer items-start gap-3 px-3.5 py-3"
            >
              <input
                type="radio"
                name="visibility"
                value={key}
                defaultChecked={key === visibility}
                className="mt-1 size-4 accent-text"
              />
              <span>
                <span className="block font-semibold">{tVisibility(key)}</span>
                <span className="text-sm text-muted">
                  {tVisibility(`${key}Hint`)}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <section>
        <h2 className="font-semibold">{t("fieldsTitle")}</h2>
        <p className="mt-1 text-sm text-muted">{t("fieldsText")}</p>
        <ul className="divide-y divide-line">
          {drafts.map((field) => (
            <li key={field.id} className="space-y-3 py-4">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <Field
                    label={t("fieldName")}
                    name={`name-${field.id}`}
                    autoComplete="off"
                    maxLength={FIELD_NAME_MAX}
                    value={field.name}
                    onChange={(e) => change(field.id, { name: e.target.value })}
                  />
                </div>
                <div className="w-32 sm:w-36">
                  <label
                    htmlFor={`type-${field.id}`}
                    className="mb-1.5 block font-semibold"
                  >
                    {t("fieldType")}
                  </label>
                  <select
                    id={`type-${field.id}`}
                    value={field.type}
                    disabled={field.saved}
                    onChange={(e) =>
                      change(field.id, { type: e.target.value as FieldType })
                    }
                    className={`${controlClass} h-12.5 disabled:opacity-60`}
                  >
                    {FIELD_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {t(`types.${type}`)}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  aria-label={
                    field.name
                      ? t("removeField", { name: field.name })
                      : t("removeFieldEmpty")
                  }
                  onClick={() =>
                    setDrafts((list) => list.filter((f) => f.id !== field.id))
                  }
                  className="flex size-12 shrink-0 items-center justify-center rounded-xl hover:bg-surface"
                >
                  <X aria-hidden className="size-5" />
                </button>
              </div>
              {field.type === "options" && (
                <Field
                  label={t("fieldOptions")}
                  name={`options-${field.id}`}
                  autoComplete="off"
                  value={field.options}
                  onChange={(e) =>
                    change(field.id, { options: e.target.value })
                  }
                />
              )}
            </li>
          ))}
        </ul>
        {drafts.length < FIELDS_MAX && (
          <button
            type="button"
            className={`${buttonClass.secondary} mt-3`}
            onClick={() =>
              setDrafts((list) => [
                ...list,
                {
                  id: crypto.randomUUID(),
                  name: "",
                  type: "text",
                  options: "",
                  saved: false,
                },
              ])
            }
          >
            <Plus aria-hidden className="size-5" />
            {t("addField")}
          </button>
        )}
      </section>
      <FormError>{error && tErrors(error)}</FormError>
      <button disabled={pending} className={buttonClass.primary}>
        {pending ? tCommon("pending") : t(id ? "save" : "create")}
      </button>
    </form>
  );
}

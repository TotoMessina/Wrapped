"use client";

import { ImagePlus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  useState,
  useTransition,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { saveReview } from "@/actions/reviews";
import { suggestKind } from "@/config/suggest";
import { toReviewJpeg } from "@/lib/compress-image";
import type { CategoryField } from "@/lib/fields";
import {
  BODY_MAX,
  FIELD_TEXT_MAX,
  IMAGES_MAX,
} from "@/lib/validation";
import { RatingInput } from "./stars";
import { TitleField } from "./title-field";
import { buttonClass, controlClass, Field, FormError } from "./ui";

type Photo = { url: string; path?: string; file?: File };

export function ReviewForm({
  categoryId,
  topic,
  fields,
  isPrivate,
  date,
  review,
}: {
  categoryId: string;
  topic: string;
  fields: CategoryField[];
  isPrivate: boolean;
  date: string;
  review?: {
    id: string;
    title: string;
    rating: number;
    body: string;
    values: Record<string, string>;
    photos: { path: string; url: string }[];
  };
}) {
  const t = useTranslations("review");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const [photos, setPhotos] = useState<Photo[]>(review?.photos ?? []);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  async function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const files = [...(input.files ?? [])];
    input.value = "";
    if (!files.length) return;
    const free = IMAGES_MAX - photos.length;
    let failed = files.length > free;
    setLoadingPhotos(true);
    const added: Photo[] = [];
    for (const file of files.slice(0, free)) {
      try {
        const jpeg = await toReviewJpeg(file);
        added.push({ file: jpeg, url: URL.createObjectURL(jpeg) });
      } catch {
        failed = true;
      }
    }
    setPhotos((list) => [...list, ...added]);
    setLoadingPhotos(false);
    setError(failed ? "photos" : undefined);
  }

  function removePhoto(photo: Photo) {
    if (photo.file) URL.revokeObjectURL(photo.url);
    setPhotos((list) => list.filter((p) => p !== photo));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loadingPhotos || pending) return;
    const form = new FormData(event.currentTarget);
    for (const photo of photos) {
      if (photo.path) form.append("keep", photo.path);
      if (photo.file) form.append("photos", photo.file);
    }
    startTransition(async () => {
      const result = await saveReview(form);
      setError(result?.error);
    });
  }

  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-6">
      {review && <input type="hidden" name="id" value={review.id} />}
      <input type="hidden" name="categoryId" value={categoryId} />
      <TitleField kind={suggestKind(topic)} defaultValue={review?.title} />
      <RatingInput defaultValue={review?.rating} />
      <Field
        label={t("date")}
        hint={t("dateHint")}
        name="reviewedOn"
        type="date"
        defaultValue={date}
      />
      {fields.map((field) => {
        const name = `field-${field.id}`;
        const value = review?.values[field.id] ?? "";
        const label = `${field.name} (${t("optional")})`;
        if (field.type !== "options")
          return (
            <Field
              key={field.id}
              label={label}
              name={name}
              autoComplete="off"
              type={field.type}
              step={field.type === "number" ? "any" : undefined}
              maxLength={field.type === "text" ? FIELD_TEXT_MAX : undefined}
              defaultValue={value}
            />
          );
        // Conserva una opción elegida que después se quitó de la categoría.
        const options =
          value && !field.options.includes(value)
            ? [...field.options, value]
            : field.options;
        return (
          <div key={field.id}>
            <label htmlFor={name} className="mb-1.5 block font-semibold">
              {label}
            </label>
            <select
              id={name}
              name={name}
              defaultValue={value}
              className={`${controlClass} h-12.5`}
            >
              <option value="">{t("noOption")}</option>
              {options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        );
      })}
      <div>
        <label htmlFor="body" className="mb-1.5 block font-semibold">
          {t("body")}
        </label>
        <textarea
          id="body"
          name="body"
          rows={5}
          maxLength={BODY_MAX}
          aria-describedby="body-hint"
          defaultValue={review?.body}
          className={`${controlClass} py-3`}
        />
        <p id="body-hint" className="mt-1.5 text-sm text-muted">
          {t("bodyHint", { max: BODY_MAX })}
        </p>
      </div>
      <fieldset>
        <legend className="font-semibold">{t("photos")}</legend>
        <p className="mb-2 text-sm text-muted">
          {t("photosHint", { max: IMAGES_MAX })}
        </p>
        <div className="grid grid-cols-4 gap-2">
          {photos.map((photo, i) => (
            <div key={photo.url} className="relative aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element -- foto local o link temporal */}
              <img
                src={photo.url}
                alt=""
                className="size-full rounded-xl object-cover"
              />
              <button
                type="button"
                aria-label={t("removePhoto", { n: i + 1 })}
                onClick={() => removePhoto(photo)}
                className="absolute top-1 right-1 flex size-8 items-center justify-center rounded-full bg-ink text-white"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
          ))}
          {photos.length < IMAGES_MAX && (
            <label className="relative flex aspect-square cursor-pointer items-center justify-center rounded-xl bg-surface has-focus-visible:outline-3 has-focus-visible:outline-blue">
              <ImagePlus aria-hidden className="size-7" />
              <input
                type="file"
                accept="image/*"
                multiple
                aria-label={t("addPhotos")}
                disabled={loadingPhotos}
                onChange={addPhotos}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
            </label>
          )}
        </div>
      </fieldset>
      <FormError>{error && tErrors(error)}</FormError>
      <button
        disabled={pending || loadingPhotos}
        className={buttonClass.primary}
      >
        {pending || loadingPhotos
          ? tCommon("pending")
          : t(review ? "save" : isPrivate ? "createPrivate" : "create")}
      </button>
    </form>
  );
}

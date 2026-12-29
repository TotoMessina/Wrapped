export const USERNAME_PATTERN = /^[a-z0-9_.]{3,20}$/;
export const PASSWORD_MIN = 8;
export const DISPLAY_NAME_MAX = 40;
export const BIO_MAX = 160;
export const AVATAR_MAX_BYTES = 1024 * 1024;
export const CATEGORY_NAME_MAX = 40;
export const FIELDS_MAX = 10;
export const FIELD_NAME_MAX = 30;
export const OPTIONS_MAX = 20;
export const TITLE_MAX = 120;
export const BODY_MAX = 2000;
export const FIELD_TEXT_MAX = 200;
export const IMAGES_MAX = 4;
export const COMMENT_MAX = 500;
export const REPORT_NOTE_MAX = 500;
export const REPORT_REASONS = [
  "spam",
  "harassment",
  "sexual",
  "violence",
  "other",
] as const;
export const IMAGE_MAX_BYTES = 900 * 1024;

export const isUuid = (value: string) =>
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);

/** Código de un link para compartir. */
export const isToken = (value: string) => /^[0-9a-f]{32}$/.test(value);

/** Páginas internas a las que se puede volver después de ingresar. */
export const safeReturn = (value: unknown) =>
  typeof value === "string" && /^\/(wrapped|[cprsu]\/[\w.-]+)$/.test(value)
    ? value
    : "/";

/** Fecha real con formato AAAA-MM-DD. */
export const isDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

export const cleanUsername = (value: string) =>
  value.trim().toLowerCase().replace(/^@/, "");

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const text = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
};

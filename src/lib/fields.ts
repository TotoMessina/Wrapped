import {
  FIELD_NAME_MAX,
  FIELD_TEXT_MAX,
  FIELDS_MAX,
  isDate,
  OPTIONS_MAX,
} from "./validation";

export const FIELD_TYPES = ["text", "number", "date", "options"] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

/** Campo propio de una categoría. */
export type CategoryField = {
  id: string;
  name: string;
  type: FieldType;
  options: string[];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Lee los campos guardados e ignora lo que no tenga la forma esperada. */
export function parseFields(value: unknown): CategoryField[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.slice(0, FIELDS_MAX).flatMap((item) => {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      !/^[\w-]{1,40}$/.test(item.id) ||
      seen.has(item.id) ||
      typeof item.name !== "string" ||
      !FIELD_TYPES.includes(item.type as FieldType)
    )
      return [];
    seen.add(item.id);
    return [
      {
        id: item.id,
        name: item.name,
        type: item.type as FieldType,
        options: Array.isArray(item.options)
          ? item.options.filter((o): o is string => typeof o === "string")
          : [],
      },
    ];
  });
}

export function parseValues(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
}

/** Limpia los campos que manda el formulario. Devuelve la clave del error. */
export function validateFields(
  json: string,
): { fields: CategoryField[] } | { error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { error: "unknown" };
  }
  const parsed = parseFields(raw);
  if (!Array.isArray(raw) || parsed.length !== raw.length)
    return { error: "unknown" };

  const names = new Set<string>();
  const fields: CategoryField[] = [];
  for (const field of parsed) {
    const name = field.name.trim();
    const key = name.toLowerCase();
    if (!name || name.length > FIELD_NAME_MAX || names.has(key))
      return { error: "fieldName" };
    names.add(key);
    const options =
      field.type === "options"
        ? [...new Set(field.options.map((o) => o.trim()).filter(Boolean))]
        : [];
    if (
      field.type === "options" &&
      (options.length < 2 ||
        options.length > OPTIONS_MAX ||
        options.some((o) => o.length > 40))
    )
      return { error: "fieldOptions" };
    fields.push({ ...field, name, options });
  }
  return { fields };
}

/** `previous` permite conservar una opción que después se quitó de la lista. */
export function isValidValue(
  field: CategoryField,
  value: string,
  previous?: string,
) {
  switch (field.type) {
    case "text":
      return value.length <= FIELD_TEXT_MAX;
    case "number":
      return /^-?\d{1,12}(\.\d{1,6})?$/.test(value);
    case "date":
      return isDate(value);
    case "options":
      return field.options.includes(value) || value === previous;
  }
}

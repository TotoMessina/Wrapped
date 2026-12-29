import { OPEN_LIBRARY, WIKIPEDIA, type SuggestKind } from "@/config/suggest";
import { normalizeTopic } from "@/config/categories";
import { TITLE_MAX } from "./validation";

export type Suggestion = { title: string; detail: string };

const SHOWN = 6;

/** Fichas con las que Wikipedia en español identifica cada tipo de obra. */
const TEMPLATES: Record<SuggestKind, string[]> = {
  movies: ["Ficha de película"],
  games: ["Ficha de videojuego"],
  books: [
    "Ficha de libro",
    "Ficha de novela",
    "Ficha de obra literaria",
    "Ficha de historieta",
  ],
};

const cache = new Map<string, Suggestion[]>();
const pausedUntil: Record<string, number> = {};

/** Solo letras y números: el resto son operadores de búsqueda. */
export function searchWords(query: string): string[] {
  const words = query.match(/[\p{L}\p{N}]+/gu) ?? [];
  // La última palabra puede estar a medio escribir: una sola letra no ayuda.
  if (words.length > 1 && words[words.length - 1].length === 1) words.pop();
  return words;
}

/** Pide todas las palabras en el título; la última puede estar incompleta. */
const titleQuery = (
  words: string[],
  field: string,
  last: (term: string) => string,
) =>
  words
    .map((word) => `${field}:${word}`)
    .map((term, i) => (i === words.length - 1 ? last(term) : term))
    .join(" ");

async function getJson(
  host: string,
  path: string,
  params: Record<string, string>,
  signal: AbortSignal,
): Promise<unknown> {
  if (Date.now() < (pausedUntil[host] ?? 0)) throw new Error("En pausa");
  const response = await fetch(
    `${host}${path}?${new URLSearchParams(params)}`,
    {
      signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
      credentials: "omit",
      referrerPolicy: "no-referrer",
    },
  );
  if (response.status === 429 || response.status === 503) {
    const seconds = Number(response.headers.get("retry-after")) || 30;
    pausedUntil[host] = Date.now() + seconds * 1000;
  }
  if (!response.ok) throw new Error(`Respuesta ${response.status}`);
  return response.json();
}

async function fromWikipedia(
  kind: SuggestKind,
  words: string[],
  signal: AbortSignal,
): Promise<Suggestion[]> {
  // Con una o dos letras se busca la palabra entera: "it" es "It", no "Italia".
  const whole = words.join("").length < 3;
  const inTitle = titleQuery(words, "intitle", (term) =>
    whole ? term : `${term}*`,
  );
  const data = (await getJson(
    WIKIPEDIA,
    "/w/api.php",
    {
      action: "query",
      format: "json",
      formatversion: "2",
      origin: "*",
      generator: "search",
      gsrnamespace: "0",
      gsrlimit: "50",
      gsrsearch: `${inTitle} hastemplate:"${TEMPLATES[kind].join("|")}"`,
      prop: "description",
    },
    signal,
  )) as {
    error?: { code: string };
    query?: { pages: { title: string; index: number; description?: string }[] };
  };
  if (data.error) throw new Error(data.error.code);
  return (data.query?.pages ?? [])
    .sort((a, b) => a.index - b.index)
    .map((page) => ({
      // "Parásitos (película)" -> "Parásitos"
      title: page.title.replace(/ \([^()]*\)$/, ""),
      detail: page.description ?? "",
    }));
}

async function fromOpenLibrary(
  words: string[],
  signal: AbortSignal,
): Promise<Suggestion[]> {
  const data = (await getJson(
    OPEN_LIBRARY,
    "/search.json",
    {
      q: `${titleQuery(words, "title", (term) => `(${term} OR ${term}*)`)} language:spa`,
      sort: "editions",
      lang: "es",
      limit: "6",
      fields: "title,author_name,first_publish_year,editions,editions.title",
    },
    signal,
  )) as {
    docs?: {
      title: string;
      author_name?: string[];
      first_publish_year?: number;
      editions?: { docs?: { title?: string }[] };
    }[];
  };
  return (
    (data.docs ?? [])
      .map((book) => ({
        title: book.editions?.docs?.[0]?.title ?? book.title,
        detail: [book.author_name?.[0], book.first_publish_year]
          .filter(Boolean)
          .join(", "),
      }))
      // Puede coincidir otra edición, con un título que no tiene nada que ver.
      .filter(({ title }) => {
        const name = normalizeTopic(title);
        return words.every((word) => name.includes(normalizeTopic(word)));
      })
  );
}

/** Primero lo que empieza igual a lo escrito, sin repetidos. */
export function rankSuggestions(
  query: string,
  list: Suggestion[],
): Suggestion[] {
  const typed = normalizeTopic(query);
  const rank = ({ title }: Suggestion) => {
    const name = normalizeTopic(title);
    return name === typed ? 0 : name.startsWith(typed) ? 1 : 2;
  };
  const seen = new Set<string>();
  return list
    .filter((item) => {
      const key = normalizeTopic(`${item.title}|${item.detail}`);
      if (!item.title || item.title.length > TITLE_MAX || seen.has(key))
        return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, SHOWN);
}

/**
 * Busca desde el navegador de cada persona: los catálogos limitan los pedidos
 * por conexión y desde el servidor los compartirían todos.
 * `onResults` puede llamarse dos veces: los libros suman un segundo catálogo.
 */
export async function suggest(
  kind: SuggestKind,
  query: string,
  signal: AbortSignal,
  onResults: (list: Suggestion[]) => void,
): Promise<void> {
  const words = searchWords(query);
  if (words.join("").length < 2) return onResults([]);
  const key = `${kind}|${normalizeTopic(query)}`;
  const known = cache.get(key);
  if (known) return onResults(known);

  let list: Suggestion[] = [];
  let failed = false;
  try {
    list = await fromWikipedia(kind, words, signal);
  } catch {
    failed = true;
  }
  if (signal.aborted) return;
  onResults(rankSuggestions(query, list));

  // Wikipedia solo tiene libros conocidos.
  const typed = normalizeTopic(query);
  const found = list.some((b) => normalizeTopic(b.title).startsWith(typed));
  if (kind === "books" && !found) {
    try {
      list = [...list, ...(await fromOpenLibrary(words, signal))];
    } catch {
      failed = true;
    }
    if (signal.aborted) return;
    onResults(rankSuggestions(query, list));
  }
  if (!failed) cache.set(key, rankSuggestions(query, list));
}

import { normalizeTopic } from "./categories";

/** Qué se puede autocompletar. */
export type SuggestKind = "movies" | "games" | "books";

const NAMES: Record<SuggestKind, string[]> = {
  movies: ["movies", "peliculas", "pelicula", "pelis", "peli", "cine", "films"],
  games: ["games", "juegos", "videojuegos", "videojuego", "gaming"],
  books: ["books", "libros", "libro", "novelas", "lecturas"],
};

/** El catálogo que corresponde al tema de una categoría, si hay uno. */
export function suggestKind(topic: string): SuggestKind | undefined {
  const name = normalizeTopic(topic);
  return (Object.keys(NAMES) as SuggestKind[]).find((kind) =>
    NAMES[kind].includes(name),
  );
}

/** Los únicos sitios externos que consulta el navegador (ver next.config.ts). */
export const WIKIPEDIA = "https://es.wikipedia.org";
export const OPEN_LIBRARY = "https://openlibrary.org";

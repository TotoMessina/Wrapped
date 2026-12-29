export const COLORS = [
  "tomato",
  "violet",
  "green",
  "yellow",
  "pink",
  "orange",
  "blue",
  "lime",
] as const;

export type Color = (typeof COLORS)[number];

/** Clases completas para que Tailwind las detecte. */
export const COLOR_CLASS: Record<Color, string> = {
  tomato: "bg-tomato text-white",
  violet: "bg-violet text-white",
  green: "bg-green text-ink",
  yellow: "bg-yellow text-ink",
  pink: "bg-pink text-ink",
  orange: "bg-orange text-ink",
  blue: "bg-blue text-white",
  lime: "bg-lime text-ink",
};

/** Los mismos colores de globals.css, para dibujar en SVG y en imágenes. */
export const COLOR_HEX: Record<Color | "ink", string> = {
  ink: "#17151c",
  tomato: "#d93a1e",
  violet: "#6b3fe0",
  green: "#2fc47c",
  yellow: "#ffc928",
  pink: "#ff8fc0",
  orange: "#ff8a33",
  blue: "#1f62e0",
  lime: "#c3e63a",
};

export const colorClass = (color: string) =>
  COLOR_CLASS[color as Color] ?? COLOR_CLASS.violet;

/** Categorías sugeridas. El nombre visible está en messages/*.json. */
export const SUGGESTED_CATEGORIES = [
  "movies",
  "series",
  "games",
  "books",
  "music",
  "restaurants",
  "travel",
  "recipes",
] as const;

export type SuggestedCategory = (typeof SUGGESTED_CATEGORIES)[number];

export const SUGGESTED_COLOR: Record<SuggestedCategory, Color> = {
  movies: "tomato",
  series: "violet",
  games: "green",
  books: "yellow",
  music: "pink",
  restaurants: "orange",
  travel: "blue",
  recipes: "lime",
};

/** "Películas " -> "peliculas", para comparar temas entre personas. */
export const normalizeTopic = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

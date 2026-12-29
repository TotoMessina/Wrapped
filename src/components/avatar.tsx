import { COLOR_CLASS, COLORS } from "@/config/categories";

export function Avatar({
  username,
  src,
  className,
}: {
  username: string;
  src: string | null;
  className: string;
}) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- ya viene comprimida a 512 px
      <img
        src={src}
        alt=""
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }
  const sum = [...username].reduce((n, c) => n + c.charCodeAt(0), 0);
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold uppercase ${COLOR_CLASS[COLORS[sum % COLORS.length]]} ${className}`}
    >
      {username[0]}
    </span>
  );
}

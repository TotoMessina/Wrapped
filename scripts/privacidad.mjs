// Revisa el Supabase real como lo haría un visitante sin sesión.
// No crea ni cambia nada: las escrituras apuntan a un id que no existe.
// Uso: npm run privacidad
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  console.error("Faltan los datos de Supabase en .env.local.");
  process.exit(1);
}

const NONE = "00000000-0000-0000-0000-000000000000";
let failures = 0;

async function call(path, method = "GET", body) {
  const response = await fetch(url + path, {
    method,
    headers: { apikey: key, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  const text = await response.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {}
  return { status: response.status, data };
}

function report(name, ok, detail = "") {
  if (!ok) failures++;
  console.log(`${ok ? "ok   " : "FALLA"} ${name}${ok ? "" : ` -> ${detail}`}`);
}

/** Rechazado por permisos, no por otro motivo (por ejemplo, que no exista). */
const denied = ({ data }) => data?.code === "42501";
const show = ({ status, data }) =>
  `${status} ${JSON.stringify(data)?.slice(0, 160)}`;

const checks = [];
const check = (run) => checks.push(run());

for (const table of [
  "blocks",
  "notifications",
  "notification_cards",
  "reports",
  "category_links",
])
  check(async () => {
    const result = await call(`/rest/v1/${table}?select=*&limit=1`);
    report(`no se puede leer ${table}`, denied(result), show(result));
  });

for (const [name, view] of [
  ["categorías", "category_cards"],
  ["reseñas", "review_cards"],
])
  check(async () => {
    const result = await call(
      `/rest/v1/${view}?select=id&visibility=neq.public&limit=1`,
    );
    report(
      `no se ven ${name} privadas o de amigos`,
      result.status === 200 && result.data.length === 0,
      show(result),
    );
  });

check(async () => {
  const result = await call("/rest/v1/profiles?select=*&limit=1");
  const columns = Object.keys(result.data?.[0] ?? {});
  report(
    "los perfiles no muestran el email",
    result.status === 200 && !columns.some((name) => /mail|phone/.test(name)),
    show(result),
  );
});

for (const table of [
  "profiles",
  "categories",
  "reviews",
  "follows",
  "likes",
  "comments",
  "category_members",
  "category_links",
  "notifications",
  "reports",
  "blocks",
])
  check(async () => {
    const column = {
      follows: "follower_id",
      likes: "review_id",
      blocks: "blocker_id",
      category_members: "category_id",
      category_links: "category_id",
    }[table];
    const result = await call(
      `/rest/v1/${table}?${column ?? "id"}=eq.${NONE}`,
      "DELETE",
    );
    report(`no se puede borrar en ${table}`, denied(result), show(result));
  });

for (const [name, body] of [
  ["wrapped_months", {}],
  [
    "wrapped",
    { prev_on: "2026-01-01", start_on: "2026-02-01", end_on: "2026-03-01" },
  ],
  ["my_category_photos", {}],
  ["unread_notifications", {}],
  ["mark_notifications_read", {}],
  ["blocked_profiles", {}],
  ["delete_own_account", {}],
])
  check(async () => {
    const result = await call(`/rest/v1/rpc/${name}`, "POST", body);
    report(`no se puede usar ${name}`, denied(result), show(result));
  });

check(async () => {
  const result = await call("/rest/v1/rpc/template_by_token", "POST", {
    link: "0".repeat(32),
  });
  report(
    "un link inventado no abre nada",
    result.status === 200 && result.data.length === 0,
    show(result),
  );
});

check(async () => {
  const result = await call("/storage/v1/object/list/reviews", "POST", {
    prefix: "",
    limit: 10,
  });
  // Sin permisos, Supabase contesta con una lista vacía.
  report(
    "no se pueden listar las fotos de reseñas",
    result.status >= 400 || result.data?.length === 0,
    show(result),
  );
});

check(async () => {
  const result = await call(
    `/storage/v1/object/public/reviews/${NONE}/x.jpg`,
  );
  report(
    "las fotos de reseñas no tienen dirección pública",
    result.status >= 400 && /bucket/i.test(JSON.stringify(result.data)),
    show(result),
  );
});

await Promise.all(checks);
console.log(
  failures
    ? `\n${failures} de ${checks.length} revisiones fallaron.`
    : `\nTodo bien: ${checks.length} revisiones.`,
);
process.exitCode = failures ? 1 : 0;

export class BadRequest extends Error {}

export const need = (ok: unknown, message: string): void => {
  if (!ok) throw new BadRequest(message);
};

export const str = (v: unknown, name: string, max = 4000): string => {
  const s = typeof v === "string" ? v.trim() : "";
  need(s && s.length <= max, `${name} is required (up to ${max} characters)`);
  return s;
};

export function handler(fn: (req: Request) => Promise<unknown>) {
  return async (req: Request) => {
    try {
      return Response.json((await fn(req)) ?? { ok: true });
    } catch (e) {
      if (e instanceof BadRequest || e instanceof SyntaxError) return Response.json({ error: e.message }, { status: 400 });
      console.error(e);
      return Response.json({ error: e instanceof Error ? e.message : "Server error" }, { status: 500 });
    }
  };
}

import { cupo } from "@/lib/server/registrations";

/** GET /api/cupo — lugares en vivo (el portal lo consulta cada pocos segundos). */
export async function GET() {
  try {
    return Response.json(await cupo(), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[cupo]", err);
    return Response.json({ error: "sin conexión" }, { status: 503 });
  }
}

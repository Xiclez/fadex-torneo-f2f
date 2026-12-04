/**
 * Corre una vez al arrancar el servidor: crea el esquema.
 * Si Postgres aún no está arriba, reintenta en segundo plano.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { migrate } = await import("@/lib/server/db");

  const attempt = async (n: number): Promise<void> => {
    try {
      await migrate();
    } catch (err) {
      if (n === 1) console.error("[db] sin conexión; reintentando cada 5 s…", (err as Error).message);
      if (n < 120) setTimeout(() => void attempt(n + 1), 5_000).unref();
    }
  };
  await attempt(1);
}

import { type Env } from "../dasar/env";
import { readSession } from "./sesi";
import { getMaintenanceSettings, sanitizeMaintenanceHtml } from "../admin/pengaturan";
import { json } from "../dasar/http";
import { EMAIL_RESMI } from "../../../src/lib/kontak";

export async function handleMe(request: Request, env: Env) {
  const read = await readSession(env, request);
  const session = read?.scope === "input" && request.headers.get("x-leosiqra-halaman") !== "input-cepat" ? null : read;
  let settings: Awaited<ReturnType<typeof getMaintenanceSettings>> = null;
  try {
    settings = await getMaintenanceSettings(env);
  } catch {
    settings = null;
  }
  return json({
    user: session?.user ?? null,
    maintenance: settings
      ? {
          isActive: settings.maintenance_is_active === 1,
          type: settings.maintenance_type,
          code: sanitizeMaintenanceHtml(settings.maintenance_code),
          imageUrl: settings.maintenance_image_url,
          whatsapp: settings.whatsapp,
        }
      : null,
    contact: settings
      ? {
          whatsapp: settings.whatsapp,
          billingEmail: EMAIL_RESMI.support,
        }
      : null,
    developer: settings
      ? {
          name: settings.developer_name,
          photoUrl: settings.developer_photo_url,
          quote: settings.developer_quote,
        }
      : null,
  });
}

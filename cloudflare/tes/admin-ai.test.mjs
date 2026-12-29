import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { SANDI, siapkanServer } from "./alat.mjs";

const s = siapkanServer();
const apiKey = `sk-or-${"a".repeat(30)}`;

describe("kunci AI di admin", () => {
  test("hanya admin dengan sandi benar, dan kunci yang ditolak OpenRouter tidak disimpan", async () => {
    const orang = await s.member();
    assert.equal((await orang.get("/api/admin/ai-status")).status, 403);
    assert.equal((await orang.put("/api/admin/ai-key", { apiKey, password: SANDI })).status, 403);
    const admin = await s.adminPin();
    assert.equal((await admin.get("/api/admin/ai-status")).data.source, "none");
    assert.equal((await admin.put("/api/admin/ai-key", { apiKey, password: "salah" })).status, 401);
    assert.equal((await admin.put("/api/admin/ai-key", { apiKey: "bukan-kunci", password: SANDI })).status, 400);
    assert.equal((await admin.put("/api/admin/ai-key", { apiKey, password: SANDI })).status, 400);
    assert.equal((await s.satu("SELECT COUNT(*) AS n FROM app_secrets WHERE id != 'alarm_pin'")).n, 0);
  });

  test("kunci tersimpan terenkripsi, tampil disamarkan, dan bisa dihapus", async () => {
    const admin = await s.adminPin();
    s.openRouterHidup = true;
    assert.equal((await admin.put("/api/admin/ai-key", { apiKey, password: SANDI })).status, 200);
    assert.ok(!(await s.satu("SELECT value_enc FROM app_secrets WHERE id != 'alarm_pin'")).value_enc.includes(apiKey));
    const status = await admin.get("/api/admin/ai-status");
    assert.deepEqual([status.data.source, status.data.keyValid], ["admin", true]);
    assert.ok(!status.teks.includes(apiKey));
    assert.equal((await admin.hapus("/api/admin/ai-key", undefined, { password: SANDI })).status, 200);
    assert.equal((await admin.get("/api/admin/ai-status")).data.source, "none");
    s.openRouterHidup = false;
  });
});

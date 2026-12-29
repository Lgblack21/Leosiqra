import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { siapkanServer } from "./alat.mjs";

const s = siapkanServer();
const MEMBER = `accounts ai/chat/history ai/quota budgets categories coins currencies feedback gamification inbox insights
  insights/weekly investments items kabar payment-info payments places profile recurring reminders savings savings-goals sessions
  shops subscriptions transactions transactions/export.csv`.split(/\s+/);
const ADMIN = ["ai-status", "feedback", "logs", "payments", "settings", "users"];

describe("batas akses", () => {
  test("tanpa masuk, semua data member dan admin tertutup", async () => {
    const tamu = s.pengunjung();
    for (const jalur of [...MEMBER.map((j) => `/api/member/${j}`), ...ADMIN.map((j) => `/api/admin/${j}`)]) {
      assert.equal((await tamu.get(jalur)).status, 401, jalur);
    }
  });

  test("member bisa membuka datanya tetapi tidak halaman admin", async () => {
    const orang = await s.member();
    for (const jalur of MEMBER) {
      const jawaban = await orang.get(`/api/member/${jalur}`);
      assert.equal(jawaban.status, 200, `${jalur}: ${jawaban.teks.slice(0, 200)}`);
    }
    for (const jalur of ADMIN) assert.equal((await orang.get(`/api/admin/${jalur}`)).status, 403, jalur);
  });

  test("admin bisa membuka halaman admin", async () => {
    const admin = await s.adminPin();
    for (const jalur of ADMIN) {
      const jawaban = await admin.get(`/api/admin/${jalur}`);
      assert.equal(jawaban.status, 200, `${jalur}: ${jawaban.teks.slice(0, 200)}`);
    }
  });

  test("jawaban API tidak disimpan di cache", async () => {
    const orang = await s.member();
    const { header } = await orang.get("/api/member/accounts");
    assert.match(header.get("cache-control"), /no-store/);
    assert.equal(header.get("x-content-type-options"), "nosniff");
  });
});

import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { todayWIB, generateId, nowIso } from "../dasar/umum";
import {
  HEALTH_CATEGORY,
  healthTableMissing,
  hMoney,
  HEALTH_COST_SUBS,
  hDate,
  healthAccount,
  insertHealthTx,
  hText,
  publishTx,
  CHECK_RESULT_FIELDS,
  POLICY_KINDS,
  POLICY_PERIODS,
  addMonthsAnchored,
  CLAIM_STATUSES,
  HEALTH_NOT_READY,
} from "./dasar";
import { json, parseJson } from "../dasar/http";
import { isMissingColumn } from "../usaha/dasar";

export async function handleMemberHealth(request: Request, env: Env, url: URL) {
  const auth = await requireSession(env, request);
  if (auth.error) return auth.error;
  const userId = auth.session.user.id;
  const parts = url.pathname.split("/").filter(Boolean);
  const what = parts[3];
  const id = parts[4];
  const act = parts[5];
  const today = todayWIB();
  try {
    if (what === "summary" && request.method === "GET") {
      const y = /^\d{4}$/.test(url.searchParams.get("year") ?? "") ? url.searchParams.get("year")! : today.slice(0, 4);
      const costs = await env.DB.prepare(
        "SELECT COALESCE(sub_category, 'Lainnya') AS sub, substr(date, 6, 2) AS m, ROUND(SUM(COALESCE(amount_idr, amount))) AS s FROM transactions WHERE user_id = ? AND type = 'pengeluaran' AND category = ? AND substr(date, 1, 4) = ? GROUP BY sub, m"
      ).bind(userId, HEALTH_CATEGORY, y).all<{ sub: string; m: string; s: number }>();
      const bySub = new Map<string, number>();
      const byMonth = Array.from({ length: 12 }, () => 0);
      for (const r of costs.results ?? []) {
        bySub.set(r.sub, (bySub.get(r.sub) ?? 0) + Number(r.s || 0));
        const mi = Number(r.m) - 1;
        if (mi >= 0 && mi < 12) byMonth[mi] += Number(r.s || 0);
      }
      const recent = await env.DB.prepare(
        "SELECT id, amount, sub_category AS sub, note, substr(date, 1, 10) AS date FROM transactions WHERE user_id = ? AND type = 'pengeluaran' AND category = ? ORDER BY date DESC, created_at DESC LIMIT 6"
      ).bind(userId, HEALTH_CATEGORY).all();
      const accounts = await env.DB.prepare(
        "SELECT id, name FROM accounts WHERE user_id = ? AND COALESCE(currency, 'IDR') = 'IDR' ORDER BY COALESCE(sort_order, 0), created_at LIMIT 30"
      ).bind(userId).all<{ id: string; name: string }>().catch(() => ({ results: [] as { id: string; name: string }[] }));
      let ready = true;
      let policies: Record<string, unknown>[] = [];
      let claims: Record<string, unknown>[] = [];
      try {
        policies = (await env.DB.prepare(
          "SELECT id, insurer_key, insurer_name, kind, product, policy_no, premium, period, next_due, coverage, account_id, call_center, claim_note, hospitals_note, note, updated_at FROM health_policies WHERE user_id = ? ORDER BY CASE WHEN next_due IS NULL THEN 1 ELSE 0 END, next_due, created_at"
        ).bind(userId).all<Record<string, unknown>>()).results ?? [];
        claims = (await env.DB.prepare(
          "SELECT c.id, c.policy_id, c.title, c.amount, c.approved_amount, c.status, c.submitted_at, c.paid_at, c.note, CASE WHEN c.tx_id IS NOT NULL AND EXISTS (SELECT 1 FROM transactions t WHERE t.id = c.tx_id AND t.user_id = c.user_id) THEN 1 ELSE 0 END AS recorded, p.insurer_name FROM health_claims c LEFT JOIN health_policies p ON p.id = c.policy_id AND p.user_id = c.user_id WHERE c.user_id = ? ORDER BY CASE c.status WHEN 'diajukan' THEN 0 WHEN 'disetujui' THEN 1 ELSE 2 END, c.submitted_at DESC LIMIT 100"
        ).bind(userId).all<Record<string, unknown>>()).results ?? [];
      } catch (e) {
        if (!healthTableMissing(e)) throw e;
        ready = false;
      }
      return json({
        ready, year: y, today,
        costs: { total: byMonth.reduce((a, b) => a + b, 0), bySub: [...bySub.entries()].map(([sub, total]) => ({ sub, total })).sort((a, b) => b.total - a.total), byMonth, recent: recent.results ?? [] },
        policies, claims, accounts: accounts.results ?? [],
      });
    }

    if (what === "costs" && !id && request.method === "POST") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id.toLowerCase() : null;
      const amount = hMoney(raw.amount);
      const sub = (HEALTH_COST_SUBS as readonly unknown[]).includes(raw.sub) ? (raw.sub as string) : "Lainnya";
      const date = hDate(raw.date) && (raw.date as string) <= today ? (raw.date as string) : today;
      if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
      if (!amount) return json({ error: "Isi nominal biayanya." }, { status: 400 });
      const acc = await healthAccount(env, userId, raw.account_id);
      if (!acc) return json({ error: "Pilih rekening Rupiah untuk biayanya." }, { status: 400 });
      const txId = generateId();
      const res = await env.DB.batch(insertHealthTx(env, userId, {
        txId, type: "pengeluaran", amount, category: HEALTH_CATEGORY, sub, accountId: acc.id, date, note: hText(raw.note, 120) || sub,
        relatedId: requestId, relatedType: "health", payload: { healthCostId: requestId },
        guardSql: "NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = ? AND related_type = 'health' AND related_id = ?)", guardBinds: [userId, requestId],
      }));
      if (!res[0]?.meta.changes) return json({ ok: true, duplicate: true });
      await publishTx(env, userId, txId);
      return json({ ok: true, tx_id: txId }, { status: 201 });
    }

    if (what === "profile" && request.method === "PUT") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const y = Number(raw.birth_year);
      const birthYear = Number.isInteger(y) && y >= 1900 && y <= Number(today.slice(0, 4)) ? y : null;
      const sex = raw.sex === "p" || raw.sex === "l" ? raw.sex : null;
      if (!birthYear || !sex) return json({ error: "Isi tahun lahir dan jenis kelamin." }, { status: 400 });
      const profile = { birthYear, sex, catin: raw.catin === true };
      await env.DB.prepare("UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.healthProfile', json(?)) WHERE id = ?").bind(JSON.stringify(profile), userId).run();
      return json({ ok: true, profile });
    }
    if (what === "checks") {
      if (!id && request.method === "GET") {
        const prof = await env.DB.prepare("SELECT CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.healthProfile') END AS p FROM users WHERE id = ?").bind(userId).first<{ p: string | null }>();
        let profile: unknown = null;
        try { profile = prof?.p ? JSON.parse(prof.p) : null; } catch { profile = null; }
        const accounts = await env.DB.prepare(
          "SELECT id, name FROM accounts WHERE user_id = ? AND COALESCE(currency, 'IDR') = 'IDR' ORDER BY COALESCE(sort_order, 0), created_at LIMIT 30"
        ).bind(userId).all<{ id: string; name: string }>().catch(() => ({ results: [] as { id: string; name: string }[] }));
        let ready = true;
        let records: Record<string, unknown>[] = [];
        try {
          const sel = (cols: string) =>
            env.DB.prepare(
              `SELECT id, item_key, date, place, free, cost, dose, note${cols}, CASE WHEN tx_id IS NOT NULL AND EXISTS (SELECT 1 FROM transactions t WHERE t.id = health_checks.tx_id AND t.user_id = health_checks.user_id) THEN 1 ELSE 0 END AS recorded FROM health_checks WHERE user_id = ? ORDER BY date DESC, created_at DESC LIMIT 500`
            ).bind(userId).all<Record<string, unknown>>();
          records = ((await sel(", results_json").catch((e) => (isMissingColumn(e) ? sel("") : Promise.reject(e)))).results ?? []).map((r) => {
            let results: unknown = null;
            try { results = typeof r.results_json === "string" ? JSON.parse(r.results_json) : null; } catch { results = null; }
            const { results_json: _drop, ...rest } = r;
            void _drop;
            return { ...rest, results };
          });
        } catch (e) {
          if (!healthTableMissing(e)) throw e;
          ready = false;
        }
        return json({ ready, today, profile, records, accounts: accounts.results ?? [] });
      }
      if (!id && request.method === "POST") {
        const raw = await parseJson<Record<string, unknown>>(request);
        const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id.toLowerCase() : null;
        if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
        const itemKey = typeof raw.item_key === "string" && /^[a-z0-9:_-]{2,40}$/.test(raw.item_key) ? raw.item_key : null;
        if (!itemKey) return json({ error: "Jenis cek tidak dikenal." }, { status: 400 });
        const date = hDate(raw.date) && (raw.date as string) <= today ? (raw.date as string) : null;
        if (!date) return json({ error: "Tanggal cek tidak valid (tidak boleh di masa depan)." }, { status: 400 });
        const free = raw.free === true;
        const cost = free ? null : hMoney(raw.cost);
        const dose = Number.isInteger(raw.dose) && (raw.dose as number) >= 1 && (raw.dose as number) <= 10 ? (raw.dose as number) : null;
        let accountId: string | null = null;
        if (cost) {
          const acc = await healthAccount(env, userId, raw.account_id);
          if (!acc) return json({ error: "Pilih rekening untuk biayanya." }, { status: 400 });
          accountId = acc.id;
        }
        const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM health_checks WHERE user_id = ?").bind(userId).first<{ n: number }>();
        if ((count?.n ?? 0) >= 2000) return json({ error: "Catatan cek sudah terlalu banyak." }, { status: 400 });
        const txId = cost && accountId ? generateId() : null;
        const place = hText(raw.place, 80) || null;
        const label = hText(raw.label, 80) || itemKey;
        const spec = CHECK_RESULT_FIELDS[itemKey];
        let resultsJson: string | null = null;
        if (spec && raw.results && typeof raw.results === "object") {
          const out: Record<string, number> = {};
          for (const [k, [lo, hi]] of Object.entries(spec)) {
            const v = Number((raw.results as Record<string, unknown>)[k]);
            if (Number.isFinite(v) && v >= lo && v <= hi) out[k] = Math.round(v * 10) / 10;
          }
          if (Object.keys(out).length) resultsJson = JSON.stringify(out);
        }
        const insertCheck = (withResults: boolean) =>
          withResults
            ? env.DB.prepare("INSERT OR IGNORE INTO health_checks (id, user_id, item_key, date, place, free, cost, dose, tx_id, note, results_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
              .bind(requestId, userId, itemKey, date, place, free ? 1 : 0, cost, dose, txId, hText(raw.note, 200) || null, resultsJson, nowIso())
            : env.DB.prepare("INSERT OR IGNORE INTO health_checks (id, user_id, item_key, date, place, free, cost, dose, tx_id, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
              .bind(requestId, userId, itemKey, date, place, free ? 1 : 0, cost, dose, txId, hText(raw.note, 200) || null, nowIso());
        const statements: D1PreparedStatement[] = [insertCheck(resultsJson !== null)];
        if (txId && accountId && cost) {
          statements.push(...insertHealthTx(env, userId, {
            txId, type: "pengeluaran", amount: cost, category: HEALTH_CATEGORY, sub: itemKey.startsWith("vaksin:") ? "Dokter" : "Lab", accountId, date,
            note: `Cek ${label}${place ? ` · ${place}` : ""}`, relatedId: requestId, relatedType: "health_check", payload: { checkId: requestId },
            guardSql: "EXISTS (SELECT 1 FROM health_checks WHERE id = ? AND user_id = ? AND tx_id = ?)", guardBinds: [requestId, userId, txId],
          }));
        }
        let res: D1Result[];
        try {
          res = await env.DB.batch(statements);
        } catch (e) {
          if (!(resultsJson && e instanceof Error && /no (such )?column/i.test(e.message))) throw e;
          statements[0] = insertCheck(false);
          res = await env.DB.batch(statements);
          resultsJson = null;
        }
        if (!res[0]?.meta.changes) return json({ ok: true, duplicate: true });
        if (txId) await publishTx(env, userId, txId);
        return json({ ok: true, id: requestId, tx_id: txId, results_saved: resultsJson !== null }, { status: 201 });
      }
      if (id && request.method === "DELETE") {
        const row = await env.DB.prepare("SELECT tx_id FROM health_checks WHERE id = ? AND user_id = ?").bind(id, userId).first<{ tx_id: string | null }>();
        if (!row) return json({ error: "Catatan tidak ditemukan." }, { status: 404 });
        await env.DB.prepare("DELETE FROM health_checks WHERE id = ? AND user_id = ?").bind(id, userId).run();
        return json({ ok: true, tx_kept: Boolean(row.tx_id) });
      }
      return json({ error: "Rute tidak dikenal." }, { status: 404 });
    }

    if (what === "policies") {
      const readPolicy = (raw: Record<string, unknown>, partial: boolean) => {
        const out: Record<string, unknown> = {};
        if (!partial || raw.insurer_name !== undefined) {
          const n = hText(raw.insurer_name, 80);
          if (!n) return "Pilih atau tulis nama asuransinya.";
          out.insurer_name = n;
          out.insurer_key = hText(raw.insurer_key, 40) || null;
        }
        if (!partial || raw.kind !== undefined) {
          if (!(POLICY_KINDS as readonly unknown[]).includes(raw.kind)) return "Pilih jenis asuransinya.";
          out.kind = raw.kind;
        }
        if (!partial || raw.period !== undefined) {
          const p = typeof raw.period === "string" && Object.hasOwn(POLICY_PERIODS, raw.period) ? raw.period : partial ? null : "bulanan";
          if (!p) return "Periode premi tidak dikenal.";
          out.period = p;
        }
        if (raw.next_due !== undefined) {
          if (raw.next_due !== null && !hDate(raw.next_due)) return "Tanggal jatuh tempo tidak valid.";
          out.next_due = raw.next_due === null ? null : raw.next_due;
          out.due_day = raw.next_due === null ? null : Number(String(raw.next_due).slice(8, 10));
          out.reminded_for = null;
        }
        for (const k of ["premium", "coverage"] as const) {
          if (raw[k] === undefined) continue;
          if (raw[k] !== null && hMoney(raw[k]) === null) return "Nominal tidak valid.";
          out[k] = raw[k] === null ? null : hMoney(raw[k]);
        }
        for (const [k, max] of [["product", 80], ["policy_no", 60], ["call_center", 80], ["claim_note", 600], ["hospitals_note", 300], ["note", 300]] as const) {
          if (raw[k] !== undefined) out[k] = hText(raw[k], max) || null;
        }
        return out;
      };
      if (!id && request.method === "POST") {
        const raw = await parseJson<Record<string, unknown>>(request);
        const data = readPolicy(raw, false);
        if (typeof data === "string") return json({ error: data }, { status: 400 });
        if (raw.account_id !== undefined && raw.account_id !== null) {
          const acc = await healthAccount(env, userId, raw.account_id);
          if (!acc) return json({ error: "Rekening tidak ditemukan." }, { status: 400 });
          data.account_id = acc.id;
        }
        const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM health_policies WHERE user_id = ?").bind(userId).first<{ n: number }>();
        if ((count?.n ?? 0) >= 30) return json({ error: "Maksimal 30 polis." }, { status: 400 });
        const pid = generateId();
        const now = nowIso();
        const cols = ["id", "user_id", ...Object.keys(data), "created_at", "updated_at"];
        await env.DB.prepare(`INSERT INTO health_policies (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`).bind(pid, userId, ...Object.values(data), now, now).run();
        return json({ ok: true, id: pid }, { status: 201 });
      }
      if (!id) return json({ error: "Rute tidak dikenal." }, { status: 404 });
      const pol = await env.DB.prepare("SELECT id, insurer_name, product, premium, period, next_due, due_day FROM health_policies WHERE id = ? AND user_id = ?").bind(id, userId).first<{ id: string; insurer_name: string; product: string | null; premium: number | null; period: string; next_due: string | null; due_day: number | null }>();
      if (!pol) return json({ error: "Polis tidak ditemukan." }, { status: 404 });
      if (!act && request.method === "PATCH") {
        const raw = await parseJson<Record<string, unknown>>(request);
        const data = readPolicy(raw, true);
        if (typeof data === "string") return json({ error: data }, { status: 400 });
        if (raw.account_id !== undefined) {
          if (raw.account_id === null) data.account_id = null;
          else {
            const acc = await healthAccount(env, userId, raw.account_id);
            if (!acc) return json({ error: "Rekening tidak ditemukan." }, { status: 400 });
            data.account_id = acc.id;
          }
        }
        if (!Object.keys(data).length) return json({ error: "Tidak ada yang diubah." }, { status: 400 });
        await env.DB.prepare(`UPDATE health_policies SET ${Object.keys(data).map((k) => `${k} = ?`).join(", ")}, updated_at = ? WHERE id = ? AND user_id = ?`).bind(...Object.values(data), nowIso(), id, userId).run();
        return json({ ok: true });
      }
      if (!act && request.method === "DELETE") {
        await env.DB.batch([
          env.DB.prepare("UPDATE health_claims SET policy_id = NULL WHERE user_id = ? AND policy_id = ?").bind(userId, id),
          env.DB.prepare("DELETE FROM health_policies WHERE id = ? AND user_id = ?").bind(id, userId),
        ]);
        return json({ ok: true });
      }
      if (act === "pay" && request.method === "POST") {
        const raw = await parseJson<Record<string, unknown>>(request);
        const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id.toLowerCase() : null;
        if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
        const amount = hMoney(raw.amount) ?? pol.premium;
        if (!amount) return json({ error: "Isi nominal preminya." }, { status: 400 });
        const acc = await healthAccount(env, userId, raw.account_id);
        if (!acc) return json({ error: "Pilih rekening untuk bayar premi." }, { status: 400 });
        const months = POLICY_PERIODS[pol.period] ?? 0;
        const nextDue = pol.next_due && months ? addMonthsAnchored(pol.next_due, months, pol.due_day ?? Number(pol.next_due.slice(8, 10))) : pol.next_due;
        const txId = generateId();
        const statements = [
          ...insertHealthTx(env, userId, {
            txId, type: "pengeluaran", amount, category: HEALTH_CATEGORY, sub: "Asuransi", accountId: acc.id, date: today,
            note: `Premi ${pol.insurer_name}${pol.product ? ` · ${pol.product}` : ""}`, relatedId: pol.id, relatedType: "health_premium", payload: { premiumPayId: requestId, policyId: pol.id },
            guardSql: "NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = ? AND related_type = 'health_premium' AND json_valid(payload_json) AND json_extract(payload_json, '$.premiumPayId') = ?) AND EXISTS (SELECT 1 FROM health_policies WHERE id = ? AND user_id = ? AND next_due IS ?)", guardBinds: [userId, requestId, pol.id, userId, pol.next_due],
          }),
          env.DB.prepare("UPDATE health_policies SET next_due = ?, reminded_for = NULL, updated_at = ? WHERE id = ? AND user_id = ? AND EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)").bind(nextDue, nowIso(), pol.id, userId, txId, userId),
        ];
        const res = await env.DB.batch(statements);
        if (!res[0]?.meta.changes) return json({ ok: true, duplicate: true });
        await publishTx(env, userId, txId);
        return json({ ok: true, tx_id: txId, next_due: nextDue }, { status: 201 });
      }
      return json({ error: "Rute tidak dikenal." }, { status: 404 });
    }

    if (what === "claims") {
      if (!id && request.method === "POST") {
        const raw = await parseJson<Record<string, unknown>>(request);
        const title = hText(raw.title, 80);
        const amount = hMoney(raw.amount);
        if (!title) return json({ error: "Tulis untuk apa klaimnya, mis. rawat inap RS." }, { status: 400 });
        if (!amount) return json({ error: "Isi nominal yang diklaim." }, { status: 400 });
        let policyId: string | null = null;
        if (typeof raw.policy_id === "string" && raw.policy_id) {
          const p = await env.DB.prepare("SELECT id FROM health_policies WHERE id = ? AND user_id = ?").bind(raw.policy_id, userId).first<{ id: string }>();
          if (!p) return json({ error: "Polis tidak ditemukan." }, { status: 400 });
          policyId = p.id;
        }
        const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM health_claims WHERE user_id = ?").bind(userId).first<{ n: number }>();
        if ((count?.n ?? 0) >= 300) return json({ error: "Maksimal 300 klaim." }, { status: 400 });
        const cid = generateId();
        const now = nowIso();
        const submitted = hDate(raw.submitted_at) && (raw.submitted_at as string) <= today ? (raw.submitted_at as string) : today;
        await env.DB.prepare("INSERT INTO health_claims (id, user_id, policy_id, title, amount, status, submitted_at, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'diajukan', ?, ?, ?, ?)").bind(cid, userId, policyId, title, amount, submitted, hText(raw.note, 300) || null, now, now).run();
        return json({ ok: true, id: cid }, { status: 201 });
      }
      if (!id) return json({ error: "Rute tidak dikenal." }, { status: 404 });
      const cl = await env.DB.prepare("SELECT c.id, c.title, c.amount, c.approved_amount, c.status, c.tx_id, p.insurer_name FROM health_claims c LEFT JOIN health_policies p ON p.id = c.policy_id AND p.user_id = c.user_id WHERE c.id = ? AND c.user_id = ?").bind(id, userId).first<{ id: string; title: string; amount: number; approved_amount: number | null; status: string; tx_id: string | null; insurer_name: string | null }>();
      if (!cl) return json({ error: "Klaim tidak ditemukan." }, { status: 404 });
      if (request.method === "DELETE") {
        await env.DB.prepare("DELETE FROM health_claims WHERE id = ? AND user_id = ?").bind(id, userId).run();
        return json({ ok: true, tx_kept: Boolean(cl.tx_id) });
      }
      if (request.method === "PATCH") {
        const raw = await parseJson<Record<string, unknown>>(request);
        const status = raw.status === undefined ? cl.status : raw.status;
        if (!(CLAIM_STATUSES as readonly unknown[]).includes(status)) return json({ error: "Status klaim tidak dikenal." }, { status: 400 });
        const approved = raw.approved_amount === undefined ? cl.approved_amount : raw.approved_amount === null ? null : hMoney(raw.approved_amount);
        if (raw.approved_amount !== undefined && raw.approved_amount !== null && approved === null) return json({ error: "Nominal disetujui tidak valid." }, { status: 400 });
        const now = nowIso();
        const sets = ["status = ?", "approved_amount = ?", "updated_at = ?"];
        const vals: unknown[] = [status, approved, now];
        if (raw.note !== undefined) { sets.push("note = ?"); vals.push(hText(raw.note, 300) || null); }
        if (raw.title !== undefined) {
          const t = hText(raw.title, 80);
          if (!t) return json({ error: "Tulis untuk apa klaimnya." }, { status: 400 });
          sets.push("title = ?"); vals.push(t);
        }
        if (status === "cair" && raw.account_id !== undefined && raw.account_id !== null && !cl.tx_id) {
          const acc = await healthAccount(env, userId, raw.account_id);
          if (!acc) return json({ error: "Pilih rekening tempat uang klaim masuk." }, { status: 400 });
          const money = approved ?? cl.amount;
          if (!money || money <= 0) return json({ error: "Isi nominal klaim yang cair." }, { status: 400 });
          const txId = generateId();
          const res = await env.DB.batch([
            env.DB.prepare(`UPDATE health_claims SET ${sets.join(", ")}, paid_at = ?, tx_id = ? WHERE id = ? AND user_id = ? AND tx_id IS NULL`).bind(...vals, today, txId, id, userId),
            ...insertHealthTx(env, userId, {
              txId, type: "pemasukan", amount: money, category: "Klaim Asuransi", sub: "Reimburse", accountId: acc.id, date: today,
              note: `Klaim ${cl.title}${cl.insurer_name ? ` · ${cl.insurer_name}` : ""}`, relatedId: cl.id, relatedType: "health_claim", payload: { claimId: cl.id },
              guardSql: "EXISTS (SELECT 1 FROM health_claims WHERE id = ? AND user_id = ? AND tx_id = ?)", guardBinds: [id, userId, txId],
            }),
          ]);
          if (!res[0]?.meta.changes) return json({ ok: true, duplicate: true });
          await publishTx(env, userId, txId);
          return json({ ok: true, tx_id: txId });
        }
        if (status === "cair") { sets.push("paid_at = COALESCE(paid_at, ?)"); vals.push(today); }
        await env.DB.prepare(`UPDATE health_claims SET ${sets.join(", ")} WHERE id = ? AND user_id = ?`).bind(...vals, id, userId).run();
        return json({ ok: true });
      }
    }
    return json({ error: "Rute tidak dikenal." }, { status: 404 });
  } catch (e) {
    if (healthTableMissing(e)) return json({ error: HEALTH_NOT_READY }, { status: 503 });
    throw e;
  }
}

#!/usr/bin/env node
// STORY-900 check: demo/demo-spec.json against DEMO_SPEC_CONTRACT.md and the plan.
// Usage: node tools/check-demo-spec.mjs demo/demo-spec.json .colaberry/plan.json   (exit 1 on any failure)
// Static checks of demo/demo-spec.json against DEMO_SPEC_CONTRACT.md and the STORY-900 brief.
import fs from 'node:fs';
const [specPath, planPath] = process.argv.slice(2);
const s = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
const bad = [];
const ok = (c, m) => { if (!c) bad.push(m); };
ok(s.schema_version === 2, 'schema_version must be 2');
ok(s.environment === 'demo', 'environment');
ok(s.source.refined === true, 'source.refined');
ok(!!s.app.command_center_href, 'command_center_href');
const ids = {};
for (const [k, e] of Object.entries(s.entities)) {
  ids[k] = new Set(e.rows.map((r) => r.id));
  for (const r of e.rows) {
    ok(/^[a-z0-9]+$/.test(r.id), `${k} row id ${r.id}`);
    for (const fd of e.fields) {
      const v = r[fd.key];
      if (fd.type === 'private') ok(!(fd.key in r), `${k}.${r.id}.${fd.key} private holds a value`);
      if (fd.type === 'enum' && v != null) ok(fd.values.includes(v), `${k}.${r.id}.${fd.key}=${v} not in values`);
      if (fd.type === 'ref' && v != null) ok(s.entities[fd.ref] && s.entities[fd.ref].rows.some((x) => x.id === v), `${k}.${r.id}.${fd.key} -> ${v} dangling`);
      if (/email/.test(fd.key) && v) ok(/@example\.com$/.test(v), `${k}.${r.id} email ${v}`);
    }
    for (const key of Object.keys(r)) ok(key === 'id' || e.fields.some((fd) => fd.key === key), `${k}.${r.id} has undeclared key ${key}`);
  }
  for (const c of e.columns || []) ok(e.fields.some((fd) => fd.key === c), `${k} column ${c}`);
  if (e.status) ok(e.fields.some((fd) => fd.key === e.status && fd.type === 'enum'), `${k} status ${e.status}`);
}
for (const [sid, sc] of Object.entries(s.screens)) {
  ok(/^[a-z0-9-]+$/.test(sid), `screen id ${sid}`);
  if (sc.entity) ok(!!s.entities[sc.entity], `screen ${sid} entity ${sc.entity}`);
  for (const c of sc.columns || []) ok(s.entities[sc.entity].fields.some((fd) => fd.key === c), `screen ${sid} column ${c}`);
  for (const c of sc.facts || []) ok(s.entities[sc.entity].fields.some((fd) => fd.key === c), `screen ${sid} fact ${c}`);
  if (sc.filter) ok(s.entities[sc.entity].fields.some((fd) => fd.key === sc.filter), `screen ${sid} filter`);
  for (const a of sc.actions || []) for (const x of a.also || []) ok(!!s.entities[x.entity], `also entity ${x.entity}`);
}
for (const g of s.nav) for (const it of g.items) {
  ok(!!s.screens[it.screen], `nav -> ${it.screen} missing`);
  if (it.badge) ok(s.entities[it.badge.entity].rows.some((r) => Object.entries(it.badge.where).every(([k, v]) => r[k] === v)), `badge ${it.screen} counts zero`);
}
const evIds = new Set(s.events.map((e) => e.event_id));
ok(evIds.size === s.events.length, 'duplicate event ids');
const allRowIds = new Set(Object.values(ids).flatMap((x) => [...x]));
for (const e of s.events) {
  ok(allRowIds.has(e.work_id), `event ${e.event_id} work_id ${e.work_id} names no row`);
  if (e.parent_event_id) {
    ok(evIds.has(e.parent_event_id), `event ${e.event_id} parent missing`);
    ok(s.events.find((x) => x.event_id === e.parent_event_id).work_id === e.work_id, `event ${e.event_id} parent in another work_id`);
  }
  ok(e.actor.verified === false, `event ${e.event_id} verified`);
  ok(['proposed', 'queued', 'executing', 'succeeded', 'failed', 'canceled', 'reverted'].includes(e.status), `event ${e.event_id} status`);
  if (e.status === 'reverted') ok(!!e.recovery_ref, `event ${e.event_id} reverted without recovery`);
  if (e.actor.type === 'human') ok(e.autonomy_tier === 'A0', `human event ${e.event_id} tier`);
}
const stories = plan.stories.map((x) => x.id);
for (const id of stories) {
  const c = s.coverage.find((x) => x.story === id);
  ok(!!c, `coverage missing ${id}`);
  if (c) ok(c.screen ? !!s.screens[c.screen] : !!c.note, `coverage ${id} bad`);
}
for (const g of plan.derived.guardrails) ok(!!(s.guardrails.find((x) => x.id === g.id) || {}).shown_as, `guardrail ${g.id} has no shown_as`);
// Rule 7: same-type time pairs never run backwards (dates only, all in one year here).
const MON = 'JanFebMarAprMayJunJulAugSepOctNovDec';
const num = (v) => { const m = /^([A-Z][a-z]{2}) (\d{1,2})(?:, (\d{1,2}):(\d{2}) (AM|PM))?$/.exec(v || ''); if (!m) return null; return ((MON.indexOf(m[1]) / 3) * 31 + +m[2]) * 1440 + (m[3] ? ((+m[3] % 12) + (m[5] === 'PM' ? 12 : 0)) * 60 + +m[4] : 0); };
for (const [k, e] of Object.entries(s.entities)) for (const type of ['date', 'datetime']) {
  const pair = e.fields.filter((fd) => fd.type === type).slice(0, 2);
  if (pair.length < 2) continue;
  for (const r of e.rows) { const a = num(r[pair[0].key]), b = num(r[pair[1].key]); if (a != null && b != null) ok(b >= a, `${k}.${r.id} ${pair[1].key} before ${pair[0].key}`); }
}
// The one moment: nothing dated after Dec 9, 10:20 AM in a "happened" field.
const now = num('Dec 9, 10:20 AM');
for (const [k, fld] of [['audit_event', 'at'], ['message', 'sent_at'], ['student_application', 'submitted_at'], ['student_application', 'decided_at'], ['data_incident', 'reported_at']])
  for (const r of s.entities[k].rows) ok(r[fld] == null || num(r[fld]) <= now, `${k}.${r.id}.${fld} is after the demo moment`);
for (const e of s.events) ok(e.occurred_at <= '2026-12-09T10:20:00-07:00', `event ${e.event_id} after the moment`);
console.log(bad.length ? `FAIL\n- ${bad.join('\n- ')}` : 'PASS: all static checks');
process.exit(bad.length ? 1 : 0);

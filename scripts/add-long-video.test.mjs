import assert from "node:assert/strict";
import test from "node:test";
import { addEntry } from "./add-long-video.mjs";

const entry = { lang: "en", id: "abcdefghijk", title: "T", published_utc: "2026-12-22T00:00:00Z", duration_s: 196 };

test("a new long video goes first in its own language and is not listed twice", () => {
  const list = { zh: [{ id: "x-SSF5zbFwY" }], en: [{ id: "old00000000" }, { id: "abcdefghijk" }] };
  const next = addEntry(list, entry);
  assert.deepEqual(next.en.map((v) => v.id), ["abcdefghijk", "old00000000"]);
  assert.deepEqual(next.zh, list.zh);
  assert.equal(next.en[0].lang, undefined);
});

test("a wrong id, language or length is refused", () => {
  assert.throws(() => addEntry({}, { ...entry, id: "short" }), /video id/);
  assert.throws(() => addEntry({}, { ...entry, lang: "fr" }), /en or zh/);
  assert.throws(() => addEntry({}, { ...entry, duration_s: NaN }), /length/);
});

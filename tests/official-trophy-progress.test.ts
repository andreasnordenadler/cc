import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CHALLENGES } from "../src/lib/challenges";
import { summarizeOfficialTrophyProgress } from "../src/lib/official-trophy-progress";
import { MobileTrophyCabinetScreen } from "../src/components/mobile-app-web-shell";

const sample = [
  { id: "a", difficulty: "Easy" },
  { id: "b", difficulty: "Medium" },
  { id: "c", difficulty: "Medium" },
  { id: "d", difficulty: "Hard" },
  { id: "e", difficulty: "Absurd" },
] as const;

test("official progress only counts distinct actual catalog coats and splits by difficulty", () => {
  const progress = summarizeOfficialTrophyProgress([...sample, sample[0]], new Set(["a", "c", "community-id", "retired-id"]));
  assert.deepEqual([progress.earned, progress.total, progress.remaining], [2, 5, 3]);
  assert.deepEqual(progress.difficulties, [
    { difficulty: "Easy", earned: 1, total: 1 },
    { difficulty: "Medium", earned: 1, total: 2 },
    { difficulty: "Hard", earned: 0, total: 1 },
    { difficulty: "Absurd", earned: 0, total: 1 },
  ]);
  assert.deepEqual(progress.milestones, [
    { label: "First Coat of Arms", threshold: 1, reached: true, remaining: 0 },
    { label: "Half the collection", threshold: 3, reached: false, remaining: 1 },
    { label: "Full collection", threshold: 5, reached: false, remaining: 3 },
  ]);
});

test("first, halfway and full progress describe only reached collection markers", () => {
  assert.ok(summarizeOfficialTrophyProgress(sample, new Set()).milestones.every((marker) => !marker.reached));
  assert.deepEqual(summarizeOfficialTrophyProgress(sample, new Set(["a", "b", "c"])).milestones.map((marker) => marker.reached), [true, true, false]);
  const all = summarizeOfficialTrophyProgress(sample, new Set(sample.map((quest) => quest.id)));
  assert.equal(all.remaining, 0);
  assert.ok(all.milestones.every((marker) => marker.reached && marker.remaining === 0));
  assert.deepEqual(summarizeOfficialTrophyProgress([], new Set(["a"])).milestones, []);
});

test("signed-in cabinet shows progress from official trophies, not non-official rows or attempts", () => {
  const [first, second, third] = CHALLENGES;
  const row = { title: "Sample crest", meta: "Sample reward", href: "/side-quests" };
  const html = renderToStaticMarkup(React.createElement(MobileTrophyCabinetScreen, {
    signedIn: true,
    officialChallenges: [first, second, third],
    officialSoloCount: 3,
    completedSoloCount: 1,
    proofReceiptCount: 9,
    trophyRows: [
      { ...row, id: `solo-${first.id}`, source: "officialSolo" },
      { ...row, id: `solo-${second.id}`, source: "customSolo" },
      { ...row, id: `solo-${third.id}`, source: "communitySolo" },
      { ...row, id: "multiplayer-podium-gold", source: "officialMultiplayer" },
    ],
  }));

  assert.match(html, /The heraldry hall/);
  assert.match(html, /aria-label="Official Solo Coats of Arms unlocked" value="1" max="3"/);
  assert.match(html, /data-reached="true"[^>]*>.*?First Coat of Arms.*?Reached/);
  assert.match(html, /data-reached="false"[^>]*>.*?Half the collection.*?1 to go/);
  assert.match(html, /Milestones mark collection progress only; they do not award extra trophies\./);
  assert.match(html, /From your collection/);
  assert.match(html, /Share the public quest behind this Coat of Arms, not your personal proof receipt\./);
  assert.match(html, /Share Solo Side Quest public link/);
  assert.match(html, /Copy Solo Side Quest public link/);
  assert.equal((html.match(/sqc-coat-tile-image locked/g) ?? []).length, 2);
});

test("guest cabinet keeps the open catalog without showing fictitious personal collection progress", () => {
  const html = renderToStaticMarkup(React.createElement(MobileTrophyCabinetScreen, {
    signedIn: false,
    officialChallenges: CHALLENGES.slice(0, 3),
    officialSoloCount: 3,
    completedSoloCount: 0,
    proofReceiptCount: 0,
    trophyRows: [],
  }));

  assert.match(html, /Browse all 3 official Side Quest Coats of Arms/);
  assert.match(html, /Sign in to sync your cabinet/);
  assert.doesNotMatch(html, /The heraldry hall|aria-label="Collection milestones"|sqc-coat-tile-image locked|Share Solo Side Quest public link/);
});

test("an empty signed-in cabinet has no share-ready earned trophy", () => {
  const html = renderToStaticMarkup(React.createElement(MobileTrophyCabinetScreen, {
    signedIn: true,
    officialChallenges: CHALLENGES.slice(0, 3),
    officialSoloCount: 3,
    completedSoloCount: 0,
    proofReceiptCount: 9,
    trophyRows: [],
  }));
  assert.match(html, /aria-label="Official Solo Coats of Arms unlocked" value="0" max="3"/);
  assert.doesNotMatch(html, /From your collection|Share Solo Side Quest public link/);
});

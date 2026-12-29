import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import MobileAppWebShell from "../src/components/mobile-app-web-shell";
import { getChallengeById } from "../src/lib/challenges";
import { FIRST_REWARD_QUEST_HREF, getEditorialWeek } from "../src/lib/home-editorial";

test("the first reward routes to the official finish-any-game quest", () => {
  const starter = getChallengeById("finish-any-game");
  assert.ok(starter);
  assert.equal(starter.requirement.result, "finish");
  assert.equal(FIRST_REWARD_QUEST_HREF, "/challenges/finish-any-game");
  const html = renderToStaticMarkup(createElement(MobileAppWebShell, { activeTab: "home", signedIn: false }));
  assert.match(html, /class="sqc-primary-action" href="\/challenges\/finish-any-game">Start Any Game Counts<\/a>/);
  assert.match(html, /class="sqc-desktop-primary" href="\/challenges\/finish-any-game">Start Any Game Counts<\/a>/);
  assert.match(html, /class="sqc-desktop-featured-primary" href="\/challenges\/finish-any-game"/);
  assert.match(html, /href="\/challenges\/knights-before-coffee">Feeling heroic\? Try Knights Before Coffee\./);
  assert.match(html, /Start with Knights Before Coffee/);
  assert.match(html, /Choose sign-in method/);
});

test("editorial rotates once per UTC week through real official quest objects", () => {
  const monday = new Date("2026-12-07T00:00:00.000Z");
  const current = getEditorialWeek(monday);
  assert.ok(current);
  assert.equal(current.weekStart, "2026-12-07");
  assert.deepEqual(getEditorialWeek(new Date("2026-12-13T23:59:59.999Z")), current);
  assert.notEqual(getEditorialWeek(new Date("2026-12-06T23:59:59.999Z"))?.quest.id, current.quest.id);
  const seen = new Set<string>();
  const editorialNotes = new Set<string>();
  const preparationTips = new Set<string>();
  for (let week = 0; week < 4; week++) {
    const editorial = getEditorialWeek(new Date(monday.getTime() + week * 7 * 86400000));
    assert.ok(editorial);
    assert.strictEqual(editorial.quest, getChallengeById(editorial.quest.id));
    assert.notEqual(editorial.quest.id, "finish-any-game");
    seen.add(editorial.quest.id);
    assert.ok(editorial.note.length > 50);
    assert.notEqual(editorial.note, editorial.quest.openingHint);
    editorialNotes.add(editorial.note);
    assert.ok(editorial.preparation.length > 50);
    assert.notEqual(editorial.preparation, editorial.note);
    preparationTips.add(editorial.preparation);
  }
  assert.equal(seen.size, 4);
  assert.equal(editorialNotes.size, 4);
  assert.equal(preparationTips.size, 4);
  assert.equal(getEditorialWeek(new Date("2027-01-04T00:00:00.000Z"))?.quest.id, current.quest.id);
});

test("desktop and mobile guest editorial displays the same official rule with a real link and clear attribution", () => {
  const html = renderToStaticMarkup(createElement(MobileAppWebShell, { activeTab: "home", signedIn: false }));
  const weekStart = html.match(/<time dateTime="(\d{4}-\d{2}-\d{2})">/)?.[1];
  assert.ok(weekStart);
  const current = getEditorialWeek(new Date(`${weekStart}T00:00:00.000Z`));
  assert.ok(current);
  assert.equal((html.match(/Side Quest Chess Editorial · AI-assisted/g) ?? []).length, 2);
  assert.match(html, /aria-labelledby="mobile-editorial-title"/);
  assert.match(html, /aria-labelledby="desktop-editorial-title"/);
  assert.match(html, /id="mobile-editorial-title">Quest of the Week<\/h2>/);
  assert.match(html, /id="desktop-editorial-title">Quest of the Week<\/h2>/);
  for (const section of html.matchAll(/<section class="sqc-home-editorial"[^>]*>.*?<\/section>/g)) {
    assert.ok(section[0].includes(current.quest.title));
    assert.ok(section[0].includes(current.quest.objective));
    assert.ok(section[0].includes(current.quest.openingHint));
    assert.ok(section[0].includes(current.note));
    assert.ok(section[0].includes("Editorial note:"));
    assert.ok(section[0].includes(current.preparation));
    assert.ok(section[0].includes("Before your game:"));
    assert.ok(section[0].includes(`href="/challenges/${current.quest.id}"`));
    assert.ok(section[0].includes(`href="/editorial">Explore the Side Quest Chess editorial library`));
    assert.ok(section[0].includes(`dateTime="${current.weekStart}"`));
  }
});

test("the compact AI-assisted guide links only to existing first quest and creation destinations", () => {
  const html = renderToStaticMarkup(createElement(MobileAppWebShell, { activeTab: "home", signedIn: false }));
  assert.equal((html.match(/Side Quest Chess Guide · AI-assisted/g) ?? []).length, 2);
  for (const id of ["mobile-quick-guide-title", "desktop-quick-guide-title"]) {
    const guide = html.match(new RegExp(`<section class="sqc-home-quick-guide" aria-labelledby="${id}">.*?</section>`))?.[0];
    assert.ok(guide);
    assert.match(guide, /How to earn your first shield/);
    assert.match(guide, /Pick Any Game Counts before playing/);
    assert.match(guide, /href="\/challenges\/finish-any-game">See the first quest/);
    assert.match(guide, /Challenge friends/);
    assert.match(guide, /href="\/create-multiplayer-side-quest">Create a shared challenge/);
    assert.match(guide, /Create your own/);
    assert.match(guide, /href="\/create-custom-side-quest">Open the quest builder/);
  }
});

test("signed-in first reward is offered once, without replacing an active or previously verified quest", () => {
  const render = (props: Partial<Parameters<typeof MobileAppWebShell>[0]>) => renderToStaticMarkup(createElement(MobileAppWebShell, { activeTab: "home", signedIn: true, lichessUsername: "test-local", ...props }));
  const fresh = render({});
  assert.equal((fresh.match(/>Start Any Game Counts<\/a>/g) ?? []).length, 1);
  assert.equal((fresh.match(/Side Quest Chess Editorial · AI-assisted/g) ?? []).length, 1);
  assert.match(fresh, /href="\/challenges\/finish-any-game">Choose Any Game Counts<\/a>/);
  const active = render({ activeSolo: { id: "knights-before-coffee", title: "Knights Before Coffee", objective: "Official quest", instruction: "Official quest", href: "/challenges/knights-before-coffee" } });
  assert.doesNotMatch(active, />Start Any Game Counts<\/a>/);
  assert.match(active, /aria-label="Open active Solo Side Quest Knights Before Coffee"/);
  for (const experienced of [render({ completedSoloCount: 1 }), render({ proofReceiptCount: 1 })]) {
    assert.doesNotMatch(experienced, />Start Any Game Counts<\/a>/);
    assert.match(experienced, /Explore Solo Side Quests/);
  }
});

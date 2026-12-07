import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { CHALLENGES, getChallengeById } from "../src/lib/challenges";
import { parseCustomRuleConfig } from "../src/lib/custom-side-quests";
import {
  COMPETITION_RECIPES,
  CUSTOM_QUEST_RECIPES,
  EDITORIAL_GUIDES,
  EDITORIAL_SECTIONS,
  HERALDIC_STORIES,
} from "../src/lib/editorial-library";
import { buildCustomCreatePayload, buildMultiplayerCreatePayload } from "../src/lib/mobile-create-forms";
import { buildMultiplayerCreateQuestChoices, toggleMultiplayerCreateQuest } from "../src/lib/multiplayer-create-quest-choices";

test("Chronicle has three unique pieces for each of its four public sections", () => {
  const sections = [EDITORIAL_GUIDES, COMPETITION_RECIPES, CUSTOM_QUEST_RECIPES, HERALDIC_STORIES];
  assert.deepEqual(sections.map((section) => section.length), [3, 3, 3, 3]);
  const ids = [...EDITORIAL_SECTIONS, ...sections.flat()].map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => /^[a-z0-9-]+$/.test(id)));
  for (const guide of EDITORIAL_GUIDES) {
    const url = new URL(guide.link.href, "https://sidequestchess.com");
    assert.equal(url.origin, "https://sidequestchess.com");
    assert.ok(existsSync(`src/app${url.pathname}/page.tsx`) || (url.pathname.startsWith("/challenges/") && getChallengeById(url.pathname.split("/").at(-1)!)));
  }
});

test("Competition recipe stacks are selectable official quests and fit the existing creation form", () => {
  const choices = buildMultiplayerCreateQuestChoices({ official: CHALLENGES, owned: [], community: [] });
  for (const recipe of COMPETITION_RECIPES) {
    assert.ok(recipe.questIds.length > 0 && recipe.questIds.length <= 4);
    let selected: string[] = [];
    for (const id of recipe.questIds) {
      assert.equal(choices.find((choice) => choice.id === id)?.source, "official");
      assert.ok(getChallengeById(id)?.rules.length);
      const next = toggleMultiplayerCreateQuest(selected, id);
      assert.equal(next.error, null);
      selected = next.selectedIds;
    }
    assert.deepEqual(selected, recipe.questIds);
    const payload = buildMultiplayerCreatePayload({
      name: recipe.title,
      inviteCopy: recipe.description,
      inviteMode: recipe.access === "Invite code" ? "private-key" : "unlisted-link",
      inviteKey: "local-test-fixture",
      questIds: selected,
      providerMode: "both",
      startAt: "2026-12-10T18:00:00Z",
      endAt: "2026-12-13T18:00:00Z",
      rules: { timeControl: recipe.timeControl, rated: recipe.rated, color: "Any color" },
    });
    assert.deepEqual(payload.questIds, recipe.questIds);
  }
});

test("Every custom proposal is expressible in the real builder and parses without losing conditions", () => {
  for (const recipe of CUSTOM_QUEST_RECIPES) {
    assert.equal(recipe.blocks.length, recipe.instructions.length);
    assert.ok(recipe.blocks.length > 0 && recipe.blocks.length <= 6);
    const payload = buildCustomCreatePayload({
      title: recipe.title,
      summary: recipe.description,
      logic: "all",
      blocks: recipe.blocks,
      visibility: "private",
      lifecycle: "published",
    });
    const config = parseCustomRuleConfig(payload.config);
    assert.equal(config?.logic, "all");
    assert.deepEqual(config?.blocks, recipe.blocks);
    assert.ok(!getChallengeById(recipe.id));
  }
});

test("Every fictional story references an existing official coat, motto, art and unlock rule set", () => {
  for (const story of HERALDIC_STORIES) {
    const quest = getChallengeById(story.questId);
    assert.ok(quest?.badgeIdentity.heraldry.motto);
    assert.ok(quest.badgeIdentity.image && existsSync(`public${quest.badgeIdentity.image}`));
    assert.ok(quest.rules.length > 0);
  }
});

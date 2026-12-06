import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { PrivacyPageView, metadata } from "../src/app/privacy/page";

test("Privacy Policy keeps its adopted public content and actions", () => {
  const html = renderToStaticMarkup(React.createElement(PrivacyPageView, { signedIn: false }));

  assert.equal(metadata.title, "Privacy Policy — Side Quest Chess");
  assert.match(html, /<h1[^>]*>Privacy Policy<\/h1>/);
  assert.match(html, /<strong>Effective:<\/strong> December 6, 2026/);
  assert.match(html, /Chess game verification/);
  assert.match(html, /Safety reports and blocks/);
  assert.match(html, /reported or blocked account and content identifiers/);
  assert.match(html, /not copied into an independent moderation system/);
  assert.match(html, /profile, progress, report, and block data/);
  assert.match(html, /Deleting a reported or blocked account does not currently remove references to that account from report and block records held by other users/);
  assert.match(html, /Retention and deletion/);
  assert.match(html, /href="mailto:sam@crowdler\.com\?subject=Side%20Quest%20Chess%20privacy%20request"/);
  assert.match(html, /aria-label="Controller information"/);
  assert.equal(html.match(/aria-label="Privacy policy sections"/g)?.length, 1);
  const policyDocument = html.match(/<div class="privacy-document-grid">([\s\S]*?)<\/div><aside/)?.[1] ?? "";
  assert.equal(policyDocument.match(/<section /g)?.length, 9, "the redesign preserves every policy section");
});

test("Privacy Policy distinguishes local guest Solo data from public proof requests and account progress", () => {
  const html = renderToStaticMarkup(React.createElement(PrivacyPageView, { signedIn: false }));

  assert.match(html, /Guest Solo progress in the app/);
  assert.match(html, /active quest, selected chess provider and public username, quest start time, proof results \(including public game identifiers and game start times when available\), completed quests/);
  assert.match(html, /The native app uses SecureStore; the app running in a browser uses browser local storage/);
  assert.match(html, /not synchronized or merged into a signed-in account, and does not count toward account or Multiplayer rewards or leaderboards/);
  assert.match(html, /quest identifier, provider, public chess username, quest start time, and any submitted public game ID or link to the Side Quest Chess server/);
  assert.match(html, /retrieves the needed public game information from the chosen chess provider and returns a proof result to the app without creating account progress or a server-side guest progress record/);
  assert.match(html, /Standard hosting, security, and request logs may still be created for these requests/);
  assert.match(html, /Deactivating a quest clears the active quest and its current proof result while keeping completed quests/);
  assert.match(html, /Resetting a quest removes its local completion, saved proof and Coat of Arms, clears the current proof result, and clears the active run if it is that quest/);
  assert.match(html, /earlier data may remain in local storage/);
  assert.match(html, /Deleting a Side Quest Chess account does not reset separate guest progress on the device/);
  assert.match(html, /browse public quest pages without creating an account and play Official Solo Side Quests as a guest in the app/);
});

test("Privacy Policy becomes a desktop reading workspace at the established boundary", async () => {
  const html = renderToStaticMarkup(React.createElement(PrivacyPageView, { signedIn: false }));
  const css = await readFile(new URL("../src/app/globals.css", import.meta.url), "utf8");
  const desktopMedia = css.match(/@media \(min-width: 1180px\) \{[\s\S]*?\/\* End desktop Privacy workspace \*\/[\s\S]*?\}/)?.[0] ?? "";

  assert.match(html, /class="privacy-policy privacy-workspace"/);
  assert.match(html, /class="privacy-workspace-rail"/);
  assert.match(html, /class="privacy-document-grid"/);
  assert.match(desktopMedia, /\.privacy-workspace\s*\{[^}]*width:\s*min\(1320px,\s*100%\)[^}]*grid-template-columns:\s*minmax\(320px,\s*\.72fr\)\s+minmax\(0,\s*1\.8fr\)/);
  assert.match(desktopMedia, /\.privacy-workspace-rail\s*\{[^}]*position:\s*sticky[^}]*top:\s*32px/);
  assert.match(desktopMedia, /\.privacy-document-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(desktopMedia, /\.privacy-workspace\s+\.privacy-document-grid\s+section\s*\{[^}]*min-height:\s*0[^}]*padding:\s*34px/);
  assert.match(desktopMedia, /\.privacy-workspace\s+\.privacy-document-grid\s+:is\(#information,\s*#sharing,\s*#retention,\s*#changes\)\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/);
  assert.match(desktopMedia, /\.privacy-workspace\s+\.privacy-topic-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(desktopMedia, /\.privacy-workspace\s+\.privacy-document-grid\s+:is\(#sharing,\s*#retention\)\s*>\s*p\s*\{[^}]*max-width:\s*96ch/);
  assert.match(desktopMedia, /\.privacy-document-grid\s+\.privacy-contact\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/);
  assert.match(html, /href="#changes"[^>]*>Changes<\/a>/, "the persistent desktop section index reaches every policy section");
  assert.equal(css.replace(desktopMedia, "").includes(".privacy-workspace"), false, "Privacy workspace rules must not alter mobile web below 1180px");
});

test("Privacy Policy keeps the global desktop shell and account state without duplicating its mobile content", async () => {
  const html = renderToStaticMarkup(
    React.createElement(PrivacyPageView, {
      signedIn: true,
      displayName: "Sam",
    }),
  );
  const css = await readFile(new URL("../src/app/mobile-web.css", import.meta.url), "utf8");
  const desktopMedia = css.match(/@media \(min-width: 1180px\) \{[\s\S]*?\/\* End desktop Privacy shell \*\/[\s\S]*?\}/)?.[0] ?? "";

  assert.equal(html.match(/class="sqc-desktop-header-shell"/g)?.length, 1);
  assert.match(html, /aria-label="Desktop shortcuts"/);
  assert.match(html, /aria-current="page"[^>]*href="\/privacy"/);
  assert.match(html, /class="sqc-desktop-sign-in" href="\/account">Sam<\/a>/);
  assert.equal(html.match(/<h1[^>]*>Privacy Policy<\/h1>/g)?.length, 1);
  assert.match(desktopMedia, /\.privacy-desktop-shell\s+\.sqc-desktop-route-only\s*\{[^}]*display:\s*block/);
  assert.equal(css.replace(desktopMedia, "").includes(".privacy-desktop-shell .sqc-desktop-route-only"), false, "mobile Privacy must retain its existing standalone composition below 1180px");
});

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getChallengeById } from "@/lib/challenges";
import {
  COMPETITION_RECIPES,
  CUSTOM_QUEST_RECIPES,
  EDITORIAL_EDITION,
  EDITORIAL_GUIDES,
  EDITORIAL_SECTIONS,
  HERALDIC_STORIES,
} from "@/lib/editorial-library";
import styles from "./editorial.module.css";

export const metadata: Metadata = {
  title: "The Quest Chronicle — Side Quest Chess",
  description: "AI-assisted field guides, multiplayer recipes, custom Side Quest ideas and playful tales behind the official Coats of Arms.",
  alternates: { canonical: "/editorial" },
};

function OfficialQuestLink({ id }: { id: string }) {
  const quest = getChallengeById(id);
  if (!quest) return null;
  return (
    <li>
      <Link href={`/challenges/${quest.id}`} prefetch={false}>{quest.title}</Link>
      <p>{quest.objective}</p>
    </li>
  );
}

export default function EditorialPage() {
  return (
    <main className={styles.page}>
      <header className={styles.masthead}>
        <Link href="/" prefetch={false} className={styles.brand}>
          <Image src="/mobile-source/sqc-coat-of-arms.png" alt="" width={42} height={48} />
          Side Quest Chess
        </Link>
        <Link href="/" prefetch={false} className={styles.backLink}>← Back to home</Link>
      </header>

      <div className={styles.hero}>
        <div>
          <span className={styles.eyebrow}>The editorial library · {EDITORIAL_EDITION}</span>
          <h1>The Quest<br />Chronicle<span>.</span></h1>
          <p>Unreasonable chess, reasonable proof. A little reading room for your next side quest, your next games night, and the shields worth chasing.</p>
          <div className={styles.heroLabel}>AI-assisted editorial · Ideas and fiction, clearly marked</div>
        </div>
        <div className={styles.heroArt} aria-hidden="true"><span>♞</span><small>PLAY · PROVE · QUEST</small></div>
      </div>

      <nav className={styles.contents} aria-label="Chronicle sections">
        {EDITORIAL_SECTIONS.map((section, index) => (
          <a key={section.id} href={`#${section.id}`}>
            <span>0{index + 1}</span><strong>{section.title}</strong><small>{section.subtitle} ↓</small>
          </a>
        ))}
      </nav>

      <section id="guides" className={styles.section} aria-labelledby="guides-heading">
        <header className={styles.sectionHeader}>
          <span className={styles.eyebrow}>01 · Learn</span>
          <h2 id="guides-heading">Field guides</h2>
          <p>Three short reads for players who like their chess with a twist.</p>
        </header>
        <div className={styles.grid}>
          {EDITORIAL_GUIDES.map((guide) => (
            <article id={guide.id} className={styles.card} key={guide.id}>
              <span className={styles.tag}>{guide.label} · Guide</span>
              <h3>{guide.title}</h3>
              {guide.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              <Link className={styles.action} href={guide.link.href} prefetch={false}>{guide.link.label} <span aria-hidden="true">→</span></Link>
            </article>
          ))}
        </div>
      </section>

      <section id="competitions" className={styles.section} aria-labelledby="competitions-heading">
        <header className={styles.sectionHeader}>
          <span className={styles.eyebrow}>02 · Host</span>
          <h2 id="competitions-heading">Competition recipes</h2>
          <p>These are suggested formats, not live events or registrations. Use the existing Multiplayer builder to set up your own table. Select the listed quests, set the suggested options, review all rules and share an invite when ready.</p>
        </header>
        <div className={styles.grid}>
          {COMPETITION_RECIPES.map((recipe) => (
            <article id={recipe.id} className={styles.card} key={recipe.id}>
              <span className={styles.tag}>Event idea · {recipe.duration}</span>
              <h3>{recipe.title}</h3>
              <p>{recipe.description}</p>
              <div className={styles.ruleBox}>
                <h4>Official quest stack</h4>
                <ul className={styles.questList}>
                  {recipe.questIds.map((id) => <OfficialQuestLink id={id} key={id} />)}
                </ul>
                <h4>Suggested table settings</h4>
                <p>{recipe.duration} · {recipe.timeControl} · {recipe.rated} · {recipe.access} · Either provider · Any colour</p>
              </div>
              <p>{recipe.note}</p>
              <Link className={styles.action} href={`/create-multiplayer-side-quest?quest=${recipe.questIds[0]}`} prefetch={false}>Open Multiplayer builder <span aria-hidden="true">→</span></Link>
              <small className={styles.linkNote}>Starts with the first quest; add the others and configure manually.</small>
            </article>
          ))}
        </div>
      </section>

      <section id="quest-recipes" className={styles.section} aria-labelledby="recipes-heading">
        <header className={styles.sectionHeader}>
          <span className={styles.eyebrow}>03 · Invent</span>
          <h2 id="recipes-heading">Quest workshop</h2>
          <p>Three new editorial proposals for the Custom builder. These recipes are not official quests or automatic rewards. Create your own quest, remove unrelated initial conditions, select “Complete every condition”, and enter each listed condition.</p>
        </header>
        <div className={styles.grid}>
          {CUSTOM_QUEST_RECIPES.map((recipe) => (
            <article id={recipe.id} className={styles.card} key={recipe.id}>
              <span className={styles.tag}>Custom idea · {recipe.blocks.length} conditions</span>
              <h3>{recipe.title}</h3>
              <p>{recipe.description}</p>
              <div className={styles.ruleBox}>
                <h4>Builder conditions · all required</h4>
                <ol className={styles.steps}>
                  {recipe.instructions.map((instruction) => <li key={instruction}>{instruction}</li>)}
                </ol>
              </div>
              <p>{recipe.note}</p>
              <Link className={styles.action} href="/create-custom-side-quest" prefetch={false}>Open Custom builder <span aria-hidden="true">→</span></Link>
              <small className={styles.linkNote}>Enter the conditions manually; no quest is created by reading this page.</small>
            </article>
          ))}
        </div>
      </section>

      <section id="heraldry" className={styles.section} aria-labelledby="heraldry-heading">
        <header className={styles.sectionHeader}>
          <span className={styles.eyebrow}>04 · Lore</span>
          <h2 id="heraldry-heading">Heraldic tales</h2>
          <p>Fictional stories inspired by real Side Quest Chess Coats of Arms. The stories are invented; the shields and unlock rules below come from the official quest catalogue.</p>
        </header>
        <div className={styles.grid}>
          {HERALDIC_STORIES.map((tale) => {
            const quest = getChallengeById(tale.questId);
            if (!quest) return null;
            return (
              <article id={tale.id} className={styles.card} key={tale.id}>
                <span className={styles.tag}>Fiction · Official Coat of Arms</span>
                <div className={styles.coatDisplay}>
                  {quest.badgeIdentity.image && <Image src={quest.badgeIdentity.image} alt={`${quest.badgeIdentity.name} Coat of Arms`} width={160} height={176} />}
                  <strong>{quest.badgeIdentity.name}</strong>
                  <span>{quest.badgeIdentity.heraldry.motto}</span>
                </div>
                <h3>{tale.title}</h3>
                <p>{tale.story}</p>
                <details className={styles.ruleBox}>
                  <summary>Official unlock rules</summary>
                  <ul className={styles.rules}>{quest.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
                </details>
                <Link className={styles.action} href={`/challenges/${quest.id}`} prefetch={false}>See {quest.title} <span aria-hidden="true">→</span></Link>
              </article>
            );
          })}
        </div>
      </section>

      <footer className={styles.footer}>
        <strong>Play the game. Earn the proof.</strong>
        <p>All content in this Chronicle is AI-assisted editorial. It does not create live events, change official rules, award trophies, or report player activity. Always play your own moves and follow the chess provider&apos;s fair-play rules.</p>
        <nav aria-label="Chronicle footer links">
          <Link href="/side-quests" prefetch={false}>Solo Side Quests</Link>
          <Link href="/trophy-cabinet" prefetch={false}>Trophy Cabinet</Link>
          <Link href="/support" prefetch={false}>Help &amp; Support</Link>
          <Link href="/terms#conduct" prefetch={false}>Fair use</Link>
        </nav>
      </footer>
    </main>
  );
}

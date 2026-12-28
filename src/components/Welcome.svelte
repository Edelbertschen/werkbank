<script lang="ts">
  // Willkommensfenster beim ersten Start: Sprache und Erscheinungsbild wählen, drei Hinweise, los.
  import { L, getLocale } from '../lib/i18n';
  import { app, savePrefs, applyTheme } from '../lib/app.svelte';
  import { stateSaveNow } from '../lib/platform';
  import { onMount } from 'svelte';
  import * as I from '../lib/icons';

  const p = app.prefs;
  const mod = navigator.platform.includes('Mac') ? '⌘' : L("Strg");
  let switching = $state(false);
  let go: HTMLButtonElement;

  const points: [string, string][] = [
    [L("Alles bleibt auf diesem Rechner"), L("Umwandeln, Texterkennung und Komprimieren laufen lokal. Es wird nichts hochgeladen.")],
    [L("Direkt auf der Seite arbeiten"), L("Text, Bilder und Anmerkungen anklicken und ändern. Jede Änderung lässt sich mit {0}+Z zurücknehmen.", mod)],
    [L("Jedes Werkzeug mit {0}+K", mod), L("Die Befehlssuche findet alles, auch was in der Bandleiste ausgeblendet ist.")],
  ];
  const themes: ['system' | 'light' | 'dark', string][] = [['system', L("Wie System")], ['light', L("Hell")], ['dark', L("Dunkel")]];

  /** Sprache gilt ab dem nächsten Start: speichern und neu laden – das Fenster erscheint wieder */
  async function setLang(l: 'system' | 'de' | 'en') {
    if (p.lang === l) return;
    p.lang = l; switching = true;
    await stateSaveNow('prefs', $state.snapshot(p));
    location.reload();
  }
  function setTheme(t: 'system' | 'light' | 'dark') { p.theme = t; applyTheme(); savePrefs(); }
  async function done() { p.introSeen = true; await stateSaveNow('prefs', $state.snapshot(p)); }
  function key(e: KeyboardEvent) {
    if (e.key === 'Enter' && !(e.target as HTMLElement).closest('button')) { e.preventDefault(); done(); }
    if (e.key === 'Escape') { e.preventDefault(); done(); }
  }
  onMount(() => { setTimeout(() => go?.focus({ preventScroll: true }), 50); });
</script>

<svelte:window onkeydown={key} />

<div class="welcome">
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="wl-h">
    <header class="bench">
      <div class="bench-body">
        <img class="mark" src="/icon.png" alt="" />
        <h2 id="wl-h">{L("Willkommen in der Werkbank")}</h2>
        <p class="lead">{L("Zwei Dinge vorab – beides lässt sich später in den Einstellungen ändern.")}</p>
      </div>
    </header>

    <section class="main">
      <div class="field">
        <span class="lbl">{L("Sprache")}{getLocale() === 'de' ? ' · Language' : ''}</span>
        <div class="seg lang" class:busy={switching}>
          <button aria-pressed={p.lang === 'system'} onclick={() => setLang('system')}>{L("Wie System")}</button>
          <button aria-pressed={p.lang === 'de'} onclick={() => setLang('de')}>Deutsch</button>
          <button aria-pressed={p.lang === 'en'} onclick={() => setLang('en')}>English</button>
        </div>
      </div>

      <div class="field">
        <span class="lbl">{L("Erscheinungsbild")}</span>
        <div class="themes">
          {#each themes as [v, n] (v)}
            <button class="th" aria-pressed={p.theme === v} aria-label={n} onclick={() => setTheme(v)}>
              <span class="mock {v}"><span class="tb"></span><span class="sb"></span><span class="pg"></span></span>
              <span class="tn">{#if p.theme === v}<I.Check size={12} strokeWidth={2.6} />{/if}{n}</span>
            </button>
          {/each}
        </div>
      </div>

      <ol class="points">
        {#each points as [t, d] (t)}
          <li><b>{t}</b><small>{d}</small></li>
        {/each}
      </ol>

      <footer>
        <button class="btn primary go" bind:this={go} onclick={done}>{L("Loslegen")}</button>
      </footer>
    </section>
  </div>
</div>

<style>
  .welcome { position: fixed; inset: 0; z-index: 900; display: grid; place-items: center; padding: 24px; background: rgba(0, 0, 0, 0.4); animation: wl-fade 0.2s both; }
  @keyframes wl-fade { from { opacity: 0; } }
  .sheet { display: flex; flex-direction: column; width: min(620px, 100%); max-height: calc(100vh - 48px); border-radius: 8px; overflow: hidden auto;
    background: var(--surface); box-shadow: var(--shadow-pop); }

  .bench-body { padding: 28px 32px 0; display: flex; flex-direction: column; gap: 6px; }
  .mark { width: 40px; height: 40px; margin-bottom: 10px; }
  h2 { margin: 0; font: 600 22px/1.25 var(--font); letter-spacing: -0.015em; color: var(--text); text-wrap: balance; }
  .lead { margin: 0; font-size: 13px; color: var(--text-2); line-height: 1.5; max-width: 56ch; }

  .main { display: flex; flex-direction: column; gap: 20px; padding: 22px 32px 22px; min-width: 0; }
  .field { display: flex; flex-direction: column; gap: 9px; }
  .lbl { font-size: 12px; font-weight: 600; color: var(--text); }
  .seg.lang { align-self: flex-start; }
  .seg.busy { opacity: 0.55; pointer-events: none; }

  .themes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .th { display: flex; flex-direction: column; gap: 8px; border: 0; background: none; padding: 0; color: var(--text-2); font-size: 12px; text-align: left; }
  .mock { position: relative; display: block; height: 62px; border-radius: 6px; overflow: hidden; box-shadow: 0 0 0 0.5px var(--line-strong), 0 1px 3px rgba(0, 0, 0, 0.08);
    transition: box-shadow 0.15s, transform 0.18s var(--ease); --m-top: #26282A; --m-win: #D6D7D9; --m-bar: #F6F6F7; --m-page: #FFFFFF; --m-line: #CFD0D3; background: var(--m-win); }
  .mock.dark { --m-top: #161718; --m-win: #141516; --m-bar: #27292B; --m-page: #3A3D40; --m-line: #5A5E62; }
  .mock .tb { position: absolute; left: 0; right: 0; top: 0; height: 11px; background: var(--m-top); }
  .mock .sb { position: absolute; left: 0; top: 11px; bottom: 0; width: 22px; background: var(--m-bar); }
  .mock .pg { position: absolute; left: 36px; right: 14px; top: 18px; bottom: 0; background: var(--m-page);
    background-image: linear-gradient(var(--m-line) 0 0), linear-gradient(var(--m-line) 0 0), linear-gradient(var(--m-line) 0 0);
    background-size: 46% 3px, 64% 2px, 56% 2px; background-position: 8px 8px, 8px 16px, 8px 22px; background-repeat: no-repeat; }
  .mock.system::after { content: ''; position: absolute; inset: 0; clip-path: polygon(62% 0, 100% 0, 100% 100%, 38% 100%);
    background: #1F2022; }
  .mock.system { overflow: hidden; }
  .th[aria-pressed='true'] .mock { box-shadow: 0 0 0 2px var(--accent); }
  .tn { display: inline-flex; align-items: center; gap: 5px; padding-left: 2px; }
  .th[aria-pressed='true'] .tn { color: var(--accent-text); font-weight: 600; }

  .points { list-style: none; margin: 0; padding: 18px 0 0; border-top: 0.5px solid var(--line); display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px 20px; }
  .points li { display: grid; grid-template-rows: subgrid; grid-row: span 2; }
  .points b { display: block; font-size: 13px; font-weight: 600; color: var(--text); margin-bottom: 1px; }
  .points small { display: block; font-size: 12.25px; line-height: 1.45; color: var(--text-2); }

  footer { margin-top: auto; display: flex; align-items: center; justify-content: flex-end; gap: 10px; padding-top: 6px; }
  .go { height: 34px; padding: 0 22px; border-radius: 6px; }

  @media (max-width: 560px) { .bench-body, .main { padding-left: 24px; padding-right: 24px; } .points { grid-template-columns: 1fr; gap: 12px; } }
  @media (prefers-reduced-motion: reduce) { .welcome, .sheet { animation: none; } }
</style>

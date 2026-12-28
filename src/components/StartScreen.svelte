<script lang="ts">
  import { L } from '../lib/i18n';
  import { app, active, saveRecent } from '../lib/app.svelte';
  import { openPaths, openDialog, newBlankDoc } from '../lib/actions';
  import { openTool } from '../lib/ui.svelte';
  import { tool } from '../lib/tools';
  import { revealInFolder, isTauri, fileInfo } from '../lib/platform';
  import { fmtAgo } from '../lib/util';
  import { showMenu } from '../lib/menu.svelte';
  import { label as scLabel } from '../lib/shortcuts';
  import * as I from '../lib/icons';

  const doc = $derived(active());
  let filter = $state('');
  const recent = $derived(app.recent.filter(r => !filter || r.name.toLowerCase().includes(filter.toLowerCase())));
  const fresh = $derived(!app.recent.length);
  const starts: [string, any, () => void][] = [
    [L("Leeres Dokument"), I.FilePlus2, () => newBlankDoc()],
    [L("Dateien zusammenführen"), tool('merge').icon, () => startTask('merge')],
    [L("Office-Datei in PDF"), tool('create-office').icon, () => startTask('create-office')],
    [L("Bilder in PDF"), tool('create-images').icon, () => startTask('create-images')],
    [L("Zwei PDFs vergleichen"), tool('compare').icon, () => startTask('compare')],
    [L("Stapelverarbeitung"), tool('batch').icon, () => startTask('batch')],
  ];

  async function startTask(id: string) {
    const t = tool(id);
    if (!t.noDoc && !active()) { await openDialog(); if (!active()) return; }
    app.backstage = false;
    openTool(id);
  }
  async function openRecent(path: string) {
    const info = await fileInfo(path);
    if (isTauri && !info.exists) { app.recent = app.recent.filter(r => r.path !== path); saveRecent(); return; }
    await openPaths([path]);
  }
  function ctx(e: MouseEvent, path: string) {
    showMenu(e, [
      { label: L("Öffnen"), icon: I.FolderOpen, run: () => openRecent(path) },
      { label: L("Im Ordner zeigen"), icon: I.FolderOpen, disabled: !isTauri, run: () => revealInFolder(path) },
      { sep: true, label: '' },
      { label: L("Aus der Liste entfernen"), icon: I.X, run: () => { app.recent = app.recent.filter(r => r.path !== path); saveRecent(); } },
    ]);
  }
  const dirOf = (p: string) => p.replace(/[\\/][^\\/]*$/, '').replace(/^\/(Users|home)\/[^/]+/, '~');
  const folderOf = (p: string) => dirOf(p).split(/[\\/]/).pop() || dirOf(p);
</script>

<div class="start" class:hot={app.dropping}>
  <aside class="side scroll">
    {#if doc}
      <button class="btn back" onclick={() => (app.backstage = false)}><I.ChevronLeft size={14} /><span>{L("Zurück zu „{0}“", doc.title)}</span></button>
    {/if}
    {#if !fresh}<button class="btn primary open" onclick={() => openDialog()}>{L("Datei öffnen")}</button>{/if}
    <nav class="starts" aria-label={L("Neu beginnen")}>
      <h2>{L("Neu")}</h2>
      {#each starts as [label, Icon, run] (label)}<button onclick={run}><Icon size={16} strokeWidth={1.6} />{label}</button>{/each}
    </nav>
    <p class="hint">{L("Jedes Werkzeug findest du mit")} <kbd>{scLabel('Mod+K')}</kbd></p>
  </aside>

  <div class="main scroll">
    {#if fresh}
      <!-- Erster Start: noch keine Dateien -->
      <section class="first" aria-labelledby="first-title">
        <h1 id="first-title">{L("Leg eine Datei auf die Werkbank.")}</h1>
        <p>{L("PDF, Word, Excel, PowerPoint, Bilder, E-Books oder E-Mails. Ziehen, ablegen, loslegen – alles bleibt auf diesem Rechner.")}</p>
        <button class="btn primary open" onclick={() => openDialog()}>{L("Datei öffnen")}</button>
      </section>
    {:else}
      <section aria-labelledby="recent-title">
        <div class="rhead">
          <h1 id="recent-title">{L("Zuletzt geöffnet")}</h1>
          {#if app.recent.length > 6}<input class="input" type="search" placeholder={L("Filtern")} aria-label={L("Filtern")} bind:value={filter} />{/if}
        </div>
        {#if !recent.length}
          <p class="empty">{L("Kein Dokument passt zum Filter.")}</p>
        {:else}
          <div class="recent">
            {#each recent.slice(0, 18) as r (r.path)}
              <button class="rf" onclick={() => openRecent(r.path)} oncontextmenu={e => ctx(e, r.path)} title={r.path}>
                <span class="paper">{#if r.thumb}<img src={r.thumb} alt="" />{:else}<I.FileText size={26} strokeWidth={1.2} />{/if}</span>
                <span class="rn">{r.name}</span>
                <span class="rm num">{fmtAgo(r.at)}<br />{folderOf(r.path)}</span>
              </button>
            {/each}
          </div>
        {/if}
      </section>
      <p class="drophint">{L("Dateien kannst du überall in diesem Fenster ablegen.")}</p>
    {/if}
  </div>
</div>

<style>
  .start { position: absolute; inset: 0; display: flex; background: var(--bar); }
  .start.hot { box-shadow: inset 0 0 0 3px var(--accent); }
  h1 { margin: 0; font: 600 20px/1.3 var(--font); letter-spacing: -0.012em; color: var(--text); }
  h2 { margin: 0 0 4px; padding: 0 10px; font: 600 12px/1.4 var(--font); color: var(--text-3); }
  kbd { font: 500 12px var(--font); color: var(--text-2); white-space: nowrap; }

  /* Links: neu beginnen */
  .side { width: 256px; flex: none; display: flex; flex-direction: column; gap: 20px; padding: 24px 16px 18px; background: var(--panel); border-right: 0.5px solid var(--line-strong); }
  .back { justify-content: flex-start; min-width: 0; }
  .back span { overflow: hidden; text-overflow: ellipsis; }
  .open { height: 34px; padding: 0 18px; }
  .starts { display: flex; flex-direction: column; gap: 1px; }
  .starts button { display: flex; align-items: center; gap: 11px; min-height: 34px; padding: 4px 10px; border: 0; border-radius: 5px; background: none; text-align: left; color: var(--text); }
  .starts button :global(svg) { flex: none; color: var(--text-2); }
  .starts button:hover { background: var(--hover); }
  .hint { margin: auto 0 0; padding: 0 10px; font-size: 12px; line-height: 1.5; color: var(--text-2); }

  /* Rechts: zuletzt geöffnet */
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; padding: 26px 36px 18px; }
  .rhead { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; min-height: 30px; margin-bottom: 22px; }
  .rhead .input { width: 220px; }
  .empty { color: var(--text-2); margin: 0; }
  .recent { display: grid; grid-template-columns: repeat(auto-fill, minmax(148px, 1fr)); gap: 28px 26px; }
  .rf { border: 0; background: none; text-align: left; display: flex; flex-direction: column; gap: 2px; padding: 0; color: var(--text); min-width: 0; }
  .paper { width: 100%; aspect-ratio: 0.77; margin-bottom: 8px; background: #fff; color: #8A8E93; box-shadow: var(--shadow-page); display: grid; place-items: center; overflow: hidden; }
  .paper img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
  .rf:hover .paper { box-shadow: 0 0 0 2px var(--accent); }
  .rf:focus-visible { outline: none; box-shadow: none; }
  .rf:focus-visible .paper { box-shadow: var(--focus); }
  .rn { font-weight: 500; font-size: 12.5px; line-height: 1.35; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .rm { font-size: 11.5px; color: var(--text-3); overflow-wrap: anywhere; }
  .drophint { margin: auto 0 0; padding-top: 28px; font-size: 12px; color: var(--text-3); }

  /* Erster Start */
  .first { margin: auto; padding: 24px 0 72px; max-width: 440px; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
  .first h1 { font-size: 24px; letter-spacing: -0.018em; }
  .first p { margin: 0; font-size: 14px; line-height: 1.55; color: var(--text-2); text-wrap: pretty; }
  .first .open { margin-top: 12px; min-width: 150px; }

  @media (max-width: 760px) { .side { width: 212px; } .main { padding: 22px 20px 16px; } }
</style>

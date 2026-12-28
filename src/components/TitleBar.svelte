<script lang="ts">
  import { L } from '../lib/i18n';
  import { app } from '../lib/app.svelte';
  import { activate, closeDoc, closeOthers, reopenClosed } from '../lib/actions';
  import { showMenu } from '../lib/menu.svelte';
  import { revealInFolder, isTauri } from '../lib/platform';
  import { openTool } from '../lib/ui.svelte';
  import { tool } from '../lib/tools';
  import { os, toggleMaximize } from '../lib/platform';
  import { label as scLabel } from '../lib/shortcuts';
  import * as I from '../lib/icons';

  const quick = $derived(app.prefs.quickAccess.filter(id => { try { tool(id); return true; } catch { return false; } }));
  const mac = os === 'macos';

  function onTabMouse(e: MouseEvent, d: any) {
    if (e.button === 1) { e.preventDefault(); closeDoc(d); }
  }
  function tabMenu(e: MouseEvent, d: any) {
    showMenu(e, [
      { label: L("Schließen"), icon: I.X, run: () => closeDoc(d) },
      { label: L("Andere schließen"), icon: I.X, disabled: app.docs.length < 2, run: () => closeOthers(d) },
      { label: L("Zuletzt geschlossenes wieder öffnen"), icon: I.RotateCcw, disabled: !app.closed.length, run: () => reopenClosed() },
      { sep: true, label: '' },
      { label: L("Im Ordner zeigen"), icon: I.FolderOpen, disabled: !isTauri || !d.path, run: () => revealInFolder(d.path) },
      { label: L("Pfad kopieren"), icon: I.Copy, disabled: !d.path, run: () => navigator.clipboard?.writeText(d.path).catch(() => {}) },
    ]);
  }
  function dbl(e: MouseEvent) { if ((e.target as HTMLElement).closest('button')) return; if (mac) toggleMaximize(); }
</script>

<header class="titlebar" class:mac data-tauri-drag-region ondblclick={dbl}>
  <div class="quick" data-tauri-drag-region>
    <button class="brand" title={L("Start")} aria-label={L("Startseite")} onclick={() => (app.backstage = !app.backstage)} class:on={app.backstage}>
      <img src="/icon.png" alt="" />
    </button>
    {#each quick as id (id)}
      {@const t = tool(id)}
      <button class="qa" title={`${t.label}${t.shortcut ? '  ' + scLabel(t.shortcut) : ''}`} aria-label={t.label} disabled={t.disabled?.()} onclick={() => openTool(id)}>
        <t.icon size={15} strokeWidth={1.7} />
      </button>
    {/each}
  </div>
  <div class="tabs" role="tablist" data-tauri-drag-region>
    {#each app.docs as d (d.id)}
      <div class="tab" class:active={d.id === app.activeId && !app.backstage} role="tab" tabindex="0" aria-selected={d.id === app.activeId}
        title={d.path || d.name} onclick={() => activate(d)} onmousedown={e => onTabMouse(e, d)} oncontextmenu={e => tabMenu(e, d)} onkeydown={e => e.key === 'Enter' && activate(d)}>
        {#if d.protection}<I.Lock size={11} strokeWidth={2} />{/if}
        <span class="name">{d.title}</span>
        {#if d.dirty}<span class="dot" title={L("Ungespeicherte Änderungen")}></span>{/if}
        <button class="x" aria-label={L("{0} schließen", d.title)} onclick={e => { e.stopPropagation(); closeDoc(d); }}><I.X size={12} strokeWidth={2} /></button>
      </div>
    {/each}
    <button class="newtab" title={L("Öffnen")} aria-label={L("Datei öffnen")} onclick={() => openTool('open')}><I.Plus size={14} strokeWidth={2} /></button>
  </div>
  <button class="search" onclick={() => (app.palette = true)} title={L("Befehl oder Werkzeug suchen")}>
    <I.Search size={13} strokeWidth={2} /><span>{L("Werkzeug suchen")}</span><kbd>{scLabel('Mod+K')}</kbd>
  </button>
  <button class="qa gear" title={L("Einstellungen")} aria-label={L("Einstellungen")} onclick={() => openTool('settings')}><I.Settings size={15} strokeWidth={1.7} /></button>
</header>

<style>
  .titlebar { height: 42px; display: flex; align-items: center; gap: 8px; padding: 0 10px; background: var(--chrome); color: var(--chrome-text); min-width: 0; }
  .titlebar.mac { padding-left: 82px; }
  .titlebar :focus-visible { box-shadow: inset 0 0 0 2px var(--chrome-text); }
  .quick { display: flex; align-items: center; gap: 1px; flex: none; }
  .brand { width: 30px; height: 28px; border-radius: 5px; border: 0; padding: 0; background: none; margin-right: 4px; display: grid; place-items: center; }
  .brand img { width: 20px; height: 20px; }
  .brand:hover, .brand.on { background: var(--chrome-hover); }
  .qa { width: 28px; height: 28px; border: 0; background: none; border-radius: 5px; display: grid; place-items: center; color: var(--chrome-text-2); flex: none; }
  .qa:hover:not(:disabled) { background: var(--chrome-hover); color: var(--chrome-text); }
  .qa:disabled { opacity: 0.38; }
  /* Dokument-Reiter: der aktive geht nahtlos in die Bandleiste über */
  .tabs { flex: 1; display: flex; align-items: flex-end; gap: 1px; min-width: 0; overflow-x: auto; scrollbar-width: none; height: 100%; padding: 0 4px; }
  .tabs::-webkit-scrollbar { display: none; }
  .tab { display: flex; align-items: center; gap: 7px; height: 34px; padding: 0 6px 0 13px; border-radius: 6px 6px 0 0; min-width: 0; max-width: 240px; flex: 0 1 auto; color: var(--chrome-text-2); font-weight: 500; font-size: 12.5px; }
  /* feine Trennlinie zwischen ruhenden Reitern */
  .tab { position: relative; }
  .tab:not(.active, :hover, :has(+ .active))::after { content: ''; position: absolute; right: -1px; top: 10px; bottom: 10px; width: 1px; background: var(--chrome-line); }
  .tab:hover { background: var(--chrome-hover); color: var(--chrome-text); }
  .tab.active { background: var(--bar); color: var(--text); }
  .tab .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
  .tab .dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; flex: none; }
  .tab.active .dot { background: var(--accent); }
  .tab .x { width: 20px; height: 20px; border: 0; background: none; border-radius: 4px; display: grid; place-items: center; color: inherit; flex: none; opacity: 0; }
  .tab:hover .x, .tab.active .x, .tab .x:focus-visible { opacity: 0.7; }
  .tab .x:hover { background: var(--chrome-hover); opacity: 1; }
  .tab.active .x:hover { background: var(--pressed); }
  .newtab { width: 28px; height: 28px; border: 0; background: none; border-radius: 5px; color: var(--chrome-text-2); display: grid; place-items: center; flex: none; margin: 0 0 3px 3px; }
  .newtab:hover { background: var(--chrome-hover); color: var(--chrome-text); }
  .search { flex: none; display: flex; align-items: center; gap: 8px; height: 28px; padding: 0 9px; border-radius: 5px; border: 0.5px solid var(--chrome-line); background: rgba(255, 255, 255, 0.06); color: var(--chrome-text-2); width: 230px; }
  .search span { flex: 1; text-align: left; font-size: 12.5px; }
  .search kbd { font: 500 11.5px var(--font); color: inherit; }
  .search:hover { background: var(--chrome-hover); color: var(--chrome-text); }
  @media (max-width: 1050px) { .search { width: auto; } .search span, .search kbd { display: none; } }
</style>

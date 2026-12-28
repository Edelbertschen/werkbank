<script lang="ts">
  import { hideSplash } from '../lib/splash';
  import { L } from '../lib/i18n';
  import { onMount } from 'svelte';
  import { app, active, loadPersisted, toast } from '../lib/app.svelte';
  import { onOpenFiles, onFileDrop, onCloseRequested, closeWindowNow, isTauri } from '../lib/platform';
  import { openPaths, openDropped, insertDropped, confirmQuit, offerRecovery, runTool } from '../lib/actions';
  import { dropTargetAt, type DropTarget } from '../lib/dropzone';
  import { TOOLS, tool } from '../lib/tools';
  import { matches } from '../lib/shortcuts';
  import { viewer } from '../lib/viewer.svelte';
  import { overlay, removeItem, findItem, commitItem } from '../lib/overlay.svelte';
  import { openTool } from '../lib/ui.svelte';
  import TitleBar from './TitleBar.svelte';
  import Ribbon from './Ribbon.svelte';
  import Rail from './Rail.svelte';
  import Sidebar from './Sidebar.svelte';
  import ViewerHost from './ViewerHost.svelte';
  import Organize from './Organize.svelte';
  import TaskPane from './TaskPane.svelte';
  import StatusBar from './StatusBar.svelte';
  import StartScreen from './StartScreen.svelte';
  import DialogHost from './DialogHost.svelte';
  import Toasts from './Toasts.svelte';
  import Busy from './Busy.svelte';
  import Palette from './Palette.svelte';
  import Welcome from './Welcome.svelte';

  const doc = $derived(active());
  let dropTarget = $state<DropTarget | null>(null);

  onMount(async () => {
    await loadPersisted();
    app.ready = true;
    hideSplash();
    // PDF-Engine gleich still vorbereiten – bis eine Datei gewählt ist, ist sie meist fertig
    if (app.prefs.preloadEngines) import('../lib/engines').then(m => m.preloadWhenIdle());
    // KI-Assistenten nur, wenn ausdrücklich erlaubt
    if (app.prefs.mcp && isTauri) import('../lib/mcp').then(m => m.applyMcpPref()).catch(e => console.warn('MCP', e));
    await onOpenFiles(paths => openPaths(paths));
    await onFileDrop((state, p) => {
      if (state === 'leave') { app.dropping = false; dropTarget = null; return; }
      // Über den Miniaturen: an der Stelle einfügen; sonst öffnen
      const t = p?.x != null && p.y != null && active() ? dropTargetAt(p.x, p.y) : null;
      if (state === 'drop') { app.dropping = false; dropTarget = null; if (p) t ? insertDropped(p, t.at) : openDropped(p); return; }
      dropTarget = t; app.dropping = !t;
    });
    await onCloseRequested(async () => {
      const ok = await confirmQuit();
      if (ok && isTauri) await closeWindowNow();
      return ok;
    }, () => app.docs.some(d => d.dirty));
    setTimeout(() => offerRecovery(), 600);
    if (import.meta.env.VITE_WB_TEST) import('../lib/testhook');
  });

  let nudgeTimer: ReturnType<typeof setTimeout> | undefined;
  function onKey(e: KeyboardEvent) {
    const t = e.target as HTMLElement;
    const typing = t.closest('input, textarea, select, [contenteditable="true"], .freeTextEditor, .annotationEditorLayer [contenteditable]');
    if (document.querySelector('.dialog-veil, .welcome')) return;
    if (e.key === 'Escape') {
      if (viewer.presenting) { viewer.endPresent(); return; }
      if (app.palette) { app.palette = false; return; }
      if (app.reading && !typing && !overlay.selected) { app.reading = false; setTimeout(() => viewer.refit(), 60); return; }
      // Esc im Text eines Elements beendet die Eingabe (und hält sie als Stand fest)
      // Esc beendet den Bearbeitungsmodus immer sofort: Eingabe festhalten, zurück zum Auswählen.
      // Das gerade bearbeitete Element bleibt markiert (Formatieren); ein weiteres Esc hebt die Markierung auf.
      if (typing && t.closest('.ov-host')) { (t.closest('[contenteditable], textarea') as HTMLElement | null)?.blur(); app.mode = 'select'; return; }
      if (typing) return;
      if (app.mode !== 'select') { app.mode = 'select'; return; }
      if (overlay.selected) { overlay.selected = null; return; }
      if (app.organize) { if (doc?.selection.length) doc.selection = []; else app.organize = false; return; }
      if (app.pane) { app.pane = null; return; }
      return;
    }
    if (viewer.presenting) {
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); viewer.next(); }
      if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); viewer.prev(); }
      return;
    }
    // Ausgewähltes Overlay-Element löschen
    if (!typing && (e.key === 'Delete' || e.key === 'Backspace') && overlay.selected && doc) {
      e.preventDefault();
      const it = findItem(doc, overlay.selected);
      // Inhalt des PDFs: als gelöscht vormerken (beim Speichern entfernt); eigene Elemente: entfernen
      if (it?.kind === 'move') { it.remove = true; commitItem(doc, it); } else removeItem(doc, overlay.selected);
      return;
    }
    // Ausgewähltes Element mit den Pfeiltasten verschieben (1 pt, mit Umschalt 10 pt)
    if (!typing && app.mode === 'move' && overlay.selected && doc && e.key.startsWith('Arrow') && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const it = findItem(doc, overlay.selected) as any;
      const pg = it && doc.pages[it.page];
      if (it && pg) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = (e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0) / pg.w;
        const dy = (e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0) / pg.h;
        if ('x1' in it) { it.x1 += dx; it.x2 += dx; it.y1 += dy; it.y2 += dy; }
        else if ('rects' in it) it.rects = it.rects.map((q: number[]) => [q[0] + dx, q[1] + dy, q[2], q[3]]);
        else { it.x += dx; it.y += dy; }
        // Mehrere Tastendrücke kurz hintereinander ergeben einen Stand
        const d = doc;
        clearTimeout(nudgeTimer); nudgeTimer = setTimeout(() => commitItem(d, it), 500);
        return;
      }
    }
    // Kürzel aus dem Werkzeugverzeichnis
    for (const t2 of TOOLS) {
      if (!t2.shortcut || !matches(e, t2.shortcut)) continue;
      const plain = !/Mod|Ctrl|Alt/.test(t2.shortcut);
      if (typing && (plain || ['undo', 'redo'].includes(t2.id))) return;
      // pdf.js-Editoren verwalten Rückgängig selbst, solange Eingaben offen sind
      if (['undo', 'redo'].includes(t2.id) && viewer.editorType > 0 && doc?.pendingEdits) return;
      e.preventDefault();
      if (t2.disabled?.()) return;
      openTool(t2.id);
      return;
    }
    if (!typing && doc && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (e.key === 'PageDown' || (e.key === 'ArrowRight' && app.prefs.scroll === 3)) { e.preventDefault(); viewer.next(); }
      else if (e.key === 'PageUp' || (e.key === 'ArrowLeft' && app.prefs.scroll === 3)) { e.preventDefault(); viewer.prev(); }
      else if (e.key === 'Home' && !app.organize) { e.preventDefault(); viewer.goto(1); }
      else if (e.key === 'End' && !app.organize) { e.preventDefault(); viewer.goto(doc.numPages); }
    }
  }

  // Unbekannte Werkzeug-IDs früh auffallen lassen
  if (import.meta.env.DEV) { try { tool('open'); } catch (e) { console.error(e); } }
  void runTool; void toast;
</script>

<svelte:window onkeydown={onKey} />

<div class="app" class:presenting={viewer.presenting} class:night={app.prefs.nightReading} class:reading={app.reading && doc}>
  {#if !viewer.presenting && !(app.reading && doc)}
    <TitleBar />
    <!-- Ohne Dokument hat die Bandleiste nichts zu tun: die Startseite bietet die Einstiege -->
    {#if doc && !app.backstage}<Ribbon />{:else}<div></div>{/if}
  {/if}
  <div class="work">
    {#if doc && !app.backstage && !viewer.presenting && !app.reading}<Rail />{/if}
    {#if doc && app.sidebar && !app.backstage && !viewer.presenting && !app.reading}<Sidebar {doc} />{/if}
    <main class="center">
      <div class="viewer-area" class:hidden={!doc || app.backstage || app.organize}>
        <ViewerHost />
      </div>
      {#if doc && app.organize && !app.backstage}<Organize {doc} />{/if}
      {#if !doc || app.backstage}<StartScreen />{/if}
    </main>
    {#if app.pane && !viewer.presenting && !(app.reading && doc)}<TaskPane />{/if}
  </div>
  {#if !viewer.presenting && !(app.reading && doc)}<StatusBar />{/if}
  {#if app.reading && doc}
    <div class="readchip" data-tauri-drag-region>
      <span class="num">{doc.labelOf(doc.current) || doc.current} / {doc.numPages}</span>
      <button onclick={() => { app.reading = false; setTimeout(() => viewer.refit(), 60); }}>{L("Lesemodus beenden")}<kbd>Esc</kbd></button>
    </div>
  {/if}
</div>

{#if dropTarget}
  {@const l = dropTarget.line}
  <div class="insert-line" class:v={dropTarget.layout === 'grid'} style:left={l.x + 'px'} style:top={l.y + 'px'} style:width={l.w ? l.w + 'px' : null} style:height={l.h ? l.h + 'px' : null}>
    <span>{L("Hier einfügen")}</span>
  </div>
{/if}
{#if app.dropping}
  <div class="drop-veil"><div class="drop-card">{L("Zum Öffnen loslassen")}<span>{L("PDF, Office, Bilder, E-Books, Mails")}</span></div></div>
{/if}
<Palette />
{#if app.ready && !app.prefs.introSeen}<Welcome />{/if}
<DialogHost />
<Busy />
<Toasts />

<style>
  .app { height: 100%; display: grid; grid-template-rows: auto auto minmax(0, 1fr) auto; grid-template-columns: minmax(0, 1fr); background: var(--win); }
  .app.presenting { grid-template-rows: minmax(0, 1fr); background: #000; }
  /* Lesemodus: nur die Seiten, oben ein dezenter Hinweis zum Beenden */
  .readchip { position: fixed; top: 10px; left: 50%; transform: translateX(-50%); z-index: 50; display: flex; align-items: center; gap: 10px; height: 32px; padding: 0 4px 0 12px; border-radius: 6px;
    background: var(--raised); box-shadow: var(--shadow-2); font-size: 12px; color: var(--text-2); opacity: 0.4; transition: opacity 0.2s; }
  .readchip:hover, .readchip:focus-within { opacity: 1; }
  .readchip button { display: flex; align-items: center; gap: 7px; height: 24px; padding: 0 6px 0 10px; border: 0; border-radius: 4px; background: var(--hover); color: var(--text); font-size: 12px; }
  .readchip kbd { font: 500 11px var(--font); color: var(--text-3); }
  /* Arbeitsbereich: Leisten liegen bündig an, getrennt nur durch Haarlinien */
  .work { display: flex; min-height: 0; min-width: 0; }
  .center { flex: 1; position: relative; min-width: 0; min-height: 0; background: var(--canvas); overflow: hidden; }
  .viewer-area { position: absolute; inset: 0; }
  .viewer-area.hidden { visibility: hidden; pointer-events: none; }
  .presenting .center { background: #000; }
  .drop-veil { position: fixed; inset: 0; z-index: 80; display: grid; place-items: center; background: color-mix(in srgb, var(--win) 72%, transparent); animation: fade-in 0.12s; pointer-events: none; box-shadow: inset 0 0 0 3px var(--accent); }
  .drop-card { border-radius: 8px; padding: 24px 40px; background: var(--surface); font: 600 16px var(--font); display: flex; flex-direction: column; align-items: center; gap: 4px; box-shadow: var(--shadow-pop); }
  .drop-card span { font: 400 12.5px var(--font); color: var(--text-2); }
  .insert-line { position: fixed; z-index: 80; pointer-events: none; height: 2px; margin-top: -1px; background: var(--accent); }
  .insert-line.v { width: 2px; height: auto; margin: 0 0 0 -1px; }
  .insert-line span { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); white-space: nowrap; padding: 3px 9px; border-radius: 4px; background: var(--accent); color: var(--on-accent); font: 600 11.5px var(--font); }
</style>

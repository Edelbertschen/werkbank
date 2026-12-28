<script lang="ts">
  import { dialogs, closeDialog } from '../lib/dialogs.svelte';
  import { defaults } from '../lib/fields';
  import Fields from './Fields.svelte';
  import * as I from '../lib/icons';
  import { tick } from 'svelte';

  const top = $derived(dialogs.list[dialogs.list.length - 1]);
  let values = $state<Record<string, any>>({});
  let lastId = -1;
  let box: HTMLDivElement | undefined = $state();

  $effect(() => {
    if (!top || top.id === lastId) return;
    lastId = top.id;
    values = { ...defaults(top.spec.fields), ...(top.spec.values || {}) };
    tick().then(() => {
      const f = box?.querySelector('input:not([type=checkbox]):not([type=color]), textarea, select') as HTMLElement | null;
      (f || box?.querySelector('.btn.primary') as HTMLElement | null)?.focus();
    });
  });

  function press(value: string) { if (top) closeDialog(top.id, { button: value, values: $state.snapshot(values) }); }
  function key(e: KeyboardEvent) {
    if (!top) return;
    if (e.key === 'Escape') { e.stopPropagation(); closeDialog(top.id, null); }
    if (e.key === 'Enter' && !(e.target as HTMLElement).closest('textarea') && !top.spec.component) {
      const p = top.spec.buttons?.find(b => b.primary);
      if (p) { e.preventDefault(); press(p.value); }
    }
  }
</script>

{#if top}
  <div class="dialog-veil" role="presentation" onkeydown={key}>
    <div class="dialog" role="dialog" aria-modal="true" aria-label={top.spec.title} bind:this={box} style:width={(top.spec.width || 440) + 'px'}>
      {#if top.spec.component}
        {@const C = top.spec.component}
        <C {...top.spec.props || {}} title={top.spec.title} done={(r: any) => closeDialog(top.id, r)} />
      {:else}
        <div class="head">
          {#if top.spec.icon}
            <span class="ic {top.spec.icon}">
              {#if top.spec.icon === 'warn'}<I.AlertTriangle size={20} />{:else if top.spec.icon === 'lock'}<I.Lock size={20} />{:else}<I.Info size={20} />{/if}
            </span>
          {/if}
          <div class="tx">
            <h2>{top.spec.title}</h2>
            {#if top.spec.message}<p>{top.spec.message}</p>{/if}
            {#if top.spec.detail}<p class="detail">{top.spec.detail}</p>{/if}
          </div>
        </div>
        {#if top.spec.fields?.length}<div class="fields"><Fields fields={top.spec.fields} bind:values /></div>{/if}
        <div class="buttons">
          {#each top.spec.buttons || [{ label: 'OK', value: 'ok', primary: true }] as b (b.value)}
            <button class="btn" class:primary={b.primary || (b.danger && !top.spec.buttons?.some(x => x.primary))} class:danger={b.danger} onclick={() => press(b.value)}>{b.label}</button>
          {/each}
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .dialog-veil { position: fixed; inset: 0; z-index: 100; background: rgba(0, 0, 0, 0.36); display: grid; place-items: center; padding: 24px; animation: fade-in 0.14s; }
  /* pdf.js bringt eigene Stile für .dialog mit – hier ausdrücklich zurückgesetzt */
  div.dialog { border: 0; color: var(--text); font: 400 13px/1.42 var(--font); max-width: 100%; max-height: calc(100vh - 48px); overflow: auto; background: var(--surface); border-radius: 8px; box-shadow: var(--shadow-pop); padding: 20px 20px 16px; animation: fade-in 0.12s; }
  .head { display: flex; gap: 12px; align-items: flex-start; }
  .ic { display: grid; place-items: center; flex: none; color: var(--text-2); margin-top: 1px; }
  .ic.warn { color: var(--warn); }
  .tx { flex: 1; min-width: 0; }
  h2 { margin: 0 0 5px; font: 600 15px/1.4 var(--font); }
  p { margin: 0 0 4px; color: var(--text-2); line-height: 1.5; font-size: 13px; }
  .detail { font-size: 12px; color: var(--text-3); white-space: pre-wrap; }
  .fields { margin: 16px 0 4px; }
  .buttons { display: flex; justify-content: flex-end; gap: 8px; margin-top: 18px; flex-wrap: wrap; }
  .buttons .btn { min-width: 84px; }
</style>

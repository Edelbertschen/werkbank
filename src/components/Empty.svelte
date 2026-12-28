<script lang="ts">
  // Leerer Zustand: sagt, was hier hingehört, und bietet den nächsten Schritt an.
  import type { Snippet } from 'svelte';
  let { icon: Icon, title, text = '', children }: { icon: any; title: string; text?: string; children?: Snippet } = $props();
</script>

<div class="empty-state">
  <span class="ic"><Icon size={22} strokeWidth={1.4} /></span>
  <h3>{title}</h3>
  {#if text}<p>{text}</p>{/if}
  {#if children}<div class="act">{@render children()}</div>{/if}
</div>

<style>
  .empty-state { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 5px; padding: 32px 18px 20px; }
  .ic { display: grid; place-items: center; margin-bottom: 6px; color: var(--text-3); }
  h3 { margin: 0; font: 600 13px/1.3 var(--font); color: var(--text); }
  p { margin: 0; font-size: 12px; line-height: 1.5; color: var(--text-2); max-width: 32ch; text-wrap: pretty; }
  .act { align-self: stretch; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 10px; }
</style>

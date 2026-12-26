/** 子代理团队面板的样式。 */
export const STYLE = `
.st-root {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
}
.st-root *, .st-root *::before, .st-root *::after { box-sizing: border-box; }
.st-root button, .st-root input, .st-root select, .st-root textarea { font: inherit; }
.st-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.st-heading { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.st-title { margin: 0; font-size: 13px; font-weight: 500; line-height: 20px; }
.st-desc { margin: 0; font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-tertiary); }
.st-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.st-button {
  display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  height: 28px; padding: 0 9px; border: 0; border-radius: var(--dsw-radius-md);
  background: transparent; color: var(--dsw-alias-label-primary);
  font-size: 12px; line-height: 18px; white-space: nowrap; cursor: pointer;
}
.st-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.st-button:disabled { opacity: .45; cursor: not-allowed; }
.st-button-primary { background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); }
.st-button-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
.st-button-outline { border: 0.5px solid var(--dsw-alias-border-l3); }
.st-button-danger { color: var(--dsw-alias-state-error-primary); }
.st-button:focus-visible, .st-input:focus-visible, .st-select:focus-visible, .st-textarea:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
.st-banner {
  margin: 0; padding: 8px 10px; border-radius: var(--dsw-radius-md);
  font-size: 11px; line-height: 17px; overflow-wrap: anywhere;
}
.st-banner-error { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); color: var(--dsw-alias-state-error-primary); }
.st-banner-notice { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, transparent); color: var(--dsw-alias-state-success-primary); }
.st-banner-muted {
  background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary);
  border: 0.5px solid var(--dsw-alias-border-l2);
}
.st-meta { display: flex; align-items: center; gap: 4px 10px; flex-wrap: wrap; font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-tertiary); }
.st-meta code, .st-row-meta code {
  font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 10.5px; overflow-wrap: anywhere;
}
.st-form {
  display: flex; flex-direction: column; gap: 9px; padding: 10px;
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-1);
}
.st-start-form { border-color: var(--dsw-alias-state-business-primary); }
.st-section-head { display: flex; flex-direction: column; gap: 3px; }
.st-section-title { margin: 0; font-size: 12px; font-weight: 500; line-height: 19px; overflow-wrap: anywhere; }
.st-section-desc { margin: 0; font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-tertiary); }
.st-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.st-field-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; }
.st-label { font-size: 11px; font-weight: 500; color: var(--dsw-alias-label-secondary); }
.st-input, .st-select, .st-textarea {
  width: 100%; padding: 6px 8px;
  border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-3); color: var(--dsw-alias-label-primary);
  font-size: 12px; line-height: 18px;
}
.st-input:disabled, .st-select:disabled, .st-textarea:disabled { opacity: .55; }
.st-input::placeholder, .st-textarea::placeholder { color: var(--dsw-alias-label-tertiary); }
.st-textarea { resize: vertical; min-height: 72px; }
.st-select { min-height: 31px; }
.st-hint { margin: 0; font-size: 10.5px; line-height: 16px; color: var(--dsw-alias-label-tertiary); }
.st-tree {
  display: flex; flex-direction: column; gap: 1px; padding: 6px;
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-1);
  max-height: 360px; overflow: auto;
}
.st-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; padding: 5px 4px; border-radius: var(--dsw-radius-sm); }
.st-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
.st-row-main { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1; }
.st-row-title { font-size: 12px; line-height: 19px; overflow-wrap: anywhere; }
.st-row-meta { display: flex; align-items: center; gap: 4px 7px; flex-wrap: wrap; font-size: 10.5px; line-height: 16px; color: var(--dsw-alias-label-tertiary); overflow-wrap: anywhere; }
.st-row-actions { display: flex; align-items: center; gap: 3px; flex-shrink: 0; }
.st-row-actions .st-button { height: 24px; padding: 0 6px; font-size: 11px; }
.st-badge {
  display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-tertiary);
  font-size: 10px; line-height: 15px; white-space: nowrap;
}
.st-badge-running { color: var(--dsw-alias-state-business-primary); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); }
.st-empty { padding: 14px 6px; text-align: center; font-size: 11px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.st-help { font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-secondary); }
.st-help summary { cursor: pointer; font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-secondary); }
.st-help-steps {
  display: flex; flex-direction: column; gap: 3px;
  margin: 6px 0 0; padding-left: 18px;
}
.st-help .st-hint { margin-top: 5px; }
.st-archived { display: flex; flex-direction: column; gap: 6px; }
.st-archived summary { cursor: pointer; font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-secondary); }
.st-archived-list { display: flex; flex-direction: column; gap: 4px; margin-top: 6px; }
.st-archived-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 6px; border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-2); font-size: 11px; }
.st-loading { padding: 10px 2px; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.st-root-name { display: flex; flex-direction: column; gap: 5px; margin: 0; }
.st-root-name-row { display: flex; align-items: flex-end; gap: 8px; flex-wrap: wrap; }
.st-root-name-label {
  display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 160px;
  font-size: 11px; font-weight: 500; line-height: 17px; color: var(--dsw-alias-label-secondary);
}
.st-root-name-dock {
  width: 100%; margin: 0 0 8px; padding: 8px 10px;
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 18px;
}
.st-root-name-dock *, .st-root-name-dock *::before, .st-root-name-dock *::after { box-sizing: border-box; }
.st-root-name-dock button, .st-root-name-dock input { font: inherit; }
.st-root-name-compact .st-hint { font-size: 10px; line-height: 15px; }
.st-root-name-compact .st-banner { padding: 6px 8px; }
`

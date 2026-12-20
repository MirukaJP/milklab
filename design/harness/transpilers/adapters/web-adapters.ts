/**
 * Web Platform Adapters (@layer base)
 *
 * Cross-platform component contracts remain free of DOM/browser-specific CSS quirks
 * (e.g. appearance: none, ::-webkit-details-marker, dialog::backdrop, :has() selectors).
 * This module encapsulates all Web/DOM normalization rules cleanly by component domain.
 */

const FORM_RESET_ADAPTER = `  input, textarea, select, button {
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
    color: inherit;
  }
  :where(a, button, input, select, textarea, summary, [tabindex]):focus-visible {
    outline: var(--focusRing-width) solid var(--focusRing-color);
    outline-offset: var(--focusRing-offset);
    box-shadow: var(--focusRing-innerShadow);
  }`;

const INPUT_ADAPTER = `  /* Input Controls: Focus-within & State Normalization */
  .input__controls {
    display: flex;
    align-items: stretch;
    width: 100%;
    border-radius: var(--radius-element, var(--borderRadius-base-md));
    background-color: var(--color-bg-surface);
    border: var(--spacing-base-px) solid var(--color-border-control);
    transition: var(--transition-colors);
    overflow: hidden;
  }
  .input__controls:focus-within {
    border-color: var(--color-border-focus);
    outline: var(--focusRing-width) solid var(--focusRing-color);
    outline-offset: var(--focusRing-offset);
    box-shadow: var(--focusRing-innerShadow);
  }
  .input__controls:has(.input__field:disabled) {
    opacity: var(--opacity-disabled);
    filter: grayscale(0.8);
    pointer-events: none;
  }
  fieldset.input {
    border: none;
    padding: 0;
    margin: 0;
    min-width: 0;
  }
  fieldset.input > legend {
    padding: 0;
  }
  .input[data-invalid="true"] .input__controls,
  .input:has([aria-invalid="true"]) .input__controls,
  .select[data-invalid="true"] .input__controls,
  .select:has([aria-invalid="true"]) .input__controls {
    border-color: var(--color-border-danger);
    outline: var(--spacing-base-2px) solid var(--color-border-danger);
    outline-offset: var(--spacing-base-px);
  }
  .input:has(input.input__field[readonly], textarea.input__field[readonly]) .input__controls {
    background-color: var(--color-bg-muted);
  }

  /* Input Field Resets */
  .input__field,
  .search-bar__field,
  .combobox__field {
    border: none !important;
    background: transparent !important;
    outline: none !important;
    box-shadow: none !important;
    flex: 1 1 auto;
    min-width: 0;
    width: 100%;
    color: var(--color-text-base);
    box-sizing: border-box;
  }
  select.input__field {
    appearance: none;
    -webkit-appearance: none;
    -moz-appearance: none;
    cursor: pointer;
  }

  /* Input Addon */
  .input__addon.btn,
  .input__addon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    box-shadow: none;
    padding: 0 var(--spacing-base-3);
    color: var(--color-text-muted);
    height: auto;
    min-height: 100%;
    cursor: pointer;
    transition: var(--transition-colors);
    border-radius: 0;
  }
  .input__addon.btn:hover,
  .input__addon:hover {
    color: var(--color-text-base);
    background: transparent;
  }
  .input__controls:has(select.input__field) .input__addon {
    pointer-events: none;
  }

  /* Choice Controls (Checkbox & Radio Web Adapters) */
  .input__choice-group {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-base-2);
  }
  .input__choice-group--inline {
    flex-direction: row;
    flex-wrap: wrap;
    gap: var(--spacing-base-4);
  }
  .input__choice {
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-base-2);
    cursor: pointer;
    font-size: var(--font-size-base);
    color: var(--color-text-base);
    user-select: none;
  }
  .input__choice:has(:disabled) {
    cursor: not-allowed;
    opacity: var(--opacity-disabled);
    filter: grayscale(0.8);
    pointer-events: none;
  }
  .input__choice input[type="checkbox"],
  .input__choice input[type="radio"] {
    appearance: none;
    -webkit-appearance: none;
    width: var(--spacing-base-5);
    height: var(--spacing-base-5);
    margin: 0;
    background-color: var(--color-bg-surface);
    border: var(--spacing-base-px) solid var(--color-border-control);
    cursor: pointer;
    display: inline-grid;
    place-content: center;
    flex-shrink: 0;
    transition: background-color var(--duration-fast), border-color var(--duration-fast);
  }
  .input__choice input[type="checkbox"] {
    border-radius: var(--borderRadius-base-sm);
  }
  .input__choice input[type="radio"] {
    border-radius: var(--borderRadius-base-full);
  }
  .input__choice input[type="checkbox"]:hover:not(:disabled),
  .input__choice input[type="radio"]:hover:not(:disabled) {
    border-color: var(--color-border-focus);
  }
  .input__choice input[type="checkbox"]:focus-visible,
  .input__choice input[type="radio"]:focus-visible {
    outline: var(--focusRing-width) solid var(--focusRing-color);
    outline-offset: var(--focusRing-offset);
    box-shadow: var(--focusRing-innerShadow);
  }
  .input__choice input[type="checkbox"]:checked {
    background-color: var(--color-bg-primary);
    border-color: var(--color-bg-primary);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23ffffff' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='20 6 9 17 4 12'/%3E%3C/svg%3E");
    background-size: var(--layout-proportion-half, 50%) var(--layout-proportion-half, 50%);
    background-position: center;
    background-repeat: no-repeat;
  }
  .input__choice input[type="radio"]:checked {
    background-color: var(--color-bg-primary);
    border-color: var(--color-bg-primary);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ffffff'%3E%3Ccircle cx='12' cy='12' r='5'/%3E%3C/svg%3E");
    background-size: var(--layout-proportion-full, 100%) var(--layout-proportion-full, 100%);
    background-position: center;
    background-repeat: no-repeat;
  }
  .input__choice input[type="checkbox"]:disabled,
  .input__choice input[type="radio"]:disabled {
    opacity: var(--opacity-disabled);
    filter: grayscale(0.8);
    cursor: not-allowed;
    pointer-events: none;
  }`;

const SEARCH_BAR_ADAPTER = `  /* SearchBar Web Adapters */
  .search-bar__field::-webkit-search-cancel-button,
  .search-bar__field::-webkit-search-decoration,
  .search-bar__field::-webkit-search-results-button,
  .search-bar__field::-webkit-search-results-decoration {
    -webkit-appearance: none;
    appearance: none;
    display: none;
  }
  .search-bar__field::-ms-clear {
    display: none;
  }
  .search-bar__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .search-bar__clear-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    padding: 0;
    cursor: pointer;
    flex-shrink: 0;
    border-radius: var(--radius-pill);
    transition: var(--transition-colors);
  }
  .search-bar__clear-button:hover {
    color: var(--color-text-base);
  }
  .search-bar:has(.search-bar__field:placeholder-shown) .search-bar__clear-button,
  .search-bar__clear-button[hidden],
  .search-bar__clear-button[aria-hidden="true"] {
    display: none !important;
  }`;

const COMBOBOX_ADAPTER = `  /* Combobox Web Adapters */
  .combobox {
    position: relative;
  }
  .combobox__dropdown {
    position: absolute;
    top: calc(100% + var(--spacing-base-1));
    left: 0;
    right: 0;
    z-index: var(--zIndex-base-overlay);
    max-height: var(--layout-viewport-dialogContentMax);
  }
  .combobox__clear-button,
  .combobox__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    padding: 0;
    cursor: pointer;
    flex-shrink: 0;
  }
  .combobox__controls:has(.combobox__field:placeholder-shown) .combobox__clear-button,
  .combobox__clear-button[hidden],
  .combobox__clear-button[aria-hidden="true"] {
    display: none !important;
  }
  .combobox:not([data-open="true"]) .combobox__dropdown {
    display: none !important;
  }
  .combobox__option {
    cursor: pointer;
    user-select: none;
  }
  .combobox__option[hidden],
  .combobox__empty[hidden] {
    display: none !important;
  }
  .combobox__option[aria-selected="true"]::after {
    content: "✓";
    font-weight: var(--font-weight-bold);
  }`;

const CAROUSEL_ADAPTER = `  /* Carousel Web Adapters (CSS Scroll Snap) */
  .carousel {
    position: relative;
  }
  .carousel__track {
    overflow-x: auto;
    overflow-y: hidden;
    scroll-snap-type: x mandatory;
    scroll-behavior: smooth;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
  }
  .carousel__track::-webkit-scrollbar {
    display: none;
  }
  .carousel__slide {
    flex: 0 0 100%;
    min-width: 100%;
    scroll-snap-align: start;
    box-sizing: border-box;
  }
  .carousel__nav-button {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    z-index: var(--zIndex-base-content);
    cursor: pointer;
    padding: 0;
    line-height: 1;
  }
  .carousel__nav-button--prev {
    left: var(--spacing-base-2);
  }
  .carousel__nav-button--next {
    right: var(--spacing-base-2);
  }
  .carousel__indicator {
    border: none;
    padding: 0;
    cursor: pointer;
    flex-shrink: 0;
    transition: width var(--duration-fast) var(--easing-standard), background-color var(--duration-fast) var(--easing-standard);
  }`;

const DRAWER_ADAPTER = `  /* Drawer Web Adapters (Native <dialog class="drawer"> Overlay) */
  dialog.drawer {
    position: fixed;
    margin: 0;
    padding: 0;
    height: var(--layout-viewport-fullHeight);
    max-height: var(--layout-viewport-fullHeight);
    max-width: min(var(--layout-container-sm), var(--layout-viewport-drawerMax));
    border: none;
    z-index: var(--zIndex-base-modal);
  }
  dialog.drawer:not([open]) {
    display: none !important;
  }
  dialog.drawer[open] {
    display: flex;
    flex-direction: column;
  }
  dialog.drawer--right {
    inset: 0 0 0 auto;
    border-left: var(--spacing-base-px) solid var(--color-border-base);
  }
  dialog.drawer--left {
    inset: 0 auto 0 0;
    border-right: var(--spacing-base-px) solid var(--color-border-base);
  }
  dialog.drawer::backdrop {
    background-color: var(--color-bg-overlay);
    backdrop-filter: blur(var(--blur-base-sm));
    -webkit-backdrop-filter: blur(var(--blur-base-sm));
  }
  dialog.drawer .drawer__content {
    flex: 1 1 auto;
    overflow-y: auto;
  }
  dialog.drawer .drawer__close-button,
  .drawer:not(#sidebar) .drawer__close-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    cursor: pointer;
    line-height: 1;
    color: var(--color-text-muted);
  }
  dialog.drawer .drawer__close-button:hover,
  .drawer:not(#sidebar) .drawer__close-button:hover {
    color: var(--color-text-base);
    background-color: var(--color-tint-neutral);
  }`;

const ACCORDION_ADAPTER = `  /* Details & Summary Web Adapters for Accordion */
  details.accordion__item summary.accordion__header,
  .accordion__header {
    cursor: pointer;
    user-select: none;
  }
  details.accordion__item summary.accordion__header {
    list-style: none;
  }
  details.accordion__item summary.accordion__header::-webkit-details-marker,
  details.accordion__item summary.accordion__header::marker {
    display: none;
  }
  details.accordion__item[open] > .accordion__header {
    background-color: var(--color-tint-neutral);
  }
  details.accordion__item[open] > .accordion__header .accordion__icon {
    color: var(--color-text-primary);
    transform: rotate(180deg);
  }`;

const NAVIGATION_ADAPTER = `  /* Menu List Web Adapters (Buttons and Links) */
  .menu-list__item {
    cursor: pointer;
    text-align: left;
    text-decoration: none;
    box-sizing: border-box;
    font-family: inherit;
    font-size: inherit;
    color: inherit;
  }
  button.menu-list__item {
    appearance: none;
    -webkit-appearance: none;
  }

  /* Tab Web Adapters (Buttons and Links) */
  button.tab__item,
  a.tab__item {
    border: none;
    background: transparent;
    cursor: pointer;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
    text-decoration: none;
    box-sizing: border-box;
    flex-shrink: 0;
    white-space: nowrap;
  }
  .tab__list {
    overflow-x: auto;
    overflow-y: hidden;
    flex-wrap: nowrap !important;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
  }
  .tab__list::-webkit-scrollbar {
    display: none;
  }
  .tab:not(.tab--pills) .tab__list {
    margin-bottom: calc(var(--spacing-base-px) * -1);
  }
  .tab--enclosed .tab__item {
    border-bottom: var(--spacing-base-px) solid var(--color-border-base);
  }
  .tab--enclosed .tab__item[aria-selected="true"] {
    border-bottom-color: var(--color-bg-surface);
  }
  .tab__icon,
  .tab__label {
    color: inherit;
  }
  .tab__icon svg:not([fill]) {
    fill: currentColor;
  }
  .tab__icon svg[fill=""] {
    fill: currentColor;
  }

  /* ScrollContainer Web Adapters */
  .scroll-container {
    -webkit-overflow-scrolling: touch;
  }

  /* List Web Adapters */
  ul.list,
  .list--unordered {
    list-style-type: disc;
  }
  ol.list,
  .list--ordered {
    list-style-type: decimal;
  }
  .list--none {
    list-style-type: none;
  }
  .list__item::marker {
    color: var(--color-text-primary);
    font-weight: var(--font-weight-semibold);
  }

  /* Pagination Web Adapters */
  button.pagination__item,
  a.pagination__item,
  button.pagination__button,
  a.pagination__button {
    cursor: pointer;
    text-decoration: none;
    min-width: var(--size-target-comfortable);
    min-height: var(--size-target-comfortable);
    user-select: none;
  }
  .pagination__item[aria-current="page"] {
    cursor: default;
  }`;

const TABLE_ADAPTER = `  /* Table Web Adapters */
  table.table {
    border-collapse: collapse;
    width: 100%;
    text-align: left;
  }
  .table__header-cell {
    text-align: left;
    vertical-align: middle;
  }
  .table__cell {
    vertical-align: middle;
  }
  .table tbody tr:last-child .table__cell {
    border-bottom: none;
  }
  .table--striped tbody tr:nth-child(even) {
    background-color: var(--color-bg-muted);
  }
  .table--bordered .table__header-cell:last-child,
  .table--bordered .table__cell:last-child {
    border-right: none;
  }`;

const TOOLTIP_ADAPTER = `  /* Tooltip Web Adapters */
  .tooltip-trigger {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: fit-content;
    max-width: fit-content;
    justify-self: center;
    align-self: center;
  }
  .tooltip {
    position: absolute;
    z-index: var(--zIndex-base-overlay);
    pointer-events: none;
    white-space: nowrap;
    opacity: 0;
    visibility: hidden;
    transition: opacity var(--duration-fast) ease, transform var(--duration-fast) ease, visibility var(--duration-fast) ease;
  }
  .tooltip-trigger:hover,
  .tooltip-trigger:focus-within {
    z-index: var(--zIndex-base-overlay);
  }
  .tooltip-trigger:hover .tooltip,
  .tooltip-trigger:focus-within .tooltip,
  .tooltip[data-open="true"] {
    opacity: 1;
    visibility: visible;
  }

  /* Top (Default) */
  .tooltip,
  .tooltip--top {
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%) translateY(var(--spacing-base-2px));
    margin-bottom: var(--spacing-base-1);
  }
  .tooltip-trigger:hover .tooltip--top,
  .tooltip-trigger:focus-within .tooltip--top,
  .tooltip-trigger:hover .tooltip:not([class*="tooltip--bottom"]):not([class*="tooltip--left"]):not([class*="tooltip--right"]),
  .tooltip-trigger:focus-within .tooltip:not([class*="tooltip--bottom"]):not([class*="tooltip--left"]):not([class*="tooltip--right"]),
  .tooltip--top[data-open="true"] {
    transform: translateX(-50%) translateY(0);
  }

  /* Bottom */
  .tooltip--bottom {
    bottom: auto;
    top: 100%;
    left: 50%;
    transform: translateX(-50%) translateY(calc(var(--spacing-base-2px) * -1));
    margin-top: var(--spacing-base-1);
    margin-bottom: 0;
  }
  .tooltip-trigger:hover .tooltip--bottom,
  .tooltip-trigger:focus-within .tooltip--bottom,
  .tooltip--bottom[data-open="true"] {
    transform: translateX(-50%) translateY(0);
  }

  /* Left */
  .tooltip--left {
    bottom: auto;
    left: auto;
    right: 100%;
    top: 50%;
    transform: translateY(-50%) translateX(var(--spacing-base-2px));
    margin-right: var(--spacing-base-1);
    margin-bottom: 0;
  }
  .tooltip-trigger:hover .tooltip--left,
  .tooltip-trigger:focus-within .tooltip--left,
  .tooltip--left[data-open="true"] {
    transform: translateY(-50%) translateX(0);
  }

  /* Right */
  .tooltip--right {
    bottom: auto;
    right: auto;
    left: 100%;
    top: 50%;
    transform: translateY(-50%) translateX(calc(var(--spacing-base-2px) * -1));
    margin-left: var(--spacing-base-1);
    margin-bottom: 0;
  }
  .tooltip-trigger:hover .tooltip--right,
  .tooltip-trigger:focus-within .tooltip--right,
  .tooltip--right[data-open="true"] {
    transform: translateY(-50%) translateX(0);
  }

  /* Arrow (Optional Slot & Spacing Adjustment) */
  .tooltip:has(.tooltip__arrow).tooltip--top,
  .tooltip:has(.tooltip__arrow):not([class*="tooltip--bottom"]):not([class*="tooltip--left"]):not([class*="tooltip--right"]) {
    margin-bottom: calc(var(--spacing-base-1) + var(--spacing-base-2px));
  }
  .tooltip:has(.tooltip__arrow).tooltip--bottom {
    margin-top: calc(var(--spacing-base-1) + var(--spacing-base-2px));
  }
  .tooltip:has(.tooltip__arrow).tooltip--left {
    margin-right: calc(var(--spacing-base-1) + var(--spacing-base-2px));
  }
  .tooltip:has(.tooltip__arrow).tooltip--right {
    margin-left: calc(var(--spacing-base-1) + var(--spacing-base-2px));
  }

  .tooltip__arrow {
    position: absolute;
    width: var(--spacing-base-2);
    height: var(--spacing-base-2);
    background-color: var(--color-bg-inverse);
    transform: rotate(45deg);
    pointer-events: none;
    border-radius: var(--spacing-base-2px);
  }
  .tooltip--top .tooltip__arrow,
  .tooltip:not([class*="tooltip--bottom"]):not([class*="tooltip--left"]):not([class*="tooltip--right"]) .tooltip__arrow {
    bottom: calc(var(--spacing-base-1) * -1);
    left: 50%;
    margin-left: calc(var(--spacing-base-1) * -1);
  }
  .tooltip--bottom .tooltip__arrow {
    top: calc(var(--spacing-base-1) * -1);
    left: 50%;
    margin-left: calc(var(--spacing-base-1) * -1);
  }
  .tooltip--left .tooltip__arrow {
    right: calc(var(--spacing-base-1) * -1);
    top: 50%;
    margin-top: calc(var(--spacing-base-1) * -1);
  }
  .tooltip--right .tooltip__arrow {
    left: calc(var(--spacing-base-1) * -1);
    top: 50%;
    margin-top: calc(var(--spacing-base-1) * -1);
  }`;

const DIALOG_ADAPTER = `  /* Dialog Web Adapters */
  dialog.dialog,
  .dialog {
    box-sizing: border-box;
    margin: auto;
  }
  dialog.dialog:not([open]) {
    display: none !important;
  }
  dialog.dialog[open] {
    display: flex;
  }
  dialog.dialog {
    position: fixed;
    inset: 0;
    padding: 0;
    border: var(--spacing-base-px) solid var(--color-border-base);
  }
  dialog.dialog::backdrop {
    background-color: var(--color-bg-overlay);
    backdrop-filter: blur(var(--blur-base-sm));
  }
  .dialog__close-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    cursor: pointer;
    line-height: 1;
    color: var(--color-text-muted);
  }
  .dialog__close-button:hover {
    color: var(--color-text-base);
    background-color: var(--color-tint-neutral);
  }
  .dialog__content {
    overflow-y: auto;
    max-height: var(--layout-viewport-dialogContentMax);
  }`;

const SWITCH_ADAPTER = `  /* Switch Web Adapters */
  .switch {
    position: relative;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  button.switch {
    background: transparent;
    border: none;
    padding: 0;
    font: inherit;
    color: inherit;
    text-align: left;
  }
  .switch__input {
    position: absolute;
    opacity: 0;
    width: 0;
    height: 0;
    margin: 0;
    pointer-events: none;
  }
  .switch__track {
    box-sizing: border-box;
    flex-shrink: 0;
  }
  .switch__thumb {
    display: block;
    flex-shrink: 0;
    transform: translateX(var(--spacing-base-0));
  }
  .switch[aria-checked="true"] .switch__thumb,
  .switch:has(.switch__input:checked) .switch__thumb {
    transform: translateX(var(--spacing-base-4));
  }
  .switch--sm[aria-checked="true"] .switch__thumb,
  .switch--sm:has(.switch__input:checked) .switch__thumb {
    transform: translateX(var(--spacing-base-3));
  }
  .switch--lg[aria-checked="true"] .switch__thumb,
  .switch--lg:has(.switch__input:checked) .switch__thumb {
    transform: translateX(var(--spacing-base-4));
  }
  .switch:focus-visible {
    outline: none;
    box-shadow: none;
  }
  .switch:focus-visible .switch__track,
  .switch:has(.switch__input:focus-visible) .switch__track {
    outline: var(--focusRing-width) solid var(--focusRing-color);
    outline-offset: var(--focusRing-offset);
    box-shadow: var(--focusRing-innerShadow);
  }
  .switch:has(.switch__input:disabled),
  .switch[aria-disabled="true"],
  .switch:disabled {
    opacity: var(--opacity-disabled);
    cursor: not-allowed;
    pointer-events: none;
  }`;

const A11Y_MEDIA_ADAPTER = `  /* Accessibility OS/User Preference Adapters (WCAG 2.3.3 & Forced Colors) */
  @media (prefers-reduced-motion: reduce) {
    html {
      scroll-behavior: auto !important;
    }
    *, *::before, *::after {
      animation: none !important;
      transition: none !important;
    }
  }

  @media (forced-colors: active) {
    :focus-visible {
      outline: var(--focusRing-width) solid Highlight !important;
      outline-offset: var(--focusRing-offset);
    }
    .btn--filled,
    .btn--tinted,
    .badge--filled,
    .chip--filled {
      border: var(--spacing-base-px) solid ButtonText;
    }
    .input__choice input[type="checkbox"]:checked,
    .input__choice input[type="radio"]:checked,
    .switch[aria-checked="true"] .switch__track,
    .switch:has(.switch__input:checked) .switch__track {
      background-color: Highlight;
      border-color: Highlight;
    }
    .switch__thumb {
      background-color: HighlightText;
      border: var(--spacing-base-px) solid CanvasText;
    }
    .tab__item[aria-selected="true"],
    .pagination__item[aria-current="page"] {
      border-color: Highlight;
    }
  }`;

export function buildWebAdaptersLayer(): string {
  const sections = [
    FORM_RESET_ADAPTER,
    INPUT_ADAPTER,
    SEARCH_BAR_ADAPTER,
    COMBOBOX_ADAPTER,
    CAROUSEL_ADAPTER,
    ACCORDION_ADAPTER,
    NAVIGATION_ADAPTER,
    TABLE_ADAPTER,
    TOOLTIP_ADAPTER,
    DIALOG_ADAPTER,
    DRAWER_ADAPTER,
    SWITCH_ADAPTER,
    A11Y_MEDIA_ADAPTER
  ];
  return `@layer base {\n${sections.join('\n\n')}\n}\n\n`;
}

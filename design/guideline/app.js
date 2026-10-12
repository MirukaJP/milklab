document.addEventListener('DOMContentLoaded', async () => {
  console.log('Guideline Portal Initialized (Dynamic Catalog Mode).');

  let catalog = null;
  const embeddedDataEl = document.getElementById('catalog-data');
  if (embeddedDataEl && embeddedDataEl.textContent.trim()) {
    try {
      catalog = JSON.parse(embeddedDataEl.textContent);
      console.log('Loaded catalog from embedded #catalog-data script tag.');
    } catch (e) {
      console.warn('Failed to parse embedded #catalog-data:', e);
    }
  }

  if (!catalog) {
    try {
      const res = await fetch('catalog.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      catalog = await res.json();
    } catch (err) {
      console.error('Failed to load catalog.json:', err);
      return;
    }
  }

  const { brand, tokens, components } = catalog;

  // 1. ブランドメタデータ・タイトルの反映
  if (brand) {
    document.title = `${brand.title || 'Design'} - Guidelines`;
    const sidebarTitle = document.getElementById('sidebar-title');
    if (sidebarTitle) sidebarTitle.textContent = `${brand.title || 'Design'} System`;
    const brandHeading = document.getElementById('brand-heading');
    if (brandHeading) {
      const titleEl = brandHeading.querySelector('.heading__title');
      if (titleEl) {
        titleEl.textContent = `${brand.title || 'Design'} Guidelines`;
      } else {
        brandHeading.textContent = `${brand.title || 'Design'} Guidelines`;
      }
    }
    const brandDesc = document.getElementById('brand-desc');
    if (brandDesc && brand.description) brandDesc.textContent = brand.description;


    // Dynamic Google Fonts injection if specified in brand seeds
    if (brand.seeds?.typography?.google_fonts_url) {
      const existingFontLink = document.getElementById('dynamic-brand-fonts');
      if (!existingFontLink) {
        const link = document.createElement('link');
        link.id = 'dynamic-brand-fonts';
        link.rel = 'stylesheet';
        link.href = brand.seeds.typography.google_fonts_url;
        document.head.appendChild(link);
      }
    }

    // Version badges
    document.querySelectorAll('.mobile-header .badge__label, .sidebar__brand .badge__label').forEach(el => {
      el.textContent = `v${brand.version || '1.0.0'}`;
    });
    const headerTitle = document.querySelector('.mobile-header .heading__title');
    if (headerTitle) headerTitle.textContent = brand.title || 'Design System';
  }

  // テーマ切り替え
  const themeSelect = document.getElementById('theme-select');
  if (themeSelect) {
    themeSelect.addEventListener('change', (e) => {
      document.documentElement.setAttribute('data-theme', e.target.value);
    });
  }

  // 1.2 & 1.3 Drawer レイアウト & デスクトップ開閉挙動 連動制御
  const drawerLayoutSelect = document.getElementById('drawer-layout-select');
  const drawerBehaviorSelect = document.getElementById('drawer-behavior-select');

  let savedLayout = localStorage.getItem('milklab-drawer-layout') || 'push';
  let savedBehavior = localStorage.getItem('milklab-drawer-behavior') || 'collapsible';

  // Overlay時はFixedを禁止（被るタイプの常時固定を排除）
  if (savedLayout === 'overlay' && savedBehavior === 'fixed') {
    savedBehavior = 'collapsible';
    localStorage.setItem('milklab-drawer-behavior', 'collapsible');
  }

  const syncBehaviorOptions = (layout) => {
    if (!drawerBehaviorSelect) return;
    const fixedOption = drawerBehaviorSelect.querySelector('option[value="fixed"]');
    if (layout === 'overlay') {
      if (fixedOption) fixedOption.disabled = true;
      if (drawerBehaviorSelect.value === 'fixed') {
        drawerBehaviorSelect.value = 'collapsible';
        document.body.classList.remove('drawer-mode--fixed');
        document.body.classList.add('drawer-mode--collapsible');
        localStorage.setItem('milklab-drawer-behavior', 'collapsible');
      }
    } else {
      if (fixedOption) fixedOption.disabled = false;
    }
  };

  document.body.classList.add('app-layout', `layout--${savedLayout}`, `app-layout--${savedLayout}`, `drawer-mode--${savedBehavior}`);

  if (drawerLayoutSelect) {
    drawerLayoutSelect.value = savedLayout;
    drawerLayoutSelect.addEventListener('change', (e) => {
      const mode = e.target.value;
      document.body.classList.remove('layout--push', 'layout--overlay', 'app-layout--push', 'app-layout--overlay');
      document.body.classList.add(`layout--${mode}`, `app-layout--${mode}`);
      localStorage.setItem('milklab-drawer-layout', mode);
      syncBehaviorOptions(mode);
    });
  }

  if (drawerBehaviorSelect) {
    drawerBehaviorSelect.value = savedBehavior;
    syncBehaviorOptions(savedLayout);
    drawerBehaviorSelect.addEventListener('change', (e) => {
      const behavior = e.target.value;
      document.body.classList.remove('drawer-mode--collapsible', 'drawer-mode--fixed');
      document.body.classList.add(`drawer-mode--${behavior}`);
      localStorage.setItem('milklab-drawer-behavior', behavior);
      if (behavior === 'fixed') {
        document.body.classList.remove('drawer-is-closed', 'app-layout--sidebar-closed');
      }
    });
  }

  // 1.4 デスクトップ開閉操作 (Collapse / Open)
  const drawerCollapseBtn = document.getElementById('drawer-collapse-btn');
  const desktopDrawerOpen = document.getElementById('desktop-drawer-open');

  const collapseDesktopDrawer = () => {
    if (document.body.classList.contains('drawer-mode--fixed')) return;
    document.body.classList.add('drawer-is-closed', 'app-layout--sidebar-closed');
  };

  const expandDesktopDrawer = () => {
    document.body.classList.remove('drawer-is-closed', 'app-layout--sidebar-closed');
  };

  if (drawerCollapseBtn) drawerCollapseBtn.addEventListener('click', collapseDesktopDrawer);
  if (desktopDrawerOpen) desktopDrawerOpen.addEventListener('click', expandDesktopDrawer);

  // モバイルドロワーメニュー制御
  const sidebar = document.getElementById('sidebar');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');
  const menuToggle = document.getElementById('menu-toggle');
  const menuClose = document.getElementById('menu-close');

  const openDrawer = () => {
    if (sidebar) sidebar.classList.add('is-open');
    if (sidebarBackdrop) sidebarBackdrop.classList.add('is-open');
    document.body.classList.add('mobile-drawer-open');
  };

  const closeDrawer = () => {
    if (sidebar) sidebar.classList.remove('is-open');
    if (sidebarBackdrop) sidebarBackdrop.classList.remove('is-open');
    document.body.classList.remove('mobile-drawer-open');
  };

  if (menuToggle) menuToggle.addEventListener('click', openDrawer);
  if (menuClose) menuClose.addEventListener('click', closeDrawer);
  if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeDrawer);

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    if (e.key === 'Escape') {
      closeDrawer();
      if (window.innerWidth > 900 && !document.body.classList.contains('drawer-mode--fixed')) {
        collapseDesktopDrawer();
      }
    } else if (e.key === '[' && window.innerWidth > 900) {
      if (document.body.classList.contains('drawer-mode--fixed')) return;
      if (document.body.classList.contains('drawer-is-closed')) {
        expandDesktopDrawer();
      } else {
        collapseDesktopDrawer();
      }
    }
  });

  // 2. サイドバーナビゲーションの動的構築
  const sidebarNav = document.getElementById('sidebar-nav');
  if (sidebarNav) {
    let navHtml = `
      <div class="nav-group">
        <div class="nav-group-title">Overview</div>
        <a href="#overview">Introduction</a>
      </div>
      <div class="nav-group">
        <div class="nav-group-title">Foundations</div>
        <a href="#foundations-color">Color (Semantic)</a>
        <a href="#foundations-alpha">Alpha (Color Translucency)</a>
        <a href="#foundations-opacity">Opacity (Element States)</a>
        <a href="#foundations-typography">Typography (Composite)</a>
        <a href="#foundations-spacing">Spacing</a>
        <a href="#foundations-shape">Shape</a>
        <a href="#foundations-elevation">Elevation</a>
      </div>
      <div class="nav-group">
        <div class="nav-group-title">Components</div>
    `;
    for (const compName of Object.keys(components || {})) {
      const compData = components[compName];
      const formattedName = compData?.name || (compName.charAt(0).toUpperCase() + compName.slice(1));
      navHtml += `<a href="#component-${compName.toLowerCase()}">${formattedName}</a>`;
    }
    navHtml += `
      </div>
      <div class="nav-group">
        <div class="nav-group-title">Primitives</div>
        <a href="#primitives-color">Color Palette</a>
        <a href="#primitives-typography">Typography Scales</a>
      </div>
    `;
    sidebarNav.innerHTML = navHtml;
    sidebarNav.addEventListener('click', (e) => {
      if (e.target.tagName === 'A' || e.target.closest('a')) {
        closeDrawer();
      }
    });

    // ScrollSpy: スクロール位置に応じたサイドメニューのアクティブ連動
    const navLinks = sidebarNav.querySelectorAll('a');
    const updateActiveNav = () => {
      const scrollPos = window.scrollY + 120;
      let currentHref = '';
      navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href && href.startsWith('#')) {
          const target = document.getElementById(href.slice(1));
          if (target && target.offsetTop <= scrollPos) {
            currentHref = href;
          }
        }
      });
      if (currentHref) {
        navLinks.forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === currentHref);
        });
      }
    };
    window.addEventListener('scroll', updateActiveNav, { passive: true });
    setTimeout(updateActiveNav, 100);
  }

  function createBadge(text, modifier = '') {
    return `<span class="badge badge--soft ${modifier}"><span class="badge__label font-mono">${text}</span></span>`;
  }

  // Fail-Local: Strip hardcoded inline styles in any rendered HTML (Nothing formed)
  function sanitizeInlineStyles(htmlString) {
    if (!htmlString || typeof htmlString !== 'string') return '';
    return htmlString.replace(/style=["']([^"']*)["']/gi, (match, styleContent) => {
      // Check if style contains raw hardcoded values (raw px, rem, em, hex, rgb)
      if (/(#[0-9a-fA-F]{3,8}|rgba?\(|\b[1-9]\d*(\.\d+)?(px|rem|em|vh|vw)\b)/i.test(styleContent)) {
        console.warn(`⚠️ [Fail-Local] Omitted hardcoded inline style: "${styleContent}". Nothing formed.`);
        return ''; // Drop completely - nothing formed
      }
      return match;
    });
  }

  // Helper: Token Alias ({path.to.token}) -> CSS Var (--path-to-token)
  function aliasToVar(aliasStr) {
    if (!aliasStr || typeof aliasStr !== 'string') return '';
    const clean = aliasStr.replace(/^\{|\}$/g, '');
    return `--${clean.replace(/\./g, '-')}`;
  }

  // Helper: Safely format token value (handles string, number, and composite objects)
  function formatTokenValue(val) {
    if (val === null || val === undefined) return '';
    if (typeof val === 'string' || typeof val === 'number') return String(val);
    if (typeof val === 'object') {
      if ('color' in val && 'alpha' in val) {
        let alphaPercentStr = '';
        if (typeof val.alpha === 'number') {
          alphaPercentStr = `${Math.round(val.alpha * 100)}%`;
        } else if (typeof val.alpha === 'string') {
          const match = val.alpha.match(/\{alpha\.([^}]+)\}/);
          const alphaKey = match ? match[1] : val.alpha.replace(/^\{|\}$/g, '');
          const alphaToken = tokens?.primitive?.alpha?.[alphaKey];
          const resolvedVal = (alphaToken && typeof alphaToken === 'object' && '$value' in alphaToken) ? alphaToken.$value : alphaToken;
          if (typeof resolvedVal === 'number') {
            alphaPercentStr = `${Math.round(resolvedVal * 100)}%`;
          } else {
            const parsed = parseFloat(val.alpha);
            if (!isNaN(parsed)) {
              alphaPercentStr = `${Math.round(parsed * 100)}%`;
            } else {
              alphaPercentStr = `var(${aliasToVar(val.alpha)})`;
            }
          }
        }
        return `color-mix(in srgb, ${val.color} ${alphaPercentStr}, transparent)`;
      }
      if ('width' in val && 'style' in val && 'color' in val) {
        return `${val.width} ${val.style} ${val.color}`;
      }
      if ('offsetX' in val && 'offsetY' in val) {
        return `${val.offsetX} ${val.offsetY} ${val.blur || '0'} ${val.spread || '0'} ${val.color}`;
      }
      if ('min' in val && 'max' in val && 'rate' in val) {
        return val.base ? `clamp(${val.min}, calc(${val.base} + ${val.rate}), ${val.max})` : `clamp(${val.min}, ${val.rate}, ${val.max})`;
      }
      if ('gradientType' in val && 'from' in val && 'to' in val) {
        return val.gradientType === 'radial' ? `radial-gradient(circle, ${val.from}, ${val.to})` : `linear-gradient(${val.from}, ${val.to})`;
      }
      return JSON.stringify(val);
    }
    return String(val);
  }

  // =========================================================
  // 3. Primitives: Color Palette の描画 (単一色 & スケール対応)
  // =========================================================
  const paletteGrid = document.getElementById('palette-grid');
  if (paletteGrid && tokens?.primitive?.color) {
    let paletteHtml = '';
    const colorRoot = tokens.primitive.color.base || tokens.primitive.color;
    
    // スケールグループと単一カラーの分離
    const standaloneColors = [];
    const scaleGroups = [];

    for (const [key, val] of Object.entries(colorRoot)) {
      if (val && typeof val === 'object') {
        if ('$value' in val) {
          standaloneColors.push({ name: key, ...val });
        } else {
          scaleGroups.push({ name: key, steps: val });
        }
      }
    }

    // 単一カラー（white, black等）の描画
    if (standaloneColors.length > 0) {
      paletteHtml += `
        <div class="card card--bordered">
          <div class="card__header">
            <div class="card__title">Standalone Neutrals</div>
          </div>
          <div class="card__content">
            <div class="grid grid--cols-dense grid--gap-sm">
      `;
      for (const item of standaloneColors) {
        const varName = `--color-base-${item.name}`;
        paletteHtml += `
          <div class="stack stack--gap-xs typography-caption-xs">
            <div class="swatch-preview" style="background-color: var(${varName});"></div>
            <div style="font-weight: 600;">${item.name}</div>
            <div class="font-mono text-muted">${item.$value}</div>
          </div>
        `;
      }
      paletteHtml += `
            </div>
          </div>
        </div>
      `;
    }

    // カラースケールグループの描画
    for (const group of scaleGroups) {
      const title = group.name.charAt(0).toUpperCase() + group.name.slice(1);
      paletteHtml += `
        <div class="card card--bordered">
          <div class="card__header">
            <div class="card__title">${title} Scale</div>
          </div>
          <div class="card__content">
            <div class="grid grid--cols-dense grid--gap-sm">
      `;
      for (const [step, stepVal] of Object.entries(group.steps)) {
        const varName = `--color-base-${group.name}-${step}`;
        const hex = (stepVal && typeof stepVal === 'object' && stepVal.$value) ? stepVal.$value : stepVal;
        paletteHtml += `
          <div class="stack stack--gap-xs typography-caption-xs">
            <div class="swatch-preview" style="background-color: var(${varName});"></div>
            <div style="font-weight: 600;">${step}</div>
            <div class="font-mono text-muted">${formatTokenValue(hex)}</div>
          </div>
        `;
      }
      paletteHtml += `
            </div>
          </div>
        </div>
      `;
    }

    paletteGrid.innerHTML = paletteHtml;
  }

  // =========================================================
  // 4. Primitives: Typography Scales の描画
  // =========================================================
  const typoGroups = document.getElementById('typography-groups');
  if (typoGroups && tokens?.primitive?.font) {
    const { size, weight, lineHeight, family } = tokens.primitive.font;
    let typoScalesHtml = '';

    // Font Family
    if (family) {
      typoScalesHtml += `
        <div class="card card--bordered">
          <div class="card__header"><div class="card__title">Font Family</div></div>
          <div class="card__content stack stack--gap-lg">
      `;
      for (const [k, v] of Object.entries(family)) {
        const val = v?.$value || v;
        const desc = v?.$description || '';
        typoScalesHtml += `
          <div class="stack stack--gap-xs" style="font-family: var(--font-family-${k}); border-bottom: var(--spacing-base-px) solid var(--color-border-muted); padding-bottom: var(--spacing-base-3);">
            <div style="font-weight: 600; font-size: var(--font-size-lg);">${k} (${val})</div>
            <div class="text-muted typography-caption-sm">${desc}</div>
            <div class="typography-body-base">
              美しい日本語フォント ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789
            </div>
          </div>
        `;
      }
      typoScalesHtml += `</div></div>`;
    }

    // Font Size
    if (size) {
      typoScalesHtml += `
        <div class="card card--bordered">
          <div class="card__header"><div class="card__title">Font Size Scales</div></div>
          <div class="card__content stack stack--gap-lg">
      `;
      for (const [k, v] of Object.entries(size)) {
        const val = v?.$value || v;
        const desc = v?.$description || '';
        typoScalesHtml += `
          <div class="stack stack--gap-xs" style="border-bottom: var(--spacing-base-px) solid var(--color-border-muted); padding-bottom: var(--spacing-base-3);">
            <div class="font-mono text-muted typography-caption-xs">size.${k} (${formatTokenValue(val)})</div>
            <div style="font-size: var(--font-size-${k}); line-height: 1.2;">${brand?.title || 'Design System'} 美しい日本語と欧文フォント 0123</div>
          </div>
        `;
      }
      typoScalesHtml += `</div></div>`;
    }

    // Font Weight
    if (weight) {
      typoScalesHtml += `
        <div class="card card--bordered">
          <div class="card__header"><div class="card__title">Font Weight Scales</div></div>
          <div class="card__content stack stack--gap-lg">
      `;
      for (const [k, v] of Object.entries(weight)) {
        const val = v?.$value || v;
        typoScalesHtml += `
          <div class="stack stack--gap-xs" style="border-bottom: var(--spacing-base-px) solid var(--color-border-muted); padding-bottom: var(--spacing-base-3);">
            <div class="font-mono text-muted typography-caption-xs">weight.${k} (${val})</div>
            <div style="font-weight: var(--font-weight-${k}); font-size: var(--font-size-lg);">${brand?.title || 'Design System'} 美しい日本語と欧文フォントウェイト 0123</div>
          </div>
        `;
      }
      typoScalesHtml += `</div></div>`;
    }

    // Line Height
    if (lineHeight) {
      typoScalesHtml += `
        <div class="card card--bordered">
          <div class="card__header"><div class="card__title">Line Height Scales</div></div>
          <div class="card__content stack stack--gap-lg">
      `;
      for (const [k, v] of Object.entries(lineHeight)) {
        const val = v?.$value || v;
        typoScalesHtml += `
          <div class="stack stack--gap-xs" style="border-bottom: var(--spacing-base-px) solid var(--color-border-muted); padding-bottom: var(--spacing-base-3);">
            <div class="font-mono text-muted typography-caption-xs">lineHeight.${k} (${val})</div>
            <div class="typography-body-base" style="line-height: var(--font-lineHeight-${k});">デザインシステムは単なる規則の集積ではなく、プロダクト全体で心地よい視覚体験を紡ぎ出すための共通言語です。タイポグラフィにおける行間（Line Height）は、文字の大きさや視線移動の負荷に直結し、長文読解の快適さや情報伝達の明瞭さを左右する極めて重要な要素です。適切な垂直リズムを保つことで、どのような画面幅やデバイスにおいても破綻のない自然で調和のとれた組版を実現します。</div>
          </div>
        `;
      }
      typoScalesHtml += `</div></div>`;
    }

    typoGroups.innerHTML = typoScalesHtml;
  }

  // =========================================================
  // 5. Foundations: Semantic Color の描画
  // =========================================================
  const semanticList = document.getElementById('semantic-list');
  if (semanticList && tokens?.semanticLight?.color) {
    let semHtml = '<div class="stack stack--gap-xl">';
    const flattenCategory = (obj, prefix = '') => {
      let entries = [];
      for (const [k, v] of Object.entries(obj)) {
        const p = prefix ? `${prefix}-${k}` : k;
        if (v && typeof v === 'object' && '$value' in v) {
          entries.push({ name: p, val: v.$value, desc: v.$description || '' });
        } else if (v && typeof v === 'object') {
          entries = entries.concat(flattenCategory(v, p));
        }
      }
      return entries;
    };

    for (const [categoryKey, categoryObj] of Object.entries(tokens.semanticLight.color)) {
      if (!categoryObj || typeof categoryObj !== 'object') continue;
      const items = flattenCategory(categoryObj, categoryKey);
      if (items.length === 0) continue;

      semHtml += `
        <div class="card card--bordered">
          <div class="card__header">
            <div class="card__title" style="text-transform: capitalize;">${categoryKey} Color Tokens</div>
          </div>
          <div class="card__content">
            <div class="grid grid--cols-wide grid--gap-md">
              ${items.map(item => {
                const varName = `--color-${item.name}`;
                return `
                  <div class="stack stack--horizontal stack--gap-sm stack--align-center" style="min-width: 0;">
                    <div class="swatch-preview checker-pattern" style="width: var(--spacing-base-8); height: var(--spacing-base-8); flex-shrink: 0; border-radius: var(--borderRadius-base-xs);">
                      <div style="width: 100%; height: 100%; border-radius: inherit; background-color: var(${varName});"></div>
                    </div>
                    <div class="stack stack--gap-0" style="min-width: 0; overflow: hidden;">
                      <div style="font-weight: 600; font-size: var(--font-size-xs); text-overflow: ellipsis; overflow: hidden; white-space: nowrap;" title="${varName}">${varName}</div>
                      <div class="font-mono text-muted typography-caption-xs" style="text-overflow: ellipsis; overflow: hidden; white-space: nowrap;" title="${formatTokenValue(item.val)}">${formatTokenValue(item.val)}</div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;
    }
    semHtml += '</div>';
    semanticList.innerHTML = semHtml;
  }

  // =========================================================
  // 5.5. Foundations: Alpha (Color Translucency) の描画
  // =========================================================
  const alphaShowcase = document.getElementById('alpha-showcase');
  if (alphaShowcase && tokens?.primitive?.alpha) {
    let swatchesHtml = '';
    for (const [k, v] of Object.entries(tokens.primitive.alpha)) {
      const val = v?.$value ?? v;
      const desc = v?.$description || '';
      const percent = Math.round(Number(val) * 100);
      swatchesHtml += `
        <div class="alpha-swatch-item stack stack--gap-xs">
          <div class="swatch-preview checker-pattern">
            <div class="alpha-swatch-fill" style="background-color: color-mix(in srgb, var(--color-base-white) ${percent}%, transparent);"></div>
          </div>
          <div class="stack stack--gap-xs">
            <span style="font-weight: var(--font-weight-semibold); font-size: var(--font-size-sm);">alpha.${k} (${percent}%)</span>
            ${desc ? `<div class="text-muted typography-caption-xs">${desc}</div>` : ''}
          </div>
        </div>
      `;
    }
    alphaShowcase.innerHTML = `
      <div class="card card--bordered">
        <div class="card__content">
          <div class="alpha-swatch-grid">
            ${swatchesHtml}
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================
  // 5.6. Foundations: Opacity (Element States) の描画
  // =========================================================
  const opacityShowcase = document.getElementById('opacity-showcase');
  if (opacityShowcase && tokens?.primitive?.opacity) {
    let opacityItemsHtml = '';
    for (const [k, v] of Object.entries(tokens.primitive.opacity)) {
      const val = v?.$value ?? v;
      const desc = v?.$description || '';
      const percent = Math.round(Number(val) * 100);
      opacityItemsHtml += `
        <div class="stack stack--gap-sm">
          <div class="opacity-preview-stage checker-pattern stack stack--align-center stack--justify-center">
            <div class="width-full stack stack--align-center" style="opacity: ${val};">
              <button class="btn btn--filled btn--sm width-full" style="pointer-events: none;">
                <span class="btn__label">Sample Element</span>
              </button>
            </div>
          </div>
          <div class="stack stack--gap-xs">
            <div class="stack stack--horizontal stack--gap-xs stack--justify-between" style="align-items: baseline;">
              <span style="font-weight: var(--font-weight-semibold); font-size: var(--font-size-sm);">opacity.${k}</span>
              <span class="font-mono text-muted typography-caption-xs">${val} (${percent}%)</span>
            </div>
            ${desc ? `<div class="text-muted typography-caption-xs">${desc}</div>` : ''}
          </div>
        </div>
      `;
    }
    opacityShowcase.innerHTML = `
      <div class="card card--bordered">
        <div class="card__content">
          <div class="grid grid--cols-dense grid--gap-lg">
            ${opacityItemsHtml}
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================
  // 6. Foundations: Composite Typography (ネスト完全走査)
  // =========================================================
  const compTypoShowcase = document.getElementById('composite-typography-showcase');
  if (compTypoShowcase && tokens?.semanticTypography?.typography) {
    let typoHtml = '<div class="stack stack--gap-xl">';
    const rootTypo = tokens.semanticTypography.typography;

    for (const [category, variants] of Object.entries(rootTypo)) {
      if (typeof variants !== 'object') continue;
      let categoryCardsHtml = '';
      for (const [variant, spec] of Object.entries(variants)) {
        if (!spec || typeof spec !== 'object') continue;
        const sizeVal = spec.fontSize?.$value || '{font.size.base}';
        const weightVal = spec.fontWeight?.$value || '{font.weight.base}';
        const lhVal = spec.lineHeight?.$value || '{font.lineHeight.base}';

        const sizeVar = aliasToVar(sizeVal);
        const weightVar = aliasToVar(weightVal);
        const lhVar = aliasToVar(lhVal);

        categoryCardsHtml += `
          <div class="card card--bordered">
            <div class="card__header stack stack--horizontal stack--gap-sm" style="justify-content: space-between;">
              <div class="card__title">${category}.${variant}</div>
              ${createBadge(`$mixin: {typography.${category}.${variant}}`)}
            </div>
            <div class="card__content stack stack--gap-md">
              <div style="font-size: var(${sizeVar}); font-weight: var(${weightVar}); line-height: var(${lhVar}); font-family: var(--font-family-sans);">
                Pack my box with five dozen liquor jugs.
              </div>
              <div style="font-size: var(--font-size-xs); color: var(--color-text-muted);" class="font-mono">
                Size: ${sizeVal} | Weight: ${weightVal} | LH: ${lhVal}
              </div>
            </div>
          </div>
        `;
      }

      if (categoryCardsHtml) {
        typoHtml += `
          <div class="stack stack--gap-sm">
            <div class="heading heading--group">
              <h4 class="heading__title" style="text-transform: capitalize;">${category} Typography</h4>
            </div>
            <div class="stack stack--gap-md">
              ${categoryCardsHtml}
            </div>
          </div>
        `;
      }
    }
    typoHtml += '</div>';
    compTypoShowcase.innerHTML = typoHtml;
  }

  // =========================================================
  // 7. Foundations: Spacing (Base, Em, Fluid) の描画
  // =========================================================
  const spacingGroups = document.getElementById('spacing-groups');
  if (spacingGroups && tokens?.primitive?.spacing) {
    let spHtml = '<div class="stack stack--gap-lg">';

    // Base (4px grid)
    if (tokens.primitive.spacing.base) {
      spHtml += `
        <div class="card card--bordered">
          <div class="card__header"><div class="card__title">Base 4px Grid Scales</div></div>
          <div class="card__content grid grid--cols-dense grid--gap-md">
      `;
      for (const [k, v] of Object.entries(tokens.primitive.spacing.base)) {
        const val = v?.$value || v;
        spHtml += `
          <div class="stack stack--gap-xs" style="font-size: var(--font-size-xs);">
            <div style="height: var(--spacing-base-2); width: ${formatTokenValue(val)}; max-width: 100%; background: var(--color-bg-primary); border-radius: var(--radius-xs);"></div>
            <div style="font-weight: 600;">base.${k}</div>
            <div class="font-mono" style="color: var(--color-text-muted);">${formatTokenValue(val)}</div>
          </div>
        `;
      }
      spHtml += `</div></div>`;
    }

    // Em Proportional
    if (tokens.primitive.spacing.em) {
      spHtml += `
        <div class="card card--bordered">
          <div class="card__header"><div class="card__title">Em Font-Proportional Scales</div></div>
          <div class="card__content grid grid--cols-dense grid--gap-md">
      `;
      for (const [k, v] of Object.entries(tokens.primitive.spacing.em)) {
        const val = v?.$value || v;
        spHtml += `
          <div class="stack stack--gap-xs" style="font-size: var(--font-size-xs);">
            <div style="height: var(--spacing-base-2); width: ${formatTokenValue(val)}; max-width: 100%; background: var(--color-bg-primary); border-radius: var(--radius-xs);"></div>
            <div style="font-weight: 600;">em.${k}</div>
            <div class="font-mono" style="color: var(--color-text-muted);">${formatTokenValue(val)}</div>
          </div>
        `;
      }
      spHtml += `</div></div>`;
    }

    // Fluid Scales
    if (tokens.primitive.spacing.fluid) {
      spHtml += `
        <div class="card card--bordered">
          <div class="card__header"><div class="card__title">Fluid Responsive Scales</div></div>
          <div class="card__content grid grid--cols-wide grid--gap-md">
      `;
      for (const [k, v] of Object.entries(tokens.primitive.spacing.fluid)) {
        const val = v?.$value || v;
        spHtml += `
          <div class="stack stack--gap-xs" style="font-size: var(--font-size-xs);">
            <div style="height: var(--spacing-base-2); width: ${formatTokenValue(val)}; max-width: 100%; background: var(--color-bg-primary); border-radius: var(--radius-xs);"></div>
            <div style="font-weight: 600;">fluid.${k}</div>
            <div class="font-mono" style="color: var(--color-text-muted); font-size: var(--font-size-xs);">${formatTokenValue(val)}</div>
          </div>
        `;
      }
      spHtml += `</div></div>`;
    }

    spHtml += '</div>';
    spacingGroups.innerHTML = spHtml;
  }

  // =========================================================
  // 8. Foundations: Shape & Elevation (Blur & Z-Index含む)
  // =========================================================
  const borderShowcase = document.getElementById('border-showcase');
  if (borderShowcase && tokens?.primitive?.borderRadius?.base) {
    let itemsHtml = '';
    for (const [k, v] of Object.entries(tokens.primitive.borderRadius.base)) {
      const val = v?.$value || v;
      itemsHtml += `
        <div class="stack stack--align-center stack--gap-xs" style="padding: var(--spacing-base-2);">
          <div class="swatch-preview" style="width: var(--spacing-base-12); height: var(--spacing-base-12); border: none; border-radius: var(--borderRadius-base-${k}); background: var(--color-bg-primary);"></div>
          <div style="font-weight: 600; font-size: var(--font-size-sm);">${k}</div>
          <div class="font-mono text-muted typography-caption-xs">${formatTokenValue(val)}</div>
        </div>
      `;
    }
    borderShowcase.className = '';
    borderShowcase.innerHTML = `
      <div class="card card--bordered">
        <div class="card__content">
          <div class="grid grid--cols-dense grid--gap-md">
            ${itemsHtml}
          </div>
        </div>
      </div>
    `;
  }

  // Shadow
  const shadowShowcase = document.getElementById('shadow-showcase');
  if (shadowShowcase && tokens?.primitive?.shadow?.base) {
    let shItemsHtml = '';
    for (const [k, v] of Object.entries(tokens.primitive.shadow.base)) {
      const desc = v?.$description || '';
      shItemsHtml += `
        <div class="stack stack--align-center stack--gap-xs" style="padding: var(--spacing-base-2);">
          <div class="swatch-preview" style="width: var(--spacing-base-12); height: var(--spacing-base-12); border-radius: var(--radius-element); background: var(--color-bg-surface); box-shadow: var(--shadow-base-${k});"></div>
          <div style="font-weight: 600; font-size: var(--font-size-sm);">${k}</div>
          ${desc ? `<div class="text-muted typography-caption-xs text-center">${desc}</div>` : ''}
        </div>
      `;
    }
    shadowShowcase.className = '';
    shadowShowcase.innerHTML = `
      <div class="card card--bordered">
        <div class="card__content">
          <div class="grid grid--cols-dense grid--gap-md">
            ${shItemsHtml}
          </div>
        </div>
      </div>
    `;
  }

  // Blur (Glassmorphism)
  const blurShowcase = document.getElementById('blur-showcase');
  if (blurShowcase && tokens?.primitive?.blur?.base) {
    let blurItemsHtml = '';
    for (const [k, v] of Object.entries(tokens.primitive.blur.base)) {
      const val = v?.$value || v;
      const desc = v?.$description || '';
      blurItemsHtml += `
        <div class="stack stack--align-center stack--gap-xs" style="padding: var(--spacing-base-2);">
          <div class="swatch-preview width-full checker-pattern checker-pattern--lg" style="height: var(--spacing-base-32); display: flex; align-items: center; justify-content: center; padding: var(--spacing-base-3);">
            <div class="swatch-preview" style="width: 85%; height: var(--spacing-base-20); flex-shrink: 0; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(var(--blur-base-${k})); -webkit-backdrop-filter: blur(var(--blur-base-${k})); background: color-mix(in srgb, var(--color-bg-surface) 10%, transparent); border: var(--spacing-base-px) solid var(--color-border-subtle); border-radius: var(--radius-md); box-shadow: var(--shadow-base-sm);">
              <span class="typography-label-xs" style="font-weight: 600;">${k}</span>
            </div>
          </div>
          <div style="font-weight: 600; font-size: var(--font-size-sm);">${k} (${formatTokenValue(val)})</div>
          ${desc ? `<div class="text-muted typography-caption-xs text-center">${desc}</div>` : ''}
        </div>
      `;
    }
    blurShowcase.className = '';
    blurShowcase.innerHTML = `
      <div class="card card--bordered">
        <div class="card__content">
          <div class="grid grid--cols-dense grid--gap-md">
            ${blurItemsHtml}
          </div>
        </div>
      </div>
    `;
  }

  // Z-Index
  const zindexShowcase = document.getElementById('zindex-showcase');
  if (zindexShowcase && tokens?.primitive?.zIndex?.base) {
    let zItemsHtml = '';
    const entries = Object.entries(tokens.primitive.zIndex.base);
    entries.forEach(([k, v], idx) => {
      const val = v?.$value ?? v;
      const desc = v?.$description || '';
      const isLast = idx === entries.length - 1;
      const borderStyle = isLast ? '' : 'border-bottom: var(--spacing-base-px) solid var(--color-border-muted);';
      zItemsHtml += `
        <div class="stack stack--horizontal stack--gap-md stack--justify-between stack--align-center" style="padding-top: var(--spacing-base-2); padding-bottom: var(--spacing-base-2); ${borderStyle}">
          <div class="stack stack--horizontal stack--gap-sm stack--align-center">
            <span class="badge badge--soft badge--primary"><span class="badge__label font-mono">${val}</span></span>
            <span style="font-weight: 600; font-size: var(--font-size-sm);">zIndex.${k}</span>
          </div>
          <span class="text-muted typography-caption-xs">${desc}</span>
        </div>
      `;
    });
    zindexShowcase.innerHTML = `
      <div class="card card--bordered">
        <div class="card__content stack stack--gap-0">
          ${zItemsHtml}
        </div>
      </div>
    `;
  }

  // =========================================================
  // 9. Components: 全コンポーネントの動的自動レンダリング
  // =========================================================
  const componentsList = document.getElementById('components-list');
  if (componentsList && components) {
    componentsList.className = 'stack stack--gap-3xl';
    let compsHtml = '';

    for (const [rawCompName, compData] of Object.entries(components)) {
      const compName = rawCompName.toLowerCase();
      const className = (compData.className || compData.name || rawCompName).toLowerCase();
      const displayName = compData.name || rawCompName;
      const desc = compData.description || '';
      const slots = compData.slots || [];
      const variants = Object.keys(compData.variants || {});
      const modifiers = Object.keys(compData.modifiers || {});
      const states = Object.keys(compData.states || {});

      compsHtml += `
        <div id="component-${compName}" class="stack stack--gap-lg">
          <div class="heading heading--section">
            <div class="stack stack--horizontal stack--gap-sm stack--align-center">
              <h3 class="heading__title">${displayName}</h3>
              <span class="font-mono text-muted typography-caption-base">.${className}</span>
            </div>
            ${desc ? `<p class="heading__description typography-body-sm text-muted">${desc}</p>` : ''}
          </div>
          
          <div class="stack stack--gap-lg">
      `;

      // 1. 契約JSONに定義された showcase を最優先で描画
      if (Array.isArray(compData.showcase) && compData.showcase.length > 0) {
        compsHtml += `
          <div class="stack stack--gap-lg">
            ${compData.showcase.map(sc => `
              <div class="stack stack--gap-sm">
                ${sc.title ? `<div class="heading heading--group"><h4 class="heading__title">${sc.title}</h4></div>` : ''}
                ${sc.description ? `<p class="typography-body-sm text-muted">${(sc.description || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>` : ''}
                <div class="width-full">
                  ${sc.html}
                </div>
              </div>
            `).join('')}
          </div>
        `;
      } else if (compName === 'stack') {
        compsHtml += `
          <div class="stack stack--gap-xl">
            <!-- 1. Vertical Stack -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">1. Vertical Stack (Default / 縦並び)</h4></div>
              <div class="stack stack--gap-md">
                <div>Item 1</div>
                <div>Item 2</div>
                <div>Item 3</div>
              </div>
            </div>

            <!-- 2. Horizontal Stack -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">2. Horizontal Stack (.stack--horizontal / 横並び)</h4></div>
              <div class="stack stack--horizontal stack--gap-md">
                <div>Item A</div>
                <div>Item B</div>
                <div>Item C</div>
              </div>
            </div>

            <!-- 3. Justify Between & Align Center -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">3. Justify &amp; Align (.stack--justify-between, .stack--align-center)</h4></div>
              <div class="stack stack--horizontal stack--justify-between stack--align-center">
                <span class="badge badge--tinted"><span class="badge__label">Left Badge</span></span>
                <span class="badge badge--tinted badge--primary"><span class="badge__label">Center Primary</span></span>
                <span class="badge badge--tinted badge--accent"><span class="badge__label">Right Accent</span></span>
              </div>
            </div>

            <!-- 4. Flex Wrap -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">4. Flex Wrap (.stack--wrap)</h4></div>
              <div class="stack stack--horizontal stack--wrap stack--gap-sm">
                <span class="badge badge--tinted"><span class="badge__label">カフェラテ</span></span>
                <span class="badge badge--tinted badge--primary"><span class="badge__label">ロイヤルミルクティー</span></span>
                <span class="badge badge--tinted badge--accent"><span class="badge__label">抹茶ラテ</span></span>
                <span class="badge badge--tinted badge--success"><span class="badge__label">ソイラテ</span></span>
                <span class="badge badge--tinted badge--warning"><span class="badge__label">キャラメルマキアート</span></span>
                <span class="badge badge--tinted badge--danger"><span class="badge__label">エスプレッソ</span></span>
                <span class="badge badge--tinted"><span class="badge__label">カプチーノ</span></span>
                <span class="badge badge--tinted badge--primary"><span class="badge__label">オーツミルクティー</span></span>
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'grid') {
        compsHtml += `
          <div class="stack stack--gap-xl">
            <!-- 1. Standard Responsive Grid -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">1. Standard Grid (Default / min-width: 240px, gap-md)</h4></div>
              <div class="grid">
                <div>Grid Item 1</div>
                <div>Grid Item 2</div>
                <div>Grid Item 3</div>
                <div>Grid Item 4</div>
              </div>
            </div>

            <!-- 2. Dense Columns Grid -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">2. Dense Grid (.grid--cols-dense, .grid--gap-sm / min-width: 160px, gap-sm)</h4></div>
              <div class="grid grid--cols-dense grid--gap-sm">
                <div>Dense 1</div>
                <div>Dense 2</div>
                <div>Dense 3</div>
                <div>Dense 4</div>
                <div>Dense 5</div>
                <div>Dense 6</div>
              </div>
            </div>

            <!-- 3. Wide Columns Grid -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">3. Wide Grid (.grid--cols-wide, .grid--gap-lg / min-width: 320px, gap-lg)</h4></div>
              <div class="grid grid--cols-wide grid--gap-lg">
                <div>Wide Column A (min 320px)</div>
                <div>Wide Column B (min 320px)</div>
                <div>Wide Column C (min 320px)</div>
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'button') {
        compsHtml += `
          <div class="stack stack--gap-xl">
            <!-- 1. Plain Variants -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">1. Plain Variants (No background default)</h4></div>
              <div class="stack stack--horizontal stack--gap-md stack--wrap">
                <button class="btn">Default</button>
                <button class="btn btn--primary">Primary</button>
                <button class="btn btn--accent">Accent</button>
                <button class="btn btn--success">Success</button>
                <button class="btn btn--warning">Warning</button>
                <button class="btn btn--danger">Danger</button>
              </div>
            </div>

            <!-- 2. Tinted Variants -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">2. Tinted Variants (.btn--tinted: Soft muted background)</h4></div>
              <div class="stack stack--horizontal stack--gap-md stack--wrap">
                <button class="btn btn--tinted">Default</button>
                <button class="btn btn--tinted btn--primary">Primary</button>
                <button class="btn btn--tinted btn--accent">Accent</button>
                <button class="btn btn--tinted btn--success">Success</button>
                <button class="btn btn--tinted btn--warning">Warning</button>
                <button class="btn btn--tinted btn--danger">Danger</button>
              </div>
            </div>

            <!-- 3. Outlined Variants -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">3. Outlined Variants (.btn--outlined: Border only)</h4></div>
              <div class="stack stack--horizontal stack--gap-md stack--wrap">
                <button class="btn btn--outlined">Default</button>
                <button class="btn btn--outlined btn--primary">Primary</button>
                <button class="btn btn--outlined btn--accent">Accent</button>
                <button class="btn btn--outlined btn--success">Success</button>
                <button class="btn btn--outlined btn--warning">Warning</button>
                <button class="btn btn--outlined btn--danger">Danger</button>
              </div>
            </div>

            <!-- 4. Filled Variants -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">4. Filled Variants (.btn--filled: Solid Semantic Background &amp; High Contrast Text)</h4></div>
              <div class="stack stack--horizontal stack--gap-md stack--wrap">
                <button class="btn btn--filled">Default</button>
                <button class="btn btn--filled btn--primary">Primary</button>
                <button class="btn btn--filled btn--accent">Accent</button>
              </div>
              <div class="typography-caption-xs text-muted">※ステート系（Success / Warning / Danger）は主要アクションの視覚優先度を保護するため Filled を許可していません。</div>
            </div>

            <!-- 5. Sizes -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">5. Sizes Scale (5 Levels)</h4></div>
              <div class="stack stack--horizontal stack--gap-md stack--wrap">
                <button class="btn btn--filled btn--primary btn--xs">Extra Small</button>
                <button class="btn btn--filled btn--primary btn--sm">Small</button>
                <button class="btn btn--filled btn--primary">Base Medium</button>
                <button class="btn btn--filled btn--primary btn--lg">Large</button>
                <button class="btn btn--filled btn--primary btn--xl">Extra Large</button>
              </div>
            </div>

            <!-- 6. States -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">6. States</h4></div>
              <div class="stack stack--horizontal stack--gap-md stack--wrap">
                <button class="btn btn--filled btn--primary">Normal State</button>
                <button class="btn btn--filled btn--primary" disabled>Disabled State</button>
                <button class="btn btn--filled btn--primary" data-loading="true">Loading State</button>
                <button class="btn btn--outlined btn--primary" disabled>Disabled Outlined</button>
              </div>
            </div>

            <!-- 7. Link Buttons -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">7. Link Buttons (Anchor &lt;a&gt;)</h4></div>
              <div class="stack stack--horizontal stack--gap-md stack--wrap">
                <a href="#overview" class="btn btn--filled btn--primary">Filled Link</a>
                <a href="#components" class="btn btn--outlined btn--primary">Outlined Link</a>
                <a href="#components" class="btn btn--tinted btn--primary">Tinted Link</a>
                <a href="#overview" class="btn btn--primary">Plain Link</a>
              </div>
              <div class="typography-caption-xs text-muted">※アンカー要素に適用した際も、不要な下線（text-decoration）は排除されボタンとして振る舞います。</div>
            </div>
          </div>
        `;
      } else if (compName === 'badge') {
        compsHtml += `
          <div class="stack stack--gap-xl">
            <!-- 1. Tinted Variants -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">1. Tinted Variants (.badge--tinted)</h4></div>
              <div class="stack stack--horizontal stack--gap-sm stack--wrap">
                <span class="badge badge--tinted"><span class="badge__label">Default</span></span>
                <span class="badge badge--tinted badge--primary"><span class="badge__label">Primary</span></span>
                <span class="badge badge--tinted badge--accent"><span class="badge__label">Accent</span></span>
                <span class="badge badge--tinted badge--success"><span class="badge__label">Success</span></span>
                <span class="badge badge--tinted badge--warning"><span class="badge__label">Warning</span></span>
                <span class="badge badge--tinted badge--danger"><span class="badge__label">Danger</span></span>
              </div>
            </div>

            <!-- 2. Outlined Variants -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">2. Outlined Variants (.badge--outlined)</h4></div>
              <div class="stack stack--horizontal stack--gap-sm stack--wrap">
                <span class="badge badge--outlined"><span class="badge__label">Default</span></span>
                <span class="badge badge--outlined badge--primary"><span class="badge__label">Primary</span></span>
                <span class="badge badge--outlined badge--accent"><span class="badge__label">Accent</span></span>
                <span class="badge badge--outlined badge--success"><span class="badge__label">Success</span></span>
                <span class="badge badge--outlined badge--warning"><span class="badge__label">Warning</span></span>
                <span class="badge badge--outlined badge--danger"><span class="badge__label">Danger</span></span>
              </div>
            </div>

            <!-- 3. Filled Variants -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">3. Filled Variants (.badge--filled)</h4></div>
              <div class="stack stack--horizontal stack--gap-sm stack--wrap">
                <span class="badge badge--filled"><span class="badge__label">Default</span></span>
                <span class="badge badge--filled badge--primary"><span class="badge__label">Primary</span></span>
                <span class="badge badge--filled badge--accent"><span class="badge__label">Accent</span></span>
                <span class="badge badge--filled badge--success"><span class="badge__label">Success</span></span>
                <span class="badge badge--filled badge--warning"><span class="badge__label">Warning</span></span>
                <span class="badge badge--filled badge--danger"><span class="badge__label">Danger</span></span>
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'card') {
        compsHtml += `
          <div class="stack stack--gap-xl">
            <!-- 1. デフォルト (Filled) -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">1. デフォルト (Filled)</h4></div>
              <div class="grid grid--gap-lg grid--cols-wide">
                <div class="card">
                  <div class="card__header"><div class="card__title">Header + Body + Footer</div></div>
                  <div class="card__content">ヘッダー・本文・フッターの全要素を備えた標準の面塗りカードです。</div>
                  <div class="card__footer typography-caption-sm text-muted">Card Footer</div>
                </div>
                <div class="card">
                  <div class="card__header"><div class="card__title">Header + Body</div></div>
                  <div class="card__content">フッターなしのシンプルなカード構成です。</div>
                </div>
                <div class="card">
                  <div class="card__content">ヘッダーなしで本文とアクションフッターを備えたカードです。</div>
                  <div class="card__footer typography-caption-sm text-muted">Card Footer</div>
                </div>
                <div class="card">
                  <div class="card__content">本文（Body）のみで構成されたミニマルなカードです。</div>
                </div>
              </div>
            </div>

            <!-- 2. Bordered -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">2. Bordered (.card--bordered: border.base)</h4></div>
              <div class="grid grid--gap-lg grid--cols-wide">
                <div class="card card--bordered">
                  <div class="card__header"><div class="card__title">Header + Body + Footer</div></div>
                  <div class="card__content">面塗り背景を保持し、外枠と仕切り線に border.base（sky.200）を適用したカードです。</div>
                  <div class="card__footer typography-caption-sm text-muted">Card Footer</div>
                </div>
                <div class="card card--bordered">
                  <div class="card__header"><div class="card__title">Header + Body</div></div>
                  <div class="card__content">フッターなしのボーダー付きカードです。</div>
                </div>
                <div class="card card--bordered">
                  <div class="card__content">ヘッダーなしのボーダー付きカードです。</div>
                  <div class="card__footer typography-caption-sm text-muted">Card Footer</div>
                </div>
                <div class="card card--bordered">
                  <div class="card__content">Body のみのボーダー付きカードです。</div>
                </div>
              </div>
            </div>

            <!-- 4. Shadow -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">4. Shadow (.card--shadow-*)</h4></div>
              <div class="grid grid--gap-lg grid--cols-wide">
                <div class="card card--shadow-sm">
                  <div class="card__header"><div class="card__title">Shadow Small (.card--shadow-sm)</div></div>
                  <div class="card__content">薄い静的な影（shadow.sm）。標準的なカード配置に最適。</div>
                  <div class="card__footer typography-caption-sm text-muted">Shadow Sm</div>
                </div>
                <div class="card card--shadow-md">
                  <div class="card__header"><div class="card__title">Shadow Medium (.card--shadow-md)</div></div>
                  <div class="card__content">中程度の浮遊感（shadow.md）。注目させたいモジュール用。</div>
                  <div class="card__footer typography-caption-sm text-muted">Shadow Md</div>
                </div>
                <div class="card card--shadow-lg">
                  <div class="card__header"><div class="card__title">Shadow Large (.card--shadow-lg)</div></div>
                  <div class="card__content">強い浮遊感（shadow.lg）。ポップアップや重要なカード用。</div>
                  <div class="card__footer typography-caption-sm text-muted">Shadow Lg</div>
                </div>
                <div class="card card--shadow-xl">
                  <div class="card__header"><div class="card__title">Shadow Extra Large (.card--shadow-xl)</div></div>
                  <div class="card__content">最前面の影（shadow.xl）。モーダル風の最上位レイヤー用。</div>
                  <div class="card__footer typography-caption-sm text-muted">Shadow Xl</div>
                </div>
              </div>
            </div>

            <!-- 5. Modifiers -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">5. Modifiers (Filled &amp; Bordered Color Variations)</h4></div>
              <div class="stack stack--gap-lg">
                <div>
                  <div class="typography-caption-xs text-muted">Filled Modifiers</div>
                  <div class="grid grid--gap-lg grid--cols-wide">
                    <div class="card card--muted">
                      <div class="card__header"><div class="card__title">Muted (.card--muted)</div></div>
                      <div class="card__content">淡いスカイミュート背景（color.bg.muted）のカードです。</div>
                      <div class="card__footer typography-caption-sm text-muted">Muted Footer</div>
                    </div>
                    <div class="card card--inverse">
                      <div class="card__header"><div class="card__title">Inverse (.card--inverse)</div></div>
                      <div class="card__content">反転背景（color.bg.inverse）＋反転文字（color.text.inverse）のカードです。（Light: ダークカフェ / Dark: ミルキーホワイト）</div>
                      <div class="card__footer typography-caption-sm">Inverse Footer</div>
                    </div>
                    <div class="card card--accent">
                      <div class="card__header"><div class="card__title">Accent (.card--accent)</div></div>
                      <div class="card__content">上品なラベンダー背景（color.bg.accent）＋反転白文字のカードです。</div>
                      <div class="card__footer typography-caption-sm">Accent Footer</div>
                    </div>
                    <div class="card card--primary">
                      <div class="card__header"><div class="card__title">Primary (.card--primary)</div></div>
                      <div class="card__content">澄んだスカイブルー背景（color.bg.primary）＋反転白文字のカードです。</div>
                      <div class="card__footer typography-caption-sm">Primary Footer</div>
                    </div>
                  </div>
                </div>

                <div>
                  <div class="typography-caption-xs text-muted">Bordered Modifiers (Surface Background + Colored Borders)</div>
                  <div class="grid grid--gap-lg grid--cols-wide">
                    <div class="card card--bordered card--primary">
                      <div class="card__header"><div class="card__title">Bordered Primary (.card--bordered.card--primary)</div></div>
                      <div class="card__content">面塗り背景（color.bg.surface）に、プライマリ枠線・仕切り線（color.border.primary）を適用したカードです。</div>
                      <div class="card__footer typography-caption-sm text-muted">Bordered Primary Footer</div>
                    </div>
                    <div class="card card--bordered card--accent">
                      <div class="card__header"><div class="card__title">Bordered Accent (.card--bordered.card--accent)</div></div>
                      <div class="card__content">面塗り背景（color.bg.surface）に、アクセント枠線・仕切り線（color.border.accent）を適用したカードです。</div>
                      <div class="card__footer typography-caption-sm text-muted">Bordered Accent Footer</div>
                    </div>
                    <div class="card card--bordered card--muted">
                      <div class="card__header"><div class="card__title">Bordered Muted (.card--bordered.card--muted)</div></div>
                      <div class="card__content">面塗り背景（color.bg.surface）に、ミュート枠線・仕切り線（color.border.base）を適用したカードです。</div>
                      <div class="card__footer typography-caption-sm text-muted">Bordered Muted Footer</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 6. Contexts -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">6. Contexts (Nested .card .card)</h4></div>
              <div class="grid grid--gap-lg grid--cols-wide">
                <div class="card card--bordered">
                  <div class="card__content">
                    <div class="typography-label-md">親カード (.card: radius.container 24px)</div>
                    <div class="card card--bordered">
                      <div class="card__content">
                        子カード (.card .card: radius.nested-container 12px / 親の 24px ÷ 2)
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 7. Interaction -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">7. Interaction (data-interactive="true")</h4></div>
              <div class="grid grid--gap-lg grid--cols-wide">
                <div class="card card--bordered card--shadow-sm" data-interactive="true">
                  <div class="card__header"><div class="card__title">Interactive Card (data-interactive="true")</div></div>
                  <div class="card__content">ホバー時に影が深くなり、クリック可能なアフォーダンスを持つカードです。</div>
                  <div class="card__footer typography-caption-sm text-muted">Action Area</div>
                </div>
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'input') {
        compsHtml += `
          <div class="stack stack--gap-xl">
            <!-- 1. 基本的な入力タイプ -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">1. 基本的な入力タイプ</h4></div>
              <div class="stack stack--gap-md">
                <div class="input">
                  <label class="input__label">お名前 (Text)</label>
                  <div class="input__controls">
                    <input type="text" class="input__field" placeholder="山田 太郎">
                  </div>
                  <span class="input__hint">通常テキストの入力</span>
                </div>
                <div class="input">
                  <label class="input__label">メールアドレス (Email)</label>
                  <div class="input__controls">
                    <input type="email" class="input__field" placeholder="milk@example.com">
                  </div>
                  <span class="input__hint">連絡可能なメールアドレス</span>
                </div>
                <div class="input">
                  <label class="input__label">Webサイト (URL)</label>
                  <div class="input__controls">
                    <input type="url" class="input__field" placeholder="https://example.com">
                  </div>
                  <span class="input__hint">https:// から始まるURL</span>
                </div>
                <div class="input">
                  <label class="input__label">電話番号 (Tel)</label>
                  <div class="input__controls">
                    <input type="tel" class="input__field" placeholder="090-1234-5678">
                  </div>
                  <span class="input__hint">ハイフン区切りで入力</span>
                </div>
                <div class="input">
                  <label class="input__label">数量・人数 (Number)</label>
                  <div class="input__controls">
                    <input type="number" class="input__field" value="2" min="1" max="100">
                  </div>
                  <span class="input__hint">1〜100の範囲で入力</span>
                </div>
              </div>
            </div>

            <!-- 2. パスワード -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">2. パスワード</h4></div>
              <div class="stack stack--gap-md">
                <div class="input">
                  <label class="input__label">パスワード (Password / 目のアイコン切替)</label>
                  <div class="input__controls">
                    <input type="password" class="input__field" value="mySecretPassword123">
                    <button type="button" class="input__addon btn" data-password-toggle aria-label="パスワードを表示する">
                      <svg class="icon-eye" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                    </button>
                  </div>
                  <span class="input__hint">右側の目のアイコンで表示/非表示を切り替えられます</span>
                </div>
                <div class="input">
                  <label class="input__label">新しいパスワード (新規設定)</label>
                  <div class="input__controls">
                    <input type="password" class="input__field" placeholder="8文字以上の半角英数記号">
                    <button type="button" class="input__addon btn" data-password-toggle aria-label="パスワードを表示する">
                      <svg class="icon-eye" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                    </button>
                  </div>
                  <span class="input__hint">英大文字・小文字・数字・記号を含めてください</span>
                </div>
              </div>
            </div>

            <!-- 3. 日時系 -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">3. 日時系</h4></div>
              <div class="stack stack--gap-md">
                <div class="input">
                  <label class="input__label">予約日 (Date)</label>
                  <div class="input__controls">
                    <input type="date" class="input__field" value="2026-09-01">
                  </div>
                  <span class="input__hint">ご来店希望日を選択</span>
                </div>
                <div class="input">
                  <label class="input__label">時間帯 (Time)</label>
                  <div class="input__controls">
                    <input type="time" class="input__field" value="14:30">
                  </div>
                  <span class="input__hint">ご来店時間を選択</span>
                </div>
                <div class="input">
                  <label class="input__label">イベント日時 (Datetime-Local)</label>
                  <div class="input__controls">
                    <input type="datetime-local" class="input__field" value="2026-09-01T14:30">
                  </div>
                  <span class="input__hint">日時を一度に指定</span>
                </div>
              </div>
            </div>

            <!-- 4. 複数行 -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">4. 複数行</h4></div>
              <div class="stack stack--gap-md">
                <div class="input">
                  <label class="input__label">お問い合わせ内容 (Textarea)</label>
                  <div class="input__controls">
                    <textarea class="input__field" rows="4" placeholder="ご質問・ご要望などをご自由にご記入ください..."></textarea>
                  </div>
                  <span class="input__hint">最大1000文字まで入力可能</span>
                </div>
                <div class="input">
                  <label class="input__label">備考・特記事項 (Textarea / 短め)</label>
                  <div class="input__controls">
                    <textarea class="input__field" rows="2" placeholder="アレルギー情報や配達時のご希望など..."></textarea>
                  </div>
                  <span class="input__hint">任意入力項目</span>
                </div>
              </div>
            </div>

            <!-- 5. ドロップダウン選択 -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">5. ドロップダウン選択</h4></div>
              <div class="stack stack--gap-md">
                <div class="input">
                  <label class="input__label">ドリンクメニュー (Select)</label>
                  <div class="input__controls">
                    <select class="input__field">
                      <option value="latte">カフェラテ (Cafe Latte)</option>
                      <option value="cappuccino">カプチーノ (Cappuccino)</option>
                      <option value="milk-tea">ロイヤルミルクティー (Royal Milk Tea)</option>
                      <option value="espresso">エスプレッソ (Espresso)</option>
                    </select>
                    <div class="input__addon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="m6 9 6 6 6-6"/>
                      </svg>
                    </div>
                  </div>
                  <span class="input__hint">お好みのドリンクを選択してください</span>
                </div>
                <div class="input">
                  <label class="input__label">サイズ選択 (Select)</label>
                  <div class="input__controls">
                    <select class="input__field">
                      <option value="s">Short (240ml)</option>
                      <option value="m" selected>Tall (350ml)</option>
                      <option value="l">Grande (470ml)</option>
                    </select>
                    <div class="input__addon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="m6 9 6 6 6-6"/>
                      </svg>
                    </div>
                  </div>
                  <span class="input__hint">カップサイズを指定</span>
                </div>
              </div>
            </div>

            <!-- 6. ラジオボタン・チェックボックス -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">6. ラジオボタン・チェックボックス</h4></div>
              <div class="stack stack--gap-md">
                <!-- Checkboxes -->
                <div class="input">
                  <label class="input__label">トッピング選択 (Checkbox)</label>
                  <div class="input__choice-group">
                    <label class="input__choice">
                      <input type="checkbox" checked>
                      <span>ホイップクリーム追加 (+¥50)</span>
                    </label>
                    <label class="input__choice">
                      <input type="checkbox">
                      <span>キャラメルソース追加 (+¥30)</span>
                    </label>
                    <label class="input__choice">
                      <input type="checkbox">
                      <span>エスプレッソショット追加 (+¥55)</span>
                    </label>
                    <label class="input__choice">
                      <input type="checkbox" disabled>
                      <span>季節限定シロップ (準備中・無効)</span>
                    </label>
                  </div>
                  <span class="input__hint">複数選択可能です</span>
                </div>

                <!-- Radios -->
                <div class="input">
                  <label class="input__label">ミルクの種類 (Radio)</label>
                  <div class="input__choice-group">
                    <label class="input__choice">
                      <input type="radio" name="milk-choice" value="standard" checked>
                      <span>スタンダードミルク (特濃)</span>
                    </label>
                    <label class="input__choice">
                      <input type="radio" name="milk-choice" value="low-fat">
                      <span>低脂肪ミルク</span>
                    </label>
                    <label class="input__choice">
                      <input type="radio" name="milk-choice" value="soy">
                      <span>ソイミルク (調整豆乳)</span>
                    </label>
                    <label class="input__choice">
                      <input type="radio" name="milk-choice" value="almond" disabled>
                      <span>アーモンドミルク (品切れ・無効)</span>
                    </label>
                  </div>
                  <span class="input__hint">ひとつだけ選択してください</span>
                </div>
              </div>
            </div>

            <!-- 7. 状態 -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">7. 状態</h4></div>
              <div class="stack stack--gap-md">
                <div class="input">
                  <label class="input__label">通常状態 (Normal)</label>
                  <div class="input__controls">
                    <input type="text" class="input__field" placeholder="入力してください...">
                  </div>
                  <span class="input__hint">標準の入力フィールドです</span>
                </div>
                <div class="input" data-invalid="true">
                  <label class="input__label">エラー状態 (Invalid)</label>
                  <div class="input__controls">
                    <input type="text" class="input__field" value="invalid-email@">
                  </div>
                  <span class="input__hint">有効なメールアドレス形式で入力してください。</span>
                </div>
                <div class="input">
                  <label class="input__label">読み取り専用 (Readonly)</label>
                  <div class="input__controls">
                    <input type="text" class="input__field" value="MILKLAB-ORDER-2026-08" readonly>
                  </div>
                  <span class="input__hint">この値は変更できません</span>
                </div>
                <div class="input" disabled>
                  <label class="input__label">無効状態 (Disabled)</label>
                  <div class="input__controls">
                    <input type="text" class="input__field" value="利用不可のアカウント" disabled>
                  </div>
                  <span class="input__hint">現在この項目は操作できません</span>
                </div>
              </div>
            </div>

            <!-- 8. サイズ展開 -->
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">8. サイズ展開 (sm / base / lg)</h4></div>
              <div class="stack stack--gap-md">
                <div class="input input--sm">
                  <label class="input__label">スモール (.input--sm)</label>
                  <div class="input__controls">
                    <input type="text" class="input__field" placeholder="Small input (fontSize: sm, padding: 8px 12px)">
                  </div>
                  <span class="input__hint">コンパクトなUIやデータテーブル向け</span>
                </div>
                <div class="input">
                  <label class="input__label">ベース / 標準 (.input)</label>
                  <div class="input__controls">
                    <input type="text" class="input__field" placeholder="Base input (fontSize: base, padding: 12px 16px)">
                  </div>
                  <span class="input__hint">標準的なフォームフィールド</span>
                </div>
                <div class="input input--lg">
                  <label class="input__label">ラージ (.input--lg)</label>
                  <div class="input__controls">
                    <input type="text" class="input__field" placeholder="Large input (fontSize: lg, padding: 16px 20px)">
                  </div>
                  <span class="input__hint">検索バーや強調したい入力フォーム向け</span>
                </div>
              </div>

              <div class="typography-caption-xs text-muted">ボタンとのインライン連携例 (Inline with Buttons)</div>
              <div class="stack stack--gap-md">
                <!-- Small combo -->
                <div class="stack stack--horizontal stack--gap-sm">
                  <div class="input input--sm">
                    <label class="input__label">Small Search</label>
                    <div class="input__controls">
                      <input type="text" class="input__field" placeholder="キーワード検索...">
                    </div>
                  </div>
                  <button class="btn btn--filled btn--primary btn--sm">検索</button>
                </div>

                <!-- Base combo -->
                <div class="stack stack--horizontal stack--gap-sm">
                  <div class="input">
                    <label class="input__label">Base Search</label>
                    <div class="input__controls">
                      <input type="text" class="input__field" placeholder="キーワード検索...">
                    </div>
                  </div>
                  <button class="btn btn--filled btn--primary">検索</button>
                </div>

                <!-- Large combo -->
                <div class="stack stack--horizontal stack--gap-sm">
                  <div class="input input--lg">
                    <label class="input__label">Large Search</label>
                    <div class="input__controls">
                      <input type="text" class="input__field" placeholder="キーワード検索...">
                    </div>
                  </div>
                  <button class="btn btn--filled btn--primary btn--lg">検索</button>
                </div>
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'select') {
        compsHtml += `
          <div class="stack stack--gap-md">
            <div class="select width-full">
              <label class="select__label typography-title-xs">都道府県を選択</label>
              <div class="input__controls">
                <select class="select__field input__field">
                  <option value="1">東京都</option>
                  <option value="2">大阪府</option>
                  <option value="3">京都府</option>
                </select>
                <div class="select__icon input__addon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
                </div>
              </div>
              <div class="select__hint typography-caption-xs text-muted">主要都市を選択してください。</div>
            </div>
          </div>
        `;
      } else if (compName === 'combobox') {
        compsHtml += `
          <div class="stack stack--gap-md">
            <div class="combobox width-full">
              <label class="combobox__label typography-title-xs">タグ検索 (Combobox)</label>
              <input type="text" class="combobox__field input__field" value="TypeScript" placeholder="検索ワードを入力...">
              <div class="combobox__list">
                <div class="combobox__option combobox__option--selected typography-body-xs">TypeScript (Selected)</div>
                <div class="combobox__option typography-body-xs">JavaScript</div>
                <div class="combobox__option typography-body-xs">React</div>
              </div>
              <div class="combobox__hint typography-caption-xs text-muted">候補を選択してください。</div>
            </div>
          </div>
        `;
      } else if (compName === 'switch') {
        compsHtml += `
          <div class="stack stack--gap-md">
            <label class="switch stack stack--horizontal stack--align-center stack--gap-sm">
              <span class="switch__slider">
                <span></span>
              </span>
              <span class="switch__label typography-body-sm">通知を受け取る (ON)</span>
            </label>
            <label class="switch stack stack--horizontal stack--align-center stack--gap-sm">
              <span class="switch__slider">
                <span></span>
              </span>
              <span class="switch__label typography-body-sm">ダークモード自動切換 (OFF)</span>
            </label>
          </div>
        `;
      } else if (compName === 'search-bar' || compName === 'searchbar') {
        compsHtml += `
          <div class="stack stack--gap-md">
            <div class="search-bar stack stack--horizontal stack--align-center">
              <div class="search-bar__icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              </div>
              <input type="text" class="search-bar__field input__field" value="デザインシステム">
              <button class="search-bar__clear-button btn btn--plain btn--sm" aria-label="Clear">✕</button>
            </div>
          </div>
        `;
      } else if (compName === 'file-uploader' || compName === 'fileuploader') {
        compsHtml += `
          <div class="file-uploader stack stack--align-center stack--justify-center stack--gap-sm">
            <div class="file-uploader__icon">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            </div>
            <div class="file-uploader__title typography-title-sm">ファイルをドラッグ＆ドロップ</div>
            <div class="file-uploader__description typography-body-xs text-muted">またはコンピューターから参照 (PNG, JPG, PDF 最大 10MB)</div>
            <div class="file-uploader__hint badge badge--soft"><span class="badge__label">ドラッグしてアップロード</span></div>
          </div>
        `;
      } else if (compName === 'chip') {
        compsHtml += `
          <div class="stack stack--horizontal stack--wrap stack--gap-sm">
            <div class="chip chip--primary stack stack--horizontal stack--align-center stack--gap-xs">
              <span class="chip__label typography-body-xs">UI/UX Design</span>
              <button class="chip__delete-button">✕</button>
            </div>
            <div class="chip chip--secondary stack stack--horizontal stack--align-center stack--gap-xs">
              <span class="chip__label typography-body-xs">TypeScript</span>
              <button class="chip__delete-button">✕</button>
            </div>
            <div class="chip stack stack--horizontal stack--align-center stack--gap-xs">
              <span class="chip__label typography-body-xs">Design System</span>
            </div>
          </div>
        `;
      } else if (compName === 'alert') {
        compsHtml += `
          <div class="stack stack--gap-md">
            <div class="alert alert--primary">
              <div class="alert__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="16" x2="12" y2="12"></line>
                  <line x1="12" y1="8" x2="12.01" y2="8"></line>
                </svg>
              </div>
              <div class="stack stack--gap-2xs">
                <div class="alert__title typography-title-sm">アップデート完了 (Info)</div>
                <div class="alert__description typography-body-xs">新しいデザインシステムトークンが正常に同期されました。</div>
              </div>
            </div>
            <div class="alert alert--success">
              <div class="alert__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
              </div>
              <div class="stack stack--gap-2xs">
                <div class="alert__title typography-title-sm">処理が成功しました (Success)</div>
                <div class="alert__description typography-body-xs">変更内容が安全にローカル環境へ反映されました。</div>
              </div>
            </div>
            <div class="alert alert--warning">
              <div class="alert__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                  <line x1="12" y1="9" x2="12" y2="13"></line>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
              </div>
              <div class="stack stack--gap-2xs">
                <div class="alert__title typography-title-sm">設定の確認 (Warning)</div>
                <div class="alert__description typography-body-xs">一部のコントラスト設定が検証待ちです。</div>
              </div>
            </div>
            <div class="alert alert--danger">
              <div class="alert__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="15" y1="9" x2="9" y2="15"></line>
                  <line x1="9" y1="9" x2="15" y2="15"></line>
                </svg>
              </div>
              <div class="stack stack--gap-2xs">
                <div class="alert__title typography-title-sm">エラーが発生しました (Danger)</div>
                <div class="alert__description typography-body-xs">リクエストの処理中に接続がタイムアウトしました。</div>
              </div>
            </div>
            <div class="alert alert--primary">
              <div class="alert__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="16" x2="12" y2="12"></line>
                  <line x1="12" y1="8" x2="12.01" y2="8"></line>
                </svg>
              </div>
              <div class="stack stack--gap-2xs">
                <div class="alert__title typography-title-sm">閉じるボタン付きアラート (Dismissible)</div>
                <div class="alert__description typography-body-xs">右上のボタンで閉じることができます。:has() により右側のパディングが自動拡張されます。</div>
              </div>
              <button class="alert__close-button btn btn--plain btn--sm" aria-label="閉じる">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          </div>
        `;
      } else if (compName === 'tooltip') {
        compsHtml += `
          <div class="stack stack--horizontal stack--align-center stack--gap-md">
            <div>
              <button class="btn btn--outlined btn--sm">Hover Preview</button>
              <div class="tooltip tooltip__content">
                補足用ツールチップです
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'table') {
        compsHtml += `
          <div>
            <table class="table width-full">
              <thead>
                <tr>
                  <th class="table__header-cell">ID</th>
                  <th class="table__header-cell">コンポーネント</th>
                  <th class="table__header-cell">分類</th>
                  <th class="table__header-cell">ステータス</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td class="table__cell">#01</td>
                  <td class="table__cell">Button</td>
                  <td class="table__cell">Form Control</td>
                  <td class="table__cell"><span class="badge badge--success badge--soft"><span class="badge__label">Ready</span></span></td>
                </tr>
                <tr>
                  <td class="table__cell">#02</td>
                  <td class="table__cell">Table</td>
                  <td class="table__cell">Data Display</td>
                  <td class="table__cell"><span class="badge badge--primary badge--soft"><span class="badge__label">Active</span></span></td>
                </tr>
              </tbody>
            </table>
          </div>
        `;
      } else if (compName === 'loading') {
        compsHtml += `
          <div class="stack stack--horizontal stack--align-center stack--gap-xl">
            <div class="loading stack stack--horizontal stack--align-center stack--gap-sm">
              <div class="loading__spinner"></div>
              <span class="loading__label typography-body-xs">データ読み込み中...</span>
            </div>
            <div class="loading loading--skeleton"></div>
          </div>
        `;
      } else if (compName === 'image') {
        compsHtml += `
          <figure class="image stack stack--gap-xs">
            <div>
              Sample Media Image
            </div>
            <figcaption class="image__caption typography-caption-xs text-muted">図1. レスポンシブ画像サンプル</figcaption>
          </figure>
        `;
      } else if (compName === 'link') {
        compsHtml += `
          <div class="stack stack--horizontal stack--gap-lg">
            <a href="#link" class="link link--primary typography-body-base">プライマリリンク</a>
            <a href="#link" class="link link--subtle typography-body-base">控えめなリンク</a>
            <a href="#link" class="link link--external typography-body-base">
              外部サイト ↗
            </a>
          </div>
        `;
      } else if (compName === 'list') {
        compsHtml += `
          <div class="stack stack--gap-lg">
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">Unordered List</h4></div>
              <ul class="list stack stack--gap-xs">
                <li class="list__item typography-body-sm"><span class="list__bullet">・</span> OKLCH カラー合成</li>
                <li class="list__item typography-body-sm"><span class="list__bullet">・</span> DTCG スキーマ準拠</li>
                <li class="list__item typography-body-sm"><span class="list__bullet">・</span> WCAG AA アクセシビリティ</li>
              </ul>
            </div>
            <div class="stack stack--gap-sm">
              <div class="heading heading--group"><h4 class="heading__title">Ordered List</h4></div>
              <ol class="list list--ordered stack stack--gap-xs">
                <li class="list__item typography-body-sm">BRAND.md 設定</li>
                <li class="list__item typography-body-sm">Contracts 自動生成</li>
                <li class="list__item typography-body-sm">ガイドライン出力</li>
              </ol>
            </div>
          </div>
        `;
      } else if (compName === 'blockquote') {
        compsHtml += `
          <blockquote class="blockquote stack stack--gap-xs">
            <p class="blockquote__quote typography-body-base">
              "デザインシステムは単なるコンポーネント集ではなく、製品開発の秩序と創造性を加速させる共通言語である。"
            </p>
            <cite class="blockquote__caption typography-caption-xs text-muted">— デザインシステム憲章 より</cite>
          </blockquote>
        `;
      } else if (compName === 'annotation') {
        compsHtml += `
          <div class="card card--bordered">
            <div class="card__content">
              <div class="annotation">
                <span class="annotation__mark">※1</span>
                <span class="annotation__content">人間の視覚特性に合わせて明度と彩度が均一に制御されたOKLCH色空間。</span>
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'callout') {
        compsHtml += `
          <div class="stack stack--gap-md">
            <div class="callout">
              <div class="callout__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"></path><path d="M9 18h6"></path><path d="M10 22h4"></path></svg>
              </div>
              <div class="stack stack--gap-2xs">
                <div class="callout__title typography-title-xs">ヒント: OKLCH 自動合成</div>
                <div class="callout__content typography-body-xs">BRAND.md の primary カラー1色を指定するだけで、11段階の基底カラー全スケールが数理合成されます。</div>
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'copyright') {
        compsHtml += `
          <footer class="copyright">
            <span class="copyright__text typography-caption-xs text-muted">© 2026 Minimal Seed Brand. All rights reserved.</span>
          </footer>
        `;
      } else if (compName === 'tab') {
        compsHtml += `
          <div class="tab stack stack--horizontal stack--gap-md">
            <button class="tab__item tab__item--active btn btn--plain">概要 (Overview)</button>
            <button class="tab__item btn btn--plain">コンポーネント (Components)</button>
            <button class="tab__item btn btn--plain">トークン (Tokens)</button>
          </div>
        `;
      } else if (compName === 'pagination') {
        compsHtml += `
          <div class="pagination stack stack--horizontal stack--align-center stack--gap-xs">
            <button class="pagination__item btn btn--outlined btn--sm">‹ 前へ</button>
            <button class="pagination__item btn btn--outlined btn--sm">1</button>
            <button class="pagination__item pagination__item--active btn btn--filled btn--primary btn--sm">2</button>
            <button class="pagination__item btn btn--outlined btn--sm">3</button>
            <button class="pagination__item btn btn--outlined btn--sm">次へ ›</button>
          </div>
        `;
      } else if (compName === 'menu-list' || compName === 'menulist') {
        compsHtml += `
          <div class="menu-list stack stack--gap-2xs">
            <a href="#dashboard" class="menu-list__item menu-list__item--active">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
              <span>ダッシュボード</span>
            </a>
            <a href="#projects" class="menu-list__item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
              <span>プロジェクト一覧</span>
            </a>
            <button type="button" class="menu-list__item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
              <span>設定アカウント</span>
            </button>
          </div>
        `;
      } else if (compName === 'drawer') {
        compsHtml += `
          <div class="drawer">
            <div class="typography-title-sm">Drawer Menu (サイドメニュー)</div>
            <div class="typography-body-xs text-muted">画面端から出現するスライドメニューパネル構造です。</div>
          </div>
        `;
      } else if (compName === 'header-container' || compName === 'headercontainer') {
        compsHtml += `
          <div class="header-container stack stack--horizontal stack--justify-between stack--align-center">
            <div class="typography-title-sm">App Header Container</div>
            <span class="badge badge--primary badge--soft"><span class="badge__label">Header Bar</span></span>
          </div>
        `;
      } else if (compName === 'carousel') {
        compsHtml += `
          <div class="carousel stack stack--gap-sm">
            <div>
              Slide 1 / 3
            </div>
            <div class="stack stack--horizontal stack--justify-between stack--align-center">
              <button class="carousel__nav-button btn btn--outlined btn--sm">‹ Prev</button>
              <div class="typography-caption-xs text-muted">1 of 3</div>
              <button class="carousel__nav-button btn btn--outlined btn--sm">Next ›</button>
            </div>
          </div>
        `;
      } else if (compName === 'dialog') {
        compsHtml += `
          <div class="dialog card card--bordered">
            <div class="stack stack--horizontal stack--justify-between stack--align-center">
              <div class="typography-title-md">ダイアログウィンドウ</div>
              <button class="dialog__close-button btn btn--plain btn--sm">✕</button>
            </div>
            <div class="typography-body-sm">変更内容を保存せずに終了しますか？この操作は元に戻せません。</div>
            <div class="stack stack--horizontal stack--justify-end stack--gap-sm">
              <button class="btn btn--outlined btn--sm">キャンセル</button>
              <button class="btn btn--filled btn--danger btn--sm">破棄して終了</button>
            </div>
          </div>
        `;
      } else if (compName === 'accordion') {
        compsHtml += `
          <div class="accordion stack stack--gap-xs">
            <details class="accordion__item" open>
              <summary class="accordion__header">
                <span class="accordion__icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </span>
                <span class="accordion__title">Q. デザインシステムの導入手順について</span>
              </summary>
              <div class="accordion__content">
                A. BRAND.md を定義し、npm run start を実行するだけで全コンポーネントが動的構築されます。
              </div>
            </details>
          </div>
        `;
      } else if (compName === 'float-text' || compName === 'floattext') {
        compsHtml += `
          <div class="float-text">
            <div>
              Float Image
            </div>
            <div class="float-text__content typography-body-sm">
              FloatText はメディア要素とテキストの美しい回り込み配置を実現します。レスポンシブな長文コンテンツや解説カード内で自然な視線誘導をサポートします。
            </div>
            <div></div>
          </div>
        `;
      } else if (compName === 'heading') {
        compsHtml += `
          <div class="stack stack--gap-xl">
            <div class="heading heading--hero">
              <div class="heading__title">Hero Heading (.heading--hero, display-2xl)</div>
              <div class="heading__description">最上位のヒーローセクション見出しです。</div>
            </div>
            <div class="heading heading--document">
              <div class="heading__title">Document Heading (.heading--document, display-xl)</div>
              <div class="heading__description">ドキュメントや主要ページのメインタイトルです。</div>
            </div>
            <div class="heading heading--chapter heading--underlined">
              <div class="heading__title">Chapter Heading Underlined (.heading--chapter, display-lg)</div>
              <div class="heading__description">章や主要セクションを区切る下線付きの見出しです。</div>
            </div>
            <div class="heading heading--section">
              <div class="heading__title">Section Heading (.heading--section, display-base)</div>
              <div class="heading__description">各セクション内のコンテンツ見出しです。</div>
            </div>
            <div class="heading heading--group">
              <div class="heading__title">Group Heading (.heading--group, display-sm)</div>
              <div class="heading__description">フォームやカード内のグループ見出しです。</div>
            </div>
            <div class="heading heading--small">
              <div class="heading__title">Small Heading (.heading--small, display-xs)</div>
              <div class="heading__description">補助的な極小見出しです。</div>
            </div>
            <div class="heading">
              <div class="heading__title">Standard Base Heading (.heading, display-lg default)</div>
              <div class="heading__description">モディファイアを付与しない標準の見出しです。</div>
            </div>
          </div>
        `;
      } else if (compName === 'divider') {
        compsHtml += `
          <div class="stack stack--gap-lg">
            <div>
              <div class="typography-title-sm">Horizontal Dividers</div>
              <div class="stack stack--gap-md">
                <div class="typography-body-sm">コンテンツ上部</div>
                <div class="divider"></div>
                <div class="typography-body-sm">コンテンツ中間（Muted Divider）</div>
                <div class="divider divider--muted"></div>
                <div class="typography-body-sm">コンテンツ下部</div>
              </div>
            </div>
            <div>
              <div class="typography-title-sm">Vertical Divider (.divider--vertical)</div>
              <div class="stack stack--horizontal stack--gap-md">
                <div class="typography-body-sm">左側セクション</div>
                <div class="divider divider--vertical"></div>
                <div class="typography-body-sm">中央セクション</div>
                <div class="divider divider--vertical divider--muted"></div>
                <div class="typography-body-sm">右側セクション</div>
              </div>
            </div>
          </div>
        `;
      }
 else {
        compsHtml += `
          <div class="font-mono text-muted typography-caption-sm" style="padding: var(--spacing-base-4);">
            Preview for component .${compName}
          </div>
        `;
      }

      compsHtml += `
          </div>

          <!-- Component Spec Summary (仕様サマリー) -->
          <div class="stack stack--gap-sm" style="border-top: var(--spacing-base-px) solid var(--color-border-muted); padding-top: var(--spacing-base-4);">
            <div class="typography-label-xs text-muted" style="letter-spacing: 0.05em; text-transform: uppercase;">Component Spec</div>
            <div class="stack stack--gap-sm">
              <div class="stack stack--gap-2xs">
                <span class="typography-caption-xs text-muted">Slots</span>
                <div class="stack stack--horizontal stack--wrap stack--gap-2xs">
                  ${slots.length > 0 ? slots.map(s => `<span class="badge badge--soft"><span class="badge__label font-mono">${s}</span></span>`).join('') : '<span class="typography-caption-xs text-muted font-mono">-</span>'}
                </div>
              </div>
              <div class="stack stack--gap-2xs">
                <span class="typography-caption-xs text-muted">Variants</span>
                <div class="stack stack--horizontal stack--wrap stack--gap-2xs">
                  ${variants.length > 0 ? variants.map(v => `<span class="badge badge--soft"><span class="badge__label font-mono">${v}</span></span>`).join('') : '<span class="typography-caption-xs text-muted font-mono">-</span>'}
                </div>
              </div>
              <div class="stack stack--gap-2xs">
                <span class="typography-caption-xs text-muted">Modifiers</span>
                <div class="stack stack--horizontal stack--wrap stack--gap-2xs">
                  ${modifiers.length > 0 ? modifiers.map(m => `<span class="badge badge--soft"><span class="badge__label font-mono">${m}</span></span>`).join('') : '<span class="typography-caption-xs text-muted font-mono">-</span>'}
                </div>
              </div>
              <div class="stack stack--gap-2xs">
                <span class="typography-caption-xs text-muted">States</span>
                <div class="stack stack--horizontal stack--wrap stack--gap-2xs">
                  ${states.length > 0 ? states.map(st => `<span class="badge badge--soft"><span class="badge__label font-mono">${st}</span></span>`).join('') : '<span class="typography-caption-xs text-muted font-mono">-</span>'}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    componentsList.innerHTML = sanitizeInlineStyles(compsHtml);
  }
});

// パスワード表示・非表示切替イベントリスナー（SVG目のアイコン対応）
const EYE_ICON_SVG = `<svg class="icon-eye" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EYE_OFF_ICON_SVG = `<svg class="icon-eye-off" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`;

document.addEventListener('click', (e) => {
  const toggleBtn = e.target.closest('[data-password-toggle]');
  if (toggleBtn) {
    const controls = toggleBtn.closest('.input__controls');
    if (controls) {
      const field = controls.querySelector('input');
      if (field) {
        const isPassword = field.type === 'password';
        field.type = isPassword ? 'text' : 'password';
        toggleBtn.innerHTML = isPassword ? EYE_OFF_ICON_SVG : EYE_ICON_SVG;
        toggleBtn.setAttribute('aria-label', isPassword ? 'パスワードを隠す' : 'パスワードを表示する');
      }
    }
  }
});

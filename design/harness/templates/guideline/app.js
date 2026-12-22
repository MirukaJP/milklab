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

  const { brand, tokens, foundations, layouts, components } = catalog;

  const COMPONENT_CATEGORIES = [
    { id: 'actions-inputs', title: 'Actions & Inputs', description: 'ユーザー操作およびフォーム入力を担う対話型コントロール群です。' },
    { id: 'data-display', title: 'Data Display', description: '情報やデータ構造を視覚的に整理・提示する表示コンポーネント群です。' },
    { id: 'typography-content', title: 'Typography & Content', description: '見出し、リンク、引用、注釈などの文書・組版表現コンポーネント群です。' },
    { id: 'navigation', title: 'Navigation', description: '画面遷移、階層移動、ページ切り替えを担うナビゲーションコンポーネント群です。' },
    { id: 'feedback', title: 'Feedback', description: 'システム状態や処理結果をユーザーへ伝達するフィードバックコンポーネント群です。' },
    { id: 'overlay-disclosure', title: 'Overlay & Disclosure', description: 'モーダル、ドロワー、ツールチップ、開閉パネル等の浮遊・展開コンポーネント群です。' }
  ];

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
        <a href="#foundations-typography">Typography (Composite)</a>
        <a href="#foundations-shape">Shape (Semantic)</a>
        <a href="#foundations-elevation">Elevation & Z-Index</a>
        <a href="#foundations-material">Material (Surface & Glass)</a>
        <a href="#foundations-interaction">Interaction & Motion</a>
      </div>
      <div class="nav-group">
        <div class="nav-group-title">Layouts</div>
        <a href="#layouts-heading">Overview & Dimensions</a>
    `;
    const layoutComps = layouts?.components || {};
    for (const compName of Object.keys(layoutComps)) {
      const compData = layoutComps[compName];
      const formattedName = compData?.name || (compName.charAt(0).toUpperCase() + compName.slice(1));
      navHtml += `<a href="#component-${compName.toLowerCase()}">${formattedName}</a>`;
    }
    navHtml += `
      </div>
      <div class="nav-group">
        <div class="nav-group-title">Components</div>
    `;
    const groupedComps = {};
    for (const [compName, compData] of Object.entries(components || {})) {
      const cat = compData?.category || 'other';
      if (!groupedComps[cat]) groupedComps[cat] = [];
      groupedComps[cat].push([compName, compData]);
    }
    for (const catDef of COMPONENT_CATEGORIES) {
      const items = groupedComps[catDef.id] || [];
      if (items.length === 0) continue;
      navHtml += `<div class="nav-category-title">${catDef.title}</div>`;
      for (const [compName, compData] of items) {
        const formattedName = compData?.name || (compName.charAt(0).toUpperCase() + compName.slice(1));
        navHtml += `<a href="#component-${compName.toLowerCase()}">${formattedName}</a>`;
      }
    }
    if (groupedComps.other && groupedComps.other.length > 0) {
      navHtml += `<div class="nav-category-title">Other</div>`;
      for (const [compName, compData] of groupedComps.other) {
        const formattedName = compData?.name || (compName.charAt(0).toUpperCase() + compName.slice(1));
        navHtml += `<a href="#component-${compName.toLowerCase()}">${formattedName}</a>`;
      }
    }
    navHtml += `
      </div>
      <div class="nav-group">
        <div class="nav-group-title">Primitives</div>
        <a href="#primitives-color">Color Palette</a>
        <a href="#primitives-alpha">Alpha Scale</a>
        <a href="#primitives-typography">Typography Scales</a>
        <a href="#primitives-spacing">Spacing Scales</a>
        <a href="#primitives-shape">Shape Scales</a>
        <a href="#primitives-elevation">Shadow & Blur Scales</a>
        <a href="#primitives-motion">Motion Scales</a>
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
    const { size, weight, lineHeight, letterSpacing, family } = tokens.primitive.font;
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

    // Letter Spacing (文字詰め・トラッキング)
    if (letterSpacing) {
      typoScalesHtml += `
        <div class="card card--bordered">
          <div class="card__header"><div class="card__title">Letter Spacing Scales</div></div>
          <div class="card__content stack stack--gap-lg">
      `;
      for (const [k, v] of Object.entries(letterSpacing)) {
        const val = v?.$value || v;
        const desc = v?.$description || '';
        const isPunct = k.startsWith('punct-');
        const sampleHtml = isPunct
          ? `日本語<span style="letter-spacing: var(--font-letterSpacing-${k});">の</span>「約物詰め<span style="letter-spacing: var(--font-letterSpacing-${k});">」</span>を比較します<span style="letter-spacing: var(--font-letterSpacing-${k});">。</span>たとえば<span style="letter-spacing: var(--font-letterSpacing-${k});">、</span>「デザイン<span style="letter-spacing: var(--font-letterSpacing-${k});">」</span>の視認性<span style="letter-spacing: var(--font-letterSpacing-${k});">。</span>`
          : `<span style="letter-spacing: var(--font-letterSpacing-${k});">${brand?.title || 'Design System'} 美しい日本語と欧文のトラッキング 0123</span>`;
        typoScalesHtml += `
          <div class="stack stack--gap-xs" style="border-bottom: var(--spacing-base-px) solid var(--color-border-muted); padding-bottom: var(--spacing-base-3);">
            <div class="font-mono text-muted typography-caption-xs">letterSpacing.${k} (${val})${desc ? ` — ${desc}` : ''}</div>
            <div class="typography-body-base" style="font-size: var(--font-size-lg);">${sampleHtml}</div>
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
  const opacityTokens = foundations?.interaction?.opacity || tokens?.semanticLight?.opacity || tokens?.primitive?.opacity;
  if (opacityShowcase && opacityTokens) {
    let opacityItemsHtml = '';
    for (const [k, v] of Object.entries(opacityTokens)) {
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

  // Z-Index (Foundations)
  const zindexShowcase = document.getElementById('zindex-showcase');
  const zIndexTokens = foundations?.zIndex?.base || tokens?.semanticLight?.zIndex?.base || tokens?.primitive?.zIndex?.base;
  if (zindexShowcase && zIndexTokens) {
    let zItemsHtml = '';
    const entries = Object.entries(zIndexTokens);
    entries.forEach(([k, v], idx) => {
      const val = v?.$value ?? v;
      const desc = v?.$description || '';
      const isLast = idx === entries.length - 1;
      const borderStyle = isLast ? '' : 'border-bottom: var(--spacing-base-px) solid var(--color-border-muted);';
      zItemsHtml += `
        <div class="stack stack--horizontal stack--gap-md stack--justify-between stack--align-center" style="padding-top: var(--spacing-base-2); padding-bottom: var(--spacing-base-2); ${borderStyle}">
          <div class="stack stack--horizontal stack--gap-sm stack--align-center">
            <span class="badge badge--soft badge--primary"><span class="badge__label font-mono">${val}</span></span>
            <span style="font-weight: var(--font-weight-semibold); font-size: var(--font-size-sm);">zIndex.${k}</span>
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

  // Semantic Shape (Foundations)
  const semanticShapeShowcase = document.getElementById('semantic-shape-showcase');
  const semanticShapeTokens = foundations?.shape || tokens?.semanticLight?.radius;
  if (semanticShapeShowcase && semanticShapeTokens) {
    let shapeItemsHtml = '';
    for (const [k, v] of Object.entries(semanticShapeTokens)) {
      const val = v?.$value ?? v;
      const desc = v?.$description || '';
      shapeItemsHtml += `
        <div class="stack stack--align-center stack--gap-xs" style="padding: var(--spacing-base-2);">
          <div class="swatch-preview" style="width: var(--spacing-base-12); height: var(--spacing-base-12); border: none; border-radius: var(--radius-${k}); background: var(--color-bg-primary);"></div>
          <div style="font-weight: var(--font-weight-semibold); font-size: var(--font-size-sm);">radius.${k}</div>
          <div class="font-mono text-muted typography-caption-xs">${formatTokenValue(val)}</div>
          ${desc ? `<div class="text-muted typography-caption-xs text-center">${desc}</div>` : ''}
        </div>
      `;
    }
    semanticShapeShowcase.innerHTML = `
      <div class="card card--bordered">
        <div class="card__content">
          <div class="grid grid--cols-dense grid--gap-md">
            ${shapeItemsHtml}
          </div>
        </div>
      </div>
    `;
  }

  // Elevation Levels (Foundations)
  const elevationLevelShowcase = document.getElementById('elevation-level-showcase');
  const elevationLevelTokens = foundations?.elevation || tokens?.semanticLight?.elevation;
  if (elevationLevelShowcase && elevationLevelTokens) {
    let elevHtml = '';
    for (const [k, v] of Object.entries(elevationLevelTokens)) {
      const val = v?.$value ?? v;
      const desc = v?.$description || '';
      elevHtml += `
        <div class="stack stack--align-center stack--gap-xs" style="padding: var(--spacing-base-2);">
          <div class="swatch-preview" style="width: var(--spacing-base-12); height: var(--spacing-base-12); border-radius: var(--radius-element); background: var(--color-bg-surface); box-shadow: var(--elevation-${k});"></div>
          <div style="font-weight: var(--font-weight-semibold); font-size: var(--font-size-sm);">elevation.${k}</div>
          <div class="font-mono text-muted typography-caption-xs">${formatTokenValue(val)}</div>
          ${desc ? `<div class="text-muted typography-caption-xs text-center">${desc}</div>` : ''}
        </div>
      `;
    }
    elevationLevelShowcase.innerHTML = `
      <div class="card card--bordered">
        <div class="card__content">
          <div class="grid grid--cols-dense grid--gap-md">
            ${elevHtml}
          </div>
        </div>
      </div>
    `;
  }

  // Material (Foundations)
  const materialShowcase = document.getElementById('material-showcase');
  const materialTokens = foundations?.material || tokens?.semanticMaterial?.material;
  if (materialShowcase && materialTokens && Object.keys(materialTokens).length > 0) {
    let matHtml = '';
    for (const [k, v] of Object.entries(materialTokens)) {
      const desc = v?.$description || '';
      const isGlass = k === 'glass';
      const previewStyle = isGlass
        ? 'background: color-mix(in srgb, var(--color-bg-surface) 80%, transparent); backdrop-filter: blur(var(--blur-base-md)); -webkit-backdrop-filter: blur(var(--blur-base-md)); border: var(--spacing-base-px) solid var(--color-border-muted);'
        : 'background: var(--color-bg-surface); border: var(--spacing-base-px) solid var(--color-border-base);';
      matHtml += `
        <div class="stack stack--gap-sm">
          <div class="swatch-preview width-full checker-pattern checker-pattern--lg" style="height: var(--spacing-base-24); padding: var(--spacing-base-3);">
            <div class="width-full stack stack--align-center stack--justify-center" style="height: var(--spacing-base-16); border-radius: var(--radius-element); ${previewStyle}">
              <span class="typography-label-sm">material.${k}</span>
            </div>
          </div>
          <div class="stack stack--gap-0">
            <div class="font-mono typography-caption-xs text-muted">$mixin: {material.${k}}</div>
            ${desc ? `<div class="text-muted typography-caption-xs">${desc}</div>` : ''}
          </div>
        </div>
      `;
    }
    materialShowcase.innerHTML = `
      <div class="card card--bordered">
        <div class="card__content">
          <div class="grid grid--cols-base grid--gap-lg">
            ${matHtml}
          </div>
        </div>
      </div>
    `;
  }

  // Focus Ring (Foundations)
  const focusRingShowcase = document.getElementById('focus-ring-showcase');
  const focusRingTokens = foundations?.interaction?.focusRing || tokens?.semanticLight?.focusRing;
  if (focusRingShowcase && focusRingTokens && Object.keys(focusRingTokens).length > 0) {
    const rows = Object.entries(focusRingTokens).map(([k, v]) => {
      const val = v?.$value ?? v;
      const desc = v?.$description || '';
      return `
        <tr>
          <td class="table__cell font-mono typography-caption-xs">focusRing.${k}</td>
          <td class="table__cell font-mono typography-caption-xs"><strong>${formatTokenValue(val)}</strong></td>
          <td class="table__cell text-muted typography-caption-xs">${desc}</td>
        </tr>
      `;
    }).join('');
    focusRingShowcase.innerHTML = `
      <div class="card card--bordered">
        <div class="card__content stack stack--gap-md">
          <div class="stack stack--horizontal stack--align-center stack--gap-md">
            <button type="button" class="btn btn--outlined btn--primary" style="outline: var(--focusRing-width) solid var(--focusRing-color); outline-offset: var(--focusRing-offset);">Focused Preview</button>
            <span class="typography-caption-xs text-muted">フォーカスリング適用時の視覚表現プレビュー</span>
          </div>
          <table class="table width-full">
            <thead class="table__head">
              <tr>
                <th class="table__header-cell">Token</th>
                <th class="table__header-cell">Value</th>
                <th class="table__header-cell">Description</th>
              </tr>
            </thead>
            <tbody class="table__body">${rows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  // Semantic Transitions (Foundations)
  const motionTransitionShowcase = document.getElementById('motion-transition-showcase');
  const transitionTokens = foundations?.motion || tokens?.semanticLight?.transition || tokens?.primitive?.transition;
  if (motionTransitionShowcase && transitionTokens && Object.keys(transitionTokens).length > 0) {
    const rows = Object.entries(transitionTokens).map(([k, v]) => {
      const val = v?.$value ?? v;
      const desc = v?.$description || '';
      return `
        <tr>
          <td class="table__cell font-mono typography-caption-xs">transition.${k}</td>
          <td class="table__cell font-mono typography-caption-xs">${formatTokenValue(val)}</td>
          <td class="table__cell text-muted typography-caption-xs">${desc}</td>
        </tr>
      `;
    }).join('');
    motionTransitionShowcase.innerHTML = `
      <div class="card card--bordered">
        <div class="card__content">
          <table class="table width-full">
            <thead class="table__head">
              <tr>
                <th class="table__header-cell">Token</th>
                <th class="table__header-cell">Value</th>
                <th class="table__header-cell">Description</th>
              </tr>
            </thead>
            <tbody class="table__body">${rows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  // Motion Scales (Primitives: Duration & Easing)
  const motionPrimitivesShowcase = document.getElementById('motion-primitives-showcase');
  if (motionPrimitivesShowcase && (tokens?.primitive?.duration || tokens?.primitive?.easing)) {
    const buildMotionRows = (prefix, group) => Object.entries(group || {}).map(([k, v]) => `
      <tr>
        <td class="table__cell font-mono typography-caption-xs">${prefix}.${k}</td>
        <td class="table__cell font-mono typography-caption-xs"><strong>${formatTokenValue(v?.$value ?? v)}</strong></td>
        <td class="table__cell text-muted typography-caption-xs">${v?.$description || ''}</td>
      </tr>
    `).join('');
    motionPrimitivesShowcase.innerHTML = `
      <div class="card card--bordered">
        <div class="card__content">
          <table class="table width-full">
            <thead class="table__head">
              <tr>
                <th class="table__header-cell">Token</th>
                <th class="table__header-cell">Value</th>
                <th class="table__header-cell">Description</th>
              </tr>
            </thead>
            <tbody class="table__body">
              ${buildMotionRows('duration', tokens?.primitive?.duration)}
              ${buildMotionRows('easing', tokens?.primitive?.easing)}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // =========================================================
  // 9. Layouts & Components: 動的自動レンダリング
  // =========================================================
  function renderComponentCardList(containerEl, compMap) {
    if (!containerEl || !compMap) return;
    containerEl.className = 'stack stack--gap-3xl';
    let compsHtml = '';

    for (const [rawCompName, compData] of Object.entries(compMap)) {
      const compName = rawCompName.toLowerCase();
      const className = (compData.className || compData.name || rawCompName).toLowerCase();
      const displayName = compData.name || rawCompName;
      const desc = compData.description || '';
      const pattern = compData.pattern || '';
      const slots = compData.slots || [];
      const variants = Object.keys(compData.variants || {});
      const modifiers = Object.keys(compData.modifiers || {});
      const states = Object.keys(compData.states || {});

      compsHtml += `
        <div id="component-${compName}" class="stack stack--gap-lg">
          <div class="heading heading--section">
            <div class="stack stack--horizontal stack--gap-sm stack--align-center stack--wrap">
              <h3 class="heading__title">${displayName}</h3>
              <span class="font-mono text-muted typography-caption-base">.${className}</span>
              ${pattern ? `<span class="badge badge--tinted badge--secondary"><span class="badge__label font-mono">${pattern}</span></span>` : ''}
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
      } else {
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

    containerEl.innerHTML = sanitizeInlineStyles(compsHtml);
  }

  // 9.1 Layouts: Tokens & Layout Components 描画
  const layoutsTokensShowcase = document.getElementById('layouts-tokens-showcase');
  if (layoutsTokensShowcase && layouts?.tokens) {
    const lTokens = layouts.tokens;

    function renderTokenTable(title, description, group, varPrefix, tokenPrefix) {
      if (!group) return '';
      const rows = Object.entries(group).map(([k, v]) => {
        const val = v?.$value || v;
        const desc = v?.$description || '-';
        const cssVar = `--${varPrefix}-${k}`;
        const tokenName = `${tokenPrefix}.${k}`;
        return `
          <tr>
            <td class="table__cell">
              <div class="typography-label-sm">${tokenName}</div>
              <div class="font-mono typography-caption-xs text-muted">${cssVar}</div>
            </td>
            <td class="table__cell font-mono"><strong>${val}</strong></td>
            <td class="table__cell text-muted typography-body-xs">${desc}</td>
          </tr>
        `;
      }).join('');

      return `
        <div class="stack stack--gap-sm">
          <div class="heading heading--group">
            <h4 class="heading__title">${title}</h4>
            ${description ? `<p class="heading__description typography-body-xs text-muted">${description}</p>` : ''}
          </div>
          <div class="width-full">
            <table class="table width-full">
              <thead class="table__head">
                <tr>
                  <th class="table__header-cell">Token / Variable</th>
                  <th class="table__header-cell">Value</th>
                  <th class="table__header-cell">Description</th>
                </tr>
              </thead>
              <tbody class="table__body">
                ${rows}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    let tokensHtml = `
      <div class="heading heading--section">
        <h3 class="heading__title">Layout Dimensions & Spatial Units</h3>
        <p class="heading__description typography-body-sm text-muted">コンテナ最大幅、レスポンシブカラム幅、文字・行高による空間単位定義です。</p>
      </div>
      <div class="stack stack--gap-xl">
        ${renderTokenTable('Container Max Widths', 'ビューポートやモーダル、コンテナの最大幅定義', lTokens.layout?.container, 'layout-container', 'layout.container')}
        ${renderTokenTable('Column Widths', 'グリッド等の最小・標準・最大カラム幅定義', lTokens.layout?.column, 'layout-column', 'layout.column')}
        ${renderTokenTable('Char Width Units (ch)', '半角文字数（0の幅）を基準とする入力フィールド・コンテナ幅定義', lTokens.size?.char, 'size-char', 'size.char')}
        ${renderTokenTable('Line Height Units (lh)', '1行の高さを基準とする垂直リズム・テキストエリア高定義', lTokens.size?.lines, 'size-lines', 'size.lines')}
      </div>
    `;

    layoutsTokensShowcase.innerHTML = sanitizeInlineStyles(tokensHtml);
  }

  const layoutsList = document.getElementById('layouts-list');
  const layoutComponents = layouts?.components || {};
  if (layoutsList && Object.keys(layoutComponents).length > 0) {
    renderComponentCardList(layoutsList, layoutComponents);
  }

  // 9.2 Components: 6カテゴリ別にUIコンポーネントを描画
  const componentsList = document.getElementById('components-list');
  if (componentsList && components) {
    componentsList.className = 'stack stack--gap-3xl';
    componentsList.innerHTML = '';

    const grouped = {};
    for (const [k, v] of Object.entries(components)) {
      const cat = v?.category || 'other';
      if (!grouped[cat]) grouped[cat] = {};
      grouped[cat][k] = v;
    }

    const categoriesToRender = [
      ...COMPONENT_CATEGORIES,
      ...(grouped.other ? [{ id: 'other', title: 'Other Components', description: '' }] : [])
    ];

    for (const catDef of categoriesToRender) {
      const catMap = grouped[catDef.id];
      if (!catMap || Object.keys(catMap).length === 0) continue;

      const sectionEl = document.createElement('div');
      sectionEl.id = `components-category-${catDef.id}`;
      sectionEl.className = 'stack stack--gap-2xl';
      sectionEl.innerHTML = `
        <div class="heading heading--group heading--underlined">
          <h3 class="heading__title">${catDef.title}</h3>
          ${catDef.description ? `<p class="heading__description typography-body-sm text-muted">${catDef.description}</p>` : ''}
        </div>
        <div class="stack stack--gap-3xl" data-category-body="${catDef.id}"></div>
      `;
      componentsList.appendChild(sectionEl);
      const bodyEl = sectionEl.querySelector(`[data-category-body="${catDef.id}"]`);
      renderComponentCardList(bodyEl, catMap);
    }
  }
});

// パスワード表示・非表示切替イベントリスナー（SVG目のアイコン対応）
const EYE_ICON_SVG = `<svg class="icon-eye" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EYE_OFF_ICON_SVG = `<svg class="icon-eye-off" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`;

document.addEventListener('click', (e) => {
  // 1. パスワード表示・非表示切替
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
    return;
  }

  // 2. SearchBar クリアボタン操作
  const searchClearBtn = e.target.closest('.search-bar__clear-button');
  if (searchClearBtn) {
    if (searchClearBtn.disabled || searchClearBtn.closest('[aria-disabled="true"]')) return;
    const searchBar = searchClearBtn.closest('.search-bar');
    if (searchBar) {
      const field = searchBar.querySelector('.search-bar__field');
      if (field && !field.disabled) {
        field.value = '';
        field.focus();
        field.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    return;
  }

  // 3. Chip 削除ボタン操作 (.chip__delete-button)
  const chipDeleteBtn = e.target.closest('.chip__delete-button');
  if (chipDeleteBtn) {
    e.stopPropagation();
    if (chipDeleteBtn.disabled || chipDeleteBtn.closest('[aria-disabled="true"]')) return;
    const chip = chipDeleteBtn.closest('.chip');
    if (chip) {
      chip.remove();
    }
    return;
  }

  // 4. Chip 選択トグル操作 (button.chip)
  const interactiveChip = e.target.closest('button.chip');
  if (interactiveChip) {
    if (interactiveChip.disabled || interactiveChip.getAttribute('aria-disabled') === 'true') return;
    const currentPressed = interactiveChip.getAttribute('aria-pressed') === 'true';
    interactiveChip.setAttribute('aria-pressed', String(!currentPressed));
    return;
  }

  // 5. Alert 閉じるボタン操作 (.alert__close-button)
  const alertCloseBtn = e.target.closest('.alert__close-button');
  if (alertCloseBtn) {
    const alertEl = alertCloseBtn.closest('.alert');
    if (alertEl) {
      alertEl.remove();
    }
    return;
  }

  // 6. Tab 切り替え操作 (.tab__item)
  const tabItem = e.target.closest('.tab__item');
  if (tabItem) {
    if (tabItem.disabled || tabItem.getAttribute('aria-disabled') === 'true') return;
    const tabContainer = tabItem.closest('.tab');
    if (tabContainer) {
      tabContainer.querySelectorAll('.tab__item').forEach((item) => {
        item.classList.remove('tab__item--active', 'is-active', 'is-selected');
        item.setAttribute('aria-selected', 'false');
        item.setAttribute('tabindex', '-1');
      });
      tabItem.classList.add('tab__item--active', 'is-active');
      tabItem.setAttribute('aria-selected', 'true');
      tabItem.setAttribute('tabindex', '0');
    }
    return;
  }

  // 7. Switch トグル操作 (.switch)
  const switchEl = e.target.closest('.switch');
  if (switchEl && !e.target.closest('input')) {
    if (switchEl.hasAttribute('disabled') || switchEl.getAttribute('aria-disabled') === 'true') return;
    const currentChecked = switchEl.getAttribute('aria-checked') === 'true';
    switchEl.setAttribute('aria-checked', String(!currentChecked));
    return;
  }

  // 8. Combobox クリアボタン操作 (.combobox__clear-button)
  const comboboxClearBtn = e.target.closest('.combobox__clear-button');
  if (comboboxClearBtn) {
    if (comboboxClearBtn.disabled || comboboxClearBtn.closest('[aria-disabled="true"]')) return;
    const combobox = comboboxClearBtn.closest('.combobox');
    if (combobox) {
      const field = combobox.querySelector('.combobox__field');
      if (field && !field.disabled) {
        field.value = '';
        comboboxClearBtn.setAttribute('aria-hidden', 'true');
        combobox.querySelectorAll('.combobox__option').forEach((opt) => {
          opt.setAttribute('aria-selected', 'false');
          opt.hidden = false;
        });
        const emptyEl = combobox.querySelector('.combobox__empty');
        if (emptyEl) emptyEl.hidden = true;
        combobox.setAttribute('data-open', 'true');
        field.setAttribute('aria-expanded', 'true');
        field.focus();
      }
    }
    return;
  }

  // 9. Combobox 開閉ボタン操作 (.combobox__icon)
  const comboboxIconBtn = e.target.closest('.combobox__icon');
  if (comboboxIconBtn) {
    if (comboboxIconBtn.disabled || comboboxIconBtn.closest('[aria-disabled="true"]')) return;
    const combobox = comboboxIconBtn.closest('.combobox');
    if (combobox) {
      const isOpen = combobox.getAttribute('data-open') === 'true';
      const field = combobox.querySelector('.combobox__field');
      if (isOpen) {
        combobox.removeAttribute('data-open');
        if (field) field.setAttribute('aria-expanded', 'false');
      } else {
        combobox.querySelectorAll('.combobox__option').forEach((opt) => {
          opt.hidden = false;
        });
        const emptyEl = combobox.querySelector('.combobox__empty');
        if (emptyEl) emptyEl.hidden = true;
        combobox.setAttribute('data-open', 'true');
        if (field) field.setAttribute('aria-expanded', 'true');
      }
    }
    return;
  }

  // 10. Combobox 候補選択操作 (.combobox__option)
  const comboboxOption = e.target.closest('.combobox__option');
  if (comboboxOption) {
    const combobox = comboboxOption.closest('.combobox');
    if (combobox && combobox.getAttribute('aria-disabled') !== 'true') {
      const field = combobox.querySelector('.combobox__field');
      const clearBtn = combobox.querySelector('.combobox__clear-button');
      const labelText = comboboxOption.textContent.trim();
      combobox.querySelectorAll('.combobox__option').forEach((opt) => {
        opt.setAttribute('aria-selected', String(opt === comboboxOption));
        opt.hidden = false;
      });
      if (field && !field.disabled) {
        field.value = labelText;
        field.setAttribute('aria-expanded', 'false');
      }
      if (clearBtn) {
        clearBtn.setAttribute('aria-hidden', String(labelText.length === 0));
      }
      combobox.removeAttribute('data-open');
    }
    return;
  }

  // 11. Combobox 外側クリック時に開いているドロップダウンを閉じる
  const activeCombobox = e.target.closest('.combobox');
  document.querySelectorAll('.combobox[data-open="true"]').forEach((openBox) => {
    if (openBox !== activeCombobox) {
      openBox.removeAttribute('data-open');
      const field = openBox.querySelector('.combobox__field');
      if (field) field.setAttribute('aria-expanded', 'false');
    }
  });
});

// Combobox フォーカス時ドロップダウン展開
document.addEventListener('focusin', (e) => {
  const comboboxField = e.target.closest('.combobox__field');
  if (comboboxField && !comboboxField.disabled) {
    const combobox = comboboxField.closest('.combobox');
    if (combobox && combobox.getAttribute('aria-disabled') !== 'true') {
      document.querySelectorAll('.combobox[data-open="true"]').forEach((openBox) => {
        if (openBox !== combobox) {
          openBox.removeAttribute('data-open');
          const f = openBox.querySelector('.combobox__field');
          if (f) f.setAttribute('aria-expanded', 'false');
        }
      });
      combobox.setAttribute('data-open', 'true');
      comboboxField.setAttribute('aria-expanded', 'true');
    }
  }
});

// SearchBar & Combobox 入力連動
document.addEventListener('input', (e) => {
  const searchField = e.target.closest('.search-bar__field');
  if (searchField) {
    const searchBar = searchField.closest('.search-bar');
    if (searchBar) {
      const clearBtn = searchBar.querySelector('.search-bar__clear-button');
      if (clearBtn) {
        const hasValue = searchField.value.length > 0;
        clearBtn.disabled = !hasValue;
        clearBtn.setAttribute('aria-hidden', String(!hasValue));
      }
    }
    return;
  }

  const comboboxField = e.target.closest('.combobox__field');
  if (comboboxField) {
    const combobox = comboboxField.closest('.combobox');
    if (combobox) {
      combobox.setAttribute('data-open', 'true');
      comboboxField.setAttribute('aria-expanded', 'true');
      const clearBtn = combobox.querySelector('.combobox__clear-button');
      if (clearBtn) {
        clearBtn.setAttribute('aria-hidden', String(comboboxField.value.length === 0));
      }
      const query = comboboxField.value.trim().toLowerCase();
      let visibleCount = 0;
      combobox.querySelectorAll('.combobox__option').forEach((opt) => {
        const text = opt.textContent.trim().toLowerCase();
        const isHidden = query.length > 0 && !text.includes(query);
        opt.hidden = isHidden;
        opt.removeAttribute('data-highlighted');
        if (!isHidden) visibleCount++;
      });
      const emptyEl = combobox.querySelector('.combobox__empty');
      if (emptyEl) {
        emptyEl.hidden = visibleCount > 0;
      }
    }
  }
});

// Combobox WAI-ARIA キーボード操作 (ArrowDown / ArrowUp / Enter / Escape)
document.addEventListener('keydown', (e) => {
  const comboboxField = e.target.closest('.combobox__field');
  if (!comboboxField || comboboxField.disabled) return;
  const combobox = comboboxField.closest('.combobox');
  if (!combobox || combobox.getAttribute('aria-disabled') === 'true') return;

  const visibleOptions = Array.from(combobox.querySelectorAll('.combobox__option')).filter((opt) => !opt.hidden);
  const currentIndex = visibleOptions.findIndex((opt) => opt.getAttribute('data-highlighted') === 'true');

  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    combobox.setAttribute('data-open', 'true');
    comboboxField.setAttribute('aria-expanded', 'true');
    if (visibleOptions.length === 0) return;

    const nextIndex =
      e.key === 'ArrowDown'
        ? (currentIndex + 1) % visibleOptions.length
        : (currentIndex <= 0 ? visibleOptions.length - 1 : currentIndex - 1);

    visibleOptions.forEach((opt, idx) => {
      if (idx === nextIndex) {
        opt.setAttribute('data-highlighted', 'true');
        if (opt.id) comboboxField.setAttribute('aria-activedescendant', opt.id);
        opt.scrollIntoView({ block: 'nearest' });
      } else {
        opt.removeAttribute('data-highlighted');
      }
    });
  } else if (e.key === 'Enter' && combobox.getAttribute('data-open') === 'true') {
    if (currentIndex >= 0 && visibleOptions[currentIndex]) {
      e.preventDefault();
      visibleOptions[currentIndex].click();
    }
  } else if (e.key === 'Escape') {
    combobox.removeAttribute('data-open');
    comboboxField.setAttribute('aria-expanded', 'false');
    comboboxField.removeAttribute('aria-activedescendant');
    visibleOptions.forEach((opt) => opt.removeAttribute('data-highlighted'));
  }
});

// Carousel スライド制御 & インジケーター同期
function syncCarouselIndicators(carousel, activeIndex) {
  const slides = carousel.querySelectorAll('.carousel__slide');
  const indicators = carousel.querySelectorAll('.carousel__indicator');
  const prevBtn = carousel.querySelector('[data-carousel-prev]');
  const nextBtn = carousel.querySelector('[data-carousel-next]');
  const clamped = Math.max(0, Math.min(slides.length - 1, activeIndex));

  indicators.forEach((ind, idx) => {
    ind.setAttribute('aria-current', String(idx === clamped));
  });
  if (prevBtn) prevBtn.disabled = clamped <= 0;
  if (nextBtn) nextBtn.disabled = clamped >= slides.length - 1;
}

function goToCarouselSlide(carousel, index) {
  const track = carousel.querySelector('.carousel__track');
  const slides = carousel.querySelectorAll('.carousel__slide');
  if (!track || slides.length === 0) return;
  const clamped = Math.max(0, Math.min(slides.length - 1, index));
  track.scrollTo({ left: clamped * track.clientWidth, behavior: 'smooth' });
  syncCarouselIndicators(carousel, clamped);
}

document.addEventListener('click', (e) => {
  // Carousel 前へ / 次へボタン
  const navBtn = e.target.closest('[data-carousel-prev], [data-carousel-next]');
  if (navBtn) {
    const carousel = navBtn.closest('.carousel');
    if (!carousel) return;
    const track = carousel.querySelector('.carousel__track');
    if (!track || track.clientWidth === 0) return;
    const currentIndex = Math.round(track.scrollLeft / track.clientWidth);
    const delta = navBtn.hasAttribute('data-carousel-next') ? 1 : -1;
    goToCarouselSlide(carousel, currentIndex + delta);
    return;
  }

  // Carousel インジケータードット
  const indicator = e.target.closest('.carousel__indicator[data-carousel-index]');
  if (indicator) {
    const carousel = indicator.closest('.carousel');
    if (!carousel) return;
    const targetIdx = parseInt(indicator.getAttribute('data-carousel-index') || '0', 10);
    goToCarouselSlide(carousel, targetIdx);
    return;
  }

  // Native <dialog class="drawer"> / <dialog class="dialog"> バックドロップクリック閉鎖
  if (e.target && e.target.tagName === 'DIALOG' && e.target.open) {
    const rect = e.target.getBoundingClientRect();
    const clickedInside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;
    if (!clickedInside) {
      e.target.close();
    }
    return;
  }

  // Pagination ページ切り替え連動
  const pagItem = e.target.closest('.pagination__item[data-pagination-page]');
  const pagNavBtn = e.target.closest('.pagination__button[data-pagination-prev], .pagination__button[data-pagination-next]');
  if (pagItem || pagNavBtn) {
    const nav = (pagItem || pagNavBtn).closest('.pagination');
    if (!nav) return;
    const items = Array.from(nav.querySelectorAll('.pagination__item[data-pagination-page]'));
    if (items.length === 0) return;

    let currentIdx = items.findIndex((el) => el.getAttribute('aria-current') === 'page');
    if (currentIdx < 0) currentIdx = 0;

    let nextIdx = currentIdx;
    if (pagItem) {
      nextIdx = items.indexOf(pagItem);
    } else if (pagNavBtn.hasAttribute('data-pagination-prev')) {
      nextIdx = Math.max(0, currentIdx - 1);
    } else if (pagNavBtn.hasAttribute('data-pagination-next')) {
      nextIdx = Math.min(items.length - 1, currentIdx + 1);
    }

    items.forEach((el, idx) => {
      if (idx === nextIdx) {
        el.setAttribute('aria-current', 'page');
      } else {
        el.removeAttribute('aria-current');
      }
    });

    const prevBtn = nav.querySelector('[data-pagination-prev]');
    const nextBtn = nav.querySelector('[data-pagination-next]');
    if (prevBtn) prevBtn.disabled = nextIdx <= 0;
    if (nextBtn) nextBtn.disabled = nextIdx >= items.length - 1;
  }
});

// Carousel 横スワイプ時のスクロール連動同期
document.addEventListener(
  'scroll',
  (e) => {
    const track = e.target;
    if (track && track.classList && track.classList.contains('carousel__track') && track.clientWidth > 0) {
      const carousel = track.closest('.carousel');
      if (carousel) {
        const idx = Math.round(track.scrollLeft / track.clientWidth);
        syncCarouselIndicators(carousel, idx);
      }
    }
  },
  true
);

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
    if (brandHeading) brandHeading.textContent = `${brand.title || 'Design'} Guidelines`;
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

  // モバイルドロワーメニュー制御
  const sidebar = document.getElementById('sidebar');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');
  const menuToggle = document.getElementById('menu-toggle');
  const menuClose = document.getElementById('menu-close');

  const openDrawer = () => {
    if (sidebar) sidebar.classList.add('is-open');
    if (sidebarBackdrop) sidebarBackdrop.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  };

  const closeDrawer = () => {
    if (sidebar) sidebar.classList.remove('is-open');
    if (sidebarBackdrop) sidebarBackdrop.classList.remove('is-open');
    document.body.style.overflow = '';
  };

  if (menuToggle) menuToggle.addEventListener('click', openDrawer);
  if (menuClose) menuClose.addEventListener('click', closeDrawer);
  if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeDrawer);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDrawer();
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
      const formattedName = compName.charAt(0).toUpperCase() + compName.slice(1);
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
        return `color-mix(in srgb, ${val.color} ${Math.round(val.alpha * 100)}%, transparent)`;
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
          <div class="stack stack--gap-xs" style="font-size: var(--font-size-xs);">
            <div style="height: 48px; border-radius: var(--radius-sm); background-color: var(${varName}); border: 1px solid rgba(128,128,128,0.2);"></div>
            <div style="font-weight: 600;">${item.name}</div>
            <div class="font-mono" style="color: var(--color-text-muted); font-size: 10px;">${item.$value}</div>
          </div>
        `;
      }
      paletteHtml += `
            </div>
          </div>
        </div>
      `;
    }

    // カラースケールグループ（Milk, Latte, Sky, Patisserie, etc.）の描画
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
          <div class="stack stack--gap-xs" style="font-size: var(--font-size-xs);">
            <div style="height: 48px; border-radius: var(--radius-sm); background-color: var(${varName}); border: 1px solid rgba(128,128,128,0.2);"></div>
            <div style="font-weight: 600;">${step}</div>
            <div class="font-mono" style="color: var(--color-text-muted); font-size: 10px;">${formatTokenValue(hex)}</div>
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
          <div class="card__content grid grid--cols-wide grid--gap-md">
      `;
      for (const [k, v] of Object.entries(family)) {
        const val = v?.$value || v;
        const desc = v?.$description || '';
        typoScalesHtml += `
          <div class="stack stack--gap-xs" style="font-family: var(--font-family-${k});">
            <div style="font-weight: 600; font-size: var(--font-size-lg);">${k} (${val})</div>
            <div style="font-size: var(--font-size-sm); color: var(--color-text-muted);">${desc}</div>
            <div style="font-size: var(--font-size-base); padding: 0.5rem; background: var(--color-bg-muted); border-radius: var(--radius-xs);">
              ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789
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
          <div class="card__content stack stack--gap-md">
      `;
      for (const [k, v] of Object.entries(size)) {
        const val = v?.$value || v;
        const desc = v?.$description || '';
        typoScalesHtml += `
          <div class="stack stack--horizontal stack--gap-md" style="align-items: baseline; border-bottom: 1px solid var(--color-border-muted); padding-bottom: 0.5rem;">
            <div style="min-width: 140px;" class="stack stack--gap-xs">
              <div style="font-weight: 600;">size.${k}</div>
              <div class="font-mono" style="font-size: var(--font-size-xs); color: var(--color-text-muted);">${formatTokenValue(val)}</div>
            </div>
            <div style="font-size: var(--font-size-${k}); line-height: 1.2; flex-grow: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
              Milk & Coffee Modern Typography
            </div>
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
          <div class="card__content grid grid--cols-wide grid--gap-md">
      `;
      for (const [k, v] of Object.entries(weight)) {
        const val = v?.$value || v;
        typoScalesHtml += `
          <div class="stack stack--gap-xs" style="padding: 1rem; background: var(--color-bg-muted); border-radius: var(--radius-sm);">
            <div style="font-weight: var(--font-weight-${k}); font-size: var(--font-size-xl);">weight.${k} (${val})</div>
            <div style="font-size: var(--font-size-sm); color: var(--color-text-muted);">The quick brown fox jumps over the lazy dog.</div>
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
          <div class="card__content grid grid--cols-wide grid--gap-md">
      `;
      for (const [k, v] of Object.entries(lineHeight)) {
        const val = v?.$value || v;
        typoScalesHtml += `
          <div class="stack stack--gap-xs" style="padding: 1rem; background: var(--color-bg-muted); border-radius: var(--radius-sm);">
            <div style="font-weight: 600; font-size: var(--font-size-sm);">lineHeight.${k} (${val})</div>
            <div style="line-height: var(--font-lineHeight-${k}); font-size: var(--font-size-sm); margin-top: 0.5rem; background: var(--color-bg-surface); padding: 0.5rem; border-radius: var(--radius-xs);">
              デザインシステムは単なる規則ではなく、心地よい体験を紡ぐための共通言語です。自然なリズムで行間を保ちます。
            </div>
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
    let semHtml = '<div class="grid grid--cols-wide grid--gap-lg">';
    const flattenSemantic = (obj, prefix = '') => {
      let entries = [];
      for (const [k, v] of Object.entries(obj)) {
        const p = prefix ? `${prefix}-${k}` : k;
        if (v && typeof v === 'object' && '$value' in v) {
          entries.push({ name: p, val: v.$value, desc: v.$description || '' });
        } else if (v && typeof v === 'object') {
          entries = entries.concat(flattenSemantic(v, p));
        }
      }
      return entries;
    };
    const semColors = flattenSemantic(tokens.semanticLight.color);
    for (const item of semColors) {
      const varName = `--color-${item.name}`;
      semHtml += `
        <div class="card card--bordered">
          <div class="card__content stack stack--horizontal stack--gap-md" style="align-items: center;">
            <div style="width: 48px; height: 48px; min-width: 48px; border-radius: var(--radius-base); background-color: var(${varName}); border: 1px solid rgba(128,128,128,0.2);"></div>
            <div class="stack stack--gap-xs">
              <div style="font-weight: 600; font-size: var(--font-size-sm);">${varName}</div>
              <div style="color: var(--color-text-muted); font-size: var(--font-size-xs);">${formatTokenValue(item.val)}</div>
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
    let alphaHtml = '';
    for (const [k, v] of Object.entries(tokens.primitive.alpha)) {
      const val = v?.$value ?? v;
      const desc = v?.$description || '';
      const percent = Math.round(Number(val) * 100);
      alphaHtml += `
        <div class="card card--bordered" style="overflow: hidden;">
          <div style="height: 72px; position: relative; background: linear-gradient(135deg, var(--color-base-sky-500), var(--color-base-lavender-600)); display: flex; align-items: center; justify-content: center;">
            <div style="width: 70%; height: 60%; border-radius: var(--radius-sm); background-color: rgba(255, 255, 255, ${val}); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: var(--font-size-sm); color: #2b2017; box-shadow: var(--elevation-level-1);">
              ${percent}%
            </div>
          </div>
          <div class="card__content stack stack--gap-xs" style="padding: 0.75rem;">
            <div class="stack stack--horizontal stack--gap-xs" style="justify-content: space-between; align-items: baseline;">
              <span style="font-weight: 600; font-size: var(--font-size-sm);">alpha.${k}</span>
              <span class="font-mono" style="font-size: var(--font-size-xs); color: var(--color-text-muted);">${val}</span>
            </div>
            ${desc ? `<div style="font-size: var(--font-size-xs); color: var(--color-text-muted);">${desc}</div>` : ''}
          </div>
        </div>
      `;
    }
    alphaShowcase.innerHTML = alphaHtml;
  }

  // =========================================================
  // 5.6. Foundations: Opacity (Element States) の描画
  // =========================================================
  const opacityShowcase = document.getElementById('opacity-showcase');
  if (opacityShowcase && tokens?.primitive?.opacity) {
    let opacityHtml = '';
    for (const [k, v] of Object.entries(tokens.primitive.opacity)) {
      const val = v?.$value ?? v;
      const desc = v?.$description || '';
      const percent = Math.round(Number(val) * 100);
      opacityHtml += `
        <div class="card card--bordered" style="overflow: hidden;">
          <div style="padding: 1rem; min-height: 80px; display: flex; align-items: center; justify-content: center; background: repeating-conic-gradient(var(--color-surface-subtle) 0% 25%, transparent 0% 50%) 50% / 16px 16px;">
            <div style="opacity: ${val}; width: 100%; display: flex; flex-direction: column; align-items: center; gap: 0.5rem;">
              <button class="btn btn--filled btn--sm" style="pointer-events: none; width: 100%;">
                <span class="btn__label">Sample Element</span>
              </button>
            </div>
          </div>
          <div class="card__content stack stack--gap-xs" style="padding: 0.75rem;">
            <div class="stack stack--horizontal stack--gap-xs" style="justify-content: space-between; align-items: baseline;">
              <span style="font-weight: 600; font-size: var(--font-size-sm);">opacity.${k}</span>
              <span class="font-mono" style="font-size: var(--font-size-xs); color: var(--color-text-muted);">${val} (${percent}%)</span>
            </div>
            ${desc ? `<div style="font-size: var(--font-size-xs); color: var(--color-text-muted);">${desc}</div>` : ''}
          </div>
        </div>
      `;
    }
    opacityShowcase.innerHTML = opacityHtml;
  }

  // =========================================================
  // 6. Foundations: Composite Typography (ネスト完全走査)
  // =========================================================
  const compTypoShowcase = document.getElementById('composite-typography-showcase');
  if (compTypoShowcase && tokens?.semanticTypography?.typography) {
    let typoHtml = '';
    const rootTypo = tokens.semanticTypography.typography;

    for (const [category, variants] of Object.entries(rootTypo)) {
      if (typeof variants !== 'object') continue;
      for (const [variant, spec] of Object.entries(variants)) {
        if (!spec || typeof spec !== 'object') continue;
        const sizeVal = spec.fontSize?.$value || '{font.size.base}';
        const weightVal = spec.fontWeight?.$value || '{font.weight.base}';
        const lhVal = spec.lineHeight?.$value || '{font.lineHeight.base}';

        const sizeVar = aliasToVar(sizeVal);
        const weightVar = aliasToVar(weightVal);
        const lhVar = aliasToVar(lhVal);

        typoHtml += `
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
    }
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
            <div style="height: 8px; width: ${formatTokenValue(val)}; max-width: 100%; background: var(--color-bg-primary); border-radius: var(--radius-xs);"></div>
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
            <div style="font-weight: 600;">fluid.${k}</div>
            <div class="font-mono" style="color: var(--color-text-muted); font-size: 11px;">${formatTokenValue(val)}</div>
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
    let radHtml = '';
    for (const [k, v] of Object.entries(tokens.primitive.borderRadius.base)) {
      const val = v?.$value || v;
      radHtml += `
        <div class="card card--bordered" style="text-align: center; padding: 1.5rem;">
          <div style="width: 60px; height: 60px; margin: 0 auto 1rem; border: 2px solid var(--color-border-primary); border-radius: var(--borderRadius-base-${k}); background: var(--color-bg-surface);"></div>
          <div style="font-weight:600; font-size: var(--font-size-sm);">${k}</div>
          <div class="font-mono" style="color: var(--color-text-muted); font-size: var(--font-size-xs);">${formatTokenValue(val)}</div>
        </div>
      `;
    }
    borderShowcase.innerHTML = radHtml;
  }

  // Shadow
  const shadowShowcase = document.getElementById('shadow-showcase');
  if (shadowShowcase && tokens?.primitive?.shadow?.base) {
    let shHtml = '';
    for (const [k] of Object.entries(tokens.primitive.shadow.base)) {
      shHtml += `
        <div class="card card--bordered" style="text-align: center; padding: 1.5rem;">
          <div style="width: 80px; height: 50px; margin: 0 auto 1rem; border-radius: var(--radius-md); background: var(--color-bg-surface); box-shadow: var(--shadow-base-${k});"></div>
          <div style="font-weight:600; font-size: var(--font-size-sm);">${k}</div>
        </div>
      `;
    }
    shadowShowcase.innerHTML = shHtml;
  }

  // Blur (Glassmorphism)
  const blurShowcase = document.getElementById('blur-showcase');
  if (blurShowcase && tokens?.primitive?.blur?.base) {
    let blurHtml = '';
    for (const [k, v] of Object.entries(tokens.primitive.blur.base)) {
      const val = v?.$value || v;
      blurHtml += `
        <div class="card card--bordered" style="text-align: center; overflow: hidden; position: relative;">
          <div style="height: 100px; background: repeating-linear-gradient(45deg, var(--color-bg-primary) 0, var(--color-bg-primary) 12px, var(--color-base-sky-950) 12px, var(--color-base-sky-950) 24px); display: flex; align-items: center; justify-content: center;">
            <div style="width: 80%; height: 60%; background: rgba(255, 255, 255, 0.25); border: 1px solid rgba(255, 255, 255, 0.4); border-radius: var(--radius-sm); backdrop-filter: blur(var(--blur-base-${k})); -webkit-backdrop-filter: blur(var(--blur-base-${k})); display: flex; align-items: center; justify-content: center; font-weight: 600; color: white;">
              ${k} (${formatTokenValue(val)})
            </div>
          </div>
          <div style="padding: 0.75rem; font-weight:600; font-size: var(--font-size-sm);">${k}</div>
        </div>
      `;
    }
    blurShowcase.innerHTML = blurHtml;
  }

  // Z-Index
  const zindexShowcase = document.getElementById('zindex-showcase');
  if (zindexShowcase && tokens?.primitive?.zIndex?.base) {
    let zHtml = '<div class="stack stack--gap-sm">';
    for (const [k, v] of Object.entries(tokens.primitive.zIndex.base)) {
      const val = v?.$value ?? v;
      const desc = v?.$description || '';
      zHtml += `
        <div class="card card--bordered" style="padding: 0.75rem 1rem;">
          <div class="stack stack--horizontal stack--gap-md" style="justify-content: space-between; align-items: center;">
            <div class="stack stack--horizontal stack--gap-sm" style="align-items: center;">
              <span class="badge badge--soft _primary"><span class="badge__label font-mono">${val}</span></span>
              <span style="font-weight: 600; font-size: var(--font-size-sm);">zIndex.${k}</span>
            </div>
            <span style="color: var(--color-text-muted); font-size: var(--font-size-xs);">${desc}</span>
          </div>
        </div>
      `;
    }
    zHtml += '</div>';
    zindexShowcase.innerHTML = zHtml;
  }

  // =========================================================
  // 9. Components: 全コンポーネントの動的自動レンダリング
  // =========================================================
  const componentsList = document.getElementById('components-list');
  if (componentsList && components) {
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
        <div id="component-${compName}" class="stack stack--gap-lg" style="border-top: 1px solid var(--color-border-base); padding-top: 2.5rem;">
          <div class="stack stack--gap-sm">
            <div class="heading">
              <div class="stack stack--horizontal stack--gap-sm stack--align-center">
                <h3 class="heading__title typography-title-xl">${displayName}</h3>
                <span class="font-mono text-muted typography-caption-base">.${className}</span>
              </div>
              ${desc ? `<p class="heading__description typography-body-sm text-muted">${desc}</p>` : ''}
            </div>
            
            <div class="table-container">
              <table class="table width-full">
                <thead class="table__head">
                  <tr class="table__row">
                    <th class="table__header-cell" style="width: 25%;">Slots (スロット)</th>
                    <th class="table__header-cell" style="width: 25%;">Variants (形状)</th>
                    <th class="table__header-cell" style="width: 25%;">Modifiers (修飾)</th>
                    <th class="table__header-cell" style="width: 25%;">States (状態)</th>
                  </tr>
                </thead>
                <tbody class="table__body">
                  <tr class="table__row">
                    <td class="table__cell font-mono">${slots.length > 0 ? slots.join(', ') : '<span class="text-muted">-</span>'}</td>
                    <td class="table__cell font-mono">${variants.length > 0 ? variants.join(', ') : '<span class="text-muted">-</span>'}</td>
                    <td class="table__cell font-mono">${modifiers.length > 0 ? modifiers.join(', ') : '<span class="text-muted">-</span>'}</td>
                    <td class="table__cell font-mono">${states.length > 0 ? states.join(', ') : '<span class="text-muted">-</span>'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div class="component-stage">
      `;

      // 1. 契約JSONに定義された showcase を最優先で描画
      if (Array.isArray(compData.showcase) && compData.showcase.length > 0) {
        compsHtml += `
          <div class="stack stack--gap-lg">
            ${compData.showcase.map(sc => `
              <div class="card card--bordered p-4 stack stack--gap-md">
                ${sc.title ? `<div class="heading"><h4 class="heading__title typography-title-sm">${sc.title}</h4></div>` : ''}
                ${sc.description ? `<p class="typography-body-sm text-muted" style="margin: 0;">${sc.description}</p>` : ''}
                <div class="showcase-preview p-4" style="background: var(--color-bg-base); border-radius: var(--radius-element); border: 1px dashed var(--color-border-muted); overflow-x: auto;">
                  ${sc.html}
                </div>
                <details style="margin-top: 0.25rem;">
                  <summary class="typography-caption-sm text-muted" style="cursor: pointer; user-select: none;">HTMLコードを表示</summary>
                  <pre style="background: var(--color-bg-surface); padding: 0.75rem; border-radius: var(--radius-element); font-size: 12px; overflow-x: auto; margin-top: 0.5rem; border: 1px solid var(--color-border-muted);"><code>${(sc.html || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')}</code></pre>
                </details>
              </div>
            `).join('')}
          </div>
        `;
      } else if (compName === 'stack') {
        compsHtml += `
          <div class="stack stack--gap-xl">
            <!-- 1. Vertical Stack -->
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">1. Vertical Stack (Default / 縦並び)</div>
              <div class="stack stack--gap-md" style="border: 1.5px dashed var(--color-border-base); padding: var(--spacing-base-4); border-radius: var(--radius-element); background: transparent;">
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-3); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Item 1</div>
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-3); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Item 2</div>
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-3); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Item 3</div>
              </div>
            </div>

            <!-- 2. Horizontal Stack -->
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">2. Horizontal Stack (.stack--horizontal / 横並び)</div>
              <div class="stack stack--horizontal stack--gap-md" style="border: 1.5px dashed var(--color-border-base); padding: var(--spacing-base-4); border-radius: var(--radius-element); background: transparent;">
                <div style="flex: 1; background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-3); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Item A</div>
                <div style="flex: 1; background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-3); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Item B</div>
                <div style="flex: 1; background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-3); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Item C</div>
              </div>
            </div>

            <!-- 3. Justify Between & Align Center -->
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">3. Justify &amp; Align (.stack--justify-between, .stack--align-center)</div>
              <div class="stack stack--horizontal stack--justify-between stack--align-center" style="border: 1.5px dashed var(--color-border-base); padding: var(--spacing-base-4); border-radius: var(--radius-element); background: transparent; min-height: 72px;">
                <span class="badge badge--tinted"><span class="badge__label">Left Badge</span></span>
                <span class="badge badge--tinted badge--primary"><span class="badge__label">Center Primary</span></span>
                <span class="badge badge--tinted badge--accent"><span class="badge__label">Right Accent</span></span>
              </div>
            </div>

            <!-- 4. Flex Wrap -->
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">4. Flex Wrap (.stack--wrap)</div>
              <div class="stack stack--horizontal stack--wrap stack--gap-sm" style="border: 1.5px dashed var(--color-border-base); padding: var(--spacing-base-4); border-radius: var(--radius-element); background: transparent;">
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
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">1. Standard Grid (Default / min-width: 240px, gap-md)</div>
              <div class="grid" style="border: 1.5px dashed var(--color-border-base); padding: var(--spacing-base-4); border-radius: var(--radius-element); background: transparent;">
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-4); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Grid Item 1</div>
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-4); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Grid Item 2</div>
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-4); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Grid Item 3</div>
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-4); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Grid Item 4</div>
              </div>
            </div>

            <!-- 2. Dense Columns Grid -->
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">2. Dense Grid (.grid--cols-dense, .grid--gap-sm / min-width: 160px, gap-sm)</div>
              <div class="grid grid--cols-dense grid--gap-sm" style="border: 1.5px dashed var(--color-border-base); padding: var(--spacing-base-4); border-radius: var(--radius-element); background: transparent;">
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-3); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Dense 1</div>
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-3); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Dense 2</div>
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-3); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Dense 3</div>
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-3); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Dense 4</div>
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-3); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Dense 5</div>
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-3); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Dense 6</div>
              </div>
            </div>

            <!-- 3. Wide Columns Grid -->
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">3. Wide Grid (.grid--cols-wide, .grid--gap-lg / min-width: 320px, gap-lg)</div>
              <div class="grid grid--cols-wide grid--gap-lg" style="border: 1.5px dashed var(--color-border-base); padding: var(--spacing-base-4); border-radius: var(--radius-element); background: transparent;">
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-4); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Wide Column A (min 320px)</div>
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-4); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Wide Column B (min 320px)</div>
                <div style="background-color: var(--color-bg-muted); border: 1px solid var(--color-border-muted); padding: var(--spacing-base-4); border-radius: var(--radius-xs); font-size: var(--font-size-sm); text-align: center;">Wide Column C (min 320px)</div>
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'button') {
        compsHtml += `
          <div class="stack stack--gap-xl">
            <!-- 1. Variants × Colors Matrix -->
            <div class="stack stack--gap-md">
              <div>
                <div class="typography-title-sm" style="margin-bottom: 0.5rem;">1. Plain Variants (No background default)</div>
                <div class="stack stack--horizontal stack--gap-md stack--wrap" style="align-items: center;">
                  <button class="btn">Default</button>
                  <button class="btn btn--primary">Primary</button>
                  <button class="btn btn--accent">Accent</button>
                  <button class="btn btn--success">Success</button>
                  <button class="btn btn--warning">Warning</button>
                  <button class="btn btn--danger">Danger</button>
                </div>
              </div>

              <div>
                <div class="typography-title-sm" style="margin-bottom: 0.5rem;">2. Tinted Variants (.btn--tinted: Soft muted background)</div>
                <div class="stack stack--horizontal stack--gap-md stack--wrap" style="align-items: center;">
                  <button class="btn btn--tinted">Default</button>
                  <button class="btn btn--tinted btn--primary">Primary</button>
                  <button class="btn btn--tinted btn--accent">Accent</button>
                  <button class="btn btn--tinted btn--success">Success</button>
                  <button class="btn btn--tinted btn--warning">Warning</button>
                  <button class="btn btn--tinted btn--danger">Danger</button>
                </div>
              </div>

              <div>
                <div class="typography-title-sm" style="margin-bottom: 0.5rem;">3. Outlined Variants (.btn--outlined: Border only)</div>
                <div class="stack stack--horizontal stack--gap-md stack--wrap" style="align-items: center;">
                  <button class="btn btn--outlined">Default</button>
                  <button class="btn btn--outlined btn--primary">Primary</button>
                  <button class="btn btn--outlined btn--accent">Accent</button>
                  <button class="btn btn--outlined btn--success">Success</button>
                  <button class="btn btn--outlined btn--warning">Warning</button>
                  <button class="btn btn--outlined btn--danger">Danger</button>
                </div>
              </div>

              <div>
                <div class="typography-title-sm" style="margin-bottom: 0.5rem;">4. Filled Variants (.btn--filled: Solid Semantic Background &amp; High Contrast Text)</div>
                <div class="stack stack--horizontal stack--gap-md stack--wrap" style="align-items: center;">
                  <button class="btn btn--filled">Default</button>
                  <button class="btn btn--filled btn--primary">Primary</button>
                  <button class="btn btn--filled btn--accent">Accent</button>
                </div>
                <div class="typography-caption-xs text-muted" style="margin-top: 0.25rem;">※ステート系（Success / Warning / Danger）は主要アクションの視覚優先度を保護するため Filled を許可していません。</div>
              </div>
            </div>

            <!-- 2. Sizes (5 Levels: xs, sm, base, lg, xl) -->
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">Sizes (5 Levels Scale)</div>
              <div class="stack stack--horizontal stack--gap-md stack--wrap" style="align-items: center;">
                <button class="btn btn--filled btn--primary btn--xs">Extra Small</button>
                <button class="btn btn--filled btn--primary btn--sm">Small</button>
                <button class="btn btn--filled btn--primary">Base Medium</button>
                <button class="btn btn--filled btn--primary btn--lg">Large</button>
                <button class="btn btn--filled btn--primary btn--xl">Extra Large</button>
              </div>
            </div>

            <!-- 3. States -->
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">States</div>
              <div class="stack stack--horizontal stack--gap-md stack--wrap" style="align-items: center;">
                <button class="btn btn--filled btn--primary">Normal State</button>
                <button class="btn btn--filled btn--primary" disabled>Disabled State</button>
                <button class="btn btn--filled btn--primary" data-loading="true">Loading State</button>
                <button class="btn btn--outlined btn--primary" disabled>Disabled Outlined</button>
              </div>
            </div>

            <!-- 4. Link Buttons (Anchor <a>) -->
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">Link Buttons (Anchor &lt;a&gt;)</div>
              <div class="stack stack--horizontal stack--gap-md stack--wrap" style="align-items: center;">
                <a href="#overview" class="btn btn--filled btn--primary">Filled Link</a>
                <a href="#components" class="btn btn--outlined btn--primary">Outlined Link</a>
                <a href="#components" class="btn btn--tinted btn--primary">Tinted Link</a>
                <a href="#overview" class="btn btn--primary">Plain Link</a>
              </div>
              <div class="typography-caption-xs text-muted" style="margin-top: 0.25rem;">※アンカー要素に適用した際も、不要な下線（text-decoration）は排除されボタンとして振る舞います。</div>
            </div>
          </div>
        `;
      } else if (compName === 'badge') {
        compsHtml += `
          <div class="stack stack--gap-lg">
            <!-- 1. Tinted Variants -->
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.5rem;">1. Tinted Variants (.badge--tinted)</div>
              <div class="stack stack--horizontal stack--gap-sm stack--wrap" style="align-items: center;">
                <span class="badge badge--tinted"><span class="badge__label">Default</span></span>
                <span class="badge badge--tinted badge--primary"><span class="badge__label">Primary</span></span>
                <span class="badge badge--tinted badge--accent"><span class="badge__label">Accent</span></span>
                <span class="badge badge--tinted badge--success"><span class="badge__label">Success</span></span>
                <span class="badge badge--tinted badge--warning"><span class="badge__label">Warning</span></span>
                <span class="badge badge--tinted badge--danger"><span class="badge__label">Danger</span></span>
              </div>
            </div>

            <!-- 2. Outlined Variants -->
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.5rem;">2. Outlined Variants (.badge--outlined)</div>
              <div class="stack stack--horizontal stack--gap-sm stack--wrap" style="align-items: center;">
                <span class="badge badge--outlined"><span class="badge__label">Default</span></span>
                <span class="badge badge--outlined badge--primary"><span class="badge__label">Primary</span></span>
                <span class="badge badge--outlined badge--accent"><span class="badge__label">Accent</span></span>
                <span class="badge badge--outlined badge--success"><span class="badge__label">Success</span></span>
                <span class="badge badge--outlined badge--warning"><span class="badge__label">Warning</span></span>
                <span class="badge badge--outlined badge--danger"><span class="badge__label">Danger</span></span>
              </div>
            </div>

            <!-- 3. Filled Variants -->
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.5rem;">3. Filled Variants (.badge--filled)</div>
              <div class="stack stack--horizontal stack--gap-sm stack--wrap" style="align-items: center;">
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
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">1. デフォルト (Filled)</div>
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
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">2. Bordered (.card--bordered: border.base)</div>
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

            <!-- 3. Glass -->
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">3. Glass (.card--glass)</div>
              <div class="grid grid--gap-lg grid--cols-wide">
                <div class="card card--glass">
                  <div class="card__header"><div class="card__title">Header + Body + Footer</div></div>
                  <div class="card__content">すりガラス質感（Backdrop Blur ＋ 半透明 ＋ ハイライト枠）のカードです。</div>
                  <div class="card__footer typography-caption-sm text-muted">Glass Footer</div>
                </div>
                <div class="card card--glass">
                  <div class="card__header"><div class="card__title">Header + Body</div></div>
                  <div class="card__content">フッターなしのすりガラスカードです。</div>
                </div>
                <div class="card card--glass">
                  <div class="card__content">ヘッダーなしのすりガラスカードです。</div>
                  <div class="card__footer typography-caption-sm text-muted">Glass Footer</div>
                </div>
                <div class="card card--glass">
                  <div class="card__content">Body のみのすりガラスカードです。</div>
                </div>
              </div>
            </div>

            <!-- 4. Shadow -->
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">4. Shadow (.card--shadow-*)</div>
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
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">5. Modifiers (Filled &amp; Bordered Color Variations)</div>
              <div class="stack stack--gap-lg">
                <div>
                  <div class="typography-caption-xs text-muted" style="margin-bottom: 0.5rem;">Filled Modifiers</div>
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
                  <div class="typography-caption-xs text-muted" style="margin-bottom: 0.5rem;">Bordered Modifiers (Surface Background + Colored Borders)</div>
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
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">6. Contexts (Nested .card .card)</div>
              <div class="grid grid--gap-lg grid--cols-wide">
                <div class="card card--bordered">
                  <div class="card__content">
                    <div class="typography-label-md" style="margin-bottom: 1rem;">親カード (.card: radius.container 24px)</div>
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
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">7. Interaction (data-interactive="true")</div>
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
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">1. 基本的な入力タイプ</div>
              <div class="grid grid--cols-wide grid--gap-lg">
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
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">2. パスワード</div>
              <div class="grid grid--cols-wide grid--gap-lg">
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
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">3. 日時系</div>
              <div class="grid grid--cols-wide grid--gap-lg">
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
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">4. 複数行</div>
              <div class="grid grid--cols-wide grid--gap-lg">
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
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">5. ドロップダウン選択</div>
              <div class="grid grid--cols-wide grid--gap-lg">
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
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">6. ラジオボタン・チェックボックス</div>
              <div class="grid grid--cols-wide grid--gap-lg">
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
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">7. 状態</div>
              <div class="grid grid--cols-wide grid--gap-lg">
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
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.75rem;">8. サイズ展開 (sm / base / lg)</div>
              <div class="grid grid--cols-wide grid--gap-lg">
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

              <div class="typography-caption-xs text-muted" style="margin-top: 1rem; margin-bottom: 0.5rem;">ボタンとのインライン連携例 (Inline with Buttons)</div>
              <div class="stack stack--gap-md">
                <!-- Small combo -->
                <div class="stack stack--horizontal stack--gap-sm" style="align-items: flex-end;">
                  <div class="input input--sm" style="flex: 1; max-width: 320px;">
                    <label class="input__label">Small Search</label>
                    <div class="input__controls">
                      <input type="text" class="input__field" placeholder="キーワード検索...">
                    </div>
                  </div>
                  <button class="btn btn--filled btn--primary btn--sm">検索</button>
                </div>

                <!-- Base combo -->
                <div class="stack stack--horizontal stack--gap-sm" style="align-items: flex-end;">
                  <div class="input" style="flex: 1; max-width: 320px;">
                    <label class="input__label">Base Search</label>
                    <div class="input__controls">
                      <input type="text" class="input__field" placeholder="キーワード検索...">
                    </div>
                  </div>
                  <button class="btn btn--filled btn--primary">検索</button>
                </div>

                <!-- Large combo -->
                <div class="stack stack--horizontal stack--gap-sm" style="align-items: flex-end;">
                  <div class="input input--lg" style="flex: 1; max-width: 320px;">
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
          <div class="stack stack--gap-md" style="max-width: 320px;">
            <div class="select width-full">
              <label class="select__label typography-title-xs" style="display:block; margin-bottom: 0.25rem;">都道府県を選択</label>
              <div class="input__controls">
                <select class="select__field input__field" style="width: 100%;">
                  <option value="1">東京都</option>
                  <option value="2">大阪府</option>
                  <option value="3">京都府</option>
                </select>
                <div class="select__icon input__addon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
                </div>
              </div>
              <div class="select__hint typography-caption-xs text-muted" style="margin-top: 0.25rem;">主要都市を選択してください。</div>
            </div>
          </div>
        `;
      } else if (compName === 'combobox') {
        compsHtml += `
          <div class="stack stack--gap-md" style="max-width: 320px;">
            <div class="combobox width-full">
              <label class="combobox__label typography-title-xs" style="display:block; margin-bottom: 0.25rem;">タグ検索 (Combobox)</label>
              <input type="text" class="combobox__field input__field" value="TypeScript" placeholder="検索ワードを入力..." style="width: 100%;">
              <div class="combobox__list" style="margin-top: 4px; border: 1px solid var(--color-border-base); border-radius: var(--radius-md); background: var(--color-bg-container); padding: 4px;">
                <div class="combobox__option combobox__option--selected typography-body-xs" style="padding: 6px 12px; border-radius: var(--radius-xs); background: var(--color-bg-subtle); font-weight: bold;">TypeScript (Selected)</div>
                <div class="combobox__option typography-body-xs" style="padding: 6px 12px;">JavaScript</div>
                <div class="combobox__option typography-body-xs" style="padding: 6px 12px;">React</div>
              </div>
              <div class="combobox__hint typography-caption-xs text-muted" style="margin-top: 0.25rem;">候補を選択してください。</div>
            </div>
          </div>
        `;
      } else if (compName === 'switch') {
        compsHtml += `
          <div class="stack stack--gap-md">
            <label class="switch stack stack--horizontal stack--align-center stack--gap-sm" style="cursor: pointer;">
              <span class="switch__slider" style="display:inline-block; width: 44px; height: 24px; background: var(--color-primary-500); border-radius: 9999px; position: relative;">
                <span style="position: absolute; top: 2px; left: 22px; width: 20px; height: 20px; background: #fff; border-radius: 50%;"></span>
              </span>
              <span class="switch__label typography-body-sm">通知を受け取る (ON)</span>
            </label>
            <label class="switch stack stack--horizontal stack--align-center stack--gap-sm" style="cursor: pointer;">
              <span class="switch__slider" style="display:inline-block; width: 44px; height: 24px; background: var(--color-bg-muted); border-radius: 9999px; position: relative;">
                <span style="position: absolute; top: 2px; left: 2px; width: 20px; height: 20px; background: #fff; border-radius: 50%;"></span>
              </span>
              <span class="switch__label typography-body-sm">ダークモード自動切換 (OFF)</span>
            </label>
          </div>
        `;
      } else if (compName === 'search-bar' || compName === 'searchbar') {
        compsHtml += `
          <div class="stack stack--gap-md" style="max-width: 400px;">
            <div class="search-bar stack stack--horizontal stack--align-center" style="position: relative; width: 100%;">
              <div class="search-bar__icon" style="position: absolute; left: 12px; color: var(--color-text-muted);">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              </div>
              <input type="text" class="search-bar__field input__field" value="デザインシステム" style="padding-left: 38px; padding-right: 38px; width: 100%;">
              <button class="search-bar__clear-button btn btn--plain btn--sm" aria-label="Clear" style="position: absolute; right: 8px;">✕</button>
            </div>
          </div>
        `;
      } else if (compName === 'file-uploader' || compName === 'fileuploader') {
        compsHtml += `
          <div class="file-uploader stack stack--align-center stack--justify-center stack--gap-sm" style="border: 2px dashed var(--color-border-base); border-radius: var(--radius-lg); padding: 2rem; text-align: center; background: var(--color-bg-subtle);">
            <div class="file-uploader__icon" style="color: var(--color-primary-500);">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            </div>
            <div class="file-uploader__title typography-title-sm">ファイルをドラッグ＆ドロップ</div>
            <div class="file-uploader__description typography-body-xs text-muted">またはコンピューターから参照 (PNG, JPG, PDF 最大 10MB)</div>
            <div class="file-uploader__hint badge badge--soft" style="margin-top: 0.5rem;"><span class="badge__label">ドラッグしてアップロード</span></div>
          </div>
        `;
      } else if (compName === 'chip') {
        compsHtml += `
          <div class="stack stack--horizontal stack--wrap stack--gap-sm">
            <div class="chip chip--primary stack stack--horizontal stack--align-center stack--gap-xs" style="padding: 4px 12px; border-radius: 9999px; background: var(--color-bg-subtle); border: 1px solid var(--color-border-base);">
              <span class="chip__label typography-body-xs">UI/UX Design</span>
              <button class="chip__delete-button" style="border:none; background:none; cursor:pointer; font-size:12px; padding:0 2px;">✕</button>
            </div>
            <div class="chip chip--secondary stack stack--horizontal stack--align-center stack--gap-xs" style="padding: 4px 12px; border-radius: 9999px; background: var(--color-bg-subtle); border: 1px solid var(--color-border-base);">
              <span class="chip__label typography-body-xs">TypeScript</span>
              <button class="chip__delete-button" style="border:none; background:none; cursor:pointer; font-size:12px; padding:0 2px;">✕</button>
            </div>
            <div class="chip stack stack--horizontal stack--align-center stack--gap-xs" style="padding: 4px 12px; border-radius: 9999px; background: var(--color-bg-subtle); border: 1px solid var(--color-border-base);">
              <span class="chip__label typography-body-xs">Design System</span>
            </div>
          </div>
        `;
      } else if (compName === 'alert') {
        compsHtml += `
          <div class="stack stack--gap-md">
            <div class="alert alert--info alert--primary stack stack--horizontal stack--align-center stack--gap-md" style="padding: 1rem; border-radius: var(--radius-md); background: var(--color-bg-subtle); border-left: 4px solid var(--color-primary-500);">
              <div class="alert__icon">ℹ️</div>
              <div class="stack stack--gap-2xs" style="flex:1;">
                <div class="alert__title typography-title-sm">システム更新のお知らせ</div>
                <div class="alert__description typography-body-xs">新機能が追加されました。ガイドラインを確認してください。</div>
              </div>
              <button class="alert__close-button btn btn--plain btn--sm">✕</button>
            </div>
            <div class="alert alert--success stack stack--horizontal stack--align-center stack--gap-md" style="padding: 1rem; border-radius: var(--radius-md); background: var(--color-bg-subtle); border-left: 4px solid var(--color-success-500);">
              <div class="alert__icon">✅</div>
              <div class="stack stack--gap-2xs" style="flex:1;">
                <div class="alert__title typography-title-sm">保存が完了しました</div>
                <div class="alert__description typography-body-xs">設定が正常に保存されました。</div>
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'tooltip') {
        compsHtml += `
          <div class="stack stack--horizontal stack--align-center stack--gap-md" style="padding-top: 1.5rem;">
            <div style="position: relative; display: inline-block;">
              <button class="btn btn--outlined btn--sm">Hover Preview</button>
              <div class="tooltip tooltip__content" style="position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); margin-bottom: 6px; padding: 6px 12px; background: var(--color-bg-inverse); color: var(--color-text-inverse); border-radius: var(--radius-xs); font-size: 12px; white-space: nowrap; box-shadow: var(--shadow-sm);">
                補足用ツールチップです
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'table') {
        compsHtml += `
          <div style="overflow-x: auto;">
            <table class="table width-full" style="width: 100%; border-collapse: collapse;">
              <thead>
                <tr style="border-bottom: 2px solid var(--color-border-base); text-align: left;">
                  <th class="table__header-cell" style="padding: 12px;">ID</th>
                  <th class="table__header-cell" style="padding: 12px;">コンポーネント</th>
                  <th class="table__header-cell" style="padding: 12px;">分類</th>
                  <th class="table__header-cell" style="padding: 12px;">ステータス</th>
                </tr>
              </thead>
              <tbody>
                <tr style="border-bottom: 1px solid var(--color-border-muted);">
                  <td class="table__cell" style="padding: 10px 12px;">#01</td>
                  <td class="table__cell" style="padding: 10px 12px;">Button</td>
                  <td class="table__cell" style="padding: 10px 12px;">Form Control</td>
                  <td class="table__cell" style="padding: 10px 12px;"><span class="badge badge--success badge--soft"><span class="badge__label">Ready</span></span></td>
                </tr>
                <tr style="border-bottom: 1px solid var(--color-border-muted);">
                  <td class="table__cell" style="padding: 10px 12px;">#02</td>
                  <td class="table__cell" style="padding: 10px 12px;">Table</td>
                  <td class="table__cell" style="padding: 10px 12px;">Data Display</td>
                  <td class="table__cell" style="padding: 10px 12px;"><span class="badge badge--primary badge--soft"><span class="badge__label">Active</span></span></td>
                </tr>
              </tbody>
            </table>
          </div>
        `;
      } else if (compName === 'loading') {
        compsHtml += `
          <div class="stack stack--horizontal stack--align-center stack--gap-xl">
            <div class="loading stack stack--horizontal stack--align-center stack--gap-sm">
              <div class="loading__spinner" style="width: 24px; height: 24px; border: 3px solid var(--color-border-muted); border-top-color: var(--color-primary-500); border-radius: 50%; animation: spin 1s linear infinite;"></div>
              <span class="loading__label typography-body-xs">データ読み込み中...</span>
            </div>
            <div class="loading loading--skeleton" style="width: 160px; height: 20px; background: var(--color-bg-muted); border-radius: var(--radius-xs);"></div>
          </div>
        `;
      } else if (compName === 'image') {
        compsHtml += `
          <figure class="image stack stack--gap-xs" style="max-width: 320px; margin: 0;">
            <div style="width: 100%; height: 160px; background: linear-gradient(135deg, var(--color-primary-500), var(--color-secondary-500)); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;">
              Sample Media Image
            </div>
            <figcaption class="image__caption typography-caption-xs text-muted" style="margin-top: 4px;">図1. レスポンシブ画像サンプル</figcaption>
          </figure>
        `;
      } else if (compName === 'link') {
        compsHtml += `
          <div class="stack stack--horizontal stack--gap-lg" style="align-items: center;">
            <a href="#link" class="link link--primary typography-body-base">プライマリリンク</a>
            <a href="#link" class="link link--subtle typography-body-base">控えめなリンク</a>
            <a href="#link" class="link link--external typography-body-base" style="display: inline-flex; align-items: center; gap: 4px;">
              外部サイト ↗
            </a>
          </div>
        `;
      } else if (compName === 'list') {
        compsHtml += `
          <div class="stack stack--horizontal stack--gap-2xl">
            <div>
              <div class="typography-title-xs" style="margin-bottom: 0.5rem;">Unordered List</div>
              <ul class="list stack stack--gap-xs" style="padding-left: 1.25rem;">
                <li class="list__item typography-body-sm"><span class="list__bullet">・</span> OKLCH カラー合成</li>
                <li class="list__item typography-body-sm"><span class="list__bullet">・</span> DTCG スキーマ準拠</li>
                <li class="list__item typography-body-sm"><span class="list__bullet">・</span> WCAG AA アクセシビリティ</li>
              </ul>
            </div>
            <div>
              <div class="typography-title-xs" style="margin-bottom: 0.5rem;">Ordered List</div>
              <ol class="list list--ordered stack stack--gap-xs" style="padding-left: 1.25rem;">
                <li class="list__item typography-body-sm">BRAND.md 設定</li>
                <li class="list__item typography-body-sm">Contracts 自動生成</li>
                <li class="list__item typography-body-sm">ガイドライン出力</li>
              </ol>
            </div>
          </div>
        `;
      } else if (compName === 'blockquote') {
        compsHtml += `
          <blockquote class="blockquote stack stack--gap-xs" style="border-left: 4px solid var(--color-primary-500); padding-left: 1rem; margin: 0;">
            <p class="blockquote__quote typography-body-base" style="font-style: italic;">
              "デザインシステムは単なるコンポーネント集ではなく、製品開発の秩序と創造性を加速させる共通言語である。"
            </p>
            <cite class="blockquote__caption typography-caption-xs text-muted">— デザインシステム憲章 より</cite>
          </blockquote>
        `;
      } else if (compName === 'annotation') {
        compsHtml += `
          <div class="stack stack--gap-xs">
            <div class="typography-body-sm">システム内のすべてのカラー表現は OKLCH 色空間に基づき算出されています。※1</div>
            <div class="annotation annotation__text typography-caption-xs text-muted">※1 人間の視覚特性に合わせて明度と彩度が均一に制御された次世代色空間。</div>
          </div>
        `;
      } else if (compName === 'callout') {
        compsHtml += `
          <div class="stack stack--gap-md">
            <div class="callout callout--primary stack stack--horizontal stack--gap-md" style="padding: 1rem; border-radius: var(--radius-md); background: var(--color-bg-subtle); border: 1px solid var(--color-border-base);">
              <div class="callout__icon">💡</div>
              <div class="stack stack--gap-2xs">
                <div class="callout__title typography-title-xs">ヒント: OKLCH 自動合成</div>
                <div class="callout__content typography-body-xs">BRAND.md の primary カラー1色を指定するだけで、11段階の基底カラー全スケールが数理合成されます。</div>
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'copyright') {
        compsHtml += `
          <footer class="copyright" style="padding: 1rem 0; border-top: 1px solid var(--color-border-muted);">
            <span class="copyright__text typography-caption-xs text-muted">© 2026 Minimal Seed Brand. All rights reserved.</span>
          </footer>
        `;
      } else if (compName === 'tab') {
        compsHtml += `
          <div class="tab stack stack--horizontal stack--gap-md" style="border-bottom: 2px solid var(--color-border-muted);">
            <button class="tab__item tab__item--active btn btn--plain" style="border-bottom: 2px solid var(--color-primary-500); border-radius: 0; font-weight: bold;">概要 (Overview)</button>
            <button class="tab__item btn btn--plain" style="border-radius: 0;">コンポーネント (Components)</button>
            <button class="tab__item btn btn--plain" style="border-radius: 0;">トークン (Tokens)</button>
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
          <div class="menu-list stack stack--gap-2xs" style="max-width: 240px; border: 1px solid var(--color-border-base); padding: 8px; border-radius: var(--radius-md); background: var(--color-bg-container);">
            <div class="menu-list__item menu-list__item--active" style="padding: 8px 12px; border-radius: var(--radius-xs); background: var(--color-bg-subtle); font-weight: bold;">ダッシュボード</div>
            <div class="menu-list__item" style="padding: 8px 12px; border-radius: var(--radius-xs);">プロジェクト一覧</div>
            <div class="menu-list__item" style="padding: 8px 12px; border-radius: var(--radius-xs);">設定アカウント</div>
          </div>
        `;
      } else if (compName === 'drawer') {
        compsHtml += `
          <div class="drawer" style="border: 1px solid var(--color-border-base); border-radius: var(--radius-md); padding: 1.5rem; max-width: 320px; background: var(--color-bg-container); box-shadow: var(--shadow-md);">
            <div class="typography-title-sm" style="margin-bottom: 0.5rem;">Drawer Menu (サイドメニュー)</div>
            <div class="typography-body-xs text-muted">画面端から出現するスライドメニューパネル構造です。</div>
          </div>
        `;
      } else if (compName === 'header-container' || compName === 'headercontainer') {
        compsHtml += `
          <div class="header-container stack stack--horizontal stack--justify-between stack--align-center" style="padding: 1rem 1.5rem; border: 1px solid var(--color-border-base); border-radius: var(--radius-md); background: var(--color-bg-container);">
            <div class="typography-title-sm">App Header Container</div>
            <span class="badge badge--primary badge--soft"><span class="badge__label">Header Bar</span></span>
          </div>
        `;
      } else if (compName === 'carousel') {
        compsHtml += `
          <div class="carousel stack stack--gap-sm" style="max-width: 400px;">
            <div style="width: 100%; height: 140px; background: var(--color-bg-muted); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; font-weight: bold;">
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
          <div class="dialog card card--bordered" style="max-width: 400px; padding: 1.5rem; border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); background: var(--color-bg-container);">
            <div class="stack stack--horizontal stack--justify-between stack--align-center" style="margin-bottom: 1rem;">
              <div class="typography-title-md">ダイアログウィンドウ</div>
              <button class="dialog__close-button btn btn--plain btn--sm">✕</button>
            </div>
            <div class="typography-body-sm" style="margin-bottom: 1.5rem;">変更内容を保存せずに終了しますか？この操作は元に戻せません。</div>
            <div class="stack stack--horizontal stack--justify-end stack--gap-sm">
              <button class="btn btn--outlined btn--sm">キャンセル</button>
              <button class="btn btn--filled btn--danger btn--sm">破棄して終了</button>
            </div>
          </div>
        `;
      } else if (compName === 'accordion') {
        compsHtml += `
          <div class="accordion stack stack--gap-xs" style="max-width: 480px;">
            <div class="accordion__item" style="border: 1px solid var(--color-border-base); border-radius: var(--radius-md); overflow: hidden;">
              <div class="accordion__header" style="padding: 12px 16px; background: var(--color-bg-subtle); font-weight: bold; cursor: pointer; display: flex; justify-content: space-between;">
                <span>Q. デザインシステムの導入手順について</span>
                <span>▼</span>
              </div>
              <div class="accordion__content" style="padding: 12px 16px; border-top: 1px solid var(--color-border-muted); font-size: var(--font-size-sm);">
                A. BRAND.md を定義し、npm run start を実行するだけで全コンポーネントが動的構築されます。
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'float-text' || compName === 'floattext') {
        compsHtml += `
          <div class="float-text" style="max-width: 480px;">
            <div style="float: left; width: 100px; height: 80px; margin-right: 1rem; margin-bottom: 0.5rem; background: var(--color-primary-500); border-radius: var(--radius-sm); color: white; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold;">
              Float Image
            </div>
            <div class="float-text__content typography-body-sm">
              FloatText はメディア要素とテキストの美しい回り込み配置を実現します。レスポンシブな長文コンテンツや解説カード内で自然な視線誘導をサポートします。
            </div>
            <div style="clear: both;"></div>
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
              <div class="typography-title-sm" style="margin-bottom: 0.5rem;">Horizontal Dividers</div>
              <div class="stack stack--gap-md">
                <div class="typography-body-sm">コンテンツ上部</div>
                <div class="divider"></div>
                <div class="typography-body-sm">コンテンツ中間（Muted Divider）</div>
                <div class="divider divider--muted"></div>
                <div class="typography-body-sm">コンテンツ下部</div>
              </div>
            </div>
            <div>
              <div class="typography-title-sm" style="margin-bottom: 0.5rem;">Vertical Divider (.divider--vertical)</div>
              <div class="stack stack--horizontal stack--gap-md" style="height: 48px; align-items: center;">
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
          <div class="card card--bordered p-4">
            <div class="font-mono text-muted typography-caption-sm">
              Preview for component .${compName}
            </div>
          </div>
        `;
      }

      compsHtml += `
            </div>
          </div>
        </div>
      `;
    }

    componentsList.innerHTML = compsHtml;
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

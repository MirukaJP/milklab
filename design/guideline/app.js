document.addEventListener('DOMContentLoaded', async () => {
  console.log('Guideline Portal Initialized (Dynamic Catalog Mode).');

  let catalog = null;
  try {
    const res = await fetch('catalog.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    catalog = await res.json();
  } catch (err) {
    console.error('Failed to load catalog.json:', err);
    return;
  }

  const { brand, tokens, components } = catalog;

  // 1. ブランドメタデータ・タイトルの反映
  if (brand) {
    document.title = `${brand.title || 'Design'} - Guidelines`;
    const sidebarTitle = document.getElementById('sidebar-title');
    if (sidebarTitle) sidebarTitle.textContent = `${brand.title || 'Design'} System`;
    const brandHeading = document.getElementById('brand-heading');
    if (brandHeading) brandHeading.textContent = `${brand.title || 'Design'} Guidelines`;
  }

  // テーマ切り替え
  const themeSelect = document.getElementById('theme-select');
  if (themeSelect) {
    themeSelect.addEventListener('change', (e) => {
      document.documentElement.setAttribute('data-theme', e.target.value);
    });
  }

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
        <a href="#foundations-alpha">Alpha (Opacity)</a>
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
        <div class="card card--outline">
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
        <div class="card card--outline">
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
        <div class="card card--outline">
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
        <div class="card card--outline">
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
              Milky Glass Modern Typography
            </div>
          </div>
        `;
      }
      typoScalesHtml += `</div></div>`;
    }

    // Font Weight
    if (weight) {
      typoScalesHtml += `
        <div class="card card--outline">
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
        <div class="card card--outline">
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
        <div class="card card--outline">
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
  // 5.5. Foundations: Alpha (Opacity & Translucency) の描画
  // =========================================================
  const alphaShowcase = document.getElementById('alpha-showcase');
  if (alphaShowcase && tokens?.primitive?.alpha) {
    let alphaHtml = '';
    for (const [k, v] of Object.entries(tokens.primitive.alpha)) {
      const val = v?.$value ?? v;
      const desc = v?.$description || '';
      const percent = Math.round(Number(val) * 100);
      alphaHtml += `
        <div class="card card--outline" style="overflow: hidden;">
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
          <div class="card card--outline">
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
        <div class="card card--outline">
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
        <div class="card card--outline">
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
        <div class="card card--outline">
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
        <div class="card card--outline" style="text-align: center; padding: 1.5rem;">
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
        <div class="card card--outline" style="text-align: center; padding: 1.5rem;">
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
        <div class="card card--outline" style="text-align: center; overflow: hidden; position: relative;">
          <div style="height: 100px; background: linear-gradient(135deg, var(--color-bg-primary), var(--color-bg-accent)); display: flex; align-items: center; justify-content: center;">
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
        <div class="card card--outline" style="padding: 0.75rem 1rem;">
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
          <div>
            <div class="stack stack--horizontal stack--gap-sm" style="align-items: baseline;">
              <h3 style="margin:0; font-size: var(--font-size-2xl);">${displayName}</h3>
              <span class="font-mono" style="color: var(--color-text-muted); font-size: var(--font-size-sm);">.${className}</span>
            </div>
            <p style="color: var(--color-text-muted); margin-top: 0.5rem;">${desc}</p>
            <div class="stack stack--horizontal stack--gap-xs" style="margin-top: 0.5rem; flex-wrap: wrap;">
              ${slots.map(s => createBadge(`slot: ${s}`)).join(' ')}
              ${variants.map(v => createBadge(`variant: ${v}`, '_primary')).join(' ')}
              ${modifiers.map(m => createBadge(`mod: ${m}`, '_accent')).join(' ')}
              ${states.map(st => createBadge(`state: ${st}`, '_success')).join(' ')}
            </div>
          </div>
          <div class="card card--outline">
            <div class="card__content">
      `;

      // 各コンポーネント専用プレビュー
      if (compName === 'stack') {
        compsHtml += `
          <div class="stack stack--gap-lg">
            <div class="grid grid--cols-wide grid--gap-lg">
              <div class="card card--outline">
                <div class="card__header"><div class="card__title typography-title-sm">Vertical (Default, gap-sm)</div></div>
                <div class="card__content">
                  <div class="stack stack--gap-sm bg-muted p-2 rounded-sm">
                    <div class="card p-2 text-center">Item 1</div>
                    <div class="card p-2 text-center">Item 2</div>
                    <div class="card p-2 text-center">Item 3</div>
                  </div>
                </div>
              </div>
              <div class="card card--outline">
                <div class="card__header"><div class="card__title typography-title-sm">Horizontal (.stack--horizontal, gap-md)</div></div>
                <div class="card__content">
                  <div class="stack stack--horizontal stack--gap-md bg-muted p-2 rounded-sm">
                    <div class="card p-2">Item A</div>
                    <div class="card p-2">Item B</div>
                    <div class="card p-2">Item C</div>
                  </div>
                </div>
              </div>
            </div>
            <div class="card card--outline">
              <div class="card__header"><div class="card__title typography-title-sm">Justify Between (.stack--justify-between) & Wrap</div></div>
              <div class="card__content">
                <div class="stack stack--horizontal stack--justify-between stack--wrap bg-muted p-3 rounded-sm">
                  <span class="badge badge--soft"><span class="badge__label">Left Item</span></span>
                  <span class="badge badge--soft badge--primary"><span class="badge__label">Center Item</span></span>
                  <span class="badge badge--soft badge--success"><span class="badge__label">Right Item</span></span>
                </div>
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'grid') {
        compsHtml += `
          <div class="stack stack--gap-md">
            <div class="typography-title-sm">Auto-fill Responsive Grid (.grid)</div>
            <div class="grid grid--gap-md grid--cols-wide">
              <div class="card card--outline p-4 text-center">Grid Column 1</div>
              <div class="card card--outline p-4 text-center">Grid Column 2</div>
              <div class="card card--outline p-4 text-center">Grid Column 3</div>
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
                <div class="typography-title-sm" style="margin-bottom: 0.5rem;">4. Filled Variants (.btn--filled: Optical Radial Gradient &amp; High Contrast Text)</div>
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
          <div class="stack stack--gap-md">
            <div class="stack stack--horizontal stack--gap-sm stack--wrap">
              <span class="badge badge--soft"><span class="badge__label">Default Soft</span></span>
              <span class="badge badge--soft badge--primary"><span class="badge__label">Primary Soft</span></span>
              <span class="badge badge--soft badge--success"><span class="badge__label">Success Soft</span></span>
              <span class="badge badge--soft badge--warning"><span class="badge__label">Warning Soft</span></span>
              <span class="badge badge--soft badge--danger"><span class="badge__label">Danger Soft</span></span>
            </div>
            <div class="stack stack--horizontal stack--gap-sm stack--wrap">
              <span class="badge badge--outline badge--primary"><span class="badge__label">Primary Outline</span></span>
              <span class="badge badge--outline badge--success"><span class="badge__label">Success Outline</span></span>
              <span class="badge badge--outline badge--warning"><span class="badge__label">Warning Outline</span></span>
              <span class="badge badge--outline badge--danger"><span class="badge__label">Danger Outline</span></span>
            </div>
          </div>
        `;
      } else if (compName === 'card') {
        compsHtml += `
          <div class="grid grid--gap-lg grid--cols-wide">
            <div class="card" data-interactive="true">
              <div class="card__header"><div class="card__title">Interactive Filled Card</div></div>
              <div class="card__content">ホバー時に浮き上がる標準的なカードです。</div>
              <div class="card__footer typography-caption-sm text-muted">Action Area</div>
            </div>
            <div class="card card--outline">
              <div class="card__header"><div class="card__title">Outline Card (.card--outline)</div></div>
              <div class="card__content">境界線のみで構成されたクリーンなカード。</div>
              <div class="card__footer typography-caption-sm text-muted">Action Area</div>
            </div>
            <div class="card card--glass">
              <div class="card__header"><div class="card__title">Glass Card (.card--glass)</div></div>
              <div class="card__content">すりガラス質感（Backdrop Blur）のカードです。</div>
              <div class="card__footer typography-caption-sm text-muted">Glass Effect</div>
            </div>
            <div class="card card--primary">
              <div class="card__header"><div class="card__title">Primary Card (.card--primary)</div></div>
              <div class="card__content">Primaryアクセント背景のモディファイアカード。</div>
              <div class="card__footer typography-caption-sm">Primary Footer</div>
            </div>
            <div class="card">
              <div class="card__header"><div class="card__title">Nested Context (.card .card)</div></div>
              <div class="card__content stack stack--gap-sm">
                <div>親カードのコンテンツ領域</div>
                <div class="card p-3">
                  <div class="typography-caption-base">入れ子カード（背景が自動でミュートに変化）</div>
                </div>
              </div>
            </div>
          </div>
        `;
      } else if (compName === 'input') {
        compsHtml += `
          <div class="grid grid--cols-wide grid--gap-md">
            <div class="input width-full">
              <label class="input__label">Standard Input</label>
              <input type="text" class="input__field" placeholder="Enter text...">
              <span class="input__hint">This is a helper text.</span>
            </div>
            <div class="input width-full" data-invalid="true">
              <label class="input__label">Invalid State</label>
              <input type="text" class="input__field" value="invalid@entry">
              <span class="input__hint">Please enter a valid format.</span>
            </div>
            <div class="input width-full" disabled>
              <label class="input__label">Disabled State</label>
              <input type="text" class="input__field" value="Disabled value" disabled>
              <span class="input__hint">This field is disabled.</span>
            </div>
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
      } else {
        compsHtml += `
          <div class="card card--outline p-4">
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

document.addEventListener('DOMContentLoaded', () => {
  console.log('Guideline Portal Initialized (Dogfooding Mode).');
  
  const themeSelect = document.getElementById('theme-select');
  if (themeSelect) {
    themeSelect.addEventListener('change', (e) => {
      document.documentElement.setAttribute('data-theme', e.target.value);
    });
  }

  function createBadge(text, modifier = '') {
    return `<span class="badge badge--soft ${modifier}"><span class="badge__label" style="font-family: var(--font-family-mono);">${text}</span></span>`;
  }

  // Primitive カラーの描画
  const primitiveColorGroups = [
    {
      name: 'Milk (Cool Neutral)',
      desc: '無彩色・非活性(Disabled)用のグレースケール',
      rows: [
        [
          '--color-base-milk-50', '--color-base-milk-100', '--color-base-milk-200', '--color-base-milk-300', '--color-base-milk-400', '--color-base-milk-500', '--color-base-milk-600', '--color-base-milk-700', '--color-base-milk-800', '--color-base-milk-900', '--color-base-milk-950'
        ],
        [
          '--color-base-milk-glass'
        ]
      ]
    },
    {
      name: 'Latte & Espresso (Warm Neutral)',
      desc: '調和するカフェラテ(50-600)、深みのビターなエスプレッソ(700-950)のベースキャンバススケール',
      rows: [
        [
          '--color-base-latte-50', '--color-base-latte-100', '--color-base-latte-200', '--color-base-latte-300', '--color-base-latte-400', '--color-base-latte-500', '--color-base-latte-600',
          '--color-base-espresso-700', '--color-base-espresso-800', '--color-base-espresso-900', '--color-base-espresso-950'
        ],
        [
          '--color-base-latte-glass', '--color-base-espresso-glass'
        ]
      ]
    },
    {
      name: 'Sky (Primary)',
      desc: '窓辺の快晴の朝食タイムから、日中のクリアな青（Primary）、そして静けさにとけゆく夜空の星陰まで',
      rows: [
        ['--color-base-sky-50', '--color-base-sky-100', '--color-base-sky-200', '--color-base-sky-300', '--color-base-sky-400', '--color-base-sky-500', '--color-base-sky-600', '--color-base-sky-700', '--color-base-sky-800', '--color-base-sky-900', '--color-base-sky-950']
      ]
    },
    {
      name: 'Patisserie (Warning)',
      desc: '朝のシリアルやとろけるバターから、香ばしくこんがり焼けた焼き菓子・パティスリーまで',
      rows: [
        ['--color-base-patisserie-50', '--color-base-patisserie-100', '--color-base-patisserie-200', '--color-base-patisserie-300', '--color-base-patisserie-400', '--color-base-patisserie-500', '--color-base-patisserie-600', '--color-base-patisserie-700', '--color-base-patisserie-800', '--color-base-patisserie-900', '--color-base-patisserie-950']
      ]
    },
    {
      name: 'Berry (Danger)',
      desc: '朝の軽やかで可憐ないちごミルクから、暗がりでシックに映える夜食のフランボワーズまで',
      rows: [
        ['--color-base-berry-50', '--color-base-berry-100', '--color-base-berry-200', '--color-base-berry-300', '--color-base-berry-400', '--color-base-berry-500', '--color-base-berry-600', '--color-base-berry-700', '--color-base-berry-800', '--color-base-berry-900', '--color-base-berry-950']
      ]
    },
    {
      name: 'Herb (Success)',
      desc: '朝採り野菜サラダやミントから、就寝前の温かく心を沈静させるハーブティー・緑茶まで',
      rows: [
        ['--color-base-herb-50', '--color-base-herb-100', '--color-base-herb-200', '--color-base-herb-300', '--color-base-herb-400', '--color-base-herb-500', '--color-base-herb-600', '--color-base-herb-700', '--color-base-herb-800', '--color-base-herb-900', '--color-base-herb-950']
      ]
    },
    {
      name: 'Lavender (Accent)',
      desc: '朝のさわやかな涼みとハーブの香りから、夜のひとり時間を優しく包んで極上の安眠と集中を導くアロマ・バイオレット',
      rows: [
        ['--color-base-lavender-50', '--color-base-lavender-100', '--color-base-lavender-200', '--color-base-lavender-300', '--color-base-lavender-400', '--color-base-lavender-500', '--color-base-lavender-600', '--color-base-lavender-700', '--color-base-lavender-800', '--color-base-lavender-900', '--color-base-lavender-950']
      ]
    }
  ];

  const semanticGroups = [
    {
      title: 'Background & Surface',
      desc: '画面全体の背景からカード面、そして控えめなコンテナエリア(Muted)の構成',
      tokens: [
        { var: '--color-bg-base', desc: 'メイン背景色' },
        { var: '--color-bg-surface', desc: 'カード・サイドバー手前レイヤー' },
        { var: '--color-bg-muted', desc: '控えめなコンテナ背景' },
        { var: '--color-bg-glass', desc: 'すりガラス素材背景' },
        { var: '--color-bg-primary', desc: 'プライマリアクション背景' }
      ]
    },
    {
      title: 'Status & Feature Backgrounds',
      desc: '役割（成功・警告・エラー・アクセント）として割り振った標準背景色およびミュート背景',
      tokens: [
        { var: '--color-bg-success', desc: '成功・安全・完了背景' },
        { var: '--color-bg-success-muted', desc: '成功のミュート背景' },
        { var: '--color-bg-warning', desc: '警告・注意背景' },
        { var: '--color-bg-warning-muted', desc: '警告のミュート背景' },
        { var: '--color-bg-danger', desc: '危険・エラー背景' },
        { var: '--color-bg-danger-muted', desc: 'エラーのミュート背景' },
        { var: '--color-bg-accent', desc: '特別機能・AIアクセント背景' },
        { var: '--color-bg-accent-muted', desc: 'アクセントのミュート背景' }
      ]
    },
    {
      title: 'Text & Typography',
      desc: '厳格なアクセシビリティを保つテキスト群',
      tokens: [
        { var: '--color-text-base', desc: '基本テキスト' },
        { var: '--color-text-inverse', desc: '反転テキスト' },
        { var: '--color-text-muted', desc: '補助・ミュートテキスト' },
        { var: '--color-text-disabled', desc: '無効・退行テキスト' },
        { var: '--color-text-primary', desc: 'プライマリテキスト' },
        { var: '--color-text-on-primary', desc: 'bg.primary 上の文字色' },
        { var: '--color-text-success', desc: '成功を表すテキスト' },
        { var: '--color-text-on-success', desc: 'bg.success 上の文字色' },
        { var: '--color-text-warning', desc: '警告を表すテキスト' },
        { var: '--color-text-on-warning', desc: 'bg.warning 上の文字色' },
        { var: '--color-text-danger', desc: 'エラーを表すテキスト' },
        { var: '--color-text-on-danger', desc: 'bg.danger 上の文字色' },
        { var: '--color-text-accent', desc: '装飾・特別機能を彩るテキスト' },
        { var: '--color-text-on-accent', desc: 'bg.accent 上の文字色' }
      ]
    },
    {
      title: 'Border & Dividers',
      desc: '空間と UI の輪郭を引き締める線定義',
      tokens: [
        { var: '--color-border-base', desc: '標準的な区切り線' },
        { var: '--color-border-muted', desc: '極薄ミュート区切り線' },
        { var: '--color-border-focus', desc: 'キーボードフォーカス' },
        { var: '--color-border-primary', desc: 'プライマリー選択枠線' },
        { var: '--color-border-success', desc: '成功ステータス枠線' },
        { var: '--color-border-success-muted', desc: '成功バッジミュート枠線' },
        { var: '--color-border-warning', desc: '警告ステータス枠線' },
        { var: '--color-border-warning-muted', desc: '警告ミュート枠線' },
        { var: '--color-border-danger', desc: 'エラーバリデーション枠' },
        { var: '--color-border-danger-muted', desc: 'エラーミュート枠線' },
        { var: '--color-border-accent', desc: 'AI装飾アクセント枠' },
        { var: '--color-border-accent-muted', desc: 'アクセントミュート枠線' }
      ]
    },
    {
      title: 'State Layers',
      desc: '光と影の半透明レイヤー',
      tokens: [
        { var: '--color-state-hover', desc: 'ホバー時ベール' },
        { var: '--color-state-active', desc: 'アクティブ時のベール' }
      ]
    }
  ];

  const rootStyles = getComputedStyle(document.documentElement);

  // Primitive カラーの描画
  const paletteGrid = document.getElementById('palette-grid');
  if (paletteGrid) {
    primitiveColorGroups.forEach(group => {
      const groupCard = document.createElement('div');
      groupCard.className = 'card card--outline';

      const header = document.createElement('div');
      header.className = 'card__header stack stack--gap-sm';
      header.innerHTML = `
        <h3 class="card__title" style="margin:0;">${group.name}</h3>
        <p style="margin:0; font-size: var(--font-size-sm); color: var(--color-text-muted);">${group.desc}</p>
      `;
      groupCard.appendChild(header);

      const content = document.createElement('div');
      content.className = 'card__content stack stack--gap-lg';

      group.rows.forEach((rowTokens) => {
        const row = document.createElement('div');
        row.className = 'grid grid--cols-dense grid--gap-sm';

        rowTokens.forEach(varName => {
          const hexValue = rootStyles.getPropertyValue(varName).trim();
          if (!hexValue) return;

          const tile = document.createElement('div');
          tile.className = 'stack stack--gap-xs';

          const swatch = document.createElement('div');
          swatch.style.height = '48px';
          swatch.style.borderRadius = 'var(--borderRadius-base-sm)';
          swatch.style.backgroundColor = `var(${varName})`;
          swatch.style.border = '1px solid var(--color-border-muted)';
          
          if (varName.includes('glass')) {
            swatch.style.backgroundImage = 'repeating-linear-gradient(45deg, rgba(0,0,0,0.03) 0, rgba(0,0,0,0.03) 8px, transparent 0, transparent 16px)';
          }

          let stepName = varName.split('-').pop() || varName;
          if (varName.includes('milk') || varName.includes('latte') || varName.includes('espresso')) {
            stepName = varName.replace('--color-base-', '');
          }

          const info = document.createElement('div');
          info.className = 'stack stack--gap-0';
          info.innerHTML = `
            <div style="font-weight: 500; font-size: var(--font-size-sm);">${stepName}</div>
            <div style="font-size: var(--font-size-xs); color: var(--color-text-muted); font-family: var(--font-family-mono);">${hexValue}</div>
          `;

          tile.appendChild(swatch);
          tile.appendChild(info);
          row.appendChild(tile);
        });

        content.appendChild(row);
      });

      groupCard.appendChild(content);
      paletteGrid.appendChild(groupCard);
    });
  }

  // Semantic カラーの描画
  const semanticList = document.getElementById('semantic-list');
  if (semanticList) {
    semanticGroups.forEach(group => {
      const section = document.createElement('div');
      section.className = 'card card--outline';

      const header = document.createElement('div');
      header.className = 'card__header stack stack--gap-sm';
      header.innerHTML = `
        <h3 class="card__title" style="margin:0;">${group.title}</h3>
        <p style="margin:0; font-size: var(--font-size-sm); color: var(--color-text-muted);">${group.desc}</p>
      `;
      section.appendChild(header);

      const content = document.createElement('div');
      content.className = 'card__content grid grid--gap-lg grid--cols-wide';

      group.tokens.forEach(token => {
        const hexValue = rootStyles.getPropertyValue(token.var).trim();
        if (!hexValue) return;

        const card = document.createElement('div');
        card.className = 'stack stack--horizontal stack--gap-md';
        card.style.alignItems = 'center';

        const swatchWrapper = document.createElement('div');
        swatchWrapper.style.width = '48px';
        swatchWrapper.style.height = '48px';
        swatchWrapper.style.borderRadius = 'var(--borderRadius-base-md)';
        swatchWrapper.style.flexShrink = '0';
        swatchWrapper.style.display = 'flex';
        swatchWrapper.style.alignItems = 'center';
        swatchWrapper.style.justifyContent = 'center';
        swatchWrapper.style.border = '1px solid var(--color-border-muted)';
        swatchWrapper.style.position = 'relative';
        swatchWrapper.style.overflow = 'hidden';

        if (token.var.includes('-text-')) {
          swatchWrapper.style.backgroundColor = 'var(--color-bg-surface)';
          const textSample = document.createElement('div');
          textSample.textContent = 'Ag';
          textSample.style.color = `var(${token.var})`;
          textSample.style.fontSize = '24px';
          textSample.style.fontWeight = 'bold';
          swatchWrapper.appendChild(textSample);
        } else if (token.var.includes('-border-')) {
          swatchWrapper.style.backgroundColor = 'var(--color-bg-surface)';
          const borderSample = document.createElement('div');
          borderSample.style.width = '24px';
          borderSample.style.height = '24px';
          borderSample.style.borderRadius = '4px';
          borderSample.style.border = `3px solid var(${token.var})`;
          swatchWrapper.appendChild(borderSample);
        } else if (token.var.includes('-state-')) {
          swatchWrapper.style.backgroundColor = 'var(--color-bg-primary)';
          const overlaySample = document.createElement('div');
          overlaySample.style.position = 'absolute';
          overlaySample.style.inset = '0';
          overlaySample.style.backgroundColor = `var(${token.var})`;
          swatchWrapper.appendChild(overlaySample);
        } else {
          swatchWrapper.style.backgroundColor = `var(${token.var})`;
          if (token.var.includes('glass')) {
            swatchWrapper.style.backgroundImage = 'repeating-linear-gradient(45deg, rgba(0,0,0,0.05) 0, rgba(0,0,0,0.05) 8px, transparent 0, transparent 16px)';
          }
        }

        const details = document.createElement('div');
        details.className = 'stack stack--gap-xs';
        details.style.flex = '1';
        
        let mod = '';
        if (token.var.includes('primary')) mod = '_primary';
        if (token.var.includes('success')) mod = '_success';
        if (token.var.includes('warning')) mod = '_warning';
        if (token.var.includes('danger')) mod = '_danger';
        if (token.var.includes('accent')) mod = '_accent';

        details.innerHTML = `
          <div>${createBadge(token.var.replace('--color-', ''), mod)}</div>
          <div style="font-size: var(--font-size-sm); color: var(--color-text-muted); line-height: 1.4;">${token.desc}</div>
          <div style="font-size: var(--font-size-xs); color: var(--color-text-muted); font-family: var(--font-family-mono);">${hexValue}</div>
        `;

        card.appendChild(swatchWrapper);
        card.appendChild(details);
        content.appendChild(card);
      });

      section.appendChild(content);
      semanticList.appendChild(section);
    });
  }

  // Typography 関連の静的スケール群の描画
  const typographyGroupsShowcase = document.getElementById('typography-groups');
  const spacingGroups = document.getElementById('spacing-groups');

  fetch('../contracts/tokens/primitive.json')
    .then(res => res.json())
    .then(data => {
      if (typographyGroupsShowcase && data.font) {
        const renderGroup = (title, items, renderSample) => {
          const card = document.createElement('div');
          card.className = 'card card--outline';
          card.innerHTML = `
            <div class="card__header stack stack--gap-sm">
              <h4 class="card__title" style="margin:0;">${title}</h4>
            </div>
            <div class="card__content stack stack--gap-lg">
              ${Object.entries(items).map(([key, item]) => `
                <div class="grid grid--cols-wide grid--gap-lg" style="align-items: center; border-bottom: 1px solid var(--color-border-muted); padding-bottom: 1rem;">
                  <div class="stack stack--gap-xs">
                    <div>${createBadge(key)}</div>
                    <div style="font-size: var(--font-size-sm); color: var(--color-text-muted); font-family: var(--font-family-mono);">${item.$value}</div>
                    <div style="font-size: var(--font-size-sm); color: var(--color-text-muted);">${item.$description || ''}</div>
                  </div>
                  <div>${renderSample(key, item.$value)}</div>
                </div>
              `).join('')}
            </div>
          `;
          typographyGroupsShowcase.appendChild(card);
        };

        if (data.font.family) {
          renderGroup('Font Family', data.font.family, (k, v) => `<div style="font-family: ${v}; font-size: 1.25rem;">Milklab Design / ミルクラボ</div>`);
        }
        if (data.font.size) {
          renderGroup('Font Size', data.font.size, (k, v) => `<div style="font-size: ${v}; font-family: var(--font-family-sans); font-weight: 500;">Milklab Design</div>`);
        }
        if (data.font.weight) {
          renderGroup('Font Weight', data.font.weight, (k, v) => `<div style="font-weight: ${v}; font-size: 1.5rem; font-family: var(--font-family-sans);">Milklab Design</div>`);
        }
        if (data.font.lineHeight) {
          renderGroup('Line Height', data.font.lineHeight, (k, v) => `<div style="line-height: ${v}; font-size: 1rem; font-family: var(--font-family-sans); max-width: 300px; background: var(--color-bg-surface); padding: 0.5rem; border: 1px solid var(--color-border-muted);">ミルクラボのデザインシステムへようこそ。読みやすく美しいテキストレイアウトを提供します。</div>`);
        }
      }

      if (spacingGroups && data.spacing) {
        const renderSpacing = (title, items, prefix) => {
          const card = document.createElement('div');
          card.className = 'card card--outline';
          card.innerHTML = `
            <div class="card__header stack stack--gap-sm">
              <h4 class="card__title" style="margin:0;">${title}</h4>
            </div>
            <div class="card__content stack stack--gap-lg">
              ${Object.entries(items).map(([key, item]) => `
                <div class="stack stack--gap-sm">
                  <div class="stack stack--horizontal stack--gap-md" style="align-items:center;">
                    ${createBadge(`${prefix}-${key}`)}
                    <span style="font-size: var(--font-size-sm); color: var(--color-text-muted); font-family: var(--font-family-mono);">${item.$value}</span>
                    <span style="font-size: var(--font-size-sm); color: var(--color-text-muted);">${item.$description || ''}</span>
                  </div>
                  <div style="display:flex; align-items:center;">
                    <div style="width: 2rem; height: 2rem; background: var(--color-bg-muted); border-radius: var(--borderRadius-base-sm);"></div>
                    <div style="height: 1rem; width: var(--spacing-${prefix}-${key}); background: var(--color-bg-primary); opacity: 0.2;"></div>
                    <div style="width: 2rem; height: 2rem; background: var(--color-bg-muted); border-radius: var(--borderRadius-base-sm);"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          `;
          spacingGroups.appendChild(card);
        };

        if (data.spacing.base) renderSpacing('Static Scale (base)', data.spacing.base, 'base');
        if (data.spacing.em) renderSpacing('Proportional Scale (em)', data.spacing.em, 'em');
        if (data.spacing.fluid) renderSpacing('Fluid Scale (fluid)', data.spacing.fluid, 'fluid');
      }
    })
    .catch(err => console.error('Failed to load primitive.json:', err));

  // Composite Typography の描画 (semantic-typography.json をフェッチ)
  const compositeTypoShowcase = document.getElementById('composite-typography-showcase');
  if (compositeTypoShowcase) {
    fetch('../contracts/tokens/semantic-typography.json')
      .then(res => res.json())
      .then(data => {
        const typography = data.typography;
        let html = '';
        
        const getSampleText = (category) => {
          if (category === 'display') return 'Designing the Future of Work';
          if (category === 'code') return 'const hello = "world";';
          if (category === 'body') return '一般的なテキストコンテンツに使用される標準的なサイズとウェイトです。可読性を最優先に設計されており、長文でも疲れにくい行間が設定されています。';
          return 'フォームのヘルプテキストや、画像キャプションなどの補足情報に使用される少し小さめの文字サイズです。';
        };

        const parseToken = (val) => {
          let str = val;
          if (val && typeof val === 'object' && '$value' in val) {
            str = val.$value;
          }
          if (typeof str === 'string' && str.startsWith('{') && str.endsWith('}')) {
            return `var(--${str.slice(1, -1).replace(/\./g, '-')})`;
          }
          return str;
        };

        for (const [category, sizes] of Object.entries(typography)) {
          html += `
            <div class="card card--outline">
              <div class="card__header">
                <h4 class="card__title" style="margin:0; text-transform: capitalize;">${category}</h4>
              </div>
              <div class="card__content stack stack--gap-lg">
          `;
          
          for (const [size, tokens] of Object.entries(sizes)) {
            const fs = parseToken(tokens.fontSize);
            const fw = parseToken(tokens.fontWeight);
            const lh = parseToken(tokens.lineHeight);
            const ff = parseToken(tokens.fontFamily || '{font.family.sans}');

            html += `
              <div class="stack stack--gap-sm" style="border-bottom: 1px solid var(--color-border-muted); padding-bottom: 1rem;">
                <div>${createBadge(`${category}-${size}`)}</div>
                <div style="font-family: ${ff}; font-size: ${fs}; font-weight: ${fw}; line-height: ${lh};">
                  ${getSampleText(category)}
                </div>
              </div>
            `;
          }
          html += `</div></div>`;
        }
        compositeTypoShowcase.innerHTML = html;
      })
      .catch(err => {
        console.error('Failed to load semantic-typography.json:', err);
      });
  }

  // Component rendering for Badge and Input
  const renderBadgeShowcase = (badgeData) => {
    const target = document.getElementById('badge-showcase');
    if (!target || !badgeData) return;

    const variants = badgeData.variants || {};
    const variantKeys = ['solid', ...Object.keys(variants)];

    variantKeys.forEach(vKey => {
      const row = document.createElement('div');
      row.className = 'stack stack--horizontal stack--gap-lg';
      row.style.alignItems = 'center';
      
      const label = document.createElement('div');
      label.style.width = '100px';
      label.innerHTML = createBadge(vKey);
      row.appendChild(label);

      ['primary', 'success', 'warning', 'danger', 'accent'].forEach(color => {
        const badge = document.createElement('span');
        let cssClass = 'badge';
        if (vKey !== 'solid') {
          cssClass += ` badge--${vKey}`;
        }
        cssClass += ` _${color}`;
        badge.className = cssClass;
        badge.innerHTML = `<span class="badge__label">${color}</span>`;
        row.appendChild(badge);
      });

      target.appendChild(row);
    });
  };

  const renderInputShowcase = (inputData) => {
    const target = document.getElementById('input-showcase');
    if (!target || !inputData) return;

    const states = [
      { id: 'default', label: 'Default', attr: '' },
      { id: 'disabled', label: 'Disabled', attr: 'disabled' },
      { id: 'invalid', label: 'Invalid (Error)', attr: 'aria-invalid="true"' }
    ];

    states.forEach(state => {
      const wrapper = document.createElement('div');
      wrapper.className = 'stack stack--gap-sm';
      wrapper.innerHTML = `
        <div style="font-weight: 500;">${state.label}</div>
        <div class="input">
          <label class="input__label">Username</label>
          <input class="input__field" type="text" placeholder="Enter username" ${state.attr}>
          ${state.id === 'invalid' ? '<span class="input__message">This field is required.</span>' : '<span class="input__message">Please use letters and numbers.</span>'}
        </div>
      `;
      target.appendChild(wrapper);
    });
  };

  fetch('../contracts/components/badge.json')
    .then(res => res.json())
    .then(renderBadgeShowcase)
    .catch(err => console.error('Failed to load badge.json', err));

  fetch('../contracts/components/input.json')
    .then(res => res.json())
    .then(renderInputShowcase)
    .catch(err => console.error('Failed to load input.json', err));

  // Shape, Elevation, Z-index 共通処理 (grid に append)
  const renderTokensToGrid = (targetId, tokens, renderPreview) => {
    const target = document.getElementById(targetId);
    if (!target) return;
    tokens.forEach(t => {
      const card = document.createElement('div');
      card.className = 'card card--outline';
      card.innerHTML = `
        <div class="card__content stack stack--gap-md" style="align-items:center; text-align:center;">
          ${renderPreview(t)}
          <div class="stack stack--gap-xs" style="align-items:center;">
            ${createBadge(t.name)}
            <span style="font-size: var(--font-size-sm); color: var(--color-text-muted); font-family: var(--font-family-mono);">${t.val}</span>
            <span style="font-size: var(--font-size-xs); color: var(--color-text-muted);">${t.desc}</span>
          </div>
        </div>
      `;
      target.appendChild(card);
    });
  };

  renderTokensToGrid('border-showcase', [
    { var: '--borderRadius-base-0', name: '0', val: '0px', desc: '直角' },
    { var: '--borderRadius-base-xs', name: 'xs', val: '2px', desc: '極小' },
    { var: '--borderRadius-base-sm', name: 'sm', val: '4px', desc: 'タグ等' },
    { var: '--borderRadius-base-md', name: 'md', val: '8px', desc: 'ボタン等' },
    { var: '--borderRadius-base-lg', name: 'lg', val: '12px', desc: 'カード等' },
    { var: '--borderRadius-base-xl', name: 'xl', val: '24px', desc: 'モーダル等' },
    { var: '--borderRadius-base-full', name: 'full', val: '9999px', desc: '円形' }
  ], (t) => `<div style="width: 64px; height: 64px; background: var(--color-bg-primary); border-radius: var(${t.var});"></div>`);

  renderTokensToGrid('shadow-showcase', [
    { var: '--shadow-base-sm', name: 'sm', val: 'y:2px blur:4px', desc: '静的で薄い影' },
    { var: '--shadow-base-md', name: 'md', val: 'y:4px blur:8px', desc: '少し浮いた影' },
    { var: '--shadow-base-lg', name: 'lg', val: 'y:12px blur:24px', desc: '強い浮遊感' },
    { var: '--shadow-base-xl', name: 'xl', val: 'y:24px blur:48px', desc: '最前面の影' }
  ], (t) => `<div style="width: 64px; height: 64px; background: var(--color-bg-surface); box-shadow: var(${t.var}); border-radius: var(--borderRadius-base-md); margin: 1rem 0;"></div>`);

  renderTokensToGrid('blur-showcase', [
    { var: '--blur-base-sm', name: 'sm', val: '4px', desc: 'すりガラス(弱)' },
    { var: '--blur-base-md', name: 'md', val: '8px', desc: 'すりガラス(中)' },
    { var: '--blur-base-lg', name: 'lg', val: '16px', desc: 'すりガラス(強)' },
    { var: '--blur-base-xl', name: 'xl', val: '24px', desc: 'すりガラス(極強)' }
  ], (t) => `
    <div style="width: 100%; height: 64px; background: linear-gradient(135deg, var(--color-bg-primary), var(--color-bg-accent)); border-radius: var(--borderRadius-base-md); position: relative; overflow: hidden; display: flex; align-items:center; justify-content:center;">
      <div style="width: 80%; height: 80%; backdrop-filter: blur(var(${t.var})); -webkit-backdrop-filter: blur(var(${t.var})); border-radius: var(--borderRadius-base-sm); border: 1px solid rgba(255,255,255,0.2);"></div>
    </div>
  `);

  const zindexShowcase = document.getElementById('zindex-showcase');
  if (zindexShowcase) {
    const zindexTokens = [
      { var: '--zIndex-base-base', name: 'base', val: '0', desc: '標準のレイヤー', color: 'var(--color-bg-muted)' },
      { var: '--zIndex-base-content', name: 'content', val: '10', desc: 'コンテンツレイヤー', color: 'var(--color-bg-surface)' },
      { var: '--zIndex-base-navigation', name: 'navigation', val: '50', desc: 'ヘッダー等', color: 'var(--color-bg-primary)' },
      { var: '--zIndex-base-overlay', name: 'overlay', val: '100', desc: 'ドロップダウン等', color: 'var(--color-bg-accent)' },
      { var: '--zIndex-base-modal', name: 'modal', val: '1000', desc: '画面を覆うモーダル', color: 'var(--color-bg-success)' },
      { var: '--zIndex-base-toast', name: 'toast', val: '9999', desc: '最前面の通知', color: 'var(--color-bg-warning)' }
    ];
    
    const card = document.createElement('div');
    card.className = 'card card--outline';
    card.innerHTML = `
      <div class="card__content stack stack--horizontal stack--gap-xl" style="justify-content: space-around; align-items: center; padding: 3rem 1rem;">
        <div style="position: relative; width: 200px; height: 200px; perspective: 1000px;">
          ${zindexTokens.map((t, i) => `
            <div style="position: absolute; inset: 0; background: ${t.color}; 
              transform: translateY(${(-i * 12)}px) translateZ(${i * 20}px) rotateX(60deg) rotateZ(-30deg);
              border: 1px solid var(--color-border-muted); border-radius: var(--borderRadius-base-lg);
              display: flex; align-items: center; justify-content: center; font-weight: bold;
              color: ${['base', 'content', 'toast'].includes(t.name) ? 'var(--color-text-base)' : 'var(--color-text-inverse)'};
              box-shadow: 0 4px 6px rgba(0,0,0,0.1); z-index: ${i + 1};">
              ${t.val}
            </div>
          `).join('')}
        </div>
        <div class="stack stack--gap-md">
          ${[...zindexTokens].reverse().map(t => `
            <div class="stack stack--gap-xs" style="border-left: 4px solid ${t.color}; padding-left: 1rem;">
              <div>${createBadge(t.name)}</div>
              <div style="font-size: var(--font-size-sm); color: var(--color-text-muted);">${t.desc} (val: ${t.val})</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    zindexShowcase.appendChild(card);
  }

  // ==========================================
  // Dynamic Sidebar Generation & Scroll Spy
  // ==========================================
  const sidebarNav = document.getElementById('sidebar-nav');
  if (sidebarNav) {
    sidebarNav.innerHTML = '';
    const sections = document.querySelectorAll('main.content section[id]');
    
    sections.forEach(section => {
      const sectionId = section.id;
      // セクションタイトルの取得 (h2等)
      const sectionHeading = section.querySelector('h2');
      const sectionTitle = sectionHeading ? sectionHeading.textContent.trim() : sectionId;
      
      const titleEl = document.createElement('div');
      titleEl.className = 'nav-section-title';
      titleEl.textContent = sectionTitle;
      sidebarNav.appendChild(titleEl);
      
      // サブセクション (section 直下の h3 が含まれる id付きのdiv) を探す
      const subItems = section.querySelectorAll(':scope > div[id]');
      const validSubItems = Array.from(subItems).filter(item => item.querySelector('h3'));
      
      if (validSubItems.length > 0) {
        const ul = document.createElement('ul');
        ul.className = 'nav-list';
        validSubItems.forEach(item => {
          const itemTitle = item.querySelector('h3').textContent.replace(/\(.*?\)/g, '').trim();
          const li = document.createElement('li');
          li.innerHTML = `<a href="#${item.id}" class="nav-link">${itemTitle}</a>`;
          ul.appendChild(li);
        });
        sidebarNav.appendChild(ul);
      } else {
         const a = document.createElement('a');
         a.href = `#${sectionId}`;
         a.className = 'nav-link';
         a.textContent = sectionTitle;
         sidebarNav.appendChild(a);
      }
    });

    // Scroll Spy
    const navLinks = document.querySelectorAll('.sidebar .nav-link');
    const scrollSpy = () => {
      let currentId = '';
      const scrollY = window.scrollY;
      
      // すべての対象要素を取得して、現在スクロール位置にあるものを特定
      const allTargets = document.querySelectorAll('main.content section[id], main.content div[id]');
      allTargets.forEach(target => {
        const targetTop = target.offsetTop;
        // ヘッダー等のオフセットを考慮
        if (scrollY >= targetTop - 100) {
          currentId = target.getAttribute('id');
        }
      });
      
      navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${currentId}`) {
          link.classList.add('active');
        }
      });
    };
    
    window.addEventListener('scroll', scrollSpy);
    scrollSpy(); // 初期化
  }
});

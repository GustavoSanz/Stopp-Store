(function () {
    const ENDPOINTS = [
        'https://bina-server.taila8ef3d.ts.net/stoppstore-admin/api_catalog.php?t=' + Date.now(),
        'https://gustavosanz.github.io/Stopp-Store/catalog.json?t=' + Date.now(),
        'catalog.json?t=' + Date.now(),
        'store-version.json?t=' + Date.now()
    ];

    function esc(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function safeHttpsUrl(url) {
        const s = String(url || '').trim();
        return /^https:\/\//i.test(s) ? s : '';
    }

    function mapCategoriasAttr(item) {
        const cats = [];
        const plat = String(item.platform || 'android').toLowerCase();
        const cat = String(item.category || '').toLowerCase();
        cats.push(plat === 'pc' ? 'pc' : 'android');
        if (cat.includes('jogo') || cat.includes('game')) cats.push('gaming');
        if (cat.includes('energ')) cats.push('energia');
        if (cat.includes('ferram') || cat.includes('tool') || cat.includes('produtiv') || cat.includes('finan') || cat.includes('personal') || cat.includes('segur') || cat.includes('rede') || cat.includes('vpn')) cats.push('ferramentas');
        if (cat.includes('multi') || cat.includes('livr') || cat.includes('educa')) cats.push('multimidia');
        if (cat.includes('livr')) cats.push('livros');
        if (cat.includes('educa')) cats.push('educacao');
        if (cat.includes('ia') || cat.includes('intelig')) cats.push('ia');
        if (item.source_type === 'github_foss') cats.push('opensource');
        return cats.join(' ');
    }

    let ultimoEstadoCatalogo = '';
    let ultimoLoadMs = 0;

    let ultimoEstadoA51 = null;

    function renderizarKaliA51UI(a51) {
        if (!a51 || typeof a51 !== 'object') return;
        ultimoEstadoA51 = a51;
        const locked = Boolean(a51.lockdown && a51.lockdown.locked);
        const online = Boolean(a51.online);
        const lat = a51.latency_ms !== null && typeof a51.latency_ms !== 'undefined' ? `${a51.latency_ms} ms` : 'ONLINE';
        const ports = Number(a51.open_ports_count || 0);
        const alerts = Number(a51.alerts_count || 0);

        const banner = document.getElementById('kali-guardian-banner');
        const pill = document.getElementById('kali-banner-pill');
        const meta = document.getElementById('kali-banner-meta');
        const spot = document.getElementById('kali-spotlight-status');
        const diagKali = document.getElementById('diag-kali-status');
        const modalMeta = document.getElementById('kali-protect-live-meta');

        if (banner) {
            banner.classList.toggle('is-lockdown', locked);
        }
        if (pill) {
            pill.classList.remove('is-offline', 'is-lockdown');
            if (locked) {
                pill.textContent = 'LOCKDOWN ATIVO 🔒';
                pill.classList.add('is-lockdown');
            } else if (online) {
                pill.textContent = `ONLINE · ${lat}`;
            } else {
                pill.textContent = 'EM VIGÍLIA · OFFLINE';
                pill.classList.add('is-offline');
            }
        }
        if (spot) {
            spot.textContent = locked ? '· Kali A51 🔒' : (online ? `· Kali A51 (${lat})` : '· Kali A51');
        }

        // Em Lockdown ativo, desativar botões de download na loja (inclusive no GitHub Pages)
        document.querySelectorAll('.apps-grid .btn-download').forEach(btn => {
            if (!btn.dataset.origLabel) {
                btn.dataset.origLabel = btn.textContent.trim();
            }
            if (locked) {
                btn.disabled = true;
                btn.style.opacity = '0.52';
                btn.style.pointerEvents = 'none';
                btn.textContent = 'Bloqueado Kali A51 🔒';
            } else {
                btn.disabled = false;
                btn.style.opacity = '';
                btn.style.pointerEvents = '';
                if (btn.dataset.origLabel) btn.textContent = btn.dataset.origLabel;
            }
        });
        /* BLOQUEADO_KALI_BTN */
        const resumo = `${ports} portas auditadas · ${alerts} alertas · Scan: ${a51.scan_time || 'recente'}`
            + (locked ? ' · LOCKDOWN NO PORTAL' : ' · Backups & BD cifrados');
        if (meta) {
            meta.textContent = resumo;
        }
        if (diagKali) {
            diagKali.textContent = locked ? 'Lockdown Ativo' : (online ? `Online (${lat})` : 'Vigilância Passiva');
            diagKali.className = 'ai-diag-badge ' + (locked || !online ? 'notice' : 'ok');
        }
        if (modalMeta) {
            const portTags = (a51.open_ports || []).map(p => esc(p.port)).join(', ') || 'nenhuma';
            const audit = a51.audit || {};
            modalMeta.innerHTML =
                `Estado: <strong style="color:${locked ? '#f87171' : (online ? '#34d399' : '#fbbf24')}">${locked ? 'LOCKDOWN ATIVO' : (online ? 'Sentinela ONLINE (' + esc(lat) + ')' : 'Sentinela OFFLINE (último scan preservado)')}</strong><br>`
                + `Portas autorizadas: <code>${portTags}</code> (${alerts} alertas) &middot; Scan: ${esc(a51.scan_time || '--')}<br>`
                + `Encriptação: BD Livrify ${audit.livrify_db_encrypted ? 'AES-256-GCM ✅' : '⚠️'} · Backups ${audit.backups_encrypted_count || 0} cifrado(s) ✅`;
        }
    }

    async function atualizarPainelKaliA51(dadosCatalogo) {
        if (dadosCatalogo && dadosCatalogo.a51_security) {
            renderizarKaliA51UI(dadosCatalogo.a51_security);
        }
        try {
            const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const tm = ctrl ? setTimeout(() => ctrl.abort(), 3200) : null;
            const r = await fetch('https://bina-server.taila8ef3d.ts.net/a51-sec/api/a51/public-status?t=' + Date.now(), {
                cache: 'no-store',
                signal: ctrl ? ctrl.signal : undefined
            });
            if (tm) clearTimeout(tm);
            if (r.ok) {
                const a51 = await r.json();
                renderizarKaliA51UI(a51);
            }
        } catch (e) {}
    }


    function resolverIconeApp(item) {
        if (item.icon_url) return item.icon_url;
        if (item.package_name === 'com.vera_watt') return 'assets/img/verawatt_ativo2_4x.png';
        if (item.package_name === 'com.stopp.sonsofechoes') return 'assets/img/orin_character.png';
        if (item.package_name === 'com.stopp.store') return 'assets/img/icon-512.png';
        return '';
    }

    function atualizarDestaqueEditorial(featured, catalog) {
        const section = document.querySelector('.play-featured-spotlight');
        if (!section) return;

        let feat = featured;
        if (!feat && Array.isArray(catalog) && catalog.length) {
            const candidatos = catalog.filter(a => a.package_name !== 'com.stopp.store');
            const pool = candidatos.length ? candidatos : catalog;
            pool.sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')));
            const top = pool[0];
            if (top) {
                feat = {
                    slug: top.id,
                    package_name: top.package_name,
                    name: top.name,
                    category: top.category,
                    rating: top.rating || '5.0',
                    version_name: top.version_name,
                    icon_url: resolverIconeApp(top),
                    badge: 'ATUALIZACAO EM DESTAQUE',
                    headline: `${top.name} v${top.version_name}`,
                    subtitle: (top.changelog && top.changelog[0]) || top.short_desc || ''
                };
            }
        }
        if (!feat) return;

        const badgeEl = section.querySelector('.play-editorial-badge');
        const titleEl = section.querySelector('.play-featured-title');
        const descEl = section.querySelector('.play-featured-desc');
        const stripLeft = section.querySelector('.play-strip-left');
        const iconImg = section.querySelector('.play-strip-icon');
        const metaStrong = section.querySelector('.play-strip-meta strong');
        const metaSpan = section.querySelector('.play-strip-meta span');
        const ctaBtn = section.querySelector('.play-strip-actions .play-pill-btn');

        if (badgeEl) badgeEl.textContent = feat.badge || 'DESTAQUE IA';
        if (titleEl) titleEl.textContent = feat.headline || `${feat.name} v${feat.version_name || ''}`;
        if (descEl) descEl.textContent = feat.subtitle || '';
        if (metaStrong) metaStrong.textContent = feat.name || 'Vera Watt';
        if (metaSpan) metaSpan.textContent = `${feat.category || 'App'} • ${feat.rating || '5.0'} ★`;

        const matched = (catalog || []).find(c => c.package_name === feat.package_name || c.id === feat.slug);
        const iconSrc = feat.icon_url || (matched ? resolverIconeApp(matched) : '');
        if (iconImg && iconSrc) {
            iconImg.src = iconSrc;
            iconImg.alt = feat.name || 'Destaque';
            if (feat.package_name !== 'com.vera_watt') {
                iconImg.classList.remove('verawatt-theme-icon');
            }
        }

        const abrirDetalhe = (e) => {
            if (e) e.preventDefault();
            if (feat.package_name === 'com.vera_watt') {
                window.location.href = 'verawatt.html';
            } else if (feat.package_name === 'com.stopp.sonsofechoes') {
                window.location.href = 'sons-of-echoes.html';
            } else if (matched) {
                abrirModalPatchDinamico(matched.id);
            }
        };

        if (stripLeft) stripLeft.onclick = abrirDetalhe;
        if (ctaBtn) {
            ctaBtn.textContent = matched && matched.download_url ? 'Ver App & Instalar' : 'Ver App';
            ctaBtn.onclick = abrirDetalhe;
        }
    }

    async function carregarCatalogoDinamico(silencioso = false) {
        ultimoLoadMs = Date.now();
        let dados = null;
        for (const baseEndpoint of ENDPOINTS) {
            const sep = baseEndpoint.includes('?') ? '&' : '?';
            const cleanBase = baseEndpoint.split('?')[0];
            const url = cleanBase + '?t=' + Date.now();
            try {
                const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
                const tm = ctrl ? setTimeout(() => ctrl.abort(), 3200) : null;
                const resp = await fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
                if (tm) clearTimeout(tm);
                if (resp.ok) {
                    const j = await resp.json();
                    if (j && (Array.isArray(j.catalog) || j.apps)) {
                        dados = j;
                        break;
                    }
                }
            } catch (e) {}
        }
        if (dados && dados.web_sunset && typeof window.atualizarBannerMigracaoWeb === 'function') {
            window.atualizarBannerMigracaoWeb(dados.web_sunset);
        }
        if (!dados || !Array.isArray(dados.catalog)) return;

        const assinatura = dados.catalog.map(c => `${c.package_name}:${c.version_code}`).join('|')
            + '::' + (dados.featured ? `${dados.featured.slug}:${dados.featured.version_code}:${dados.featured.headline}` : '');

        const houveMudanca = ultimoEstadoCatalogo !== '' && assinatura !== ultimoEstadoCatalogo;
        if (houveMudanca && silencioso) {
            const antigoMapa = window.STOPP_DYNAMIC_VERSIONS || {};
            dados.catalog.forEach(item => {
                const prevCode = antigoMapa[item.package_name];
                if (prevCode && Number(item.version_code) > Number(prevCode)) {
                    if (typeof showStoreToast === 'function') {
                        showStoreToast(`Nova atualização disponível: ${item.name} v${item.version_name}!`, 'info');
                    }
                    if (typeof StoppNotifications !== 'undefined' && typeof StoppNotifications.send === 'function') {
                        StoppNotifications.send(
                            `Atualização: ${item.name}`,
                            `Versão v${item.version_name} disponível na Stopp Store.`,
                            'https://gustavosanz.github.io/Stopp-Store/'
                        );
                    }
                }
            });
        }

        const novoMapa = {};
        dados.catalog.forEach(item => { novoMapa[item.package_name] = item.version_code; });
        window.STOPP_DYNAMIC_VERSIONS = novoMapa;
        ultimoEstadoCatalogo = assinatura;

        window.STOPP_DYNAMIC_CATALOG = dados.catalog;
        if (dados.system_notice && typeof StoppSystemNotice !== 'undefined' && typeof StoppSystemNotice.syncNotice === 'function') {
            StoppSystemNotice.syncNotice(dados.system_notice);
        }
        atualizarPainelKaliA51(dados);
        atualizarDestaqueEditorial(dados.featured || null, dados.catalog);
        atualizarCardsExistentes(dados.catalog);
        renderizarNovosItensCatalogo(dados.catalog);
        if (typeof refreshAllAppStatus === 'function') {
            try { refreshAllAppStatus(); } catch (_) {}
        }
    }

    function atualizarCardsExistentes(catalog) {
        catalog.forEach(item => {
            const cardId = item.id === 'sons-of-echoes' ? 'app-card-sons-of-echoes' : ('app-card-' + item.package_name);
            const card = document.getElementById(cardId);
            if (!card) return;

            card.setAttribute('data-target-version-code', String(item.version_code || 1));
            card.setAttribute('data-target-version-name', String(item.version_name || '1.0'));
            if (item.download_url) {
                card.setAttribute('data-apk-url', item.download_url);
            }
            if (item.size_mb) {
                card.setAttribute('data-apk-size', String(item.size_mb));
            }
            const verEl = card.querySelector('.badge-version');
            if (verEl && item.version_name) {
                verEl.textContent = 'v' + item.version_name;
            }
            const btnDl = card.querySelector('.btn-download');
            if (btnDl && item.download_url) {
                btnDl.onclick = function (e) {
                    e.preventDefault();
                    if (typeof window.triggerAppDownload === 'function') {
                        window.triggerAppDownload(item.name, item.download_url, Number(item.size_mb || 10));
                    } else {
                        window.open(item.download_url, '_blank');
                    }
                };
            }
        });

        // Sincronizar página de detalhe (ex.: verawatt.html)
        catalog.forEach(item => {
            const detailCard = document.getElementById('app-detail-' + item.package_name);
            if (!detailCard) return;
            detailCard.setAttribute('data-target-version-code', String(item.version_code || 1));
            detailCard.setAttribute('data-target-version-name', String(item.version_name || '1.0'));
            if (item.download_url) detailCard.setAttribute('data-apk-url', item.download_url);
            if (item.size_mb) detailCard.setAttribute('data-apk-size', String(item.size_mb));

            detailCard.querySelectorAll('.meta-stat, .spec-row').forEach(row => {
                const lbl = (row.querySelector('span')?.textContent || '').trim();
                const val = row.querySelector('strong');
                if (!val) return;
                if (lbl === 'Versão' && item.version_name) val.textContent = 'v' + item.version_name;
                if (lbl === 'Tamanho' && item.size_mb) val.textContent = '~' + item.size_mb + ' MB';
            });
            const dlBtn = detailCard.querySelector('.detail-actions .btn-download');
            if (dlBtn && item.download_url) {
                dlBtn.onclick = function (e) {
                    e.preventDefault();
                    if (typeof window.triggerAppDownload === 'function') {
                        window.triggerAppDownload(item.name, item.download_url, Number(item.size_mb || 10));
                    } else {
                        window.open(item.download_url, '_blank');
                    }
                };
                if (item.version_name && dlBtn.textContent.includes('Instalar APK')) {
                    dlBtn.lastChild.textContent = ' Instalar APK (v' + item.version_name + ')';
                }
            }
        });
    }

    function abrirModalPatchDinamico(slug) {
        const catalog = window.STOPP_DYNAMIC_CATALOG || [];
        const item = catalog.find(x => x.id === slug || x.package_name === slug);
        if (!item) return;

        let overlay = document.getElementById('stopp-dynamic-detail-modal');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'stopp-dynamic-detail-modal';
            overlay.className = 'modal-backdrop';
            overlay.style.zIndex = '9999';
            document.body.appendChild(overlay);
        }

        const patchesHtml = (item.patches || []).map(p => `
            <div style="padding:10px 12px; border-radius:10px; background:rgba(255,255,255,0.05); margin-bottom:8px;">
                <strong style="color:#a7f3d0;">${esc(String(p.release_type || 'release').toUpperCase())} v${esc(p.version_name)} (Build ${esc(p.version_code)})</strong>
                <div style="font-size:0.84rem; color:#cbd5e1; margin-top:4px;">${(p.changelog || []).map(esc).join('<br>')}</div>
            </div>
        `).join('') || '<p style="color:#94a3b8;">Sem notas de patch adicionais.</p>';

        overlay.innerHTML = `
            <div class="modal-card" style="max-width:560px; max-height:85vh; overflow:auto;">
                <div class="modal-header-app">
                    <div>
                        <h3 style="margin:0;">${esc(item.name)}</h3>
                        <small style="color:#94a3b8;">${esc(item.developer)} &middot; v${esc(item.version_name)} &middot; ${esc(item.platform).toUpperCase()}</small>
                    </div>
                    <button class="modal-close-btn" onclick="document.getElementById('stopp-dynamic-detail-modal').style.display='none'">&times;</button>
                </div>
                <p style="color:#e2e8f0; font-size:0.92rem; line-height:1.5;">${esc(item.full_desc || item.short_desc)}</p>
                ${item.source_type === 'github_foss' && item.source_repo ? `
                <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:10px 12px;border-radius:12px;background:rgba(56,189,248,0.10);border:1px solid rgba(56,189,248,0.32);margin:10px 0;">
                    <div style="font-size:0.8rem;color:#e0f2fe;line-height:1.4;">
                        <strong style="color:#38bdf8;display:block;">Open Source &middot; GitHub Releases Oficial</strong>
                        <code>${esc(item.source_repo)}</code>${item.source_license ? ' &middot; Licença ' + esc(item.source_license) : ''} &middot; APK oficial assinado pelo autor
                    </div>
                    ${safeHttpsUrl(item.web_portal_url || ('https://github.com/' + item.source_repo)) ? `<a href="${esc(safeHttpsUrl(item.web_portal_url || ('https://github.com/' + item.source_repo)))}" target="_blank" rel="noopener noreferrer" class="btn-secondary" style="padding:6px 12px;font-size:0.78rem;text-decoration:none;">Ver Código Fonte</a>` : ''}
                </div>` : ''}
                <div style="margin:14px 0;">
                    <div style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:rgba(16,185,129,0.10);border:1px solid rgba(52,211,153,0.32);margin-bottom:12px;">
                        <img src="assets/img/logo-kali-a51.jpg" alt="Kali A51" style="width:32px;height:32px;border-radius:8px;object-fit:cover;">
                        <div style="font-size:0.78rem;line-height:1.35;color:#cbd5e1;min-width:0;word-break:break-all;">
                            <strong style="color:#34d399;display:block;">Auditoria Kali A51 &middot; Pacote Verificado</strong>
                            ${(item.patches && item.patches[0] && item.patches[0].sha256) ? ('SHA-256: <code>' + esc(String(item.patches[0].sha256).slice(0, 20)) + '...</code>') : 'Integridade protegida por bina-server'}
                        </div>
                    </div>
                    <h4 style="margin:0 0 8px 0; color:#38bdf8;">Atualizações &amp; Patches</h4>
                    ${patchesHtml}
                </div>
                <div style="display:flex; gap:10px; margin-top:16px;">
                    ${(ultimoEstadoA51 && ultimoEstadoA51.lockdown && ultimoEstadoA51.lockdown.locked) ? `<span class="btn-download" style="flex:1;text-align:center;opacity:0.55;pointer-events:none;background:#7f1d1d;">Downloads suspensos (Lockdown Kali A51 🔒)</span>` : (item.download_url ? `<a href="${esc(item.download_url)}" class="btn-download" style="flex:1; text-align:center; text-decoration:none; justify-content:center;" ${item.source_type === 'github_foss' ? 'target="_blank" rel="noopener noreferrer"' : 'download'}>Transferir v${esc(item.version_name)} (${esc(item.size_mb)} MB)</a>` : '')}
                    <button type="button" class="btn-secondary" onclick="document.getElementById('stopp-dynamic-detail-modal').style.display='none'">Fechar</button>
                </div>
            </div>
        `;
        overlay.style.display = 'flex';
    }

    function renderizarNovosItensCatalogo(catalog) {
        const grid = document.querySelector('main.apps-grid.play-apps-grid');
        if (!grid) return;

        grid.querySelectorAll('.stopp-dynamic-card').forEach(el => el.remove());

        const fixos = new Set(['com.stopp.store', 'com.vera_watt', 'com.stopp.sonsofechoes']);
        catalog.forEach(item => {
            if (fixos.has(item.package_name)) return;

            const accent = esc(item.accent_color || '#10b981');
            const isPc = String(item.platform || '').toLowerCase() === 'pc';
            const iconHtml = item.icon_url
                ? `<img src="${esc(item.icon_url)}" alt="${esc(item.name)}" style="width:100%; height:100%; object-fit:cover; border-radius:16px;">`
                : `<span style="font-size:1.6rem; font-weight:800; color:#fff;">${esc((item.name || 'A').charAt(0).toUpperCase())}</span>`;

            const card = document.createElement('article');
            card.className = 'app-card play-app-card stopp-dynamic-card';
            card.id = 'app-card-' + item.package_name;
            card.setAttribute('data-package', item.package_name);
            card.setAttribute('data-target-version-code', String(item.version_code || 1));
            card.setAttribute('data-target-version-name', String(item.version_name || '1.0'));
            card.setAttribute('data-app-name', item.name);
            card.setAttribute('data-apk-url', item.download_url || '');
            card.setAttribute('data-apk-size', String(item.size_mb || 10));
            card.setAttribute('data-category', mapCategoriasAttr(item));
            card.style.setProperty('--card-accent', accent);
            card.style.setProperty('--btn-color-start', accent);
            card.style.setProperty('--btn-color-end', '#0ea5e9');

            card.innerHTML = `
                <div>
                    <div class="play-card-top-row">
                        <div class="app-icon play-squircle-icon" style="background: linear-gradient(135deg, ${accent}, #0f172a); display:flex; align-items:center; justify-content:center; padding:0; overflow:hidden;">
                            ${iconHtml}
                        </div>
                        <div class="play-card-title-col">
                            <div class="play-card-title-line">
                                <h3 class="app-title">${esc(item.name)}</h3>
                                <span class="badge-version badge-green">v${esc(item.version_name)}</span>
                            </div>
                            <div class="play-card-dev">${esc(item.developer)} &bull; ${esc(item.category)}</div>
                            <div class="play-card-rating-row">
                                <span class="play-rating-pill">${esc(item.rating || '5.0')} &#9733;</span>
                                <span class="play-meta-dot">&bull;</span>
                                <span class="play-pegi-tag">${esc(item.pegi || 'PEGI 3')}</span>
                                ${item.source_type === 'github_foss' ? `<span class="play-pegi-tag" style="background:rgba(56,189,248,0.18);color:#7dd3fc;border:1px solid rgba(56,189,248,0.35);">Open Source &middot; GitHub</span>` : ''}
                                ${item.source_type === 'github_foss' && item.source_license ? `<span class="play-pegi-tag">${esc(item.source_license)}</span>` : ''}
                            </div>
                        </div>
                    </div>
                    <p class="app-desc">${esc(item.short_desc || item.full_desc)}</p>
                    <div class="app-specs play-specs-bar">
                        <div class="spec-item"><span>Versão</span><strong>v${esc(item.version_name)}</strong></div>
                        <div class="spec-item"><span>Plataforma</span><strong>${isPc ? 'PC Windows' : esc(item.platform).toUpperCase()}</strong></div>
                        <div class="spec-item"><span>Tamanho</span><strong>~${esc(item.size_mb || 1)} MB</strong></div>
                    </div>
                </div>
                <div class="card-actions play-card-actions">
                    <button type="button" class="btn-download" data-dl-slug="${esc(item.id)}">
                        ${isPc ? 'Enviar por E-mail (PC)' : 'Instalar APK'}
                    </button>
                    <button type="button" class="btn-secondary" data-detail-slug="${esc(item.id)}">
                        Patches &amp; Notas
                    </button>
                </div>
            `;

            card.querySelector('[data-detail-slug]')?.addEventListener('click', () => abrirModalPatchDinamico(item.id));
            card.querySelector('[data-dl-slug]')?.addEventListener('click', () => {
                if (isPc && typeof window.openPcEmailDialog === 'function') {
                    window.openPcEmailDialog(item.package_name || item.id, item.name);
                    return;
                }
                if (!item.download_url) {
                    abrirModalPatchDinamico(item.id);
                    return;
                }
                if (typeof window.triggerAppDownload === 'function') {
                    window.triggerAppDownload(item.name, item.download_url, Number(item.size_mb || 10));
                } else {
                    window.open(item.download_url, '_blank');
                }
            });

            grid.appendChild(card);
        });

        const activeTab = document.querySelector('.tab-btn.active');
        const activeCat = activeTab ? activeTab.getAttribute('data-category') : 'all';
        if (activeCat && activeCat !== 'all') {
            grid.querySelectorAll('.app-card').forEach(c => {
                const cats = (c.getAttribute('data-category') || '').split(/\s+/);
                if (!cats.includes(activeCat)) {
                    c.style.display = 'none';
                } else {
                    c.style.display = 'flex';
                    c.style.opacity = '1';
                    c.style.transform = 'translateY(0)';
                }
            });
        }
    }

    function iniciarMonitorizacaoContinua() {
        carregarCatalogoDinamico(false);
        setInterval(() => carregarCatalogoDinamico(true), 25000);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && (Date.now() - ultimoLoadMs > 5000)) {
                carregarCatalogoDinamico(true);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciarMonitorizacaoContinua);
    } else {
        iniciarMonitorizacaoContinua();
    }

    // === StoppStore 3-Day Sunset Countdown (Temporal + Intl.DurationFormat) & PC Build Email <dialog> ===
    let sunsetConfig = {
        enabled: true,
        sunset_at: '2026-12-27T18:00:00Z',
        migration_title: 'A Stopp Store Web muda-se para a App Android em 3 dias',
        migration_message: 'A loja pública passa a ser exclusiva Android. Builds para PC passam a ser enviadas por e-mail e o Developer Studio continua na Web.'
    };
    let sunsetInterval = null;

    function formatarDiferencaTemporal(sunsetIso) {
        if (typeof globalThis.Temporal !== 'undefined') {
            try {
                const nowInst = Temporal.Now.instant();
                const endInst = Temporal.Instant.from(sunsetIso);
                const diffMs = endInst.epochMilliseconds - nowInst.epochMilliseconds;
                if (diffMs <= 0) return { expired: true, text: '0d 00h 00m' };
                const totalMin = Math.floor(diffMs / 60000);
                const days = Math.floor(totalMin / 1440);
                const hours = Math.floor((totalMin % 1440) / 60);
                const minutes = totalMin % 60;
                const dur = Temporal.Duration.from({ days, hours, minutes });
                if (typeof Intl !== 'undefined' && typeof Intl.DurationFormat === 'function') {
                    return { expired: false, text: dur.toLocaleString('pt-PT', { style: 'short' }) };
                }
                return { expired: false, text: `${days}d ${hours}h ${minutes}m` };
            } catch (_) {}
        }
        const diffMs = new Date(sunsetIso).getTime() - Date.now();
        if (!Number.isFinite(diffMs) || diffMs <= 0) return { expired: true, text: '0d 00h 00m' };
        const totalMin = Math.floor(diffMs / 60000);
        const days = Math.floor(totalMin / 1440);
        const hours = Math.floor((totalMin % 1440) / 60);
        const minutes = totalMin % 60;
        return { expired: false, text: `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m` };
    }

    function aplicarEstadoMigracao() {
        const banner = document.getElementById('stopp-sunset-banner');
        const portal = document.getElementById('android-exclusive-portal');
        const timerEl = document.getElementById('stopp-sunset-timer');
        const msgEl = document.getElementById('stopp-sunset-msg');
        const containerEl = document.querySelector('body > .container');
        if (!sunsetConfig || !sunsetConfig.enabled) {
            if (banner) banner.hidden = true;
            if (portal) portal.hidden = true;
            if (containerEl) containerEl.hidden = false;
            return;
        }
        const qs = new URLSearchParams(window.location.search);
        const forceMig = qs.get('preview_migration') === '1';
        const diff = formatarDiferencaTemporal(sunsetConfig.sunset_at || '2026-12-27T18:00:00Z');
        if (forceMig || diff.expired) {
            if (banner) banner.hidden = true;
            if (containerEl) containerEl.hidden = true;
            if (portal) portal.hidden = false;
            const pDesc = document.getElementById('migration-portal-desc');
            if (pDesc && sunsetConfig.migration_message) pDesc.textContent = sunsetConfig.migration_message;
        } else {
            if (portal) portal.hidden = true;
            if (containerEl) containerEl.hidden = false;
            if (banner) banner.hidden = false;
            if (timerEl) {
                timerEl.textContent = diff.text;
                timerEl.setAttribute('datetime', sunsetConfig.sunset_at || '');
            }
            if (msgEl && sunsetConfig.migration_message) msgEl.textContent = sunsetConfig.migration_message;
        }
    }

    window.atualizarBannerMigracaoWeb = function (ws) {
        if (!ws || typeof ws !== 'object') return;
        sunsetConfig = Object.assign({}, sunsetConfig, ws);
        aplicarEstadoMigracao();
    };

    function inicializarPcEmailDialog() {
        const dlg = document.getElementById('pc-email-dialog');
        const form = document.getElementById('pc-email-form');
        const emailInp = document.getElementById('pc-req-email');
        const pkgInp = document.getElementById('pc-req-pkg');
        const appNameEl = document.getElementById('pc-dlg-app-name');
        const statusEl = document.getElementById('pc-req-status');
        const submitBtn = document.getElementById('pc-req-submit');
        if (!dlg || !form || !emailInp) return;

        window.openPcEmailDialog = function (pkgOrSlug, appTitle) {
            if (pkgInp) pkgInp.value = pkgOrSlug || 'com.stopp.sonsofechoes';
            if (appNameEl) appNameEl.textContent = appTitle || 'Sons of Echoes';
            if (statusEl) {
                statusEl.hidden = true;
                statusEl.className = 'pc-status';
                statusEl.textContent = '';
            }
            const savedEmail = localStorage.getItem('stopp_last_pc_email') || '';
            if (savedEmail && !emailInp.value) emailInp.value = savedEmail;
            if (typeof dlg.showModal === 'function') dlg.showModal();
            else dlg.setAttribute('open', 'open');
        };

        const qPc = new URLSearchParams(window.location.search).get('pc_email');
        if (qPc) {
            setTimeout(() => window.openPcEmailDialog(qPc, qPc === 'com.stopp.sonsofechoes' ? 'Sons of Echoes' : qPc), 120);
        }
        document.getElementById('pc-dlg-close')?.addEventListener('click', () => dlg.close());
        document.getElementById('pc-req-cancel')?.addEventListener('click', () => dlg.close());
        dlg.addEventListener('click', (e) => {
            if (e.target === dlg) dlg.close();
        });

        emailInp.setAttribute('aria-invalid', 'false');
        emailInp.addEventListener('blur', () => {
            if (!emailInp.value) return;
            const bad = !emailInp.validity.valid;
            emailInp.setAttribute('aria-invalid', bad ? 'true' : 'false');
        });
        emailInp.addEventListener('input', () => {
            if (emailInp.validity.valid) emailInp.setAttribute('aria-invalid', 'false');
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!emailInp.checkValidity()) {
                emailInp.setAttribute('aria-invalid', 'true');
                emailInp.focus();
                return;
            }
            emailInp.setAttribute('aria-invalid', 'false');
            const emailVal = emailInp.value.trim();
            localStorage.setItem('stopp_last_pc_email', emailVal);
            if (submitBtn) submitBtn.disabled = true;
            if (statusEl) {
                statusEl.hidden = false;
                statusEl.className = 'pc-status';
                statusEl.textContent = 'A enviar link / build PC para ' + emailVal + '…';
            }
            try {
                const resp = await fetch('https://bina-server.taila8ef3d.ts.net/stoppstore-admin/api_pc_request.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        package_name: pkgInp ? pkgInp.value : 'com.stopp.sonsofechoes',
                        email: emailVal
                    })
                });
                const res = await resp.json();
                if (resp.ok && res.sucesso) {
                    statusEl.textContent = res.mensagem || ('E-mail enviado com sucesso para ' + emailVal + '!');
                } else {
                    statusEl.className = 'pc-status is-err';
                    statusEl.textContent = res.erro || 'Não foi possível enviar o e-mail agora.';
                }
            } catch (_) {
                statusEl.className = 'pc-status is-err';
                statusEl.textContent = 'Sem ligação à API Stopp Store no servidor.';
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        inicializarPcEmailDialog();
        aplicarEstadoMigracao();
        if (!sunsetInterval) sunsetInterval = setInterval(aplicarEstadoMigracao, 30000);
    });

})();

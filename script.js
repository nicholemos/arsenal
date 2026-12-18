// ============================================================
//  script.js — Lógica da Calculadora de Atributos
//  Os dados das raças estão em racas.js. Carregue racas.js ANTES.
// ============================================================

document.addEventListener('DOMContentLoaded', () => {

    const $ = id => document.getElementById(id);
    const ATTRIBUTES = ['forca', 'destreza', 'constituicao', 'inteligencia', 'sabedoria', 'carisma'];
    const racaSelect = $('raca');
    const attributeTableBody = document.querySelector('#attribute-table tbody');

    const togglePontos = $('togglePontos');
    const pontosInput = $('pontosInput');
    const salvarPontosBtn = $('salvarPontos');
    const toggleOutros = $('toggleOutrosInput');
    const pontosDisponiveisSpan = $('pontos_disponiveis');
    let basePoints = 10;

    // Poderes atualmente visíveis (base + dinâmicos) — usado pelo export
    let _currentRacialPowers = [];

    // ── CONFIG: pontos editáveis ──────────────────────────────
    function setPontosEditor(on) {
        togglePontos.checked = on;
        pontosInput.classList.toggle('hidden', !on);
        salvarPontosBtn.classList.toggle('hidden', !on);
        if (on) pontosInput.value = basePoints;
    }
    togglePontos.addEventListener('change', () => setPontosEditor(togglePontos.checked));

    salvarPontosBtn.addEventListener('click', () => {
        const v = parseInt(pontosInput.value, 10);
        if (!isNaN(v) && v >= 0) {
            basePoints = v;
            setPontosEditor(false);
            updateAll();
        } else {
            alert('Por favor, insira um valor numérico válido e não negativo.');
            pontosInput.value = basePoints;
        }
    });

    // ── CONFIG: coluna "Outros" ───────────────────────────────
    function setOutrosVisible(on) {
        toggleOutros.checked = on;
        document.querySelectorAll('.outros-col').forEach(col => col.classList.toggle('show', on));
    }
    toggleOutros.addEventListener('change', () => {
        setOutrosVisible(toggleOutros.checked);
        if (!toggleOutros.checked) { document.querySelectorAll('.attr-outros').forEach(i => i.value = 0); updateAll(); }
    });

    // ── CONFIG: modal ─────────────────────────────────────────
    // O .modal cobre a tela inteira por cima do overlay, então o clique "fora"
    // da caixa chega no próprio .modal (antes o clique no overlay nunca chegava).
    const configModal = $('configModal');
    function setConfigModal(open) {
        $('configOverlay').classList.toggle('active', open);
        configModal.classList.toggle('active', open);
        configModal.setAttribute('aria-hidden', String(!open));
    }
    $('config-button').addEventListener('click', () => setConfigModal(true));
    $('close-config-button').addEventListener('click', () => setConfigModal(false));
    configModal.addEventListener('click', e => { if (e.target === configModal) setConfigModal(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setConfigModal(false); });
    makeDraggable($('opcoes'));

    // ── POPULAR SELETOR ───────────────────────────────────────
    // As raças são agrupadas por fonte (<optgroup>) e em ordem alfabética.
    // O seletor é reconstruído a cada mudança de filtro, em vez de esconder
    // <option> com display:none (que não funciona no Safari/iOS).
    const RACE_GROUPS = [
        { type: 'base', label: 'Tormenta20' },
        { type: 'ghanor', label: 'Ghanor' },
        { type: 'ameacas', label: 'Ameaças de Arton' },
        { type: 'DHracas', label: 'Heróis de Arton' },
        { type: 'bestiario', label: 'Bestiário de Arton' },
        { type: 'dragaobrasil', label: 'Dragão Brasil' },
        { type: 'outraRaca', label: 'Outras fontes' }
    ];

    function getActiveRaceTypes() {
        const active = new Set(['base']);
        document.querySelectorAll('.race-filter:checked').forEach(cb => active.add(cb.dataset.raceType));
        return active;
    }

    // keepId: raça que deve continuar na lista mesmo fora dos filtros ativos
    // (permite carregar uma raça salva ou vinda da URL).
    function populateRaceSelect(keepId = racaSelect.value) {
        const active = getActiveRaceTypes();
        const groups = [...RACE_GROUPS];
        Object.values(RACE_DATA).forEach(r => {
            if (r.type && !groups.some(g => g.type === r.type)) groups.push({ type: r.type, label: r.type });
        });

        racaSelect.innerHTML = '';
        racaSelect.appendChild(new Option('Outros', 'outros'));

        groups.forEach(g => {
            const ids = Object.keys(RACE_DATA)
                .filter(id => RACE_DATA[id].type === g.type && (active.has(g.type) || id === keepId))
                .sort((a, b) => RACE_DATA[a].name.localeCompare(RACE_DATA[b].name, 'pt-BR'));
            if (!ids.length) return;
            const og = document.createElement('optgroup');
            og.label = g.label;
            ids.forEach(id => {
                const opt = new Option(RACE_DATA[id].name, id);
                opt.dataset.raceType = g.type;
                og.appendChild(opt);
            });
            racaSelect.appendChild(og);
        });

        racaSelect.value = keepId && RACE_DATA[keepId] ? keepId : 'outros';
    }

    // ── TABELA ───────────────────────────────────────────────
    const ICONS = { forca: '../assets/imagens/forca.png', destreza: '../assets/imagens/destreza.png', constituicao: '../assets/imagens/constituicao.png', inteligencia: '../assets/imagens/inteligencia.png', sabedoria: '../assets/imagens/sabedoria.png', carisma: '../assets/imagens/carisma.png' };

    function populateAttributeTable() {
        attributeTableBody.innerHTML = '';
        ATTRIBUTES.forEach(attr => {
            const row = document.createElement('tr');
            row.innerHTML = `
        <td><img src="${ICONS[attr]}" alt="${attr}" height="40px" width="auto"></td>
        <td style="font-weight:bold;font-size:30px;">${attr.substring(0, 3).toUpperCase()}</td>
        <td>
          <div class="attr-stepper" data-attr="${attr}">
            <button type="button" class="step-btn step-minus">-</button>
            <input type="tel" id="${attr}" class="attr-base" value="0" inputmode="numeric">
            <button type="button" class="step-btn step-plus">+</button>
          </div>
        </td>
        <td><input type="number" id="${attr}_racial" class="attr-racial" value="0" style="width:75px;" readonly></td>
        <td class="outros-col"><input type="number" id="${attr}_outros" class="attr-outros" value="0" style="width:75px;"></td>
        <td id="total_${attr}" class="total-col">0</td>`;
            attributeTableBody.appendChild(row);

            const base = row.querySelector(`#${attr}`);
            const outros = row.querySelector(`#${attr}_outros`);
            const nudge = (d) => { base.dataset.previousValue = base.value; base.value = String((parseInt(base.value || '0', 10) || 0) + d); validatePoints({ target: base }); };
            row.querySelector('.step-minus').addEventListener('click', () => nudge(-1));
            row.querySelector('.step-plus').addEventListener('click', () => nudge(+1));
            base.addEventListener('focusin', (e) => { e.target.dataset.previousValue = e.target.value; });
            base.addEventListener('input', (e) => validateMinMax(e.target));
            base.addEventListener('change', validatePoints);
            outros.addEventListener('change', updateAll);
        });
    }

    // ── VALIDAÇÃO ─────────────────────────────────────────────
    function validateMinMax(input) {
        if (input.value === '' || input.value === '-') return;
        const v = parseInt(input.value, 10);
        if (isNaN(v)) input.value = input.dataset.previousValue;
        else if (v < -1) input.value = -1;
        else if (v > 4) input.value = 4;
    }

    function validatePoints(event) {
        const input = event.target;
        let v = parseInt(input.value, 10);
        if (isNaN(v) || input.value.trim() === '') { input.value = input.dataset.previousValue; flashInvalid(input); }
        else { v = Math.max(-1, Math.min(4, v)); input.value = v; }
        if (getPointUsage().available < 0) { input.value = input.dataset.previousValue; flashInvalid(input); }
        updateAll();
    }

    function flashInvalid(el) {
        if (!el) return;
        el.classList.remove('flash-invalid'); void el.offsetWidth; el.classList.add('flash-invalid');
        setTimeout(() => el.classList.remove('flash-invalid'), 700);
    }

    // ── PONTOS ────────────────────────────────────────────────
    const costTable = { '-1': -1, '0': 0, '1': 1, '2': 2, '3': 4, '4': 7 };

    function getPointUsage() {
        let spent = 0;
        ATTRIBUTES.forEach(attr => { const v = parseInt($(attr).value, 10); if (!isNaN(v)) spent += costTable[v] ?? 0; });
        const base = togglePontos.checked ? (parseInt(pontosInput.value, 10) || basePoints) : basePoints;
        return { base, spent, available: base - spent };
    }

    function updateAll() { updateTotals(); updateAvailablePoints(); saveState(); }

    function updateTotals() {
        ATTRIBUTES.forEach(attr => {
            const b = parseInt($(attr).value) || 0;
            const r = parseInt($(`${attr}_racial`).value) || 0;
            const o = parseInt($(`${attr}_outros`).value) || 0;
            $(`total_${attr}`).textContent = b + r + o;
        });
    }

    function updateAvailablePoints() {
        const { base, spent, available } = getPointUsage();
        pontosDisponiveisSpan.textContent = available;
        pontosDisponiveisSpan.style.color = available < 0 ? '#b00000' : '';
        $('pontos_total').textContent = base;
        $('pontos_gastos').textContent = spent;
        if (available < 0) { pontosDisponiveisSpan.classList.remove('points-pulse'); void pontosDisponiveisSpan.offsetWidth; pontosDisponiveisSpan.classList.add('points-pulse'); }
    }

    // ── APLICAR ATRIBUTOS RACIAIS ─────────────────────────────
    // Bônus fixos da última aplicação (null = nenhuma escolha livre a preservar).
    // Zerado a cada troca de raça em handleRaceChange.
    let _racialChoiceBase = null;

    // Aplica os bônus da raça preservando os +1 livres que o jogador já
    // distribuiu. Antes, marcar uma bênção/mutação/herança (Kallyanach, Osteon,
    // Vampiro, Yidishan, Golem Mashin...) zerava as escolhas de atributo.
    function applyRaceAttributes(attrs, isChoice, choiceCount, lockedAttrs = [], maxPerAttr = 1) {
        attrs = attrs || {};
        lockedAttrs = lockedAttrs || [];
        maxPerAttr = maxPerAttr || 1;

        const extras = {};
        if (isChoice && _racialChoiceBase) {
            ATTRIBUTES.forEach(a => {
                const el = $(`${a}_racial`);
                const diff = (parseInt(el?.value, 10) || 0) - (_racialChoiceBase[a] || 0);
                if (diff > 0) extras[a] = Math.min(diff, maxPerAttr);
            });
        }

        applyRaceAttributesRaw(attrs, isChoice, choiceCount, lockedAttrs, maxPerAttr);
        _racialChoiceBase = isChoice ? { ...attrs } : null;

        let restante = choiceCount || 0;
        Object.entries(extras).forEach(([a, d]) => {
            if (lockedAttrs.includes(a) || restante <= 0) return;
            const v = Math.min(d, restante);
            restante -= v;
            const el = $(`${a}_racial`);
            if (!el) return;
            el.dataset.previousValue = String(attrs[a] || 0);
            el.value = (attrs[a] || 0) + v;
            el.dispatchEvent(new Event('change')); // recalcula pontos e caixas cinzas
        });
    }

    function applyRaceAttributesRaw(attrs, isChoice, choiceCount, lockedAttrs = [], maxPerAttr = 1) {
        // 1. Reseta e limpa todos os inputs raciais antes de aplicar a nova raça
        document.querySelectorAll('input.attr-racial').forEach(input => {
            const newEl = input.cloneNode(true);
            input.parentNode.replaceChild(newEl, input);
            const attrName = newEl.id.replace('_racial', '');

            newEl.value = attrs[attrName] || 0;
            newEl.readOnly = true;
            newEl.disabled = true;
            newEl.classList.remove('disabled'); // Limpa classe de bloqueio
            newEl.min = '';
            newEl.max = '';
        });

        if (!isChoice) return;

        const editables = document.querySelectorAll('input.attr-racial');
        // Quantos +1 livres já foram distribuídos acima dos bônus fixos
        const spentChoice = () => Array.from(editables).reduce((sum, i) => {
            const base = attrs[i.id.replace('_racial', '')] || 0;
            const v = parseInt(i.value, 10);
            return sum + ((isNaN(v) ? base : v) - base);
        }, 0);

        editables.forEach(input => {
            const attrName = input.id.replace('_racial', '');

            // Se o atributo for travado (como o Carisma do Yidishan/Meio-Elfo), ignora
            if (lockedAttrs.includes(attrName)) return;

            const baseValRaca = attrs[attrName] || 0;
            input.disabled = false;
            input.readOnly = false;
            input.min = String(baseValRaca);
            input.max = String(baseValRaca + maxPerAttr);

            // Armazena valor para validação de estouro de pontos
            input.addEventListener('focusin', e => {
                e.target.dataset.previousValue = e.target.value;
            });

            input.addEventListener('change', e => {
                const inp = e.target;
                const min = parseInt(inp.min, 10), max = parseInt(inp.max, 10);
                let v = parseInt(inp.value, 10);

                // Validação de limites individuais do input
                if (isNaN(v) || v < min) v = min;
                else if (v > max) v = max;
                inp.value = v;

                // Se estourar o limite de pontos da raça, desfaz a alteração
                if (spentChoice() > choiceCount) {
                    alert(`Você só pode distribuir ${choiceCount} pontos!`);
                    inp.value = inp.dataset.previousValue || min;
                } else {
                    inp.dataset.previousValue = inp.value;
                }

                // Caixas cinzas: com os pontos esgotados, só ficam liberados os
                // campos que já receberam ponto (para permitir reduzir).
                const esgotado = spentChoice() >= choiceCount;
                editables.forEach(i => {
                    const currentAttr = i.id.replace('_racial', '');
                    if (lockedAttrs.includes(currentAttr)) return;
                    const bloquear = esgotado && (parseInt(i.value, 10) || 0) === (attrs[currentAttr] || 0);
                    i.classList.toggle('disabled', bloquear);
                    i.disabled = bloquear;
                });

                updateAll(); // Atualiza os totais da tabela e pontos de compra
            });
        });
    }

    // ── RENDERIZAR PODERES RACIAIS (sanfona) ──────────────────
    // race.racialPowers = poderes base (fixos)
    // dynamicPowers = poderes das seleções do usuário (Golem, Aberrante, etc.)
    let _lastRacialRender = { race: null, dynamicPowers: [] };

    function appendPowerFold(power, container) {
        if (power.desc && power.desc.trim() !== '') {
            const d = document.createElement('details');
            d.className = 'fold';
            d.innerHTML = `<summary class="fold-summary">${power.name}<span class="fold-hint">ver descrição</span></summary><div class="fold-body">${power.desc}</div>`;
            container.appendChild(d);
        } else {
            const p = document.createElement('p');
            p.className = 'racial-power-name';
            p.textContent = power.name;
            container.appendChild(p);
        }
    }

    function renderRacialPowers(race, dynamicPowers = []) {
        const list = $('racial-powers-list');
        const curseList = $('licantropia-powers-list');
        if (!list) return;
        _lastRacialRender = { race, dynamicPowers };
        list.innerHTML = '';
        if (curseList) curseList.innerHTML = '';

        // Nomes dos poderes dinâmicos (para esconder duplicatas)
        const dynamicNames = new Set(dynamicPowers.map(p => p.name.split(' (')[0]));

        // Filtrar poderes estáticos que não devem aparecer quando há dinâmico
        const staticPowers = (race?.racialPowers || []).filter(p => !dynamicNames.has(p.name));

        // Poderes próprios da raça (aparecem antes da Maldição da Licantropia)
        const racePowers = [...staticPowers, ...dynamicPowers];
        racePowers.forEach(power => appendPowerFold(power, list));

        // Poderes concedidos pela Maldição da Licantropia (aparecem após a Maldição da Licantropia)
        const cursePowers = getLicantropiaCursePowers();
        if (curseList && cursePowers.length > 0) {
            cursePowers.forEach(power => appendPowerFold(power, curseList));
        }

        const all = [...racePowers, ...cursePowers];
        _currentRacialPowers = all; // guarda para export

        // Mostra/esconde seletores de magia condicionais (ex.: bênção feérica,
        // herança coruja do Moreau) conforme o estado atual da interface.
        syncRaceSpellPicks(race);
    }

    // ── MAGIAS RACIAIS (seletores) ────────────────────────────
    // Várias raças concedem magias à escolha. Estes helpers montam os <select>
    // a partir do SPELLS_DB (../grimorio/spells_db.js) e a exportação para a
    // ficha reaproveita o formato de t20SheetData.spells.list.
    // Configuração por raça (RACE_DATA.<raça>.spellPicks):
    //   { id, label, count, circle, type, school, names }
    const SPELL_PM_COST = { 1: 1, 2: 3, 3: 6, 4: 10, 5: 15 };

    function _spellNorm(t) {
        return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    }
    function _spellEsc(t) {
        return String(t == null ? '' : t)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function getSpellPool(cfg = {}) {
        if (typeof SPELLS_DB === 'undefined' || !Array.isArray(SPELLS_DB)) return [];
        let nomes = cfg.names;
        if (typeof nomes === 'function') {
            try { nomes = nomes(); } catch (e) { nomes = []; }
            if (!Array.isArray(nomes) || !nomes.length) return []; // lista dinâmica vazia
        }
        if (Array.isArray(nomes) && nomes.length) {
            const byName = new Map();
            SPELLS_DB.forEach(m => { if (m && m.n) byName.set(_spellNorm(m.n), m); });
            return nomes.map(n => byName.get(_spellNorm(n))).filter(Boolean);
        }
        const vistos = new Set();
        return SPELLS_DB.filter(m => {
            if (!m || !m.n) return false;
            if (cfg.circle && m.c !== cfg.circle) return false;
            if (cfg.type && _spellNorm(m.t) !== _spellNorm(cfg.type)) return false;
            if (cfg.school && _spellNorm(m.e) !== _spellNorm(cfg.school)) return false;
            const k = _spellNorm(m.n);
            if (vistos.has(k)) return false;
            vistos.add(k);
            return true;
        }).sort((a, b) => a.n.localeCompare(b.n, 'pt-BR'));
    }
    function spellOptionsHtml(cfg, selected, outros) {
        const pool = getSpellPool(cfg);
        if (!pool.length) return '<option value="">(Banco de magias não carregado)</option>';
        const sel = _spellNorm(selected);
        const bloq = new Set((outros || []).map(_spellNorm));
        let html = '<option value="">Escolha uma magia...</option>';
        html += pool.map(m => {
            const k = _spellNorm(m.n);
            const disabled = (k !== sel && bloq.has(k)) ? ' disabled' : '';
            return `<option value="${_spellEsc(m.n)}"${k === sel ? ' selected' : ''}${disabled}>${_spellEsc(m.n)}</option>`;
        }).join('');
        return html;
    }
    // Impede escolher a mesma magia em dois seletores do mesmo grupo
    function refreshSpellPickLocks(pickId) {
        const sels = Array.from(document.querySelectorAll(`#race-specific-options select[data-spell-pick="${pickId}"]`));
        const escolhidas = new Set(sels.map(s => _spellNorm(s.value)).filter(Boolean));
        sels.forEach(sel => {
            const atual = _spellNorm(sel.value);
            Array.from(sel.options).forEach(opt => {
                if (!opt.value) return;
                const k = _spellNorm(opt.value);
                opt.disabled = (k !== atual && escolhidas.has(k));
            });
        });
    }
    function spellPickerFieldHtml(cfg, opts = {}) {
        const count = Math.max(1, parseInt(cfg.count, 10) || 1);
        const hidden = opts.hidden ? ' hidden' : '';
        return `<div class="race-spell-pick${hidden}" id="wrap-${_spellEsc(cfg.id)}" style="margin-top:8px">
            ${Array.from({ length: count }, (_, i) => {
            const id = `spell-${cfg.id}${count > 1 ? '-' + (i + 1) : ''}`;
            const label = count > 1 ? `${cfg.label} (${i + 1}/${count})` : cfg.label;
            return `<div style="margin-bottom:6px">
                    <label for="${_spellEsc(id)}">${_spellEsc(label)}:</label>
                    <select class="race-spell-select" id="${_spellEsc(id)}" data-spell-pick="${_spellEsc(cfg.id)}" data-spell-index="${i}">
                        ${spellOptionsHtml(cfg, '', [])}
                    </select>
                </div>`;
        }).join('')}
        </div>`;
    }
    function initSpellPicker(pickId) {
        const wrap = $(`wrap-${pickId}`);
        if (!wrap) return;
        wrap.querySelectorAll('select.race-spell-select').forEach(sel => {
            if (sel.dataset.spellBound) return;
            sel.dataset.spellBound = '1';
            sel.addEventListener('change', () => { refreshSpellPickLocks(pickId); updateAll(); });
        });
        refreshSpellPickLocks(pickId);
    }
    // Reconstrói as opções de um seletor cuja lista depende de outra escolha
    // (ex.: Natureza Elemental da Medusa Dracônica).
    function refreshSpellPickerPool(pickId) {
        const race = RACE_DATA[racaSelect.value];
        const cfg = race && Array.isArray(race.spellPicks)
            ? race.spellPicks.find(p => p.id === pickId)
            : null;
        const wrap = $(`wrap-${pickId}`);
        if (!cfg || !wrap) return;
        wrap.querySelectorAll('select.race-spell-select').forEach(sel => {
            const atual = sel.value;
            sel.innerHTML = spellOptionsHtml(cfg, atual, []);
            sel.value = atual;
        });
        refreshSpellPickLocks(pickId);
    }
    function setSpellPickerVisible(pickId, on) {
        const wrap = $(`wrap-${pickId}`);
        if (!wrap) return;
        wrap.classList.toggle('hidden', !on);
        if (!on) wrap.querySelectorAll('select.race-spell-select').forEach(s => { s.value = ''; });
        refreshSpellPickLocks(pickId);
    }
    function renderRaceSpellPicks(container, race) {
        if (!container || !race || !Array.isArray(race.spellPicks)) return;
        race.spellPicks.forEach(cfg => {
            const tmp = document.createElement('div');
            tmp.innerHTML = spellPickerFieldHtml(cfg, cfg.when ? { hidden: true } : {});
            const field = tmp.firstElementChild;
            if (!field) return;
            container.appendChild(field);
            initSpellPicker(cfg.id);
        });
        syncRaceSpellPicks(race);
    }
    // Avalia as condições de exibição dos seletores de magia da raça atual.
    function syncRaceSpellPicks(race) {
        if (!race || !Array.isArray(race.spellPicks)) return;
        race.spellPicks.forEach(cfg => {
            let visivel = true;
            if (typeof cfg.when === 'function') {
                try { visivel = !!cfg.when(); } catch (e) { visivel = false; }
            }
            setSpellPickerVisible(cfg.id, visivel);
        });
    }
    function _spellSheetItem(nome) {
        if (typeof SPELLS_DB === 'undefined' || !Array.isArray(SPELLS_DB)) return null;
        const m = SPELLS_DB.find(x => x && _spellNorm(x.n) === _spellNorm(nome));
        if (!m) return null;
        let desc = m.desc || '';
        if (Array.isArray(m.aprimoramentos) && m.aprimoramentos.length) {
            desc += '\n\n--- APRIMORAMENTOS ---';
            m.aprimoramentos.forEach(a => { desc += `\n• +${a.cost} PM: ${a.desc}`; });
        }
        return {
            circle: m.c,
            name: m.n,
            pm: SPELL_PM_COST[m.c] != null ? SPELL_PM_COST[m.c] : '',
            school: m.e || '',
            exec: m.ex || '',
            range: m.a || '',
            target: m.al || '',
            dur: m.d || '',
            res: m.r || '',
            desc
        };
    }
    function collectRaceSpellItems() {
        const sels = Array.from(document.querySelectorAll('#race-specific-options select.race-spell-select'));
        const nomes = [];
        sels.forEach(sel => {
            const wrap = sel.closest('.race-spell-pick');
            if (wrap && wrap.classList.contains('hidden')) return; // escolha condicional desativada
            const v = (sel.value || '').trim();
            if (!v) return;
            if (!nomes.some(n => _spellNorm(n) === _spellNorm(v))) nomes.push(v);
        });
        return nomes.map(_spellSheetItem).filter(Boolean);
    }
    // Acrescenta/atualiza as magias raciais escolhidas em t20SheetData.spells.list.
    // Remove apenas as que a própria calculadora adicionou em um envio anterior.
    function mergeRaceSpellsIntoSheet(fichaData) {
        const items = collectRaceSpellItems();
        const novos = new Set(items.map(i => _spellNorm(i.name)));
        let anteriores = [];
        try { anteriores = JSON.parse(localStorage.getItem('t20CalcRaceSpells') || '[]'); } catch (e) { anteriores = []; }
        anteriores = (anteriores || []).map(_spellNorm);
        if (!fichaData.spells || typeof fichaData.spells !== 'object') {
            fichaData.spells = { config: { attr: 'CAR', powers: '', items: '', other: '' }, list: [] };
        }
        if (!Array.isArray(fichaData.spells.list)) fichaData.spells.list = [];
        fichaData.spells.list = fichaData.spells.list.filter(sp => {
            const k = _spellNorm(sp && sp.name);
            return !(anteriores.includes(k) && !novos.has(k));
        });
        items.forEach(item => {
            const idx = fichaData.spells.list.findIndex(sp => _spellNorm(sp && sp.name) === _spellNorm(item.name));
            if (idx >= 0) fichaData.spells.list[idx] = Object.assign({}, fichaData.spells.list[idx], item);
            else fichaData.spells.list.push(item);
        });
        localStorage.setItem('t20CalcRaceSpells', JSON.stringify(items.map(i => i.name)));
        return items.length;
    }
    // Usado pela Medusa Dracônica (racas_dragaobrasil.js)
    window.refreshSpellPickerPool = refreshSpellPickerPool;

    // Liga os botões "?" que mostram/escondem a descrição de cada opção
    function bindDescToggles(root, prefix) {
        root.querySelectorAll('.bencao-desc-toggle').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                $(prefix + btn.dataset.toggle)?.classList.toggle('active');
            });
        });
    }

    // Item de checklist com botão "?" de descrição (bênçãos, mutações, talentos...)
    function descCheckItemHtml({ cls, key, name, desc, descPrefix, inputId }) {
        return `
                <div class="bencao-item">
                    <label class="check">
                        <input type="checkbox" class="${cls}"${inputId ? ` id="${inputId}"` : ''} data-key="${key}" value="${key}">
                        <span>${name}</span>
                        <span class="bencao-desc-toggle" data-toggle="${key}" title="Ver descrição">?</span>
                    </label>
                    <div class="bencao-desc-body" id="${descPrefix}${key}">${desc || ''}</div>
                </div>`;
    }

    // ── TROCA DE RAÇA ─────────────────────────────────────────
    function handleRaceChange() {
        const raceId = racaSelect.value;
        const race = RACE_DATA[raceId];
        const customUI = $('race-specific-options');
        const table = $('attribute-table');
        ['race-specific-options', 'licantropia-container', 'licantropia-powers-list', 'racial-powers-list', 'bonusMessage']
            .forEach(id => { $(id).innerHTML = ''; });
        table.style.background = '';
        _currentRacialPowers = [];
        _racialChoiceBase = null; // raça nova: não herda escolhas da anterior

        if (!race) { applyRaceAttributes({}, false, 0); updateAll(); return; }

        // bonusMessage mostra APENAS bônus de atributos
        $('bonusMessage').innerHTML = race.bonusMessage || '';
        if (race.imageUrl) {
            table.style.background = `url('${race.imageUrl}') no-repeat center center`;
            table.style.backgroundSize = '75% auto';
        }

        if (race.createCustomUi) race.createCustomUi(customUI);
        renderRaceSpellPicks(customUI, race);

        // Raças humanoides (e Humano) podem contrair a maldição da licantropia (quando Dragão Brasil ou Bestiário estiverem ativos).
        // Fica em licantropia-container (abaixo de racial-powers-list) para ser sempre o último poder.
        if (canContractLicantropia(raceId)) appendLicantropiaOverlay($('licantropia-container'));

        const updateFn = getRaceUpdater(raceId);
        if (updateFn) {
            updateFn();
        } else {
            applyRaceDefaults(race);
            renderRacialPowers(race);
        }
        updateAll();
    }

    // ── SURAGEL ───────────────────────────────────────────────
    function createSuragelUi(container) {
        const herancaOptions = Object.keys(SURAGEL_HERANCAS).map(k => `<option value="${k}">${k}</option>`).join('');
        container.innerHTML = `
        <div class="checklist" style="margin-top:10px">
            <label class="check"><input type="checkbox" id="suragel-variante"><span>Suragel Variante (Deuses de Arton)</span></label>
        </div>
        <div id="suragel-heranca-container" class="hidden mt-2">
            <label class="field-label" for="suragel-heranca" style="display:block;margin:8px 0 6px">
                <span class="section-title" style="font-size:18px">Herança</span>
            </label>
            <select id="suragel-heranca">${herancaOptions}</select>
        </div><br>`;
        container.querySelector('#suragel-variante').addEventListener('change', updateSuragelAttributes);
        container.querySelector('#suragel-heranca').addEventListener('change', updateSuragelAttributes);
    }

    // Atalho para raças cujos atributos vêm direto de RACE_DATA
    function applyRaceDefaults(race, attrs = race.attributes) {
        applyRaceAttributes(attrs, race.isChoice, race.choiceCount, race.lockedChoiceAttributes, race.maxChoicePerAttribute);
    }

    function updateSuragelAttributes() {
        const raceId = racaSelect.value;
        const race = RACE_DATA[raceId];
        if (raceId !== 'aggelus' && raceId !== 'sulfure') return;

        const isVariante = $('suragel-variante')?.checked;
        $('suragel-heranca-container').classList.toggle('hidden', !isVariante);
        $('bonusMessage').innerHTML = race.bonusMessage || '';

        let currentAttrs = { ...race.attributes };
        let basePowers = race.racialPowers;
        const dynamicPowers = [];

        if (isVariante) {
            // A variante troca Luz Sagrada / Sombras Profanas pela herança escolhida
            basePowers = basePowers.filter(p => p.name !== 'Luz Sagrada' && p.name !== 'Sombras Profanas');
            const herancaKey = $('suragel-heranca')?.value;
            const herancaData = SURAGEL_HERANCAS[herancaKey];
            if (herancaData) {
                dynamicPowers.push({ name: `Herança de ${herancaKey}`, desc: herancaData.description });
                if (herancaData.action) currentAttrs = herancaData.action(currentAttrs);
            }
        }

        applyRaceDefaults(race, currentAttrs);
        renderRacialPowers({ ...race, racialPowers: basePowers }, dynamicPowers);
        updateAll();
    }

    // ── VAMPIRO ────────────────────────────────────────────────
    // Raças herdáveis por "Resquícios da Outra Vida" que têm uma lista de
    // escolhas própria (checklist "Escolha até 2"). As demais usam
    // getInheritablePowerConfig (racas.js).
    const VAMPIRO_RESQUICIOS_CHECKLIST = {
        kallyanach: {
            power: 'bencao', title: 'Bênçãos de Kallyadranoch', herda: 'a bênção',
            db: () => typeof KALLYANACH_BENCAOS !== 'undefined' ? KALLYANACH_BENCAOS : null,
            vazio: r => `Você herda a habilidade "Bênção de Kallyadranoch" da raça ${r} e seu tamanho (Médio). Escolha até 2 bênçãos.`
        },
        kobold: {
            power: 'talentos', title: 'Talentos do Bando', herda: 'o talento',
            db: () => typeof KOBOLD_TALENTS !== 'undefined' ? KOBOLD_TALENTS : null,
            tamanho: ids => ids.includes('amontoados') ? 'Grande' : 'Médio',
            vazio: r => `Você herda a habilidade "Talentos do Bando" da raça ${r} e seu tamanho (Médio). Escolha até 2 talentos.`
        },
        aberrant: {
            power: 'mutacao', title: 'Mutações', herda: 'a mutação', sempre: true,
            db: () => typeof ABERRANT_MUTATIONS !== 'undefined' ? ABERRANT_MUTATIONS : null,
            vazio: r => `Você herda mutações da raça ${r} e seu tamanho (Médio). Escolha até 2 mutações.`
        }
    };
    const KALLYANACH_ELEMENTOS = ['Ácido', 'Eletricidade', 'Fogo', 'Frio', 'Luz', 'Trevas'];
    const checkedVampiroMuts = () => Array.from(document.querySelectorAll('.vampiro-mut:checked')).map(cb => cb.value);
    const optionsHtml = list => '<option value="">Selecione</option>' + list.map(([v, t, sel]) => `<option value="${v}"${sel ? ' selected' : ''}>${t}</option>`).join('');

    function createVampiroUi(container) {
        if (typeof VAMPIRO_BENCAOS === 'undefined') return;

        const humanoidRaces = Object.entries(RACE_DATA)
            .filter(([key, r]) => (r.raca === 'Humanoide' || r.raca === 'Monstro') && key !== 'vampiro')
            .map(([key, r]) => `<option value="${key}">${r.name}</option>`)
            .join('');

        container.innerHTML = `
        <details class="fold" style="margin-top:12px">
            <summary class="fold-summary">Bênção Vampírica <span class="fold-hint">Escolha 1</span></summary>
            <div class="checklist fold-body">
            <p style="margin:0 0 8px">Escolha um dos poderes a seguir. Você pode escolher outros desses poderes no lugar de poderes de classe.</p>
            ${Object.entries(VAMPIRO_BENCAOS).map(([key, b]) => descCheckItemHtml({ cls: 'vampiro-bencao', key, name: b.name, desc: b.desc, descPrefix: 'desc-vampiro-' })).join('')}
            </div>
        </details>
        <details class="fold" style="margin-top:12px">
            <summary class="fold-summary">Resquícios da Outra Vida <span class="fold-hint">ver descrição</span></summary>
            <div class="fold-body">
                <p style="margin:0 0 8px">Torna-se treinado em uma perícia ou recebe um poder geral. Como alternativa, pode herdar uma raça humanoide ou monstro.</p>
                <label class="check" style="margin-bottom:8px">
                    <input type="checkbox" id="vampiro-resquicios">
                    <span>Herdar raça humanoide ou monstro</span>
                </label>
                <div id="vampiro-race-select" class="hidden" style="margin-bottom:8px">
                    <label for="vampiro-race">Raça:</label>
                    <select id="vampiro-race">
                        <option value="">Selecione</option>
                        ${humanoidRaces}
                    </select>
                </div>
                <div id="vampiro-power-select" class="hidden" style="margin-bottom:8px">
                    <label for="vampiro-power">Poder Herdado:</label>
                    <select id="vampiro-power"><option value="">Selecione</option></select>
                </div>
                <div id="vampiro-subpower-select" class="hidden" style="margin-bottom:8px">
                    <label for="vampiro-subpower" id="vampiro-subpower-label">Opção:</label>
                    <select id="vampiro-subpower"><option value="">Selecione</option></select>
                </div>
                <div id="vampiro-power-checklist" class="hidden" style="margin-bottom:8px">
                    <label><b id="vampiro-checklist-label">Poderes Herdados</b> <span class="fold-hint" id="vampiro-checklist-hint">Escolha até 1</span></label>
                    <div id="vampiro-mutation-container" class="checklist"></div>
                </div>
                <div id="vampiro-resquicios-info" class="hidden" style="margin-top:8px;padding:10px;background:rgba(0,0,0,0.2);border-radius:6px;font-size:13px;color:var(--text-secondary)"></div>
            </div>
        </details>`;

        bindDescToggles(container, 'desc-vampiro-');

        // Bênção vampírica: só uma marcada por vez
        container.querySelectorAll('.vampiro-bencao').forEach(cb => {
            cb.addEventListener('change', () => {
                if (cb.checked) container.querySelectorAll('.vampiro-bencao').forEach(o => { if (o !== cb) o.checked = false; });
                updateVampiroAttributes();
            });
        });

        const powerSelect = $('vampiro-power');
        const subpowerSelect = $('vampiro-subpower');
        const checklistContainer = $('vampiro-mutation-container');
        const show = (id, on) => $(id).classList.toggle('hidden', !on);

        const hideChecklist = () => { show('vampiro-power-checklist', false); checklistContainer.innerHTML = ''; };
        const hideSubpower = () => { show('vampiro-subpower-select', false); subpowerSelect.innerHTML = optionsHtml([]); };

        // options: [{ id, name, desc }]
        const renderChecklist = (options, maxSelect, title) => {
            $('vampiro-checklist-label').textContent = title;
            $('vampiro-checklist-hint').textContent = `Escolha até ${maxSelect}`;
            checklistContainer.innerHTML = options.map(o =>
                descCheckItemHtml({ cls: 'vampiro-mut', key: o.id, name: o.name, desc: o.desc, descPrefix: 'desc-vampiro-mut-', inputId: `vampiro-mut-${o.id}` })
            ).join('');
            bindDescToggles(checklistContainer, 'desc-vampiro-mut-');
            checklistContainer.querySelectorAll('.vampiro-mut').forEach(cb => {
                cb.addEventListener('change', () => {
                    if (checklistContainer.querySelectorAll('.vampiro-mut:checked').length > maxSelect) {
                        alert(`Você só pode escolher até ${maxSelect} ${maxSelect === 1 ? 'poder' : 'poderes'}!`);
                        cb.checked = false;
                    }
                    updateVampiroAttributes();
                });
            });
            show('vampiro-power-checklist', true);
        };

        const renderSpecialChecklist = (cfg) => {
            const db = cfg.db();
            if (db) renderChecklist(Object.entries(db).map(([id, x]) => ({ id, name: x.name, desc: x.desc || '' })), 2, cfg.title);
        };

        // Troca do "Poder Herdado" (só as raças com escolhas próprias reagem aqui)
        const onVampiroPowerChange = () => {
            const raceKey = $('vampiro-race')?.value;
            const powerVal = powerSelect.value;
            hideSubpower();
            hideChecklist();

            const cfg = VAMPIRO_RESQUICIOS_CHECKLIST[raceKey];
            if (raceKey === 'kallyanach' && powerVal === 'heranca') {
                $('vampiro-subpower-label').textContent = 'Tipo da Herança:';
                subpowerSelect.innerHTML = optionsHtml(KALLYANACH_ELEMENTOS.map(el => [el, `${el} (RD 5)`]));
                show('vampiro-subpower-select', true);
            } else if (cfg && powerVal === cfg.power) {
                renderSpecialChecklist(cfg);
            }
            updateVampiroAttributes();
        };

        // Troca da raça herdada: monta as opções de poder
        const populateVampiroPowers = () => {
            const raceKey = $('vampiro-race')?.value;
            const race = raceKey ? RACE_DATA[raceKey] : null;
            powerSelect.innerHTML = optionsHtml([]);
            show('vampiro-power-select', false);
            hideSubpower();
            hideChecklist();
            if (!race) return;

            if (raceKey === 'kallyanach') {
                powerSelect.innerHTML = optionsHtml([['heranca', 'Herança Dracônica'], ['bencao', 'Bênção de Kallyadranoch (Escolha 2)']]);
            } else if (raceKey === 'kobold') {
                powerSelect.innerHTML = optionsHtml([
                    ...(race.racialPowers || []).map((p, i) => [`base_${i}`, p.name]),
                    ['talentos', 'Talentos do Bando (Escolha 2)']
                ]);
            } else if (raceKey === 'aberrant') {
                powerSelect.innerHTML = optionsHtml([['mutacao', 'Mutação (Escolha 2)', true]]);
                renderSpecialChecklist(VAMPIRO_RESQUICIOS_CHECKLIST.aberrant);
            } else {
                const config = getInheritablePowerConfig(race);
                if (!config) return;
                if (config.type === 'checklist') {
                    const max = config.maxSelect || 1;
                    renderChecklist(config.options, max, 'Poderes Herdados');
                    return;
                }
                powerSelect.innerHTML = optionsHtml(config.options.map((p, i) => [i, p.name]));
            }
            show('vampiro-power-select', true);
        };

        $('vampiro-resquicios').addEventListener('change', (e) => {
            show('vampiro-race-select', e.target.checked);
            show('vampiro-power-select', false);
            show('vampiro-subpower-select', false);
            show('vampiro-power-checklist', false);
            updateVampiroAttributes();
        });
        $('vampiro-race').addEventListener('change', () => { populateVampiroPowers(); updateVampiroAttributes(); });
        powerSelect.addEventListener('change', onVampiroPowerChange);
        subpowerSelect.addEventListener('change', updateVampiroAttributes);
    }

    // Poderes gerados por "Resquícios da Outra Vida"
    function getVampiroResquiciosPowers() {
        if (!$('vampiro-resquicios')?.checked) return [];
        const raceKey = $('vampiro-race')?.value;
        const selectedRace = raceKey ? RACE_DATA[raceKey] : null;
        if (!selectedRace) {
            return [{
                name: 'Resquícios da Outra Vida',
                desc: 'Você se torna treinado em uma perícia ou recebe um poder geral. Alternativamente, pode herdar uma raça humanoide ou monstro.'
            }];
        }

        const nome = selectedRace.name;
        const titulo = `Resquícios da Outra Vida (${nome})`;
        const herda = (oque, tamanho, desc) => `Você herda ${oque} da raça ${nome} e seu tamanho (${tamanho}).${desc !== undefined ? ' ' + desc : ''}`;
        const generico = [{ name: titulo, desc: herda('uma habilidade', 'Médio') }];
        const powerVal = $('vampiro-power')?.value;

        const cfg = VAMPIRO_RESQUICIOS_CHECKLIST[raceKey];
        if (cfg) {
            if (cfg.sempre || powerVal === cfg.power) {
                const ids = checkedVampiroMuts();
                if (!ids.length) return [{ name: titulo, desc: cfg.vazio(nome) }];
                const db = cfg.db() || {};
                const tamanho = cfg.tamanho ? cfg.tamanho(ids) : 'Médio';
                return ids.map(id => db[id]).filter(Boolean).map(x => ({
                    name: `Resquícios da Outra Vida: ${x.name}`,
                    desc: herda(`${cfg.herda} "${x.name}"`, tamanho, x.desc || '')
                }));
            }
            if (raceKey === 'kallyanach' && powerVal === 'heranca') {
                const el = $('vampiro-subpower')?.value;
                return [{
                    name: titulo,
                    desc: el
                        ? herda(`a habilidade "Herança Dracônica (${el})"`, 'Médio', `Você é uma criatura do tipo monstro e recebe redução 5 contra dano de ${el.toLowerCase()}.`)
                        : herda('a habilidade "Herança Dracônica"', 'Médio', 'Escolha um tipo de energia.')
                }];
            }
            if (raceKey === 'kobold' && powerVal?.startsWith('base_')) {
                const p = selectedRace.racialPowers[parseInt(powerVal.replace('base_', ''), 10)];
                return p ? [{ name: titulo, desc: herda(`a habilidade "${p.name}"`, 'Médio', p.desc || '') }] : [];
            }
            return generico;
        }

        const config = getInheritablePowerConfig(selectedRace);
        if (!config) return [];
        if (config.type === 'checklist') {
            const ids = checkedVampiroMuts();
            const first = ids.length ? config.options.find(o => o.id === ids[0]) : null;
            const tamanho = getInheritedTamanho(raceKey, first);
            if (!ids.length) return [{ name: titulo, desc: herda('habilidades', tamanho) }];
            return ids.map(id => {
                const opt = config.options.find(o => o.id === id);
                return { name: titulo, desc: herda(`a habilidade "${opt.name}"`, tamanho, opt.desc) };
            });
        }
        const idx = $('vampiro-power')?.value;
        const power = idx !== '' ? config.options[parseInt(idx, 10)] : null;
        const tamanho = getInheritedTamanho(raceKey, power);
        return [{ name: titulo, desc: power ? herda(`a habilidade "${power.name}"`, tamanho, power.desc) : herda('uma habilidade', tamanho) }];
    }

    function updateVampiroAttributes() {
        if (racaSelect.value !== 'vampiro') return;
        const race = RACE_DATA.vampiro;
        applyRaceDefaults(race);

        const bencaos = Array.from(document.querySelectorAll('.vampiro-bencao:checked'))
            .map(cb => VAMPIRO_BENCAOS[cb.dataset.key]).filter(Boolean)
            .map(b => ({ name: b.name, desc: b.desc }));
        const resquicios = getVampiroResquiciosPowers();

        // Mostra a descrição do poder herdado dentro do fold
        const info = $('vampiro-resquicios-info');
        if (info) {
            info.innerHTML = resquicios.map(p => `<b>${p.name}</b><br>${p.desc}`).join('<br><br>');
            info.classList.toggle('hidden', !resquicios.length);
        }

        const resquiciosRace = $('vampiro-resquicios')?.checked && RACE_DATA[$('vampiro-race')?.value];
        $('bonusMessage').innerHTML =
            'Carisma +1, +1 em dois atributos diferentes (exceto Constituição), Constituição −1' +
            (resquiciosRace ? `<br><b>Resquícios:</b> ${resquiciosRace.name}` : '');

        renderRacialPowers(race, [...bencaos, ...resquicios]);
        updateAll();
    }

    // ── FEÉRICO ────────────────────────────────────────────────
    // Atributos e poderes vêm de RACE_DATA.feerico.calculateAttributes
    // (atualizado pelo updater genérico de getRaceUpdater).
    function createFeericoUi(container) {
        if (typeof FEERICO_BENCAOS === 'undefined') return;
        container.innerHTML = `
        <details class="fold" style="margin-top:12px">
            <summary class="fold-summary">Bênção das Fadas <span class="fold-hint">Escolha 4</span></summary>
            <div class="checklist fold-body">
            <p style="margin:0 0 8px">Escolha quatro bênçãos. Você pode escolher outras dessas bênçãos no lugar de poderes de classe.</p>
            ${Object.entries(FEERICO_BENCAOS).map(([key, b]) => descCheckItemHtml({ cls: 'feerico-bencao', key, name: b.name, desc: b.desc, descPrefix: 'desc-feerico-', inputId: `feerico-bencao-${key}` })).join('')}
            </div>
        </details>`;

        bindDescToggles(container, 'desc-feerico-');
        container.querySelectorAll('.feerico-bencao').forEach(cb => {
            cb.addEventListener('change', () => {
                if (container.querySelectorAll('.feerico-bencao:checked').length > 4) {
                    cb.checked = false;
                    alert('Você só pode escolher 4 bênçãos!');
                }
                getRaceUpdater('feerico')();
            });
        });
    }

    // ── QAREEN UBANERI (Dragão Brasil) ─────────────────────────
    // Atributos: Sabedoria +1 e +1 em dois atributos (livres). A linhagem kipane
    // não altera atributos, então trocar de linhagem só re-renderiza os poderes
    // (sem resetar os +1 já distribuídos pelo jogador).
    function createQareenUbaneriUi(container) {
        if (!window.QAREEN_UBANERI_LINHAGENS) return;
        container.innerHTML = `
            <div class="fold-body" style="margin-top:12px">
                <label for="qareen-ubaneri-linhagem" class="field-label">
                    <span class="section-title" style="font-size:18px">Linhagem Kipane</span>
                </label>
                <select id="qareen-ubaneri-linhagem">
                    <option value="">Selecione a linhagem</option>
                    ${Object.entries(QAREEN_UBANERI_LINHAGENS).map(([key, l]) => `<option value="${key}">${l.name}</option>`).join('')}
                </select>
            </div>`;
        container.querySelector('#qareen-ubaneri-linhagem').addEventListener('change', renderQareenUbaneriPowers);
    }

    function renderQareenUbaneriPowers() {
        if (racaSelect.value !== 'qareenUbaneri') return;
        const race = RACE_DATA.qareenUbaneri;
        const linhagem = window.QAREEN_UBANERI_LINHAGENS?.[$('qareen-ubaneri-linhagem')?.value || ''];
        const dynamicPowers = linhagem ? [{
            name: `Linhagem Kipane (${linhagem.name})`,
            desc: `${window.QAREEN_UBANERI_INTRO || ''} ${linhagem.desc}`.trim()
        }] : [];

        $('bonusMessage').innerHTML =
            'Sabedoria +1, +1 em dois atributos' +
            (linhagem ? `<br><b>Linhagem:</b> ${linhagem.name}` : '');
        renderRacialPowers(race, dynamicPowers);
        updateAll();
    }

    // Vincula createCustomUi após definição (script.js carrega depois de racas_dragaobrasil.js)
    const CUSTOM_UIS = {
        vampiro: createVampiroUi,
        feerico: createFeericoUi,
        licantropo: (c) => createLicantropiaRaceUi(c, 'licantropo'),
        lobisomem: (c) => createLicantropiaRaceUi(c, 'lobisomem'),
        qareenUbaneri: createQareenUbaneriUi
    };
    Object.entries(CUSTOM_UIS).forEach(([id, fn]) => { if (RACE_DATA[id]) RACE_DATA[id].createCustomUi = fn; });

    // ── ATUALIZADORES POR RAÇA ─────────────────────────────────
    // Cada raça com escolhas próprias tem uma função "updateXAttributes" que
    // aplica atributos, desenha os poderes e atualiza a tela. As raças com
    // calculateAttributes() em racas.js usam o fluxo genérico abaixo; as demais
    // estão em SPECIAL_UPDATERS. Todas ficam expostas em window com o nome
    // antigo (racas.js as chama nos seus próprios eventos).
    function makeCalcUpdater(raceKey) {
        return function () {
            if (racaSelect.value !== raceKey) return;
            const race = RACE_DATA[raceKey];
            const r = race.calculateAttributes() || {};
            applyRaceAttributes(
                r.baseAttributes || {},
                !!r.isChoice,
                r.choiceCount || 0,
                r.lockedChoiceAttributes || race.lockedChoiceAttributes || [],
                r.maxChoicePerAttribute || 1
            );
            renderRacialPowers(race, r.selectedPowers || []);
            updateAll();
        };
    }

    // Raças sem calculateAttributes: aplica os atributos fixos e, depois,
    // a função que desenha os poderes.
    function makeStaticUpdater(raceKey, render) {
        return function () {
            if (racaSelect.value !== raceKey) return;
            const race = RACE_DATA[raceKey];
            if (!race) return;
            applyRaceDefaults(race);
            render(race);
            updateAll();
        };
    }

    const SPECIAL_UPDATERS = {
        aggelus: updateSuragelAttributes,
        sulfure: updateSuragelAttributes,
        vampiro: updateVampiroAttributes,
        licantropo: () => updateLicantropiaRace('licantropo'),
        lobisomem: () => updateLicantropiaRace('lobisomem'),
        kallyanach: makeStaticUpdater('kallyanach', race => renderRacialPowers(race, race.getSelectedPowers())),
        qareenUbaneri: makeStaticUpdater('qareenUbaneri', renderQareenUbaneriPowers)
    };
    const _calcUpdaters = {};

    function getRaceUpdater(raceId) {
        if (SPECIAL_UPDATERS[raceId]) return SPECIAL_UPDATERS[raceId];
        if (typeof RACE_DATA[raceId]?.calculateAttributes !== 'function') return null;
        return _calcUpdaters[raceId] || (_calcUpdaters[raceId] = makeCalcUpdater(raceId));
    }

    Object.keys(RACE_DATA).forEach(id => {
        const fn = getRaceUpdater(id);
        if (fn) window[`update${id.charAt(0).toUpperCase() + id.slice(1)}Attributes`] = fn;
    });

    // ── LICANTROPIA: poderes dinâmicos (usado pela raça Licantropo e pela maldição em outras raças) ──
    function buildLicantropiaDynamicPowers(tipo, controlar, forma, opts = {}) {
        const base = opts.baseRace || RACE_DATA.licantropo;
        const feraLabel = opts.feraLabel || 'Fera';
        const formaNome = forma === 'hibrida'
            ? `Forma Híbrida (${tipo.nome})`
            : (feraLabel === tipo.nome ? `Forma de ${feraLabel}` : `Forma de ${feraLabel} (${tipo.nome})`);
        const dynamicPowers = [
            {
                name: `Empatia com ${tipo.empatia}`,
                desc: tipo.empatiaDesc || `Você recebe +5 em testes de Adestramento relacionados a ${tipo.empatia.toLowerCase()}. Também pode usar Adestramento para mudar a atitude e persuadir essas criaturas. A habilidade se aplica a animais da mesma espécie, incluindo versões primitivas, reais e gigantes.`,
            },
            {
                name: `Benefícios da ${formaNome}`,
                desc: tipo[forma]
            },
            {
                name: 'Transformação Incontrolável',
                desc: controlar
                    ? 'Você ainda é afetado pela maldição ao presenciar violência, mas pode fazer o teste de Vontade para evitar a transformação rolando dois dados e usando o melhor resultado. Se não estiver transformado, pode gastar uma ação completa e 3 PM para assumir a forma híbrida ou de fera, mantendo o controle das próprias ações. A transformação dura o quanto desejar, mas termina se ficar inconsciente ou morrer. Efeitos que afetam a Forma Selvagem de um druida também se aplicam às suas formas de licantropo.'
                    : (base.racialPowers.find(p => p.name === 'Transformação Incontrolável') || {}).desc || ''
            }
        ];

        if (forma === 'hibrida') {
            dynamicPowers.push({
                name: 'Armas Naturais da Forma Híbrida',
                desc: 'Você possui uma mordida natural (1d6, crítico ×2, perfuração) e duas garras naturais (1d6, crítico ×2, corte). Uma vez por rodada, ao usar Agredir com outra arma, pode gastar 1 PM para um ataque corpo a corpo extra de mordida e mais 1 PM para um ataque extra com uma garra livre. As garras também podem ser usadas como arma secundária em habilidades que exijam uma, como Estilo de Duas Armas.'
            });
        } else {
            dynamicPowers.push({
                name: `Limitações da Forma de ${feraLabel}`,
                desc: 'Você não pode falar, empunhar itens ou lançar magias. Seu equipamento desaparece, mas os efeitos dos itens vestidos permanecem. Outras criaturas podem perceber que você não é um animal comum com um teste de Percepção oposto ao seu teste de Enganação; você recebe +10 nesse teste.'
            });
        }

        if (controlar) {
            dynamicPowers.push({
                name: 'Controlar Licantropia',
                desc: 'Você ainda é afetado pela maldição ao presenciar violência, mas rola dois dados no teste de Vontade para evitar a transformação e usa o melhor resultado. Pode gastar uma ação completa e 3 PM para assumir voluntariamente a forma híbrida ou de fera, mantendo o controle das próprias ações. A transformação dura o quanto desejar, mas termina se ficar inconsciente ou morrer. Efeitos que afetam a Forma Selvagem de um druida também se aplicam às suas formas de licantropo.'
            });
        }
        return dynamicPowers;
    }

    // ── LICANTROPIA: maldição contraída por humanoides e humanos ─────────
    // A licantropia está disponível quando qualquer fonte que a contenha está marcada
    // (Dragão Brasil ou Bestiário de Arton).
    const filterOn = id => !!$(id)?.checked;
    const isLicantropiaSourceActive = () => filterOn('dragaobrasilCheckbox') || filterOn('bestiarioCheckbox');

    // O Bestiário só traz o lobisomem (lobo); os demais tipos vêm do Dragão Brasil.
    // Se o Dragão Brasil estiver ativo, todos os tipos ficam disponíveis.
    function getAvailableLicantropoTipos() {
        if (!window.LICANTROPO_TIPOS) return {};
        if (!filterOn('dragaobrasilCheckbox') && filterOn('bestiarioCheckbox') && LICANTROPO_TIPOS.lobo) {
            return { lobo: LICANTROPO_TIPOS.lobo };
        }
        return LICANTROPO_TIPOS;
    }

    // Só humanoides (e o Humano, que não tem tipo de criatura definido nos dados) contraem a maldição,
    // e apenas quando a fonte de licantropia (Dragão Brasil ou Bestiário) estiver marcada nas raças adicionais.
    function canContractLicantropia(raceId) {
        if (!isLicantropiaSourceActive()) return false;
        if (raceId === 'licantropo' || raceId === 'lobisomem') return false;
        const r = RACE_DATA[raceId];
        if (!r || !window.LICANTROPO_TIPOS || !RACE_DATA.licantropo) return false;
        return r.raca === 'Humanoide' || ['humano', 'feerico'].includes(raceId);
    }

    // Sincroniza as opções do seletor de tipo da maldição com as fontes ativas.
    // Ex.: só Bestiário marcado → apenas "Lobo".
    function refreshLicantropiaTipoOptions() {
        const sel = $('licantropia-tipo');
        if (!sel) return;
        const tipos = getAvailableLicantropoTipos();
        const keys = Object.keys(tipos);
        if (!keys.length) return;

        const current = sel.value;
        sel.innerHTML = keys.map(key => `<option value="${key}">${tipos[key].nome}</option>`).join('');
        sel.value = tipos[current] ? current : keys[0];
        if (sel.value !== current) refreshRacialPowers();
    }

    function updateLicantropiaOverlay() {
        const licContainer = $('licantropia-container');
        if (!licContainer) return;

        if (canContractLicantropia(racaSelect.value)) {
            if (!$('licantropia-overlay')) appendLicantropiaOverlay(licContainer);
            else refreshLicantropiaTipoOptions();
        } else if (licContainer.innerHTML !== '') {
            const wasActive = !!$('licantropia-ativa')?.checked;
            licContainer.innerHTML = '';
            $('licantropia-powers-list').innerHTML = '';
            if (wasActive) refreshRacialPowers();
        }
    }

    // Lê a seleção da maldição (raça Licantropo/Lobisomem ou maldição em outra raça)
    function getLicantropiaSelection() {
        if (!window.LICANTROPO_TIPOS) return null;
        const raceId = racaSelect.value;
        let prefix;
        if (raceId === 'licantropo' || raceId === 'lobisomem') prefix = raceId;
        else if (canContractLicantropia(raceId) && $('licantropia-ativa')?.checked) prefix = 'licantropia';
        else return null;

        const tipoKey = raceId === 'lobisomem' ? 'lobo' : ($(`${prefix}-tipo`)?.value || 'lobo');
        const tipo = LICANTROPO_TIPOS[tipoKey];
        if (!tipo) return null;
        const controlar = $(`${prefix}-controlar`)?.checked || false;
        const forma = controlar ? ($(`${prefix}-forma`)?.value || 'hibrida') : 'hibrida';
        return { tipoKey, tipo, controlar, forma };
    }

    function getLicantropiaCursePowers() {
        if (racaSelect.value === 'licantropo') return [];
        if (!canContractLicantropia(racaSelect.value)) return [];
        const sel = getLicantropiaSelection();
        if (!sel) return [];

        const dyn = buildLicantropiaDynamicPowers(sel.tipo, sel.controlar, sel.forma);
        const dynNames = new Set(dyn.map(p => p.name.split(' (')[0]));
        const fixos = RACE_DATA.licantropo.racialPowers.filter(p => !dynNames.has(p.name));
        return [...fixos, ...dyn];
    }

    // Re-renderiza só os poderes (não mexe nos atributos/escolhas raciais já feitos)
    function refreshRacialPowers() {
        renderRacialPowers(_lastRacialRender.race, _lastRacialRender.dynamicPowers);
        updateAll();
    }

    // Controles comuns (tipo, Controlar Licantropia, forma) para a raça
    // Licantropo, o Lobisomem e a maldição. Os ids seguem o padrão
    // `${prefix}-tipo`, `${prefix}-controlar` e `${prefix}-forma`.
    function licantropiaControlsHtml(prefix, { tipos, feraLabel = 'fera' }) {
        const titulo = txt => `<span class="section-title" style="font-size:18px">${txt}</span>`;
        return `
                ${tipos ? `
                <label for="${prefix}-tipo" class="field-label">${titulo('Tipo de Licantropo')}</label>
                <select id="${prefix}-tipo">
                    ${Object.entries(tipos).map(([key, t]) => `<option value="${key}">${t.nome}</option>`).join('')}
                </select>` : ''}
                <div class="checklist" style="margin-top:12px">
                    <label class="check">
                        <input type="checkbox" id="${prefix}-controlar">
                        <span>Possui o poder Controlar Licantropia</span>
                    </label>
                </div>
                <div style="margin-top:12px">
                    <label for="${prefix}-forma" class="field-label">${titulo('Forma de Transformação')}</label>
                    <select id="${prefix}-forma">
                        <option value="hibrida">Forma híbrida</option>
                        <option value="fera" disabled>Forma de ${feraLabel} (requer Controlar Licantropia)</option>
                    </select>
                </div>`;
    }

    // "Forma de fera" só fica disponível com Controlar Licantropia
    function bindLicantropiaControls(root, prefix, feraLabel, onChange) {
        const controlar = root.querySelector(`#${prefix}-controlar`);
        const forma = root.querySelector(`#${prefix}-forma`);
        root.querySelector(`#${prefix}-tipo`)?.addEventListener('change', onChange);
        forma.addEventListener('change', onChange);
        controlar.addEventListener('change', () => {
            const fera = forma.querySelector('option[value="fera"]');
            fera.disabled = !controlar.checked;
            fera.textContent = `Forma de ${feraLabel}` + (controlar.checked ? '' : ' (requer Controlar Licantropia)');
            if (!controlar.checked) forma.value = 'hibrida';
            onChange();
        });
    }

    function appendLicantropiaOverlay(container) {
        const wrap = document.createElement('div');
        wrap.id = 'licantropia-overlay';
        wrap.innerHTML = `
        <details class="fold">
            <summary class="fold-summary">Maldição da Licantropia <span class="fold-hint">opcional</span></summary>
            <div class="fold-body">
                <p style="margin:0 0 8px;font-size:13px;color:var(--text-secondary)">
                    Humanoides (e humanos) que sofrem dano da mordida de um licantropo contraem a maldição
                    (Fort CD Con evita) e passam a ter as habilidades abaixo, mantendo a própria raça.
                    A licantropia pode ser curada com a magia Purificação (aprimoramento que dissipa encantamento,
                    necromancia e transmutação) ou outro efeito que remova maldições.
                </p>
                <div class="checklist">
                    <label class="check">
                        <input type="checkbox" id="licantropia-ativa">
                        <span>Contraiu licantropia</span>
                    </label>
                </div>
                <div id="licantropia-opcoes" class="hidden" style="margin-top:12px">
                    ${licantropiaControlsHtml('licantropia', { tipos: getAvailableLicantropoTipos() })}
                </div>
            </div>
        </details>`;
        container.appendChild(wrap);

        const ativa = wrap.querySelector('#licantropia-ativa');
        ativa.addEventListener('change', () => {
            wrap.querySelector('#licantropia-opcoes').classList.toggle('hidden', !ativa.checked);
            refreshRacialPowers();
        });
        bindLicantropiaControls(wrap, 'licantropia', 'fera', refreshRacialPowers);
    }

    // ── LICANTROPO e LOBISOMEM (raças) ─────────────────────────
    const LICANTROPIA_RACES = {
        licantropo: {
            feraLabel: 'fera',
            tipos: () => LICANTROPO_TIPOS,
            intro: '',
            opts: {},
            bonus: (sel) => `<br><b>Forma:</b> ${sel.forma === 'hibrida' ? 'Híbrida' : 'Fera'}` +
                (sel.controlar ? '<br><b>Poder:</b> Controlar Licantropia' : '')
        },
        lobisomem: {
            feraLabel: 'lobo',
            tipos: () => null, // sempre lobo
            intro: `<p style="margin:0 0 8px;font-size:13px;color:var(--text-secondary)">
                    <b>Tipo:</b> Lobo (Bestiário). A transformação involuntária assume sempre a
                    <b>forma híbrida</b>; morto ou inconsciente, o lobisomem reverte à forma humanoide.
                </p>`,
            opts: () => ({ baseRace: RACE_DATA.lobisomem, feraLabel: 'Lobo' }),
            bonus: (sel) => `<br><b>Forma:</b> ${sel.forma === 'hibrida' ? 'Híbrida' : 'de Lobo'}` +
                (sel.controlar ? '<br><b>Poder:</b> Controlar Licantropia' : '<br><b>Transformação:</b> involuntária (forma híbrida)')
        }
    };

    function createLicantropiaRaceUi(container, raceId) {
        const cfg = LICANTROPIA_RACES[raceId];
        if (!window.LICANTROPO_TIPOS || (raceId === 'lobisomem' && !LICANTROPO_TIPOS.lobo)) return;
        container.innerHTML = `
            <div class="fold-body" style="margin-top:12px">
                ${cfg.intro}
                ${licantropiaControlsHtml(raceId, { tipos: cfg.tipos(), feraLabel: cfg.feraLabel })}
                <p style="margin-top:10px;font-size:13px;color:var(--text-secondary)">
                    Sem Controlar Licantropia, a transformação involuntária assume a forma híbrida
                    e as ações do personagem ficam sob controle do mestre.
                </p>
            </div>`;
        bindLicantropiaControls(container, raceId, cfg.feraLabel, () => updateLicantropiaRace(raceId));
    }

    function updateLicantropiaRace(raceId) {
        if (racaSelect.value !== raceId) return;
        const race = RACE_DATA[raceId];
        const sel = getLicantropiaSelection();
        if (!race || !sel) return;
        const cfg = LICANTROPIA_RACES[raceId];

        applyRaceAttributes(race.attributes, false, 0);
        const opts = typeof cfg.opts === 'function' ? cfg.opts() : cfg.opts;
        $('bonusMessage').innerHTML =
            'Sem modificadores de atributos próprios' +
            `<br><b>Tipo:</b> ${sel.tipo.nome}` + cfg.bonus(sel);
        renderRacialPowers(race, buildLicantropiaDynamicPowers(sel.tipo, sel.controlar, sel.forma, opts));

        // Imagem de fundo conforme o tipo (como o chassi do Golem); o Lobisomem mantém a própria.
        const img = (raceId === 'licantropo' && sel.tipo.img) || race.imageUrl;
        const table = $('attribute-table');
        if (img) {
            table.style.background = `url('${img}') no-repeat center center`;
            table.style.backgroundSize = '75% auto';
        } else {
            table.style.background = '';
        }
        updateAll();
    }

    // ── FILTRO ────────────────────────────────────────────────
    function handleFilterChange() {
        // Reconstrói a lista; a raça atualmente selecionada nunca some
        populateRaceSelect(racaSelect.value);
        // Atualiza a exibição da licantropia quando os filtros de fonte mudarem
        updateLicantropiaOverlay();
    }

    // ── RESET ─────────────────────────────────────────────────
    function smartReset() {
        if (!confirm("Deseja resetar todos os campos?")) return;

        // Volta para "Outros" (limpa as opções da raça e os bônus raciais)
        // e tira da lista as raças fora dos filtros
        populateRaceSelect('outros');
        handleRaceChange();

        ATTRIBUTES.forEach(attr => {
            $(attr).value = 0;
            $(`${attr}_outros`).value = 0;
        });
        basePoints = 10;
        setPontosEditor(false);
        updateAll();
    }

    // ── DRAG (caixa de configurações) ─────────────────────────
    // Usa transform para não brigar com a centralização do modal.
    function makeDraggable(el) {
        let dragging = false, sx = 0, sy = 0, dx = 0, dy = 0;
        el.addEventListener('mousedown', e => {
            if (e.target.closest('input, select, button, label, span, a')) return;
            dragging = true; sx = e.clientX - dx; sy = e.clientY - dy; el.style.cursor = 'grabbing';
        });
        document.addEventListener('mousemove', e => {
            if (!dragging) return;
            dx = e.clientX - sx; dy = e.clientY - sy;
            el.style.transform = `translate(${dx}px, ${dy}px)`;
        });
        document.addEventListener('mouseup', () => { if (dragging) { dragging = false; el.style.cursor = 'move'; } });
    }

    // ── SALVAR / CARREGAR ─────────────────────────────────────
    const CUSTOM_CONTROLS = '#race-specific-options input, #race-specific-options select, #licantropia-container input, #licantropia-container select';
    const attrValues = (suffix = '') => Object.fromEntries(ATTRIBUTES.map(a => [a, $(a + suffix).value]));

    function saveState() {
        const state = {
            racaId: racaSelect.value,
            basePoints,
            filtrosLivros: Array.from(document.querySelectorAll('.race-filter')).map(cb => ({ id: cb.id, checked: cb.checked })),
            baseAttributes: attrValues(),
            outrosAttributes: attrValues('_outros'),
            customChoices: Array.from(document.querySelectorAll(CUSTOM_CONTROLS)).map(el => ({
                id: el.id,
                value: el.type === 'checkbox' ? el.checked : el.value
            })),
            racialChoices: attrValues('_racial'),
            configColOutros: toggleOutros.checked
        };
        localStorage.setItem('t20_calc_state', JSON.stringify(state));
    }

    // Retorna true se havia um estado salvo válido.
    function loadState() {
        let state;
        try { state = JSON.parse(localStorage.getItem('t20_calc_state') || 'null'); } catch (e) { state = null; }
        if (!state || typeof state !== 'object') return false;

        // 1. Filtros de livros
        (state.filtrosLivros || []).forEach(f => { const cb = $(f.id); if (cb) cb.checked = f.checked; });

        // 2. Monta a lista mantendo a raça salva (mesmo fora dos filtros) e a seleciona
        populateRaceSelect(state.racaId);
        handleRaceChange();

        // 3. Coluna "Outros", pontos e atributos
        if (state.configColOutros) setOutrosVisible(true);
        if (Number.isFinite(state.basePoints)) basePoints = state.basePoints;
        ATTRIBUTES.forEach(attr => {
            $(attr).value = state.baseAttributes?.[attr] || 0;
            $(`${attr}_outros`).value = state.outrosAttributes?.[attr] || 0;
        });

        // 4. Escolhas da raça (cada "change" monta o próximo nível da interface,
        //    por isso a ordem salva é respeitada)
        (state.customChoices || []).forEach(choice => {
            const el = $(choice.id);
            if (!el) return;
            if (el.type === 'checkbox') el.checked = choice.value;
            else el.value = choice.value;
            el.dispatchEvent(new Event('change'));
        });

        // 5. Bônus raciais livres (como os +1 do Humano)
        ATTRIBUTES.forEach(attr => {
            const v = state.racialChoices?.[attr];
            if (v) $(`${attr}_racial`).value = v;
        });
        updateAll();
        return true;
    }

    // ── EXPORT PARA FICHA ────────────────────────────────────
    // Tamanho final: o da raça, ou o escolhido no Golem/Duende, ou o da forma de fera.
    const FERA_TAMANHO = { rato: 'Minúsculo', texugo: 'Pequeno' };
    function getTamanhoAtual(race) {
        let tamanho = $('golem-tamanho')?.value || $('duende-tamanho')?.value || race?.tamanho || 'Médio';
        if (tamanho === 'Medio') tamanho = 'Médio'; // value dos selects de Golem/Duende vem sem acento
        const licSel = getLicantropiaSelection(); // raça Licantropo ou maldição em outra raça
        if (licSel && licSel.forma === 'fera') tamanho = FERA_TAMANHO[licSel.tipoKey] || 'Médio';
        return tamanho;
    }

    function enviarAtributosParaFicha() {
        const attrMap = { forca: 'FOR', destreza: 'DES', constituicao: 'CON', inteligencia: 'INT', sabedoria: 'SAB', carisma: 'CAR' };
        const atributos = {};
        ATTRIBUTES.forEach(a => { atributos[attrMap[a]] = $(`total_${a}`).textContent; });

        const race = RACE_DATA[racaSelect.value];
        const racaNome = race?.name?.split('/')[0] || '';
        const tamanho = getTamanhoAtual(race);
        const poderesRaciais = _currentRacialPowers.map(p => ({ name: p.name, desc: p.desc || '' }));

        let fichaData;
        try { fichaData = JSON.parse(localStorage.getItem('t20SheetData') || '{}') || {}; } catch (e) { fichaData = {}; }
        fichaData.attrs = { ...(fichaData.attrs || {}), ...atributos };
        if (racaNome) fichaData.charRace = racaNome;
        fichaData.charSize = tamanho;

        // Salva em racialPowers (campo dedicado da ficha)
        fichaData.racialPowers = poderesRaciais;

        // Também envia para classAbilities — mesmo caminho do Compilado de Poderes (main-Poderes.js).
        // Remove envios anteriores da calculadora pelo nome para não duplicar ao reenviar.
        if (!fichaData.classAbilities) fichaData.classAbilities = [];
        if (poderesRaciais.length > 0) {
            const nomesPoderes = new Set(poderesRaciais.map(p => p.name));
            fichaData.classAbilities = [...poderesRaciais, ...fichaData.classAbilities.filter(p => !nomesPoderes.has(p.name))];
        }

        // Magias raciais escolhidas na calculadora (Qareen, Sereia, Sílfide, etc.)
        // entram na lista de magias da ficha (t20SheetData.spells.list).
        const magiasRaciais = mergeRaceSpellsIntoSheet(fichaData);

        localStorage.setItem('t20SheetData', JSON.stringify(fichaData));
        alert(`Atributos${racaNome ? ` e raça "${racaNome}"` : ''} (${tamanho})${magiasRaciais ? `, ${magiasRaciais} magia(s)` : ''} enviados!\n\nA ficha será aberta em uma nova aba.`);
        window.open('../ficha/', '_blank');
    }

    // ── URL: ?raca=KEY (vinda do compêndio) ──────────────────
    function applyUrlRace(raceId) {
        const raceType = RACE_DATA[raceId].type;
        // Marca o checkbox de filtro correspondente ao tipo da raça
        if (raceType && raceType !== 'base') {
            const filterCb = document.querySelector(`.race-filter[data-race-type="${raceType}"]`);
            if (filterCb) filterCb.checked = true;
        }
        // Monta a lista já com a raça e a seleciona (a URL tem prioridade sobre o estado salvo)
        populateRaceSelect(raceId);
        handleRaceChange();
    }

    // ── URL: atributos já distribuídos (vindos da ficha) ─────
    // ?forca=2&destreza=1&pts=12&outros_sabedoria=1
    function applyUrlAttributes(params) {
        const num = raw => { const v = parseInt(raw, 10); return isNaN(v) ? 0 : v; };
        const pts = parseInt(params.get('pts'), 10);
        if (!isNaN(pts) && pts >= 0) basePoints = pts;

        let hasOutros = false;
        ATTRIBUTES.forEach(attr => {
            if (params.has(attr)) $(attr).value = String(Math.max(-1, Math.min(4, num(params.get(attr)))));
            if (params.has(`outros_${attr}`)) {
                hasOutros = true;
                $(`${attr}_outros`).value = String(num(params.get(`outros_${attr}`)));
            }
        });
        if (hasOutros) setOutrosVisible(true);
        updateAll();
    }

    // ── EVENT LISTENERS ───────────────────────────────────────
    $('reset-button').addEventListener('click', smartReset);
    $('enviar-ficha-button').addEventListener('click', enviarAtributosParaFicha);
    document.querySelectorAll('.race-filter').forEach(cb => cb.addEventListener('change', handleFilterChange));
    racaSelect.addEventListener('change', handleRaceChange);

    // ── EXPOR AO GLOBAL (racas.js chama estas funções nos seus próprios eventos) ──
    // Os "update<Raça>Attributes" já foram expostos junto de getRaceUpdater.
    window.updateAll = updateAll;
    window.renderRacialPowers = renderRacialPowers;
    window.createSuragelUi = createSuragelUi;

    // ── INICIALIZAÇÃO ─────────────────────────────────────────
    populateAttributeTable();
    populateRaceSelect('outros');

    const params = new URLSearchParams(window.location.search);
    const urlRaceId = params.get('raca');
    if (urlRaceId && RACE_DATA[urlRaceId]) {
        applyUrlRace(urlRaceId);
        applyUrlAttributes(params);
    } else if (!loadState()) {
        handleRaceChange();
    }
});

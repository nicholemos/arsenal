// ============================================================
//  script.js — Lógica da Calculadora de Atributos
//  Os dados das raças estão em racas.js. Carregue racas.js ANTES.
// ============================================================

document.addEventListener('DOMContentLoaded', () => {

    const ATTRIBUTES = ['forca', 'destreza', 'constituicao', 'inteligencia', 'sabedoria', 'carisma'];
    const racaSelect = document.getElementById('raca');
    const attributeTableBody = document.querySelector('#attribute-table tbody');

    makeDraggable(document.getElementById('opcoes'));

    const togglePontos = document.getElementById('togglePontos');
    const pontosInput = document.getElementById('pontosInput');
    const salvarPontosBtn = document.getElementById('salvarPontos');
    const pontosDisponiveisSpan = document.getElementById('pontos_disponiveis');
    let basePoints = 10;

    // Poderes atualmente visíveis (base + dinâmicos) — usado pelo export
    let _currentRacialPowers = [];

    // ── CONFIG: pontos editáveis ──────────────────────────────
    togglePontos.addEventListener('change', () => {
        const on = togglePontos.checked;
        pontosInput.classList.toggle('hidden', !on);
        salvarPontosBtn.classList.toggle('hidden', !on);
        if (on) pontosInput.value = basePoints;
    });

    salvarPontosBtn.addEventListener('click', () => {
        const v = parseInt(pontosInput.value, 10);
        if (!isNaN(v) && v >= 0) {
            basePoints = v; updateAll();
            togglePontos.checked = false;
            pontosInput.classList.add('hidden');
            salvarPontosBtn.classList.add('hidden');
        } else {
            alert('Por favor, insira um valor numérico válido e não negativo.');
            pontosInput.value = pontosDisponiveisSpan.textContent;
        }
    });

    // ── CONFIG: coluna "Outros" ───────────────────────────────
    document.getElementById('toggleOutrosInput').addEventListener('change', (e) => {
        const cols = document.querySelectorAll('.outros-col');
        cols.forEach(col => {
            col.style.display = e.target.checked ? 'table-cell' : 'none';
        });
        if (!e.target.checked) { document.querySelectorAll('.attr-outros').forEach(i => i.value = 0); updateAll(); }
    });

    function hideOutrosColumn() {
        document.querySelectorAll('.outros-col').forEach(col => col.style.display = 'none');
    }

    // ── CONFIG: modal ─────────────────────────────────────────
    document.getElementById('config-button').addEventListener('click', () => {
        document.getElementById('configOverlay').classList.add('active');
        document.getElementById('configModal').classList.add('active');
        document.getElementById('configModal').setAttribute('aria-hidden', 'false');
    });
    document.getElementById('close-config-button').addEventListener('click', closeConfigModal);
    document.getElementById('configOverlay').addEventListener('click', closeConfigModal);

    function closeConfigModal() {
        document.getElementById('configOverlay').classList.remove('active');
        document.getElementById('configModal').classList.remove('active');
        document.getElementById('configModal').setAttribute('aria-hidden', 'true');
    }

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
        if (calculateAvailablePoints() < 0) { input.value = input.dataset.previousValue; flashInvalid(input); }
        updateAll();
    }

    function flashInvalid(el) {
        if (!el) return;
        el.classList.remove('flash-invalid'); void el.offsetWidth; el.classList.add('flash-invalid');
        setTimeout(() => el.classList.remove('flash-invalid'), 700);
    }

    // ── PONTOS ────────────────────────────────────────────────
    const costTable = { '-1': -1, '0': 0, '1': 1, '2': 2, '3': 4, '4': 7 };

    function calculateAvailablePoints() {
        let cost = 0;
        ATTRIBUTES.forEach(attr => { const v = parseInt(document.getElementById(attr).value); if (!isNaN(v)) cost += costTable[v] || 0; });
        return (togglePontos.checked ? (parseInt(pontosInput.value, 10) || basePoints) : basePoints) - cost;
    }

    function getPointUsage() {
        let spent = 0;
        ATTRIBUTES.forEach(attr => { const v = parseInt(document.getElementById(attr).value, 10); if (!isNaN(v)) spent += costTable[v] ?? 0; });
        const base = togglePontos.checked ? (parseInt(pontosInput.value, 10) || basePoints) : basePoints;
        return { base, spent, available: base - spent };
    }

    function updateAll() { updateTotals(); updateAvailablePoints(); saveState(); }

    function updateTotals() {
        ATTRIBUTES.forEach(attr => {
            const b = parseInt(document.getElementById(attr).value) || 0;
            const r = parseInt(document.getElementById(`${attr}_racial`).value) || 0;
            const o = parseInt(document.getElementById(`${attr}_outros`).value) || 0;
            document.getElementById(`total_${attr}`).textContent = b + r + o;
        });
    }

    function updateAvailablePoints() {
        const { base, spent, available } = getPointUsage();
        pontosDisponiveisSpan.textContent = available;
        pontosDisponiveisSpan.style.color = available < 0 ? '#b00000' : '';
        const te = document.getElementById('pontos_total');
        const ge = document.getElementById('pontos_gastos');
        if (te) te.textContent = base;
        if (ge) ge.textContent = spent;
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
                const el = document.getElementById(`${a}_racial`);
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
            const el = document.getElementById(`${a}_racial`);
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

                // Cálculo de quantos pontos foram distribuídos no total
                let totalSpent = 0;
                editables.forEach(i => {
                    const attrKey = i.id.replace('_racial', '');
                    const valorBaseOriginal = attrs[attrKey] || 0;
                    let valorAtual = parseInt(i.value, 10);
                    if (isNaN(valorAtual)) valorAtual = valorBaseOriginal;
                    totalSpent += (valorAtual - valorBaseOriginal);
                });

                // Se estourar o limite de pontos da raça
                if (totalSpent > choiceCount) {
                    alert(`Você só pode distribuir ${choiceCount} pontos!`);
                    inp.value = inp.dataset.previousValue || min;

                    // Recalcula o total gasto após o "rollback"
                    totalSpent = 0;
                    editables.forEach(i => {
                        const attrKey = i.id.replace('_racial', '');
                        const vBase = attrs[attrKey] || 0;
                        totalSpent += (parseInt(i.value, 10) - vBase);
                    });
                } else {
                    inp.dataset.previousValue = inp.value;
                }

                // --- LÓGICA DE FEEDBACK VISUAL (CAIXAS CINZAS) ---
                editables.forEach(i => {
                    const currentAttr = i.id.replace('_racial', '');
                    if (lockedAttrs.includes(currentAttr)) return;

                    const vBaseOriginal = attrs[currentAttr] || 0;
                    const vAtual = parseInt(i.value, 10) || 0;

                    if (totalSpent >= choiceCount) {
                        // Se pontos acabaram e este campo está zerado/base, desabilita e fica cinza
                        if (vAtual === vBaseOriginal) {
                            i.classList.add('disabled');
                            i.disabled = true;
                        } else {
                            // Se tem ponto aqui, mantém habilitado para permitir reduzir
                            i.classList.remove('disabled');
                            i.disabled = false;
                        }
                    } else {
                        // Se ainda tem pontos, libera todos os campos editáveis
                        i.classList.remove('disabled');
                        i.disabled = false;
                    }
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
        const list = document.getElementById('racial-powers-list');
        const curseList = document.getElementById('licantropia-powers-list');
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
        const wrap = document.getElementById(`wrap-${pickId}`);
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
        const wrap = document.getElementById(`wrap-${pickId}`);
        if (!cfg || !wrap) return;
        wrap.querySelectorAll('select.race-spell-select').forEach(sel => {
            const atual = sel.value;
            sel.innerHTML = spellOptionsHtml(cfg, atual, []);
            sel.value = atual;
        });
        refreshSpellPickLocks(pickId);
    }
    function setSpellPickerVisible(pickId, on) {
        const wrap = document.getElementById(`wrap-${pickId}`);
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
    // Exposto para os createCustomUi definidos em racas.js / racas_dragaobrasil.js
    window.spellPickerFieldHtml = spellPickerFieldHtml;
    window.initSpellPicker = initSpellPicker;
    window.setSpellPickerVisible = setSpellPickerVisible;
    window.spellOptionsHtml = spellOptionsHtml;
    window.refreshSpellPickLocks = refreshSpellPickLocks;
    window.refreshSpellPickerPool = refreshSpellPickerPool;

    // ── TROCA DE RAÇA ─────────────────────────────────────────
    function handleRaceChange() {
        const raceId = racaSelect.value;
        const race = RACE_DATA[raceId];
        const customUI = document.getElementById('race-specific-options');
        const licContainer = document.getElementById('licantropia-container');
        const curseList = document.getElementById('licantropia-powers-list');
        customUI.innerHTML = '';
        if (licContainer) licContainer.innerHTML = '';
        if (curseList) curseList.innerHTML = '';
        document.getElementById('bonusMessage').innerHTML = '';
        document.getElementById('attribute-table').style.background = '';
        document.getElementById('racial-powers-list').innerHTML = '';
        _currentRacialPowers = [];
        _racialChoiceBase = null; // raça nova: não herda escolhas da anterior

        if (!race || raceId === 'outros') { applyRaceAttributes({}, false, 0); updateAll(); return; }

        // bonusMessage mostra APENAS bônus de atributos
        document.getElementById('bonusMessage').innerHTML = race.bonusMessage || '';
        if (race.imageUrl) {
            document.getElementById('attribute-table').style.background = `url('${race.imageUrl}') no-repeat center center`;
            document.getElementById('attribute-table').style.backgroundSize = '75% auto';
        }

        if (race.createCustomUi) race.createCustomUi(customUI);
        renderRaceSpellPicks(customUI, race);

        // Raças humanoides (e Humano) podem contrair a maldição da licantropia (quando Dragão Brasil ou Bestiário estiverem ativos)
        // Adicionado ao licantropia-container (abaixo de racial-powers-list) para ser sempre o último poder
        if (licContainer && canContractLicantropia(raceId)) {
            appendLicantropiaOverlay(licContainer);
        }

        const updateFn = window[`update${raceId.charAt(0).toUpperCase() + raceId.slice(1)}Attributes`];
        if (typeof updateFn === 'function') {
            updateFn();
        } else {
            applyRaceAttributes(race.attributes, race.isChoice, race.choiceCount, race.lockedChoiceAttributes, race.maxChoicePerAttribute);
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

    function updateAggelusAttributes() { updateSuragelAttributes(); }
    function updateSulfureAttributes() { updateSuragelAttributes(); }

    function updateSuragelAttributes() {
        const raceId = racaSelect.value;
        const race = RACE_DATA[raceId];
        if (raceId !== 'aggelus' && raceId !== 'sulfure') return;

        const isVariante = document.getElementById('suragel-variante')?.checked;
        document.getElementById('suragel-heranca-container').classList.toggle('hidden', !isVariante);

        let currentAttrs = { ...race.attributes };
        document.getElementById('bonusMessage').innerHTML = race.bonusMessage || '';

        // Filtragem de Poderes
        let basePowers = [...race.racialPowers];
        const dynamicPowers = [];

        if (isVariante) {
            // Se for variante, removemos Luz Sagrada ou Sombras Profanas da lista base
            basePowers = basePowers.filter(p =>
                p.name !== 'Luz Sagrada' && p.name !== 'Sombras Profanas'
            );

            const herancaKey = document.getElementById('suragel-heranca')?.value;
            const herancaData = SURAGEL_HERANCAS[herancaKey];
            if (herancaData) {
                dynamicPowers.push({
                    name: `Herança de ${herancaKey}`,
                    desc: herancaData.description
                });
                if (herancaData.action) currentAttrs = herancaData.action(currentAttrs);
            }
        }

        applyRaceAttributes(currentAttrs, race.isChoice, race.choiceCount, race.lockedChoiceAttributes, race.maxChoicePerAttribute);

        // Criamos um objeto temporário para o renderizador com os poderes filtrados + a herança
        const temporaryRaceData = {
            ...race,
            racialPowers: basePowers
        };

        renderRacialPowers(temporaryRaceData, dynamicPowers);
        updateAll();
    }

    // ── VAMPIRO ────────────────────────────────────────────────
    function createVampiroUi(container) {
        if (typeof VAMPIRO_BENCAOS === 'undefined') return;
        const entries = Object.entries(VAMPIRO_BENCAOS);

        const humanoidRaces = Object.entries(RACE_DATA)
            .filter(([key, r]) => (r.raca === 'Humanoide' || r.raca === 'Monstro') && key !== 'vampiro')
            .map(([key, r]) => `<option value="${key}">${r.name}</option>`)
            .join('');

        container.innerHTML = `
        <details class="fold" style="margin-top:12px">
            <summary class="fold-summary">Bênção Vampírica <span class="fold-hint">Escolha 1</span></summary>
            <div class="checklist fold-body">
            <p style="margin:0 0 8px">Escolha um dos poderes a seguir. Você pode escolher outros desses poderes no lugar de poderes de classe.</p>
            ${entries.map(([key, b]) => `
                <div class="bencao-item">
                    <label class="check">
                        <input type="checkbox" class="vampiro-bencao" data-key="${key}">
                        <span>${b.name}</span>
                        <span class="bencao-desc-toggle" data-toggle="${key}" title="Ver descrição">?</span>
                    </label>
                    <div class="bencao-desc-body" id="desc-vampiro-${key}">${b.desc}</div>
                </div>`).join('')}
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
                    <select id="vampiro-power">
                        <option value="">Selecione</option>
                    </select>
                </div>
                <div id="vampiro-subpower-select" class="hidden" style="margin-bottom:8px">
                    <label for="vampiro-subpower" id="vampiro-subpower-label">Opção:</label>
                    <select id="vampiro-subpower">
                        <option value="">Selecione</option>
                    </select>
                </div>
                <div id="vampiro-power-checklist" class="hidden" style="margin-bottom:8px">
                    <label><b id="vampiro-checklist-label">Poderes Herdados</b> <span class="fold-hint" id="vampiro-checklist-hint">Escolha até 1</span></label>
                    <div id="vampiro-mutation-container" class="checklist"></div>
                </div>
                <div id="vampiro-resquicios-info" class="hidden" style="margin-top:8px;padding:10px;background:rgba(0,0,0,0.2);border-radius:6px;font-size:13px;color:var(--text-secondary)"></div>
            </div>
        </details>`;

        container.querySelectorAll('.bencao-desc-toggle').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const desc = document.getElementById('desc-vampiro-' + btn.dataset.toggle);
                if (desc) desc.classList.toggle('active');
            });
        });

        container.querySelectorAll('.vampiro-bencao').forEach(cb => {
            cb.addEventListener('change', () => {
                if (cb.checked) {
                    container.querySelectorAll('.vampiro-bencao').forEach(other => {
                        if (other !== cb) other.checked = false;
                    });
                }
                updateVampiroAttributes();
            });
        });

        const renderVampiroChecklist = (options, maxSelect, title, hintText) => {
            const checklistDiv = document.getElementById('vampiro-power-checklist');
            const checklistContainer = document.getElementById('vampiro-mutation-container');
            const checklistLabel = document.getElementById('vampiro-checklist-label');
            const checklistHint = document.getElementById('vampiro-checklist-hint');

            if (checklistLabel) checklistLabel.textContent = title || 'Poderes Herdados';
            if (checklistHint) checklistHint.textContent = hintText || `Escolha até ${maxSelect}`;

            checklistContainer.innerHTML = options.map(o => `
                <div class="bencao-item">
                    <label class="check">
                        <input type="checkbox" class="vampiro-mut" id="vampiro-mut-${o.id}" value="${o.id}">
                        <span>${o.name}</span>
                        <span class="bencao-desc-toggle" data-toggle="${o.id}" title="Ver descrição">?</span>
                    </label>
                    <div class="bencao-desc-body" id="desc-vampiro-mut-${o.id}">${o.desc || ''}</div>
                </div>`).join('');

            checklistContainer.querySelectorAll('.bencao-desc-toggle').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const desc = document.getElementById('desc-vampiro-mut-' + btn.dataset.toggle);
                    if (desc) desc.classList.toggle('active');
                });
            });

            checklistContainer.querySelectorAll('.vampiro-mut').forEach(cb => {
                cb.addEventListener('change', () => {
                    const count = checklistContainer.querySelectorAll('.vampiro-mut:checked').length;
                    if (count > maxSelect) {
                        alert(`Você só pode escolher até ${maxSelect} ${maxSelect === 1 ? 'poder' : 'poderes'}!`);
                        cb.checked = false;
                    }
                    updateVampiroAttributes();
                });
            });

            checklistDiv.classList.remove('hidden');
        };

        const onVampiroPowerChange = () => {
            const raceKey = document.getElementById('vampiro-race')?.value;
            const powerVal = document.getElementById('vampiro-power')?.value;
            const subpowerDiv = document.getElementById('vampiro-subpower-select');
            const subpowerSelect = document.getElementById('vampiro-subpower');
            const subpowerLabel = document.getElementById('vampiro-subpower-label');
            const checklistDiv = document.getElementById('vampiro-power-checklist');
            const checklistContainer = document.getElementById('vampiro-mutation-container');

            subpowerDiv.classList.add('hidden');
            subpowerSelect.innerHTML = '<option value="">Selecione</option>';
            checklistDiv.classList.add('hidden');
            checklistContainer.innerHTML = '';

            if (raceKey === 'kallyanach') {
                if (powerVal === 'heranca') {
                    subpowerLabel.textContent = 'Tipo da Herança:';
                    const elementos = ['Ácido', 'Eletricidade', 'Fogo', 'Frio', 'Luz', 'Trevas'];
                    subpowerSelect.innerHTML = '<option value="">Selecione</option>' +
                        elementos.map(el => `<option value="${el}">${el} (RD 5)</option>`).join('');
                    subpowerDiv.classList.remove('hidden');
                } else if (powerVal === 'bencao') {
                    if (typeof KALLYANACH_BENCAOS !== 'undefined') {
                        const bencaoOptions = Object.entries(KALLYANACH_BENCAOS).map(([id, b]) => ({
                            id,
                            name: b.name,
                            desc: b.desc || ''
                        }));
                        renderVampiroChecklist(bencaoOptions, 2, 'Bênçãos de Kallyadranoch', 'Escolha até 2');
                    }
                }
            } else if (raceKey === 'kobold') {
                if (powerVal === 'talentos') {
                    if (typeof KOBOLD_TALENTS !== 'undefined') {
                        const talentOptions = Object.entries(KOBOLD_TALENTS).map(([id, t]) => ({
                            id,
                            name: t.name,
                            desc: t.desc || ''
                        }));
                        renderVampiroChecklist(talentOptions, 2, 'Talentos do Bando', 'Escolha até 2');
                    }
                }
            } else if (raceKey === 'aberrant') {
                if (powerVal === 'mutacao') {
                    if (typeof ABERRANT_MUTATIONS !== 'undefined') {
                        const mutOptions = Object.entries(ABERRANT_MUTATIONS).map(([id, m]) => ({
                            id,
                            name: m.name,
                            desc: m.desc || ''
                        }));
                        renderVampiroChecklist(mutOptions, 2, 'Mutações', 'Escolha até 2');
                    }
                }
            }

            updateVampiroAttributes();
        };

        // Resquícios da Outra Vida
        const populateVampiroPowers = () => {
            const raceKey = document.getElementById('vampiro-race')?.value;
            const powerSelect = document.getElementById('vampiro-power');
            const selectDiv = document.getElementById('vampiro-power-select');
            const subpowerDiv = document.getElementById('vampiro-subpower-select');
            const subpowerSelect = document.getElementById('vampiro-subpower');
            const checklistDiv = document.getElementById('vampiro-power-checklist');
            const checklistContainer = document.getElementById('vampiro-mutation-container');
            const race = raceKey ? RACE_DATA[raceKey] : null;

            powerSelect.innerHTML = '<option value="">Selecione</option>';
            subpowerSelect.innerHTML = '<option value="">Selecione</option>';
            checklistContainer.innerHTML = '';
            selectDiv.classList.add('hidden');
            subpowerDiv.classList.add('hidden');
            checklistDiv.classList.add('hidden');

            if (!race) return;

            if (raceKey === 'kallyanach') {
                powerSelect.innerHTML = `
                    <option value="">Selecione</option>
                    <option value="heranca">Herança Dracônica</option>
                    <option value="bencao">Bênção de Kallyadranoch (Escolha 2)</option>`;
                selectDiv.classList.remove('hidden');
                return;
            }

            if (raceKey === 'kobold') {
                const baseOptions = (race.racialPowers || []).map((p, i) => `<option value="base_${i}">${p.name}</option>`).join('');
                powerSelect.innerHTML = `
                    <option value="">Selecione</option>
                    ${baseOptions}
                    <option value="talentos">Talentos do Bando (Escolha 2)</option>`;
                selectDiv.classList.remove('hidden');
                return;
            }

            if (raceKey === 'aberrant') {
                powerSelect.innerHTML = `
                    <option value="">Selecione</option>
                    <option value="mutacao" selected>Mutação (Escolha 2)</option>`;
                selectDiv.classList.remove('hidden');
                if (typeof ABERRANT_MUTATIONS !== 'undefined') {
                    renderVampiroChecklist(
                        Object.entries(ABERRANT_MUTATIONS).map(([id, m]) => ({ id, name: m.name, desc: m.desc || '' })),
                        2,
                        'Mutações',
                        'Escolha até 2'
                    );
                }
                return;
            }

            const config = getInheritablePowerConfig(race);
            if (!config) return;

            if (config.type === 'checklist') {
                renderVampiroChecklist(config.options, config.maxSelect || 1, 'Poderes Herdados', `Escolha até ${config.maxSelect || 1}`);
            } else {
                config.options.forEach((p, i) => {
                    const opt = document.createElement('option');
                    opt.value = i;
                    opt.textContent = p.name;
                    powerSelect.appendChild(opt);
                });
                selectDiv.classList.remove('hidden');
            }
        };

        container.querySelector('#vampiro-resquicios').addEventListener('change', (e) => {
            const checked = e.target.checked;
            document.getElementById('vampiro-race-select').classList.toggle('hidden', !checked);
            document.getElementById('vampiro-power-select').classList.add('hidden');
            document.getElementById('vampiro-subpower-select').classList.add('hidden');
            document.getElementById('vampiro-power-checklist').classList.add('hidden');
            updateVampiroAttributes();
        });
        container.querySelector('#vampiro-race').addEventListener('change', () => {
            populateVampiroPowers();
            updateVampiroAttributes();
        });
        container.querySelector('#vampiro-power').addEventListener('change', onVampiroPowerChange);
        container.querySelector('#vampiro-subpower').addEventListener('change', updateVampiroAttributes);
    }

    function updateVampiroAttributes() {
        const raceId = racaSelect.value;
        if (raceId !== 'vampiro') return;
        const race = RACE_DATA[raceId];

        applyRaceAttributes(race.attributes, race.isChoice, race.choiceCount, race.lockedChoiceAttributes, race.maxChoicePerAttribute);

        const dynamicPowers = [];
        document.querySelectorAll('.vampiro-bencao:checked').forEach(cb => {
            const key = cb.dataset.key;
            const bencao = VAMPIRO_BENCAOS[key];
            if (bencao) dynamicPowers.push({ name: bencao.name, desc: bencao.desc });
        });

        // Resquícios da Outra Vida
        const resquiciosChecked = document.getElementById('vampiro-resquicios')?.checked;
        const resquiciosRaceKey = document.getElementById('vampiro-race')?.value;
        const selectedRace = resquiciosRaceKey ? RACE_DATA[resquiciosRaceKey] : null;

        let resquiciosLabel = null;

        if (resquiciosChecked && selectedRace) {
            resquiciosLabel = selectedRace.name;
            const powerVal = document.getElementById('vampiro-power')?.value;

            if (resquiciosRaceKey === 'kallyanach') {
                if (powerVal === 'heranca') {
                    const elemento = document.getElementById('vampiro-subpower')?.value;
                    if (elemento) {
                        dynamicPowers.push({
                            name: `Resquícios da Outra Vida (${selectedRace.name})`,
                            desc: `Você herda a habilidade "Herança Dracônica (${elemento})" da raça ${selectedRace.name} e seu tamanho (Médio). Você é uma criatura do tipo monstro e recebe redução 5 contra dano de ${elemento.toLowerCase()}.`
                        });
                    } else {
                        dynamicPowers.push({
                            name: `Resquícios da Outra Vida (${selectedRace.name})`,
                            desc: `Você herda a habilidade "Herança Dracônica" da raça ${selectedRace.name} e seu tamanho (Médio). Escolha um tipo de energia.`
                        });
                    }
                } else if (powerVal === 'bencao') {
                    const selectedIds = Array.from(document.querySelectorAll('.vampiro-mut:checked')).map(cb => cb.value);
                    if (selectedIds.length) {
                        selectedIds.forEach(id => {
                            const b = typeof KALLYANACH_BENCAOS !== 'undefined' ? KALLYANACH_BENCAOS[id] : null;
                            if (b) {
                                dynamicPowers.push({
                                    name: `Resquícios da Outra Vida: ${b.name}`,
                                    desc: `Você herda a bênção "${b.name}" da raça ${selectedRace.name} e seu tamanho (Médio). ${b.desc || ''}`
                                });
                            }
                        });
                    } else {
                        dynamicPowers.push({
                            name: `Resquícios da Outra Vida (${selectedRace.name})`,
                            desc: `Você herda a habilidade "Bênção de Kallyadranoch" da raça ${selectedRace.name} e seu tamanho (Médio). Escolha até 2 bênçãos.`
                        });
                    }
                } else {
                    dynamicPowers.push({
                        name: `Resquícios da Outra Vida (${selectedRace.name})`,
                        desc: `Você herda uma habilidade da raça ${selectedRace.name} e seu tamanho (Médio).`
                    });
                }
            } else if (resquiciosRaceKey === 'kobold') {
                if (powerVal === 'talentos') {
                    const selectedIds = Array.from(document.querySelectorAll('.vampiro-mut:checked')).map(cb => cb.value);
                    const isGrande = selectedIds.includes('amontoados');
                    const tamanho = isGrande ? 'Grande' : 'Médio';
                    if (selectedIds.length) {
                        selectedIds.forEach(id => {
                            const t = typeof KOBOLD_TALENTS !== 'undefined' ? KOBOLD_TALENTS[id] : null;
                            if (t) {
                                dynamicPowers.push({
                                    name: `Resquícios da Outra Vida: ${t.name}`,
                                    desc: `Você herda o talento "${t.name}" da raça ${selectedRace.name} e seu tamanho (${tamanho}). ${t.desc || ''}`
                                });
                            }
                        });
                    } else {
                        dynamicPowers.push({
                            name: `Resquícios da Outra Vida (${selectedRace.name})`,
                            desc: `Você herda a habilidade "Talentos do Bando" da raça ${selectedRace.name} e seu tamanho (Médio). Escolha até 2 talentos.`
                        });
                    }
                } else if (powerVal && powerVal.startsWith('base_')) {
                    const idx = parseInt(powerVal.replace('base_', ''));
                    const p = selectedRace.racialPowers[idx];
                    if (p) {
                        dynamicPowers.push({
                            name: `Resquícios da Outra Vida (${selectedRace.name})`,
                            desc: `Você herda a habilidade "${p.name}" da raça ${selectedRace.name} e seu tamanho (Médio). ${p.desc || ''}`
                        });
                    }
                } else {
                    dynamicPowers.push({
                        name: `Resquícios da Outra Vida (${selectedRace.name})`,
                        desc: `Você herda uma habilidade da raça ${selectedRace.name} e seu tamanho (Médio).`
                    });
                }
            } else if (resquiciosRaceKey === 'aberrant') {
                const selectedIds = Array.from(document.querySelectorAll('.vampiro-mut:checked')).map(cb => cb.value);
                if (selectedIds.length) {
                    selectedIds.forEach(id => {
                        const m = typeof ABERRANT_MUTATIONS !== 'undefined' ? ABERRANT_MUTATIONS[id] : null;
                        if (m) {
                            dynamicPowers.push({
                                name: `Resquícios da Outra Vida: ${m.name}`,
                                desc: `Você herda a mutação "${m.name}" da raça ${selectedRace.name} e seu tamanho (Médio). ${m.desc || ''}`
                            });
                        }
                    });
                } else {
                    dynamicPowers.push({
                        name: `Resquícios da Outra Vida (${selectedRace.name})`,
                        desc: `Você herda mutações da raça ${selectedRace.name} e seu tamanho (Médio). Escolha até 2 mutações.`
                    });
                }
            } else {
                const config = getInheritablePowerConfig(selectedRace);
                if (config?.type === 'checklist') {
                    const selectedIds = Array.from(document.querySelectorAll('.vampiro-mut:checked')).map(cb => cb.value);
                    const selectedPower = selectedIds.length ? config.options.find(o => o.id === selectedIds[0]) : null;
                    const tamanho = getInheritedTamanho(resquiciosRaceKey, selectedPower);
                    if (selectedIds.length) {
                        selectedIds.forEach(id => {
                            const opt = config.options.find(o => o.id === id);
                            dynamicPowers.push({
                                name: `Resquícios da Outra Vida (${selectedRace.name})`,
                                desc: `Você herda a habilidade "${opt.name}" da raça ${selectedRace.name} e seu tamanho (${tamanho}). ${opt.desc}`
                            });
                        });
                    } else {
                        dynamicPowers.push({
                            name: `Resquícios da Outra Vida (${selectedRace.name})`,
                            desc: `Você herda habilidades da raça ${selectedRace.name} e seu tamanho (${tamanho}).`
                        });
                    }
                } else if (config) {
                    const powerIndex = document.getElementById('vampiro-power')?.value;
                    const power = powerIndex !== '' ? config.options[parseInt(powerIndex)] : null;
                    const tamanho = getInheritedTamanho(resquiciosRaceKey, power);
                    dynamicPowers.push({
                        name: `Resquícios da Outra Vida (${selectedRace.name})`,
                        desc: power
                            ? `Você herda a habilidade "${power.name}" da raça ${selectedRace.name} e seu tamanho (${tamanho}). ${power.desc}`
                            : `Você herda uma habilidade da raça ${selectedRace.name} e seu tamanho (${tamanho}).`
                    });
                }
            }
        } else if (resquiciosChecked) {
            dynamicPowers.push({
                name: 'Resquícios da Outra Vida',
                desc: 'Você se torna treinado em uma perícia ou recebe um poder geral. Alternativamente, pode herdar uma raça humanoide ou monstro.'
            });
        }

        // Exibe descrição do poder herdado dentro do fold
        const resquiciosInfo = document.getElementById('vampiro-resquicios-info');
        if (resquiciosInfo) {
            const resquiciosPowers = dynamicPowers.filter(p => p.name.startsWith('Resquícios'));
            if (resquiciosPowers.length > 0) {
                resquiciosInfo.innerHTML = resquiciosPowers.map(p => `<b>${p.name}</b><br>${p.desc}`).join('<br><br>');
                resquiciosInfo.classList.remove('hidden');
            } else {
                resquiciosInfo.innerHTML = '';
                resquiciosInfo.classList.add('hidden');
            }
        }

        document.getElementById('bonusMessage').innerHTML =
            'Carisma +1, +1 em dois atributos diferentes (exceto Constituição), Constituição −1' +
            (resquiciosLabel ? `<br><b>Resquícios:</b> ${resquiciosLabel}` : '');

        renderRacialPowers(race, dynamicPowers);
        updateAll();
    }

    // ── FEÉRICO ────────────────────────────────────────────────
    function createFeericoUi(container) {
        if (typeof FEERICO_BENCAOS === 'undefined') return;
        const entries = Object.entries(FEERICO_BENCAOS);
        container.innerHTML = `
        <details class="fold" style="margin-top:12px">
            <summary class="fold-summary">Bênção das Fadas <span class="fold-hint">Escolha 4</span></summary>
            <div class="checklist fold-body">
            <p style="margin:0 0 8px">Escolha quatro bênçãos. Você pode escolher outras dessas bênçãos no lugar de poderes de classe.</p>
            ${entries.map(([key, b]) => `
                <div class="bencao-item">
                    <label class="check">
                        <input type="checkbox" class="feerico-bencao" id="feerico-bencao-${key}" data-key="${key}">
                        <span>${b.name}</span>
                        <span class="bencao-desc-toggle" data-toggle="${key}" title="Ver descrição">?</span>
                    </label>
                    <div class="bencao-desc-body" id="desc-feerico-${key}">${b.desc}</div>
                </div>`).join('')}
            </div>
        </details>`;

        container.querySelectorAll('.bencao-desc-toggle').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const desc = document.getElementById('desc-feerico-' + btn.dataset.toggle);
                if (desc) desc.classList.toggle('active');
            });
        });

        container.querySelectorAll('.feerico-bencao').forEach(cb => {
            cb.addEventListener('change', () => {
                const checked = container.querySelectorAll('.feerico-bencao:checked');
                if (checked.length > 4) {
                    cb.checked = false;
                    alert('Você só pode escolher 4 bênçãos!');
                }
                updateFeericoAttributes();
            });
        });
    }

    function updateFeericoAttributes() {
        const raceId = racaSelect.value;
        if (raceId !== 'feerico') return;
        const race = RACE_DATA[raceId];
        if (!race?.calculateAttributes) return;

        const { baseAttributes, isChoice, choiceCount, maxChoicePerAttribute, selectedPowers } = race.calculateAttributes();

        // applyRaceAttributes já preserva os +1 livres por cima dos bônus das bênçãos
        applyRaceAttributes(baseAttributes, isChoice, choiceCount, [], maxChoicePerAttribute);

        renderRacialPowers(race, selectedPowers);
        updateAll();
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
                    ${Object.entries(QAREEN_UBANERI_LINHAGENS).map(([key, l]) =>
            `<option value="${key}">${l.name}</option>`
        ).join('')}
                </select>
            </div>`;
        container.querySelector('#qareen-ubaneri-linhagem')
            .addEventListener('change', renderQareenUbaneriPowers);
    }

    function renderQareenUbaneriPowers() {
        if (racaSelect.value !== 'qareenUbaneri') return;
        const race = RACE_DATA.qareenUbaneri;
        if (!race) return;

        const key = document.getElementById('qareen-ubaneri-linhagem')?.value || '';
        const linhagem = window.QAREEN_UBANERI_LINHAGENS?.[key];
        const dynamicPowers = linhagem ? [{
            name: `Linhagem Kipane (${linhagem.name})`,
            desc: `${window.QAREEN_UBANERI_INTRO || ''} ${linhagem.desc}`.trim()
        }] : [];

        document.getElementById('bonusMessage').innerHTML =
            'Sabedoria +1, +1 em dois atributos' +
            (linhagem ? `<br><b>Linhagem:</b> ${linhagem.name}` : '');
        renderRacialPowers(race, dynamicPowers);
        updateAll();
    }

    // Chamada pelo handleRaceChange ao selecionar a raça: aplica os atributos
    // (uma única vez) e desenha os poderes.
    function updateQareenUbaneriAttributes() {
        if (racaSelect.value !== 'qareenUbaneri') return;
        const race = RACE_DATA.qareenUbaneri;
        if (!race) return;
        applyRaceAttributes(race.attributes, race.isChoice, race.choiceCount, race.lockedChoiceAttributes, race.maxChoicePerAttribute);
        renderQareenUbaneriPowers();
        updateAll();
    }

    // Vincula createCustomUi após definição (script.js carrega depois de racas_dragaobrasil.js)
    if (RACE_DATA.vampiro) RACE_DATA.vampiro.createCustomUi = createVampiroUi;
    if (RACE_DATA.feerico) RACE_DATA.feerico.createCustomUi = createFeericoUi;
    if (RACE_DATA.licantropo) RACE_DATA.licantropo.createCustomUi = createLicantropoUi;
    if (RACE_DATA.qareenUbaneri) RACE_DATA.qareenUbaneri.createCustomUi = createQareenUbaneriUi;
    if (RACE_DATA.lobisomem) RACE_DATA.lobisomem.createCustomUi = createLobisomemUi;

    // ── UPDATE FUNÇÕES ─────────────────────────────────────────
    // Raças cujo racas.js define calculateAttributes() seguem o mesmo fluxo:
    // calcula → aplica atributos → renderiza poderes → atualiza a tela.
    function makeCalcUpdater(raceKey) {
        return function () {
            if (racaSelect.value !== raceKey) return;
            const race = RACE_DATA[raceKey];
            if (!race?.calculateAttributes) return;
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

    const updateGolemAttributes = makeCalcUpdater('golem');
    const updateAberrantAttributes = makeCalcUpdater('aberrant');
    // Kobold: antes os atributos (Des +2, For −1) nunca eram aplicados e os
    // talentos escolhidos não iam para a lista de poderes/ficha.
    const updateKoboldAttributes = makeCalcUpdater('kobold');
    const updateMoreauAttributes = makeCalcUpdater('moreau');
    const updateDuendeAttributes = makeCalcUpdater('duende');
    const updateOsteonAttributes = makeCalcUpdater('osteon');
    const updateYidishanAttributes = makeCalcUpdater('yidishan');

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
    function isDragaoBrasilFilterActive() {
        return !!document.getElementById('dragaobrasilCheckbox')?.checked;
    }

    function isBestiarioFilterActive() {
        return !!document.getElementById('bestiarioCheckbox')?.checked;
    }

    function isLicantropiaSourceActive() {
        return isDragaoBrasilFilterActive() || isBestiarioFilterActive();
    }

    // O Bestiário só traz o lobisomem (lobo); os demais tipos vêm do Dragão Brasil.
    // Se o Dragão Brasil estiver ativo, todos os tipos ficam disponíveis.
    function getAvailableLicantropoTipos() {
        if (!window.LICANTROPO_TIPOS) return {};
        if (isDragaoBrasilFilterActive()) return LICANTROPO_TIPOS;
        if (isBestiarioFilterActive() && LICANTROPO_TIPOS.lobo) {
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
        const EXCECOES_LICANTROPIA = ['humano', 'feerico'];
        return r.raca === 'Humanoide' || EXCECOES_LICANTROPIA.includes(raceId);
    }

    // Sincroniza as opções do seletor de tipo da maldição com as fontes ativas.
    // Ex.: só Bestiário marcado → apenas "Lobo".
    function refreshLicantropiaTipoOptions() {
        const sel = document.getElementById('licantropia-tipo');
        if (!sel) return;
        const tipos = getAvailableLicantropoTipos();
        const keys = Object.keys(tipos);
        if (!keys.length) return;

        const current = sel.value;
        sel.innerHTML = keys.map(key => `<option value="${key}">${tipos[key].nome}</option>`).join('');

        const next = tipos[current] ? current : keys[0];
        const changed = next !== current;
        sel.value = next;

        if (changed) refreshRacialPowers();
    }

    function updateLicantropiaOverlay() {
        const licContainer = document.getElementById('licantropia-container');
        if (!licContainer) return;
        const raceId = racaSelect.value;
        const canContract = canContractLicantropia(raceId);

        if (canContract) {
            if (!document.getElementById('licantropia-overlay')) {
                appendLicantropiaOverlay(licContainer);
            } else {
                refreshLicantropiaTipoOptions();
            }
        } else {
            if (licContainer.innerHTML !== '') {
                const ativa = document.getElementById('licantropia-ativa');
                const wasActive = !!ativa?.checked;
                licContainer.innerHTML = '';
                const curseList = document.getElementById('licantropia-powers-list');
                if (curseList) curseList.innerHTML = '';
                if (wasActive) refreshRacialPowers();
            }
        }
    }

    // Lê a seleção da maldição (raça Licantropo ou maldição em outra raça)
    function getLicantropiaSelection() {
        const raceId = racaSelect.value;
        let prefix;
        if (raceId === 'licantropo') prefix = 'licantropo';
        else if (raceId === 'lobisomem') prefix = 'lobisomem';
        else if (canContractLicantropia(raceId) && document.getElementById('licantropia-ativa')?.checked) prefix = 'licantropia';
        else return null;

        const tipoKey = raceId === 'lobisomem'
            ? 'lobo'
            : (document.getElementById(`${prefix}-tipo`)?.value || 'lobo');
        const tipo = LICANTROPO_TIPOS[tipoKey];
        if (!tipo) return null;
        const controlar = document.getElementById(`${prefix}-controlar`)?.checked || false;
        const forma = controlar ? (document.getElementById(`${prefix}-forma`)?.value || 'hibrida') : 'hibrida';
        return { tipoKey, tipo, controlar, forma };
    }

    function getLicantropiaCursePowers() {
        if (racaSelect.value === 'licantropo') return [];
        if (!canContractLicantropia(racaSelect.value)) return [];
        if (!document.getElementById('licantropia-ativa')?.checked) return [];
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
                    <label for="licantropia-tipo" class="field-label">
                        <span class="section-title" style="font-size:18px">Tipo de Licantropo</span>
                    </label>
                    <select id="licantropia-tipo">
                        ${Object.entries(getAvailableLicantropoTipos()).map(([key, t]) => `<option value="${key}">${t.nome}</option>`).join('')}
                    </select>

                    <div class="checklist" style="margin-top:12px">
                        <label class="check">
                            <input type="checkbox" id="licantropia-controlar">
                            <span>Possui o poder Controlar Licantropia</span>
                        </label>
                    </div>

                    <div style="margin-top:12px">
                        <label for="licantropia-forma" class="field-label">
                            <span class="section-title" style="font-size:18px">Forma de Transformação</span>
                        </label>
                        <select id="licantropia-forma">
                            <option value="hibrida">Forma híbrida</option>
                            <option value="fera" disabled>Forma de fera (requer Controlar Licantropia)</option>
                        </select>
                    </div>
                </div>
            </div>
        </details>`;
        container.appendChild(wrap);

        const ativa = wrap.querySelector('#licantropia-ativa');
        const opcoes = wrap.querySelector('#licantropia-opcoes');
        const controlar = wrap.querySelector('#licantropia-controlar');
        const forma = wrap.querySelector('#licantropia-forma');

        ativa.addEventListener('change', () => {
            opcoes.classList.toggle('hidden', !ativa.checked);
            refreshRacialPowers();
        });

        wrap.querySelector('#licantropia-tipo').addEventListener('change', refreshRacialPowers);

        controlar.addEventListener('change', () => {
            const feraOption = forma.querySelector('option[value="fera"]');
            feraOption.disabled = !controlar.checked;
            feraOption.textContent = controlar.checked
                ? 'Forma de fera'
                : 'Forma de fera (requer Controlar Licantropia)';
            if (!controlar.checked) forma.value = 'hibrida';
            refreshRacialPowers();
        });

        forma.addEventListener('change', refreshRacialPowers);
    }

    // ── LICANTROPO ─────────────────────────────────────────────
    function createLicantropoUi(container) {
        if (!window.LICANTROPO_TIPOS) return;

        container.innerHTML = `
            <div class="fold-body" style="margin-top:12px">
                <label for="licantropo-tipo" class="field-label">
                    <span class="section-title" style="font-size:18px">Tipo de Licantropo</span>
                </label>
                <select id="licantropo-tipo">
                    ${Object.entries(LICANTROPO_TIPOS).map(([key, tipo]) =>
            `<option value="${key}">${tipo.nome}</option>`
        ).join('')}
                </select>

                <div class="checklist" style="margin-top:12px">
                    <label class="check">
                        <input type="checkbox" id="licantropo-controlar">
                        <span>Possui o poder Controlar Licantropia</span>
                    </label>
                </div>

                <div style="margin-top:12px">
                    <label for="licantropo-forma" class="field-label">
                        <span class="section-title" style="font-size:18px">Forma de Transformação</span>
                    </label>
                    <select id="licantropo-forma">
                        <option value="hibrida">Forma híbrida</option>
                        <option value="fera" disabled>Forma de fera (requer Controlar Licantropia)</option>
                    </select>
                </div>

                <p style="margin-top:10px;font-size:13px;color:var(--text-secondary)">
                    Sem Controlar Licantropia, a transformação involuntária assume a forma híbrida
                    e as ações do personagem ficam sob controle do mestre.
                </p>
            </div>`;

        container.querySelector('#licantropo-tipo')
            .addEventListener('change', updateLicantropoAttributes);

        container.querySelector('#licantropo-controlar')
            .addEventListener('change', () => {
                const controlar = document.getElementById('licantropo-controlar').checked;
                const forma = document.getElementById('licantropo-forma');
                const feraOption = forma.querySelector('option[value="fera"]');

                feraOption.disabled = !controlar;
                feraOption.textContent = controlar
                    ? 'Forma de fera'
                    : 'Forma de fera (requer Controlar Licantropia)';

                if (!controlar) forma.value = 'hibrida';

                updateLicantropoAttributes();
            });

        container.querySelector('#licantropo-forma')
            .addEventListener('change', updateLicantropoAttributes);
    }

    function updateLicantropoAttributes() {
        if (racaSelect.value !== 'licantropo') return;

        const race = RACE_DATA.licantropo;
        const tipoKey = document.getElementById('licantropo-tipo')?.value || 'lobo';
        const tipo = LICANTROPO_TIPOS[tipoKey];
        const controlar = document.getElementById('licantropo-controlar')?.checked || false;
        const forma = controlar
            ? (document.getElementById('licantropo-forma')?.value || 'hibrida')
            : 'hibrida';

        if (!race || !tipo) return;

        applyRaceAttributes(race.attributes, false, 0);

        const dynamicPowers = buildLicantropiaDynamicPowers(tipo, controlar, forma);

        document.getElementById('bonusMessage').innerHTML =
            'Sem modificadores de atributos próprios' +
            `<br><b>Tipo:</b> ${tipo.nome}` +
            `<br><b>Forma:</b> ${forma === 'hibrida' ? 'Híbrida' : 'Fera'}` +
            (controlar ? '<br><b>Poder:</b> Controlar Licantropia' : '');
        renderRacialPowers(race, dynamicPowers);
        updateAll();
    }

    // ── LOBISOMEM (Bestiário) ──────────────────────────────────
    function createLobisomemUi(container) {
        if (!window.LICANTROPO_TIPOS?.lobo) return;
        container.innerHTML = `
            <div class="fold-body" style="margin-top:12px">
                <p style="margin:0 0 8px;font-size:13px;color:var(--text-secondary)">
                    <b>Tipo:</b> Lobo (Bestiário). A transformação involuntária assume sempre a
                    <b>forma híbrida</b>; morto ou inconsciente, o lobisomem reverte à forma humanoide.
                </p>
                <div class="checklist">
                    <label class="check">
                        <input type="checkbox" id="lobisomem-controlar">
                        <span>Possui o poder Controlar Licantropia</span>
                    </label>
                </div>
                <div style="margin-top:12px">
                    <label for="lobisomem-forma" class="field-label">
                        <span class="section-title" style="font-size:18px">Forma de Transformação</span>
                    </label>
                    <select id="lobisomem-forma">
                        <option value="hibrida">Forma híbrida</option>
                        <option value="fera" disabled>Forma de lobo (requer Controlar Licantropia)</option>
                    </select>
                </div>
                <p style="margin-top:10px;font-size:13px;color:var(--text-secondary)">
                    Sem Controlar Licantropia, a transformação involuntária assume a forma híbrida
                    e as ações do personagem ficam sob controle do mestre.
                </p>
            </div>`;

        container.querySelector('#lobisomem-controlar')
            .addEventListener('change', () => {
                const controlar = document.getElementById('lobisomem-controlar').checked;
                const forma = document.getElementById('lobisomem-forma');
                const feraOption = forma.querySelector('option[value="fera"]');
                feraOption.disabled = !controlar;
                feraOption.textContent = controlar
                    ? 'Forma de lobo'
                    : 'Forma de lobo (requer Controlar Licantropia)';
                if (!controlar) forma.value = 'hibrida';
                updateLobisomemAttributes();
            });

        container.querySelector('#lobisomem-forma')
            .addEventListener('change', updateLobisomemAttributes);
    }

    function updateLobisomemAttributes() {
        if (racaSelect.value !== 'lobisomem') return;
        const race = RACE_DATA.lobisomem;
        const tipo = window.LICANTROPO_TIPOS?.lobo;
        if (!race || !tipo) return;

        const controlar = document.getElementById('lobisomem-controlar')?.checked || false;
        const forma = controlar
            ? (document.getElementById('lobisomem-forma')?.value || 'hibrida')
            : 'hibrida';

        applyRaceAttributes(race.attributes, false, 0);

        const dynamicPowers = buildLicantropiaDynamicPowers(tipo, controlar, forma, {
            baseRace: race,
            feraLabel: 'Lobo'
        });

        document.getElementById('bonusMessage').innerHTML =
            'Sem modificadores de atributos próprios' +
            `<br><b>Tipo:</b> ${tipo.nome}` +
            `<br><b>Forma:</b> ${forma === 'hibrida' ? 'Híbrida' : 'de Lobo'}` +
            (controlar ? '<br><b>Poder:</b> Controlar Licantropia' : '<br><b>Transformação:</b> involuntária (forma híbrida)');
        renderRacialPowers(race, dynamicPowers);
        updateAll();
    }


    function updateKallyanachAttributes() {
        if (racaSelect.value !== 'kallyanach') return;
        const race = RACE_DATA.kallyanach;
        applyRaceAttributes(race.attributes, race.isChoice, race.choiceCount, race.lockedChoiceAttributes, race.maxChoicePerAttribute);
        renderRacialPowers(race, race.getSelectedPowers());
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

        // 1. Desmarcar todos os checkboxes de raças adicionais
        document.querySelectorAll('#race-specific-options input[type="checkbox"], #licantropia-container input[type="checkbox"]').forEach(cb => {
            cb.checked = false;
        });

        // 2. Resetar todos os selects de raças adicionais
        document.querySelectorAll('#race-specific-options select, #licantropia-container select').forEach(sel => {
            sel.selectedIndex = 0;
        });

        // 3. Voltar raça para "outros" (e tirar da lista raças fora dos filtros)
        populateRaceSelect('outros');
        handleRaceChange();

        // 4. Zerar distribuição de pontos
        ATTRIBUTES.forEach(attr => {
            document.getElementById(attr).value = 0;
            document.getElementById(`${attr}_racial`).value = 0;
            document.getElementById(`${attr}_outros`).value = 0;
        });

        // 5. Resetar pontos para o padrão
        basePoints = 10;
        togglePontos.checked = false;
        pontosInput.classList.add('hidden');
        salvarPontosBtn.classList.add('hidden');

        // 6. Limpar estado salvo e atualizar
        localStorage.removeItem('t20_calc_state');
        updateAll();
    }

    // ── DRAG ──────────────────────────────────────────────────
    function makeDraggable(el) {
        let dragging = false, ox, oy;
        el.addEventListener('mousedown', e => {
            if (['INPUT', 'SELECT', 'BUTTON', 'LABEL', 'SPAN'].includes(e.target.tagName)) return;
            dragging = true; ox = e.clientX - el.offsetLeft; oy = e.clientY - el.offsetTop; el.style.cursor = 'grabbing';
        });
        document.addEventListener('mousemove', e => { if (dragging) { el.style.left = `${e.clientX - ox}px`; el.style.top = `${e.clientY - oy}px`; } });
        document.addEventListener('mouseup', () => { dragging = false; el.style.cursor = 'move'; });
    }

    function saveState() {
        const state = {
            racaId: racaSelect.value,
            basePoints: basePoints,
            // Salva quais filtros de livros estão ativos
            filtrosLivros: Array.from(document.querySelectorAll('.race-filter')).map(cb => ({
                id: cb.id,
                checked: cb.checked
            })),
            baseAttributes: ATTRIBUTES.reduce((acc, attr) => {
                acc[attr] = document.getElementById(attr).value;
                return acc;
            }, {}),
            outrosAttributes: ATTRIBUTES.reduce((acc, attr) => {
                acc[attr] = document.getElementById(`${attr}_outros`).value;
                return acc;
            }, {}),
            customChoices: Array.from(document.querySelectorAll('#race-specific-options input, #race-specific-options select, #licantropia-container input, #licantropia-container select')).map(el => ({
                id: el.id,
                value: el.type === 'checkbox' ? el.checked : el.value
            })),
            racialChoices: ATTRIBUTES.reduce((acc, attr) => {
                acc[attr] = document.getElementById(`${attr}_racial`).value;
                return acc;
            }, {}),
            configColOutros: document.getElementById('toggleOutrosInput').checked
        };
        localStorage.setItem('t20_calc_state', JSON.stringify(state));
    }

    // Retorna true se havia um estado salvo válido.
    function loadState() {
        let state;
        try { state = JSON.parse(localStorage.getItem('t20_calc_state') || 'null'); } catch (e) { state = null; }
        if (!state || typeof state !== 'object') return false;

        // 1. Restaura os filtros de livros
        (state.filtrosLivros || []).forEach(f => {
            const cb = document.getElementById(f.id);
            if (cb) cb.checked = f.checked;
        });

        // 2. Monta a lista mantendo a raça salva (mesmo fora dos filtros) e a seleciona
        populateRaceSelect(state.racaId);
        handleRaceChange();

        // 3. Configuração da coluna "Outros"
        if (state.configColOutros) {
            const toggle = document.getElementById('toggleOutrosInput');
            toggle.checked = true;
            document.querySelectorAll('.outros-col').forEach(col => { col.style.display = 'table-cell'; });
        }

        // 4. Restaura Pontos e Atributos
        if (Number.isFinite(state.basePoints)) basePoints = state.basePoints;
        ATTRIBUTES.forEach(attr => {
            document.getElementById(attr).value = state.baseAttributes?.[attr] || 0;
            document.getElementById(`${attr}_outros`).value = state.outrosAttributes?.[attr] || 0;
        });
        updateAll();

        // 5. Restaura UI específica da raça com um delay para o DOM carregar
        setTimeout(() => {
            (state.customChoices || []).forEach(choice => {
                const el = document.getElementById(choice.id);
                if (el) {
                    if (el.type === 'checkbox') el.checked = choice.value;
                    else el.value = choice.value;
                    el.dispatchEvent(new Event('change'));
                }
            });

            // Restaura bônus raciais editáveis (como Humano)
            ATTRIBUTES.forEach(attr => {
                const input = document.getElementById(`${attr}_racial`);
                if (input && state.racialChoices?.[attr]) {
                    input.value = state.racialChoices[attr];
                }
            });
            updateAll();
        }, 150);
        return true;
    }

    // ── EXPORT PARA FICHA ────────────────────────────────────
    function enviarAtributosParaFicha() {
        const attrMap = { forca: 'FOR', destreza: 'DES', constituicao: 'CON', inteligencia: 'INT', sabedoria: 'SAB', carisma: 'CAR' };
        const atributos = {};
        ATTRIBUTES.forEach(a => { const el = document.getElementById(`total_${a}`); atributos[attrMap[a]] = el ? el.textContent : '0'; });

        const raceId = racaSelect.value;
        const race = RACE_DATA[raceId];
        const racaNome = race?.name?.split('/')[0] || '';

        let tamanho = race?.tamanho || 'Médio';
        const gt = document.getElementById('golem-tamanho'); if (gt?.value) tamanho = gt.value;
        const dt = document.getElementById('duende-tamanho'); if (dt?.value) tamanho = dt.value;
        if (tamanho === 'Medio') tamanho = 'Médio'; // value dos selects de Golem/Duende vem sem acento
        const licSel = getLicantropiaSelection(); // raça Licantropo ou maldição em outra raça
        if (licSel && licSel.forma === 'fera') {
            if (licSel.tipoKey === 'rato') tamanho = 'Minúsculo';
            else if (licSel.tipoKey === 'texugo') tamanho = 'Pequeno';
            else tamanho = 'Médio';
        }

        const poderesRaciais = _currentRacialPowers.map(p => ({ name: p.name, desc: p.desc || '' }));

        let fichaData = JSON.parse(localStorage.getItem('t20SheetData') || '{}');
        if (!fichaData.attrs) fichaData.attrs = {};
        fichaData.attrs = { ...fichaData.attrs, ...atributos };
        if (racaNome) fichaData.charRace = racaNome;
        if (tamanho) fichaData.charSize = tamanho;

        // Salva em racialPowers (campo dedicado da ficha)
        fichaData.racialPowers = poderesRaciais;

        // Também envia para classAbilities — mesmo caminho do Compilado de Poderes (main-Poderes.js).
        // Remove envios anteriores da calculadora pelo nome para não duplicar ao reenviar.
        if (!fichaData.classAbilities) fichaData.classAbilities = [];
        if (poderesRaciais.length > 0) {
            const nomesPoderes = new Set(poderesRaciais.map(p => p.name));
            fichaData.classAbilities = fichaData.classAbilities.filter(p => !nomesPoderes.has(p.name));
            fichaData.classAbilities = [...poderesRaciais, ...fichaData.classAbilities];
        }

        // Magias raciais escolhidas na calculadora (Qareen, Sereia, Sílfide, etc.)
        // entram na lista de magias da ficha (t20SheetData.spells.list).
        const magiasRaciais = mergeRaceSpellsIntoSheet(fichaData);

        localStorage.setItem('t20SheetData', JSON.stringify(fichaData));
        alert(`Atributos${racaNome ? ` e raça "${racaNome}"` : ''}${tamanho ? ` (${tamanho})` : ''}${magiasRaciais ? `, ${magiasRaciais} magia(s)` : ''} enviados!\n\nA ficha será aberta em uma nova aba.`);
        window.open('../ficha/', '_blank');
    }

    // ── EVENT LISTENERS ───────────────────────────────────────
    document.getElementById('reset-button').addEventListener('click', smartReset);
    document.getElementById('enviar-ficha-button').addEventListener('click', enviarAtributosParaFicha);
    document.querySelectorAll('.race-filter').forEach(cb => cb.addEventListener('change', handleFilterChange));
    racaSelect.addEventListener('change', handleRaceChange);

    // ── EXPOR AO GLOBAL (necessário para racas.js chamar via event listeners) ──
    window.updateAll = updateAll;
    window.applyRaceAttributes = applyRaceAttributes;
    window.renderRacialPowers = renderRacialPowers;
    window.createSuragelUi = createSuragelUi;
    window.updateGolemAttributes = updateGolemAttributes;
    window.updateAberrantAttributes = updateAberrantAttributes;
    window.updateKoboldAttributes = updateKoboldAttributes;
    window.updateMoreauAttributes = updateMoreauAttributes;
    window.updateDuendeAttributes = updateDuendeAttributes;
    window.updateAggelusAttributes = updateAggelusAttributes;
    window.updateSulfureAttributes = updateSulfureAttributes;
    window.updateKallyanachAttributes = updateKallyanachAttributes;
    window.updateOsteonAttributes = updateOsteonAttributes;
    window.updateYidishanAttributes = updateYidishanAttributes;
    window.updateVampiroAttributes = updateVampiroAttributes;
    window.updateFeericoAttributes = updateFeericoAttributes;
    window.updateLicantropoAttributes = updateLicantropoAttributes;
    window.updateLobisomemAttributes = updateLobisomemAttributes;
    window.updateQareenUbaneriAttributes = updateQareenUbaneriAttributes;

    // ── INICIALIZAÇÃO ─────────────────────────────────────────
    populateAttributeTable();
    hideOutrosColumn();
    populateRaceSelect('outros');

    const params = new URLSearchParams(window.location.search);
    const urlRaceId = params.get('raca');
    if (urlRaceId && RACE_DATA[urlRaceId]) {
        applyUrlRace(urlRaceId);
        applyUrlAttributes(params);
    } else if (!loadState()) {
        handleRaceChange();
    }

    // ── URL: atributos já distribuídos (vindos da ficha) ─────
    function applyUrlAttributes(params) {
        const hasAttrs = ATTRIBUTES.some(attr => params.has(attr));
        const hasPts = params.has('pts');
        const hasOutros = ATTRIBUTES.some(attr => params.has(`outros_${attr}`));
        if (!hasAttrs && !hasPts && !hasOutros) return;

        const pts = parseInt(params.get('pts'), 10);
        if (!isNaN(pts) && pts >= 0) basePoints = pts;

        ATTRIBUTES.forEach(attr => {
            const baseEl = document.getElementById(attr);
            const raw = params.get(attr);
            if (raw !== null && baseEl) {
                let v = parseInt(raw, 10);
                if (isNaN(v)) v = 0;
                baseEl.value = String(Math.max(-1, Math.min(4, v)));
            }

            const outroEl = document.getElementById(`${attr}_outros`);
            const rawOutro = params.get(`outros_${attr}`);
            if (rawOutro !== null && outroEl) {
                let o = parseInt(rawOutro, 10);
                if (isNaN(o)) o = 0;
                outroEl.value = String(o);
            }
        });

        if (hasOutros) {
            const toggle = document.getElementById('toggleOutrosInput');
            if (toggle) {
                toggle.checked = true;
                document.querySelectorAll('.outros-col').forEach(col => { col.style.display = 'table-cell'; });
            }
        }

        updateAll();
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
        localStorage.removeItem('t20_calc_state');
        populateRaceSelect(raceId);
        handleRaceChange();
    }

});
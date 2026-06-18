/** Tabla de catálogo reutilizable: búsqueda, chips, orden, acciones, filas expandibles. */
const DXCleanCatalog = (() => {
  function flattenSearch(item, columns) {
    return columns.map(col => {
      if (col.searchValue) return col.searchValue(item);
      if (col.renderText) return col.renderText(item);
      const v = item[col.key];
      return v == null ? '' : String(v);
    }).join(' ');
  }

  function create(root, config) {
    const el = typeof root === 'string' ? document.getElementById(root) : root;
    let allData = [];
    let filtered = [];
    let sortKey = config.defaultSort?.key ?? null;
    let sortDir = config.defaultSort?.dir ?? 'asc';
    let activeChip = config.defaultChip ?? 'all';
    let expandedId = null;

    const chipsHtml = config.filters?.length
      ? `<div class="catalog__chips" role="toolbar" aria-label="Filtros">
          ${config.filters.map(f => `<button type="button" class="catalog__chip ${f.id === activeChip ? 'catalog__chip--active' : ''}" data-chip="${f.id}">${DXCleanUI.escapeHtml(f.label)}</button>`).join('')}
        </div>`
      : '';

    el.innerHTML = `
      <div class="catalog">
        <div class="catalog__toolbar">
          <div class="catalog__search-wrap">
            <span class="catalog__search-icon" aria-hidden="true">⌕</span>
            <input type="search" class="catalog__search" placeholder="${DXCleanUI.escapeAttr(config.searchPlaceholder || 'Buscar… (/)')}" autocomplete="off" aria-label="Buscar">
          </div>
          <div class="catalog__meta">
            <span class="catalog__count"></span>
            ${config.compactToggle ? `<button type="button" class="btn btn--ghost btn--sm catalog__compact" title="Vista compacta">▤</button>` : ''}
            ${config.onAdd ? `<button type="button" class="btn btn--primary btn--sm catalog__add btn-touch" title="Atajo: N">${DXCleanUI.escapeHtml(config.addLabel || '+ Nuevo')}</button>` : ''}
          </div>
        </div>
        ${chipsHtml}
        <div class="catalog__table-wrap table-wrap">
          <table class="catalog__table data-table">
            <thead><tr></tr></thead>
            <tbody></tbody>
          </table>
        </div>
        <div class="catalog__empty" hidden></div>
      </div>`;

    const catalogRoot = el.querySelector('.catalog');
    const searchInput = el.querySelector('.catalog__search');
    const tbody = el.querySelector('tbody');
    const thead = el.querySelector('thead tr');
    const countEl = el.querySelector('.catalog__count');
    const emptyEl = el.querySelector('.catalog__empty');
    const tableWrap = el.querySelector('.catalog__table-wrap');
    const chipsEl = el.querySelector('.catalog__chips');

    DXCleanApp.initCompactMode(catalogRoot);

    config.columns.forEach(col => {
      const th = document.createElement('th');
      th.textContent = col.label;
      if (col.width) th.style.width = col.width;
      if (col.align) th.style.textAlign = col.align;
      if (col.sortable !== false && col.key) {
        th.classList.add('catalog__th-sortable');
        th.dataset.key = col.key;
        th.onclick = () => toggleSort(col.key);
      }
      thead.appendChild(th);
    });

    if (config.actions?.length) {
      const th = document.createElement('th');
      th.className = 'catalog__actions-col';
      th.textContent = '';
      thead.appendChild(th);
    }

    function setChip(id) {
      activeChip = id;
      chipsEl?.querySelectorAll('.catalog__chip').forEach(btn => {
        btn.classList.toggle('catalog__chip--active', btn.dataset.chip === id);
      });
      applyFilter();
    }

    chipsEl?.querySelectorAll('.catalog__chip').forEach(btn => {
      btn.onclick = () => setChip(btn.dataset.chip);
    });

    if (config.defaultChip && config.defaultChip !== 'all') {
      setTimeout(() => { searchInput.focus(); searchInput.select(); }, 300);
    }

    function toggleSort(key) {
      if (sortKey === key) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
      else { sortKey = key; sortDir = 'asc'; }
      thead.querySelectorAll('th').forEach(th => {
        th.classList.remove('catalog__th--asc', 'catalog__th--desc');
        if (th.dataset.key === sortKey) th.classList.add(sortDir === 'asc' ? 'catalog__th--asc' : 'catalog__th--desc');
      });
      applyFilter();
    }

    function applyFilter() {
      const q = searchInput.value.trim().toLowerCase();
      filtered = allData.filter(item => {
        if (config.filters?.length && activeChip !== 'all') {
          const chip = config.filters.find(f => f.id === activeChip);
          if (chip?.match && !chip.match(item)) return false;
        }
        if (!q) return true;
        if (config.filterFn) return config.filterFn(item, q);
        return flattenSearch(item, config.columns).toLowerCase().includes(q);
      });

      if (sortKey) {
        const col = config.columns.find(c => c.key === sortKey);
        filtered.sort((a, b) => {
          let av = col?.sortValue ? col.sortValue(a) : a[sortKey];
          let bv = col?.sortValue ? col.sortValue(b) : b[sortKey];
          if (typeof av === 'string') av = av.toLowerCase();
          if (typeof bv === 'string') bv = bv.toLowerCase();
          if (av == null && bv == null) return 0;
          if (av == null) return 1;
          if (bv == null) return -1;
          if (av < bv) return sortDir === 'asc' ? -1 : 1;
          if (av > bv) return sortDir === 'asc' ? 1 : -1;
          return 0;
        });
      }
      render();
    }

    function renderExpandPanel(item) {
      if (!config.renderExpand) return '';
      const id = item[config.idKey || 'id'];
      if (expandedId !== id) return '';
      const colSpan = config.columns.length + (config.actions?.length ? 1 : 0);
      return `<tr class="catalog__expand-row" data-expand-for="${id}">
        <td colspan="${colSpan}">${config.renderExpand(item, api)}</td>
      </tr>`;
    }

    const api = {
      collapse() { expandedId = null; render(); },
      expand(id) { expandedId = id; render(); },
      getExpandedId: () => expandedId,
      refresh: applyFilter
    };

    function render() {
      countEl.textContent = filtered.length === allData.length
        ? `${allData.length} registro${allData.length !== 1 ? 's' : ''}`
        : `${filtered.length} de ${allData.length}`;

      if (filtered.length === 0) {
        tableWrap.hidden = true;
        emptyEl.hidden = false;
        if (allData.length === 0) {
          emptyEl.innerHTML = DXCleanUI.emptyState(
            config.emptyIcon || '📋',
            config.emptyTitle || 'Sin registros',
            config.emptyDesc || '',
            config.onAdd ? `<button type="button" class="btn btn--primary catalog__add-empty btn-touch">${DXCleanUI.escapeHtml(config.addLabel || '+ Nuevo')}</button>` : ''
          );
          emptyEl.querySelector('.catalog__add-empty')?.addEventListener('click', () => config.onAdd?.());
        } else {
          emptyEl.innerHTML = `<p class="catalog__no-results">Sin coincidencias${searchInput.value ? ` para «${DXCleanUI.escapeHtml(searchInput.value)}»` : ''}</p>`;
        }
        return;
      }

      tableWrap.hidden = false;
      emptyEl.hidden = true;

      tbody.innerHTML = filtered.map(item => {
        const rowCls = config.rowClass ? config.rowClass(item) : '';
        const id = item[config.idKey || 'id'];
        const cells = config.columns.map(col => {
          const content = col.render ? col.render(item) : DXCleanUI.escapeHtml(item[col.key] ?? '—');
          return `<td${col.align ? ` style="text-align:${col.align}"` : ''}${col.nowrap ? ' class="nowrap"' : ''}>${content}</td>`;
        }).join('');

        const actions = config.actions?.length
          ? `<td class="catalog__actions"><div class="row-actions">${config.actions.map(act => {
              if (act.visible && !act.visible(item)) return '';
              const cls = [act.danger ? 'row-actions__btn--danger' : '', act.primary ? 'row-actions__btn--primary' : ''].filter(Boolean).join(' ');
              const label = act.label || act.icon || '';
              return `<button type="button" class="btn btn--ghost btn--sm row-actions__btn btn-touch ${cls}" title="${DXCleanUI.escapeAttr(act.title || act.label || '')}" aria-label="${DXCleanUI.escapeAttr(act.title || act.label || '')}" data-action="${act.id}" data-id="${id}">${label}</button>`;
            }).join('')}</div></td>`
          : '';

        const expanded = expandedId === id;
        const rowClsFull = [rowCls, expanded ? 'catalog__row-expanded' : ''].filter(Boolean).join(' ');
        return `<tr class="${rowClsFull}" data-id="${id}">${cells}${actions}</tr>${renderExpandPanel(item)}`;
      }).join('');

      tbody.querySelectorAll('[data-action]').forEach(btn => {
        btn.onclick = (ev) => {
          ev.stopPropagation();
          const item = allData.find(x => x[config.idKey || 'id'] === +btn.dataset.id);
          config.actions.find(a => a.id === btn.dataset.action)?.onClick?.(item, btn);
        };
      });

    if (config.renderExpand) {
      config.bindExpand?.(tbody, api);
    }

      if (config.onRowClick || config.onRowDblClick) {
        tbody.querySelectorAll('tr[data-id]').forEach(tr => {
          tr.classList.add('catalog__row-clickable');
          tr.ondblclick = (ev) => {
            if (ev.target.closest('.row-actions, .catalog__expand-panel, .catalog__inline-input')) return;
            const item = allData.find(x => x[config.idKey || 'id'] === +tr.dataset.id);
            if (config.onRowDblClick) config.onRowDblClick(item);
            else if (item.estado === 1) config.onDblClickPrint?.(item);
          };
          tr.onclick = (ev) => {
            if (ev.target.closest('.row-actions, .catalog__expand-panel, .catalog__inline-input')) return;
            const item = allData.find(x => x[config.idKey || 'id'] === +tr.dataset.id);
            const id = item[config.idKey || 'id'];
            if (config.renderExpand && config.shouldExpand?.(item)) {
              expandedId = expandedId === id ? null : id;
              render();
              return;
            }
            config.onRowClick?.(item);
          };
        });
      }
    }

    searchInput.addEventListener('input', DXCleanUI.debounce(applyFilter, 180));
    el.querySelector('.catalog__add')?.addEventListener('click', () => config.onAdd?.());
    el.querySelector('.catalog__compact')?.addEventListener('click', () => {
      DXCleanApp.toggleCompactMode(catalogRoot);
    });

    if (config.defaultSort?.key) toggleSort(config.defaultSort.key);

    return {
      setData(data) { allData = data ?? []; applyFilter(); },
      getData() { return allData; },
      refresh() { applyFilter(); },
      clearSearch() { searchInput.value = ''; applyFilter(); },
      setChip,
      focusSearch() { searchInput.focus(); searchInput.select(); },
      getSearchInput: () => searchInput,
      collapseExpand: () => { expandedId = null; render(); }
    };
  }

  return { create };
})();

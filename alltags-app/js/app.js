(function () {
  const U = window.AppUtils;
  const Catalog = window.AppCatalog;
  const Storage = window.AppStorage;

  let state = Storage.load();
  let expandedLinkedTodos = new Set();
  let showCompletedToday = false;
  let showShoppingInputInMode = false;
  let notesSearchQuery = '';
  let focusState = {
    open: false,
    skippedIds: [],
    timerSeconds: 0,
    timerRunning: false,
    timerInterval: null
  };
  let eveningState = {
    open: false,
    queueIds: [],
    index: 0
  };

  const ICONS = {
    check: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    todos: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 10l2 2 4-4"/><line x1="8" y1="15" x2="16" y2="15"/></svg>',
    shopping: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.5L21 8H6"/></svg>',
    packing: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/><line x1="9" y1="12" x2="15" y2="12"/></svg>',
    notes: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l5 5v13a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><polyline points="14 3 14 8 19 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
    routines: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>',
    settings: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.4 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    focus: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 3h6l-1 7 3 3v2H7v-2l3-3-1-7z"/></svg>',
    more: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>'
  };

  function persist() {
    Storage.save(state);
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.settings.theme || 'system');
  }

  function getCategoryName(catId) {
    const found = Catalog.CATEGORIES.find((c) => c.id === catId);
    return found ? found.name : 'Sonstiges';
  }

  function getActiveShoppingList() {
    return (
      state.shoppingLists.find((l) => l.id === state.ui.activeShoppingListId) ||
      state.shoppingLists[0]
    );
  }

  function getShoppingListById(id) {
    return state.shoppingLists.find((l) => l.id === id) || null;
  }

  // ---- Navigation & Header ----

  function getVisibleTabs() {
    const tabs = [
      { id: 'todos', label: 'To-Dos', icon: ICONS.todos },
      { id: 'shopping', label: 'Einkauf', icon: ICONS.shopping }
    ];
    if (state.settings.tabs.packing) {
      tabs.push({ id: 'packing', label: 'Packen', icon: ICONS.packing });
    }
    if (state.settings.tabs.notes) {
      tabs.push({ id: 'notes', label: 'Notizen', icon: ICONS.notes });
    }
    if (state.settings.tabs.routines) {
      tabs.push({ id: 'routines', label: 'Tag', icon: ICONS.routines });
    }
    return tabs;
  }

  function switchTab(tabId) {
    const visible = getVisibleTabs();
    if (!visible.some((t) => t.id === tabId)) {
      tabId = 'todos';
    }
    state.ui.activeTab = tabId;
    persist();
    renderNavAndPanels();
    renderActiveTab();
  }

  function renderNavAndPanels() {
    const visible = getVisibleTabs();
    if (!visible.some((t) => t.id === state.ui.activeTab)) {
      state.ui.activeTab = 'todos';
      persist();
    }

    const nav = document.getElementById('bottom-nav');
    nav.innerHTML = visible
      .map(
        (t) => `
      <button type="button" class="nav-btn ${state.ui.activeTab === t.id ? 'active' : ''}" data-nav-tab="${t.id}">
        ${t.icon}
        <span>${t.label}</span>
      </button>`
      )
      .join('');

    nav.querySelectorAll('[data-nav-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.navTab));
    });

    ['todos', 'shopping', 'packing', 'notes', 'routines'].forEach((id) => {
      const panel = document.getElementById(`panel-${id}`);
      if (panel) {
        panel.classList.toggle('active', state.ui.activeTab === id);
      }
    });
  }

  function renderHeader() {
    const titleEl = document.getElementById('header-title');
    const subEl = document.getElementById('header-subtitle');
    const actionsEl = document.getElementById('header-actions');

    const tab = state.ui.activeTab;
    const today = U.todayStr();

    if (tab === 'todos') {
      const openToday = getTodayOpenTodos();
      const overdueCount = openToday.filter((t) => t.dueDate < today).length;
      titleEl.textContent = 'To-Dos';
      subEl.textContent =
        openToday.length === 0
          ? 'Alles erledigt für heute'
          : overdueCount > 0
            ? `${openToday.length} offen (${overdueCount} überfällig)`
            : `${openToday.length} offen für heute`;

      actionsEl.innerHTML = `
        <button type="button" class="pill-action-btn" id="hdr-focus-btn" title="Fokus-Modus">${ICONS.focus}<span>Fokus</span></button>
        <button type="button" class="pill-action-btn" id="hdr-evening-btn" title="Abend-Aufräumen">${ICONS.moon}<span>Abend</span></button>
        <button type="button" class="icon-btn" id="hdr-settings-btn" aria-label="Einstellungen">${ICONS.settings}</button>
      `;
      document.getElementById('hdr-focus-btn').addEventListener('click', openFocusMode);
      document.getElementById('hdr-evening-btn').addEventListener('click', openEveningMode);
      document.getElementById('hdr-settings-btn').addEventListener('click', openSettingsSheet);
    } else if (tab === 'shopping') {
      const activeList = getActiveShoppingList();
      const openCount = activeList.items.filter((i) => !i.checked).length;
      titleEl.textContent = 'Einkaufsliste';
      subEl.textContent =
        openCount === 0 ? `${activeList.name}: leer` : `${activeList.name}: ${openCount} offen`;

      actionsEl.innerHTML = `
        <button type="button" class="pill-action-btn" id="hdr-cat-btn">Kategorien</button>
        <button type="button" class="icon-btn" id="hdr-settings-btn" aria-label="Einstellungen">${ICONS.settings}</button>
      `;
      document.getElementById('hdr-cat-btn').addEventListener('click', openCategoryOrderSheet);
      document.getElementById('hdr-settings-btn').addEventListener('click', openSettingsSheet);
    } else if (tab === 'packing') {
      titleEl.textContent = 'Packlisten';
      subEl.textContent = `${state.packingLists.length} Vorlagen`;
      actionsEl.innerHTML = `<button type="button" class="icon-btn" id="hdr-settings-btn" aria-label="Einstellungen">${ICONS.settings}</button>`;
      document.getElementById('hdr-settings-btn').addEventListener('click', openSettingsSheet);
    } else if (tab === 'notes') {
      titleEl.textContent = 'Notizen';
      subEl.textContent = `${state.notes.length} Notizzettel`;
      actionsEl.innerHTML = `<button type="button" class="icon-btn" id="hdr-settings-btn" aria-label="Einstellungen">${ICONS.settings}</button>`;
      document.getElementById('hdr-settings-btn').addEventListener('click', openSettingsSheet);
    } else if (tab === 'routines') {
      const doneToday = state.routines.filter((r) => r.history && r.history[today]).length;
      titleEl.textContent = 'Tages-Routinen';
      subEl.textContent = `${doneToday} von ${state.routines.length} heute abgehakt`;
      actionsEl.innerHTML = `<button type="button" class="icon-btn" id="hdr-settings-btn" aria-label="Einstellungen">${ICONS.settings}</button>`;
      document.getElementById('hdr-settings-btn').addEventListener('click', openSettingsSheet);
    }
  }

  function renderActiveTab() {
    renderHeader();
    const tab = state.ui.activeTab;
    if (tab === 'todos') renderTodosTab();
    else if (tab === 'shopping') renderShoppingTab();
    else if (tab === 'packing') renderPackingTab();
    else if (tab === 'notes') renderNotesTab();
    else if (tab === 'routines') renderRoutinesTab();
  }

  // ---- To-Do Logik & Rendering ----

  function sortTodayTodos(list) {
    return list.slice().sort((a, b) => {
      if (a.dueDate !== b.dueDate) {
        return a.dueDate < b.dueDate ? -1 : 1;
      }
      if (a.priority !== b.priority) {
        return a.priority === 'high' ? -1 : 1;
      }
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
  }

  function getTodayOpenTodos() {
    const today = U.todayStr();
    return sortTodayTodos(
      state.todos.filter((t) => !t.done && t.dueDate && t.dueDate <= today)
    );
  }

  function getUpcomingOpenTodos() {
    const today = U.todayStr();
    return state.todos
      .filter((t) => !t.done && t.dueDate && t.dueDate > today)
      .slice()
      .sort((a, b) => {
        if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
        if (a.priority !== b.priority) return a.priority === 'high' ? -1 : 1;
        return (a.createdAt || 0) - (b.createdAt || 0);
      });
  }

  function getLaterOpenTodos() {
    return state.todos
      .filter((t) => !t.done && !t.dueDate)
      .slice()
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  }

  function computeNextDueDate(currentDueDate, repeat) {
    const today = U.todayStr();
    const base = currentDueDate && currentDueDate > today ? currentDueDate : today;
    if (repeat === 'daily') return U.addDays(base, 1);
    if (repeat === 'weekly') return U.addDays(base, 7);
    if (repeat === 'monthly') return U.addMonths(base, 1);
    return null;
  }

  function toggleTodoDone(todoId) {
    const todo = state.todos.find((t) => t.id === todoId);
    if (!todo) return;
    const today = U.todayStr();

    if (!todo.done) {
      todo.done = true;
      todo.completedAt = today;
      let spawnedId = null;

      if (todo.repeat && todo.repeat !== 'none') {
        const nextDue = computeNextDueDate(todo.dueDate, todo.repeat);
        const clone = {
          id: U.uid(),
          title: todo.title,
          dueDate: nextDue,
          priority: todo.priority,
          repeat: todo.repeat,
          note: todo.note || '',
          linkedShoppingListId: todo.linkedShoppingListId || null,
          done: false,
          completedAt: null,
          createdAt: Date.now()
        };
        state.todos.push(clone);
        spawnedId = clone.id;
      }

      persist();
      renderActiveTab();

      U.showToast('Aufgabe erledigt', 'Rückgängig', () => {
        todo.done = false;
        todo.completedAt = null;
        if (spawnedId) {
          state.todos = state.todos.filter((t) => t.id !== spawnedId);
        }
        persist();
        renderActiveTab();
      });
    } else {
      todo.done = false;
      todo.completedAt = null;
      persist();
      renderActiveTab();
    }
  }

  function addQuickTodo(title) {
    const clean = title.trim();
    if (!clean) return;

    const view = state.ui.todoView;
    const today = U.todayStr();
    let dueDate = today;
    if (view === 'upcoming') dueDate = U.addDays(today, 1);
    else if (view === 'later') dueDate = null;

    const linkedShoppingListId = U.isShoppingRelated(clean)
      ? state.shoppingLists[0].id
      : null;

    state.todos.push({
      id: U.uid(),
      title: clean,
      dueDate,
      priority: 'normal',
      repeat: 'none',
      note: '',
      linkedShoppingListId,
      done: false,
      completedAt: null,
      createdAt: Date.now()
    });
    persist();
    renderActiveTab();

    if (linkedShoppingListId) {
      U.showToast('Einkaufsliste automatisch verknüpft');
    }
  }

  function renderTodoItemHtml(todo) {
    const today = U.todayStr();
    const isOverdue = !todo.done && todo.dueDate && todo.dueDate < today;
    const overdueDays = isOverdue ? U.diffDays(todo.dueDate, today) : 0;

    const badges = [];
    if (isOverdue) {
      badges.push(`<span class="badge overdue">${U.escapeHtml(U.formatOverdueLabel(overdueDays))}</span>`);
    }
    if (todo.priority === 'high') {
      badges.push('<span class="badge priority">Wichtig</span>');
    }
    if (todo.repeat && todo.repeat !== 'none') {
      const map = { daily: 'Täglich', weekly: 'Wöchentlich', monthly: 'Monatlich' };
      badges.push(`<span class="badge">${map[todo.repeat]}</span>`);
    }
    if (state.ui.todoView === 'later') {
      badges.push(`<button type="button" class="mini-btn" data-move-today="${todo.id}">Heute</button>`);
    }

    let linkedHtml = '';
    if (!todo.done && todo.linkedShoppingListId) {
      const sList = getShoppingListById(todo.linkedShoppingListId) || state.shoppingLists[0];
      const openItems = sList.items.filter((i) => !i.checked);
      const isExpanded = expandedLinkedTodos.has(todo.id);
      const previewChips = openItems
        .slice(0, 4)
        .map((i) => `<span class="linked-chip">${i.qty ? U.escapeHtml(i.qty) + ' ' : ''}${U.escapeHtml(i.name)}</span>`)
        .join('');
      const moreCount = openItems.length > 4 ? `<span class="linked-chip">+${openItems.length - 4} weitere</span>` : '';

      linkedHtml = `
        <div class="linked-shop-box">
          <div class="linked-shop-head">
            <span class="linked-shop-label">${U.escapeHtml(sList.name)}: ${openItems.length} offen</span>
            <div class="linked-shop-actions">
              <button type="button" class="mini-btn" data-toggle-linked="${todo.id}">${isExpanded ? 'Einklappen' : 'Anzeigen'}</button>
              <button type="button" class="mini-btn accent" data-start-shop="${sList.id}">Einkauf</button>
            </div>
          </div>
          ${!isExpanded && openItems.length > 0 ? `<div class="linked-shop-chips">${previewChips}${moreCount}</div>` : ''}
          ${
            isExpanded
              ? `
            <div class="linked-shop-expanded">
              ${
                openItems.length === 0
                  ? '<div style="font-size:0.84rem;color:var(--text-muted)">Liste ist gerade leer.</div>'
                  : openItems
                      .map(
                        (item) => `
                  <div class="linked-shop-item">
                    <button type="button" class="check-btn" data-inline-shop-check="${sList.id}|${item.id}" aria-label="Artikel abhaken">
                      <span class="check-circle"></span>
                    </button>
                    <span>${item.qty ? `<span class="qty-pill">${U.escapeHtml(item.qty)}</span>` : ''}${U.escapeHtml(item.name)}</span>
                  </div>`
                      )
                      .join('')
              }
              <form class="linked-inline-add" data-inline-shop-form="${sList.id}">
                <input type="text" class="linked-inline-input" placeholder="+ Artikel direkt ergänzen..." aria-label="Artikel direkt ergänzen">
                <button type="submit" class="mini-btn accent">Dazu</button>
              </form>
            </div>`
              : ''
          }
        </div>`;
    }

    return `
      <div class="item-row ${todo.done ? 'is-done' : ''}">
        <button type="button" class="check-btn ${todo.done ? 'checked' : ''}" data-toggle-todo="${todo.id}" aria-label="Aufgabe abhaken">
          <span class="check-circle">${todo.done ? ICONS.check : ''}</span>
        </button>
        <div class="item-main">
          <button type="button" class="item-title-btn" data-edit-todo="${todo.id}">
            <span class="item-title">${U.escapeHtml(todo.title)}</span>
          </button>
          ${todo.note ? `<div class="item-note-preview">${U.escapeHtml(todo.note)}</div>` : ''}
          ${badges.length ? `<div class="item-meta">${badges.join('')}</div>` : ''}
          ${linkedHtml}
        </div>
      </div>`;
  }

  function renderTodosTab() {
    document.querySelectorAll('[data-todo-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.todoView === state.ui.todoView);
    });

    const container = document.getElementById('todo-list-container');
    const view = state.ui.todoView;
    const today = U.todayStr();
    let html = '';

    if (view === 'today') {
      const openToday = getTodayOpenTodos();
      const overdue = openToday.filter((t) => t.dueDate < today);
      const dueToday = openToday.filter((t) => t.dueDate === today);
      const completedToday = state.todos.filter((t) => t.done && t.completedAt === today);

      if (openToday.length === 0) {
        html += `
          <div class="empty-state">
            <div class="empty-state-title">Für heute steht nichts mehr an</div>
            <div>Füge oben eine neue Aufgabe hinzu oder schau bei Demnächst vorbei.</div>
          </div>`;
      } else {
        if (overdue.length > 0) {
          html += `
            <div>
              <h3 class="group-title">Noch offen (${overdue.length})</h3>
              <div class="card-group">${overdue.map(renderTodoItemHtml).join('')}</div>
            </div>`;
        }
        if (dueToday.length > 0) {
          html += `
            <div>
              <h3 class="group-title">Heute (${dueToday.length})</h3>
              <div class="card-group">${dueToday.map(renderTodoItemHtml).join('')}</div>
            </div>`;
        }
      }

      if (completedToday.length > 0) {
        html += `
          <div>
            <button type="button" class="collapse-toggle" id="toggle-done-today">
              <span>Heute erledigt (${completedToday.length})</span>
              <span>${showCompletedToday ? 'Ausblenden' : 'Anzeigen'}</span>
            </button>
            ${
              showCompletedToday
                ? `<div class="card-group" style="margin-top:8px">${completedToday.map(renderTodoItemHtml).join('')}</div>`
                : ''
            }
          </div>`;
      }
    } else if (view === 'upcoming') {
      const upcoming = getUpcomingOpenTodos();
      if (upcoming.length === 0) {
        html = `
          <div class="empty-state">
            <div class="empty-state-title">Keine geplanten Aufgaben</div>
            <div>Aufgaben mit zukünftigem Datum erscheinen hier sauber nach Tagen sortiert.</div>
          </div>`;
      } else {
        const groups = {};
        upcoming.forEach((t) => {
          if (!groups[t.dueDate]) groups[t.dueDate] = [];
          groups[t.dueDate].push(t);
        });
        html = Object.keys(groups)
          .sort()
          .map(
            (dateStr) => `
            <div>
              <h3 class="group-title">${U.escapeHtml(U.formatDateLong(dateStr))}</h3>
              <div class="card-group">${groups[dateStr].map(renderTodoItemHtml).join('')}</div>
            </div>`
          )
          .join('');
      }
    } else {
      const later = getLaterOpenTodos();
      if (later.length === 0) {
        html = `
          <div class="empty-state">
            <div class="empty-state-title">Alles eingeplant</div>
            <div>Hier kannst du Aufgaben ohne festes Datum parken.</div>
          </div>`;
      } else {
        html = `<div class="card-group">${later.map(renderTodoItemHtml).join('')}</div>`;
      }
    }

    container.innerHTML = html;

    // Bind events inside container
    container.querySelectorAll('[data-toggle-todo]').forEach((btn) => {
      btn.addEventListener('click', () => toggleTodoDone(btn.dataset.toggleTodo));
    });
    container.querySelectorAll('[data-edit-todo]').forEach((btn) => {
      btn.addEventListener('click', () => openTodoSheet(btn.dataset.editTodo));
    });
    container.querySelectorAll('[data-move-today]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = state.todos.find((item) => item.id === btn.dataset.moveToday);
        if (t) {
          t.dueDate = U.todayStr();
          persist();
          renderActiveTab();
          U.showToast('Auf heute verschoben');
        }
      });
    });
    container.querySelectorAll('[data-toggle-linked]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleLinked;
        if (expandedLinkedTodos.has(id)) expandedLinkedTodos.delete(id);
        else expandedLinkedTodos.add(id);
        renderTodosTab();
      });
    });
    container.querySelectorAll('[data-start-shop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ui.activeShoppingListId = btn.dataset.startShop;
        state.ui.shoppingMode = true;
        showShoppingInputInMode = false;
        switchTab('shopping');
      });
    });
    container.querySelectorAll('[data-inline-shop-check]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [listId, itemId] = btn.dataset.inlineShopCheck.split('|');
        const list = getShoppingListById(listId);
        const item = list && list.items.find((i) => i.id === itemId);
        if (item) {
          item.checked = !item.checked;
          persist();
          renderActiveTab();
        }
      });
    });
    container.querySelectorAll('[data-inline-shop-form]').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = form.querySelector('input');
        const val = input.value.trim();
        if (!val) return;
        addShoppingItemToList(form.dataset.inlineShopForm, val);
        input.value = '';
        renderActiveTab();
      });
    });

    const toggleDoneBtn = document.getElementById('toggle-done-today');
    if (toggleDoneBtn) {
      toggleDoneBtn.addEventListener('click', () => {
        showCompletedToday = !showCompletedToday;
        renderTodosTab();
      });
    }
  }

  // ---- Shopping Logik & Rendering ----

  function findCatalogProduct(name) {
    const norm = name.trim().toLowerCase();
    const custom = state.customProducts.find((p) => p.name.toLowerCase() === norm);
    if (custom) return custom;
    return Catalog.ITEMS.find((p) => p.name.toLowerCase() === norm) || null;
  }

  function recordProductUsage(name, category) {
    const clean = name.trim();
    const norm = clean.toLowerCase();
    state.productUsage[norm] = (state.productUsage[norm] || 0) + 1;

    const inCatalog = Catalog.ITEMS.some((p) => p.name.toLowerCase() === norm);
    const custom = state.customProducts.find((p) => p.name.toLowerCase() === norm);
    if (!inCatalog && !custom) {
      state.customProducts.push({ name: clean, category: category || 'other', count: 1 });
    } else if (custom) {
      custom.count = (custom.count || 0) + 1;
    }
  }

  function addShoppingItemToList(listId, rawInput, explicitCategory) {
    const list = getShoppingListById(listId) || state.shoppingLists[0];
    const parsed = U.parseShoppingInput(rawInput);
    if (!parsed.name) return;

    const known = findCatalogProduct(parsed.name);
    const finalName = known ? known.name : parsed.name;
    const finalCategory = explicitCategory || (known ? known.category : 'other');

    const existingOpen = list.items.find(
      (i) => !i.checked && i.name.toLowerCase() === finalName.toLowerCase()
    );
    if (existingOpen) {
      if (parsed.qty && !existingOpen.qty) {
        existingOpen.qty = parsed.qty;
      }
      persist();
      renderActiveTab();
      U.showToast(`${finalName} steht schon auf der Liste`);
      return;
    }

    list.items.push({
      id: U.uid(),
      name: finalName,
      category: finalCategory,
      qty: parsed.qty,
      checked: false,
      addedAt: Date.now()
    });
    recordProductUsage(finalName, finalCategory);
    persist();
    renderActiveTab();
  }

  function renderShoppingSuggestions() {
    const input = document.getElementById('shopping-quick-input');
    const box = document.getElementById('shopping-suggestions');
    const query = input.value.trim().toLowerCase();
    if (!query) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }

    const parsed = U.parseShoppingInput(input.value);
    const searchKey = parsed.name.toLowerCase();
    if (!searchKey) {
      box.classList.add('hidden');
      return;
    }

    const combined = [...state.customProducts, ...Catalog.ITEMS];
    const seen = new Set();
    const matches = [];

    for (const prod of combined) {
      const key = prod.name.toLowerCase();
      if (seen.has(key)) continue;
      if (key.includes(searchKey)) {
        seen.add(key);
        matches.push(prod);
      }
    }

    matches.sort((a, b) => {
      const aStarts = a.name.toLowerCase().startsWith(searchKey) ? 0 : 1;
      const bStarts = b.name.toLowerCase().startsWith(searchKey) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
      const ua = state.productUsage[a.name.toLowerCase()] || 0;
      const ub = state.productUsage[b.name.toLowerCase()] || 0;
      return ub - ua;
    });

    const top = matches.slice(0, 6);
    if (top.length === 0) {
      box.innerHTML = `
        <button type="button" class="suggestion-row" data-pick-suggestion="${U.escapeHtml(input.value.trim())}|other">
          <span>+ "${U.escapeHtml(parsed.name)}" neu hinzufügen</span>
          <span class="suggestion-cat">Sonstiges</span>
        </button>`;
    } else {
      box.innerHTML = top
        .map((p) => {
          const display = parsed.qty ? `${parsed.qty} ${p.name}` : p.name;
          return `
            <button type="button" class="suggestion-row" data-pick-suggestion="${U.escapeHtml(display)}|${p.category}">
              <span>${U.escapeHtml(p.name)}${parsed.qty ? ` <small class="qty-pill">${U.escapeHtml(parsed.qty)}</small>` : ''}</span>
              <span class="suggestion-cat">${U.escapeHtml(getCategoryName(p.category))}</span>
            </button>`;
        })
        .join('');
    }

    box.classList.remove('hidden');
    box.querySelectorAll('[data-pick-suggestion]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [val, cat] = btn.dataset.pickSuggestion.split('|');
        addShoppingItemToList(state.ui.activeShoppingListId, val, cat);
        input.value = '';
        box.classList.add('hidden');
        box.innerHTML = '';
      });
    });
  }

  function renderShoppingTab() {
    const activeList = getActiveShoppingList();

    // Listen-Chips oben
    const chipsWrap = document.getElementById('shopping-lists-chips');
    chipsWrap.innerHTML =
      state.shoppingLists
        .map((l) => {
          const count = l.items.filter((i) => !i.checked).length;
          return `
            <button type="button" class="list-chip ${l.id === activeList.id ? 'active' : ''}" data-select-slist="${l.id}">
              <span>${U.escapeHtml(l.name)}</span>
              <span class="list-chip-count">${count}</span>
            </button>`;
        })
        .join('') +
      `<button type="button" class="list-chip" id="add-slist-btn">+ Liste</button>` +
      `<button type="button" class="list-chip" id="manage-slist-btn">Verwalten</button>`;

    chipsWrap.querySelectorAll('[data-select-slist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ui.activeShoppingListId = btn.dataset.selectSlist;
        persist();
        renderActiveTab();
      });
    });
    document.getElementById('add-slist-btn').addEventListener('click', openNewShoppingListSheet);
    document.getElementById('manage-slist-btn').addEventListener('click', openManageShoppingListSheet);

    // Einkaufsmodus-Banner
    const openItems = activeList.items.filter((i) => !i.checked);
    const checkedItems = activeList.items.filter((i) => i.checked);
    const total = activeList.items.length;
    const progress = total > 0 ? Math.round((checkedItems.length / total) * 100) : 0;

    const modeBar = document.getElementById('shopping-mode-bar');
    if (state.ui.shoppingMode) {
      modeBar.className = 'mode-banner is-shopping';
      modeBar.innerHTML = `
        <div class="mode-banner-info">
          <div class="mode-banner-title">Einkaufsmodus aktiv</div>
          <div class="mode-banner-sub">${checkedItems.length} von ${total} im Wagen</div>
          <div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0">
          <button type="button" class="secondary-btn compact" id="toggle-add-in-mode-btn">${showShoppingInputInMode ? 'Eingabe zu' : '+ Artikel'}</button>
          <button type="button" class="primary-btn compact" id="finish-shopping-btn">Einkauf beenden</button>
        </div>`;
      document.getElementById('toggle-add-in-mode-btn').addEventListener('click', () => {
        showShoppingInputInMode = !showShoppingInputInMode;
        renderShoppingTab();
      });
      document.getElementById('finish-shopping-btn').addEventListener('click', openFinishShoppingSheet);
    } else {
      modeBar.className = 'mode-banner';
      modeBar.innerHTML = `
        <div class="mode-banner-info">
          <div class="mode-banner-title">${U.escapeHtml(activeList.name)} planen</div>
          <div class="mode-banner-sub">${openItems.length} offen${checkedItems.length > 0 ? `, ${checkedItems.length} abgehakt` : ''}</div>
        </div>
        <button type="button" class="primary-btn compact" id="start-shopping-btn" ${total === 0 ? 'disabled style="opacity:0.45"' : ''}>Einkauf starten</button>`;
      document.getElementById('start-shopping-btn').addEventListener('click', () => {
        if (total === 0) return;
        state.ui.shoppingMode = true;
        showShoppingInputInMode = false;
        persist();
        renderShoppingTab();
      });
    }

    // Eingabefeld Sichtbarkeit im Einkaufsmodus
    const addWrap = document.getElementById('shopping-add-wrap');
    addWrap.classList.toggle('hidden', state.ui.shoppingMode && !showShoppingInputInMode);

    // Schnell-Chips (häufig genutzte Produkte, die noch nicht offen sind)
    const chipsContainer = document.getElementById('shopping-quick-chips');
    if (state.ui.shoppingMode) {
      chipsContainer.innerHTML = '';
      chipsContainer.classList.add('hidden');
    } else {
      const openNames = new Set(openItems.map((i) => i.name.toLowerCase()));
      const allKnown = [...state.customProducts, ...Catalog.ITEMS];
      const uniqueMap = new Map();
      allKnown.forEach((p) => {
        const key = p.name.toLowerCase();
        if (!uniqueMap.has(key)) uniqueMap.set(key, p);
      });
      const frequent = Array.from(uniqueMap.values())
        .filter((p) => !openNames.has(p.name.toLowerCase()))
        .sort((a, b) => {
          const ua = state.productUsage[a.name.toLowerCase()] || 0;
          const ub = state.productUsage[b.name.toLowerCase()] || 0;
          return ub - ua;
        })
        .slice(0, 8);

      if (frequent.length > 0) {
        chipsContainer.classList.remove('hidden');
        chipsContainer.innerHTML = frequent
          .map(
            (p) => `<button type="button" class="quick-chip" data-quick-add-item="${U.escapeHtml(p.name)}|${p.category}">+ ${U.escapeHtml(p.name)}</button>`
          )
          .join('');
        chipsContainer.querySelectorAll('[data-quick-add-item]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const [name, cat] = btn.dataset.quickAddItem.split('|');
            addShoppingItemToList(activeList.id, name, cat);
          });
        });
      } else {
        chipsContainer.classList.add('hidden');
        chipsContainer.innerHTML = '';
      }
    }

    // Artikelliste nach Supermarkt-Reihenfolge
    const container = document.getElementById('shopping-list-container');
    if (activeList.items.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-title">Diese Liste ist leer</div>
          <div>Tippe oben einen Artikel ein oder wähle einen deiner häufigen Produkte aus.</div>
        </div>`;
      return;
    }

    let html = '';
    const order = state.settings.categoryOrder;
    order.forEach((catId) => {
      const catItems = openItems.filter((i) => i.category === catId);
      if (catItems.length === 0) return;
      html += `
        <div>
          <h3 class="group-title">${U.escapeHtml(getCategoryName(catId))}</h3>
          <div class="card-group">
            ${catItems
              .map(
                (item) => `
              <div class="item-row ${state.ui.shoppingMode ? 'shopping-large' : ''}">
                <button type="button" class="check-btn" data-toggle-sitem="${item.id}" aria-label="Artikel abhaken">
                  <span class="check-circle"></span>
                </button>
                <div class="item-main">
                  <button type="button" class="item-title-btn" data-edit-sitem="${item.id}">
                    <span class="item-title">${item.qty ? `<span class="qty-pill">${U.escapeHtml(item.qty)}</span>` : ''}${U.escapeHtml(item.name)}</span>
                  </button>
                </div>
                <button type="button" class="icon-btn subtle" data-edit-sitem="${item.id}" aria-label="Artikel bearbeiten">${ICONS.more}</button>
              </div>`
              )
              .join('')}
          </div>
        </div>`;
    });

    if (checkedItems.length > 0) {
      html += `
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
            <h3 class="group-title" style="margin:0">Im Wagen (${checkedItems.length})</h3>
            ${
              !state.ui.shoppingMode
                ? `<button type="button" class="mini-btn" id="clear-checked-plan-btn">Abgehakte entfernen</button>`
                : ''
            }
          </div>
          <div class="card-group">
            ${checkedItems
              .map(
                (item) => `
              <div class="item-row is-done ${state.ui.shoppingMode ? 'shopping-large' : ''}">
                <button type="button" class="check-btn checked" data-toggle-sitem="${item.id}" aria-label="Artikel zurücklegen">
                  <span class="check-circle">${ICONS.check}</span>
                </button>
                <div class="item-main">
                  <span class="item-title">${item.qty ? `<span class="qty-pill">${U.escapeHtml(item.qty)}</span>` : ''}${U.escapeHtml(item.name)}</span>
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>`;
    }

    container.innerHTML = html;

    container.querySelectorAll('[data-toggle-sitem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = activeList.items.find((i) => i.id === btn.dataset.toggleSitem);
        if (item) {
          item.checked = !item.checked;
          persist();
          renderActiveTab();
        }
      });
    });

    container.querySelectorAll('[data-edit-sitem]').forEach((btn) => {
      btn.addEventListener('click', () => openShoppingItemSheet(activeList.id, btn.dataset.editSitem));
    });

    const clearPlanBtn = document.getElementById('clear-checked-plan-btn');
    if (clearPlanBtn) {
      clearPlanBtn.addEventListener('click', () => {
        const backup = activeList.items.slice();
        activeList.items = activeList.items.filter((i) => !i.checked);
        persist();
        renderActiveTab();
        U.showToast('Abgehakte entfernt', 'Rückgängig', () => {
          activeList.items = backup;
          persist();
          renderActiveTab();
        });
      });
    }
  }

  // ---- Packlisten ----

  function renderPackingTab() {
    const container = document.getElementById('packing-container');
    const activeId = state.ui.activePackingListId;
    const list = activeId ? state.packingLists.find((p) => p.id === activeId) : null;

    if (!list) {
      state.ui.activePackingListId = null;
      let html = `
        <div style="display:flex;justify-content:flex-end">
          <button type="button" class="primary-btn compact" id="new-packing-btn">Neue Packliste</button>
        </div>`;

      if (state.packingLists.length === 0) {
        html += `
          <div class="empty-state">
            <div class="empty-state-title">Noch keine Packlisten</div>
            <div>Lege wiederverwendbare Listen für Reisen oder Sport an.</div>
          </div>`;
      } else {
        html += state.packingLists
          .map((p) => {
            const checked = p.items.filter((i) => i.checked).length;
            return `
              <button type="button" class="pack-card" data-open-pack="${p.id}">
                <div>
                  <div class="pack-card-title">${U.escapeHtml(p.name)}</div>
                  <div class="pack-card-meta">${checked} von ${p.items.length} eingepackt</div>
                </div>
                <span class="badge">${p.items.length}</span>
              </button>`;
          })
          .join('');
      }

      container.innerHTML = html;
      document.getElementById('new-packing-btn').addEventListener('click', openNewPackingSheet);
      container.querySelectorAll('[data-open-pack]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.ui.activePackingListId = btn.dataset.openPack;
          persist();
          renderPackingTab();
        });
      });
      return;
    }

    const total = list.items.length;
    const done = list.items.filter((i) => i.checked).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    const groups = {};
    list.items.forEach((item) => {
      const g = item.group || 'Sonstiges';
      if (!groups[g]) groups[g] = [];
      groups[g].push(item);
    });

    let html = `
      <div class="pack-detail-head">
        <button type="button" class="secondary-btn compact" id="pack-back-btn">Alle Listen</button>
        <div style="display:flex;gap:6px">
          <button type="button" class="secondary-btn compact" id="pack-reset-btn">Zurücksetzen</button>
          <button type="button" class="secondary-btn compact" id="pack-manage-btn">Bearbeiten</button>
        </div>
      </div>
      <div class="mode-banner" style="margin-bottom:0">
        <div class="mode-banner-info">
          <div class="mode-banner-title">${U.escapeHtml(list.name)}</div>
          <div class="mode-banner-sub">${done} von ${total} eingepackt</div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
      </div>
      <form id="pack-add-form" class="quick-add-row" autocomplete="off" style="margin-bottom:0">
        <input id="pack-add-input" type="text" class="quick-input" placeholder="Eintrag hinzufügen (z. B. Ladekabel)...">
        <button type="submit" class="add-submit-btn" aria-label="Hinzufügen">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
      </form>`;

    if (list.items.length === 0) {
      html += `<div class="empty-state"><div class="empty-state-title">Packliste ist noch leer</div><div>Füge oben die ersten Gegenstände hinzu.</div></div>`;
    } else {
      html += Object.keys(groups)
        .map(
          (gName) => `
          <div>
            <h3 class="group-title">${U.escapeHtml(gName)}</h3>
            <div class="card-group">
              ${groups[gName]
                .map(
                  (item) => `
                <div class="item-row ${item.checked ? 'is-done' : ''}">
                  <button type="button" class="check-btn ${item.checked ? 'checked' : ''}" data-toggle-pitem="${item.id}" aria-label="Eintrag abhaken">
                    <span class="check-circle">${item.checked ? ICONS.check : ''}</span>
                  </button>
                  <div class="item-main">
                    <span class="item-title">${item.qty ? `<span class="qty-pill">${U.escapeHtml(item.qty)}</span>` : ''}${U.escapeHtml(item.name)}</span>
                  </div>
                  <button type="button" class="icon-btn subtle" data-del-pitem="${item.id}" aria-label="Eintrag löschen">
                    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>`
                )
                .join('')}
            </div>
          </div>`
        )
        .join('');
    }

    container.innerHTML = html;

    document.getElementById('pack-back-btn').addEventListener('click', () => {
      state.ui.activePackingListId = null;
      persist();
      renderPackingTab();
    });
    document.getElementById('pack-reset-btn').addEventListener('click', () => {
      const prev = list.items.map((i) => i.checked);
      list.items.forEach((i) => {
        i.checked = false;
      });
      persist();
      renderPackingTab();
      U.showToast('Packliste zurückgesetzt', 'Rückgängig', () => {
        list.items.forEach((i, idx) => {
          i.checked = prev[idx];
        });
        persist();
        renderPackingTab();
      });
    });
    document.getElementById('pack-manage-btn').addEventListener('click', () => openManagePackingSheet(list.id));
    document.getElementById('pack-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('pack-add-input');
      const val = input.value.trim();
      if (!val) return;
      const parsed = U.parseShoppingInput(val);
      list.items.push({
        id: U.uid(),
        name: parsed.name,
        group: 'Sonstiges',
        qty: parsed.qty,
        checked: false
      });
      persist();
      renderPackingTab();
    });

    container.querySelectorAll('[data-toggle-pitem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const it = list.items.find((i) => i.id === btn.dataset.togglePitem);
        if (it) {
          it.checked = !it.checked;
          persist();
          renderPackingTab();
        }
      });
    });
    container.querySelectorAll('[data-del-pitem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        list.items = list.items.filter((i) => i.id !== btn.dataset.delPitem);
        persist();
        renderPackingTab();
      });
    });
  }

  // ---- Notizzettel ----

  function renderNotesTab() {
    const container = document.getElementById('notes-container');
    const q = notesSearchQuery.trim().toLowerCase();
    const filtered = state.notes
      .filter((n) => {
        if (!q) return true;
        return (
          (n.title && n.title.toLowerCase().includes(q)) ||
          (n.body && n.body.toLowerCase().includes(q))
        );
      })
      .slice()
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-title">${q ? 'Keine passende Notiz gefunden' : 'Noch keine Notizzettel'}</div>
          <div>${q ? 'Probiere einen anderen Suchbegriff.' : 'Tippe oben auf Neue Notiz für schnelle Gedanken.'}</div>
        </div>`;
      return;
    }

    container.innerHTML = filtered
      .map(
        (n) => `
      <div class="note-card">
        <div class="note-card-head">
          <h3 class="note-card-title">${U.escapeHtml(n.title || 'Ohne Titel')}</h3>
          <button type="button" class="icon-btn ${n.pinned ? '' : 'subtle'}" data-pin-note="${n.id}" aria-label="Notiz anpinnen" style="${n.pinned ? 'color:var(--accent)' : ''}">${ICONS.pin}</button>
        </div>
        ${n.body ? `<p class="note-card-body">${U.escapeHtml(n.body)}</p>` : ''}
        <div class="note-card-actions">
          <button type="button" class="mini-btn" data-edit-note="${n.id}">Öffnen</button>
          <button type="button" class="mini-btn" data-note-to-todo="${n.id}">Als To-Do</button>
          <button type="button" class="mini-btn" data-note-to-shop="${n.id}">Auf Einkaufsliste</button>
        </div>
      </div>`
      )
      .join('');

    container.querySelectorAll('[data-pin-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const note = state.notes.find((n) => n.id === btn.dataset.pinNote);
        if (note) {
          note.pinned = !note.pinned;
          persist();
          renderNotesTab();
        }
      });
    });
    container.querySelectorAll('[data-edit-note]').forEach((btn) => {
      btn.addEventListener('click', () => openNoteSheet(btn.dataset.editNote));
    });
    container.querySelectorAll('[data-note-to-todo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const note = state.notes.find((n) => n.id === btn.dataset.noteToTodo);
        if (!note) return;
        const title = note.title || (note.body || '').split('\n')[0] || 'Notiz erledigen';
        state.todos.push({
          id: U.uid(),
          title,
          dueDate: U.todayStr(),
          priority: 'normal',
          repeat: 'none',
          note: note.body || '',
          linkedShoppingListId: U.isShoppingRelated(title) ? state.shoppingLists[0].id : null,
          done: false,
          completedAt: null,
          createdAt: Date.now()
        });
        persist();
        U.showToast('Als To-Do für heute übernommen');
      });
    });
    container.querySelectorAll('[data-note-to-shop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const note = state.notes.find((n) => n.id === btn.dataset.noteToShop);
        if (!note) return;
        const raw = (note.body || note.title || '').trim();
        const lines = raw
          .split(/\r?\n|,/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (lines.length === 0) return;
        lines.forEach((line) => addShoppingItemToList(state.shoppingLists[0].id, line));
        U.showToast(`${lines.length} ${lines.length === 1 ? 'Artikel' : 'Artikel'} auf die Einkaufsliste gesetzt`);
      });
    });
  }

  // ---- Tages-Routinen (optionaler Tages-Tab) ----

  function renderRoutinesTab() {
    const container = document.getElementById('routines-container');
    const today = U.todayStr();
    const last7 = U.getLastNDays(7);
    const doneToday = state.routines.filter((r) => r.history && r.history[today]).length;
    const total = state.routines.length;
    const pct = total > 0 ? Math.round((doneToday / total) * 100) : 0;

    let html = `
      <div class="mode-banner" style="margin-bottom:0">
        <div class="mode-banner-info">
          <div class="mode-banner-title">Heute</div>
          <div class="mode-banner-sub">${doneToday} von ${total} Routinen erledigt</div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
        <button type="button" class="primary-btn compact" id="new-routine-btn">Neue Routine</button>
      </div>`;

    if (total === 0) {
      html += `
        <div class="empty-state">
          <div class="empty-state-title">Keine Routinen angelegt</div>
          <div>Diesen Tab kannst du in den Einstellungen jederzeit ein- oder ausblenden.</div>
        </div>`;
    } else {
      const timeLabels = { morning: 'Morgens', day: 'Tagsüber', evening: 'Abends', any: 'Jederzeit' };
      html += `<div class="card-group">
        ${state.routines
          .map((r) => {
            const isDone = Boolean(r.history && r.history[today]);
            const dots = last7
              .map((d) => `<span class="routine-dot ${r.history && r.history[d] ? 'done' : ''}" title="${d}"></span>`)
              .join('');
            return `
              <div class="item-row ${isDone ? 'is-done' : ''}">
                <button type="button" class="check-btn ${isDone ? 'checked' : ''}" data-toggle-routine="${r.id}" aria-label="Routine abhaken">
                  <span class="check-circle">${isDone ? ICONS.check : ''}</span>
                </button>
                <div class="item-main">
                  <button type="button" class="item-title-btn" data-edit-routine="${r.id}">
                    <span class="item-title">${U.escapeHtml(r.title)}</span>
                  </button>
                  <div class="item-meta">
                    <span class="badge">${timeLabels[r.timeOfDay || 'any']}</span>
                  </div>
                  <div class="routine-dots" aria-label="Letzte 7 Tage">${dots}</div>
                </div>
              </div>`;
          })
          .join('')}
      </div>`;
    }

    container.innerHTML = html;

    document.getElementById('new-routine-btn').addEventListener('click', () => openRoutineSheet(null));
    container.querySelectorAll('[data-toggle-routine]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = state.routines.find((item) => item.id === btn.dataset.toggleRoutine);
        if (!r) return;
        if (!r.history) r.history = {};
        if (r.history[today]) delete r.history[today];
        else r.history[today] = true;
        persist();
        renderActiveTab();
      });
    });
    container.querySelectorAll('[data-edit-routine]').forEach((btn) => {
      btn.addEventListener('click', () => openRoutineSheet(btn.dataset.editRoutine));
    });
  }

  // ---- Fokus-Modus ----

  function stopFocusTimer() {
    if (focusState.timerInterval) {
      clearInterval(focusState.timerInterval);
      focusState.timerInterval = null;
    }
    focusState.timerRunning = false;
  }

  function openFocusMode() {
    stopFocusTimer();
    focusState.open = true;
    focusState.skippedIds = [];
    focusState.timerSeconds = 0;
    document.getElementById('focus-overlay').classList.remove('hidden');
    renderFocusMode();
  }

  function closeFocusMode() {
    stopFocusTimer();
    focusState.open = false;
    document.getElementById('focus-overlay').classList.add('hidden');
    renderActiveTab();
  }

  function formatTimer(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function renderFocusMode() {
    const body = document.getElementById('focus-body');
    const open = getTodayOpenTodos();
    let pool = open.filter((t) => !focusState.skippedIds.includes(t.id));
    if (pool.length === 0 && open.length > 0) {
      focusState.skippedIds = [];
      pool = open;
    }

    if (pool.length === 0) {
      stopFocusTimer();
      body.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-title">Alles für heute erledigt</div>
          <div>Im Fokus-Modus steht aktuell keine offene Aufgabe mehr an.</div>
          <div style="margin-top:16px">
            <button type="button" class="primary-btn" id="focus-done-exit-btn">Zurück zu den To-Dos</button>
          </div>
        </div>`;
      document.getElementById('focus-done-exit-btn').addEventListener('click', closeFocusMode);
      return;
    }

    const current = pool[0];
    const today = U.todayStr();
    const isOverdue = current.dueDate < today;
    const overdueDays = isOverdue ? U.diffDays(current.dueDate, today) : 0;

    body.innerHTML = `
      <div class="focus-card">
        <div class="item-meta" style="margin-top:0">
          <span class="badge accent">Noch ${open.length} offen</span>
          ${isOverdue ? `<span class="badge overdue">${U.escapeHtml(U.formatOverdueLabel(overdueDays))}</span>` : ''}
          ${current.priority === 'high' ? '<span class="badge priority">Wichtig</span>' : ''}
        </div>
        <h2 class="focus-task-title">${U.escapeHtml(current.title)}</h2>
        ${current.note ? `<p class="focus-note">${U.escapeHtml(current.note)}</p>` : ''}
        ${
          current.linkedShoppingListId
            ? `<div style="margin-top:14px">
                <button type="button" class="secondary-btn compact" id="focus-open-shop-btn">Verknüpfte Einkaufsliste öffnen</button>
              </div>`
            : ''
        }
      </div>

      <div class="timer-box">
        <div class="timer-display" id="focus-timer-display">${formatTimer(focusState.timerSeconds)}</div>
        <div class="chip-row">
          <button type="button" class="choice-chip" data-timer-min="10">10 Min</button>
          <button type="button" class="choice-chip" data-timer-min="15">15 Min</button>
          <button type="button" class="choice-chip" data-timer-min="25">25 Min</button>
          ${
            focusState.timerSeconds > 0
              ? `<button type="button" class="choice-chip" id="focus-timer-toggle">${focusState.timerRunning ? 'Pause' : 'Start'}</button>`
              : ''
          }
        </div>
      </div>

      <div class="overlay-actions-grid">
        <button type="button" class="primary-btn" id="focus-complete-btn" style="grid-column:span 2">Erledigt</button>
        <button type="button" class="secondary-btn" id="focus-skip-btn">Überspringen</button>
        <button type="button" class="secondary-btn" id="focus-tomorrow-btn">Auf morgen</button>
      </div>`;

    const shopBtn = document.getElementById('focus-open-shop-btn');
    if (shopBtn) {
      shopBtn.addEventListener('click', () => {
        state.ui.activeShoppingListId = current.linkedShoppingListId;
        state.ui.shoppingMode = true;
        closeFocusMode();
        switchTab('shopping');
      });
    }

    body.querySelectorAll('[data-timer-min]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopFocusTimer();
        focusState.timerSeconds = Number(btn.dataset.timerMin) * 60;
        startFocusTimer();
        renderFocusMode();
      });
    });

    const toggleTimerBtn = document.getElementById('focus-timer-toggle');
    if (toggleTimerBtn) {
      toggleTimerBtn.addEventListener('click', () => {
        if (focusState.timerRunning) stopFocusTimer();
        else startFocusTimer();
        renderFocusMode();
      });
    }

    document.getElementById('focus-complete-btn').addEventListener('click', () => {
      stopFocusTimer();
      focusState.timerSeconds = 0;
      toggleTodoDone(current.id);
      renderFocusMode();
    });

    document.getElementById('focus-skip-btn').addEventListener('click', () => {
      focusState.skippedIds.push(current.id);
      renderFocusMode();
    });

    document.getElementById('focus-tomorrow-btn').addEventListener('click', () => {
      stopFocusTimer();
      focusState.timerSeconds = 0;
      current.dueDate = U.addDays(today, 1);
      persist();
      renderFocusMode();
    });
  }

  function startFocusTimer() {
    stopFocusTimer();
    if (focusState.timerSeconds <= 0) return;
    focusState.timerRunning = true;
    focusState.timerInterval = setInterval(() => {
      if (focusState.timerSeconds > 0) {
        focusState.timerSeconds -= 1;
        const disp = document.getElementById('focus-timer-display');
        if (disp) disp.textContent = formatTimer(focusState.timerSeconds);
      }
      if (focusState.timerSeconds <= 0) {
        stopFocusTimer();
        U.showToast('Timer abgelaufen');
        renderFocusMode();
      }
    }, 1000);
  }

  // ---- Abend-Aufräumen-Modus ----

  function openEveningMode() {
    const open = getTodayOpenTodos();
    eveningState.open = true;
    eveningState.queueIds = open.map((t) => t.id);
    eveningState.index = 0;
    document.getElementById('evening-overlay').classList.remove('hidden');
    renderEveningMode();
  }

  function closeEveningMode() {
    eveningState.open = false;
    document.getElementById('evening-overlay').classList.add('hidden');
    renderActiveTab();
  }

  function renderEveningMode() {
    const body = document.getElementById('evening-body');
    const total = eveningState.queueIds.length;

    if (total === 0 || eveningState.index >= total) {
      body.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-title">Abend-Check abgeschlossen</div>
          <div>${total === 0 ? 'Es gab keine offenen Aufgaben für heute.' : 'Alle offenen Aufgaben sind sortiert.'}</div>
          <div style="margin-top:16px">
            <button type="button" class="primary-btn" id="evening-finish-btn">Fertig</button>
          </div>
        </div>`;
      document.getElementById('evening-finish-btn').addEventListener('click', closeEveningMode);
      return;
    }

    const currentId = eveningState.queueIds[eveningState.index];
    const current = state.todos.find((t) => t.id === currentId);
    if (!current) {
      eveningState.index += 1;
      renderEveningMode();
      return;
    }

    const today = U.todayStr();
    const isOverdue = current.dueDate && current.dueDate < today;
    const overdueDays = isOverdue ? U.diffDays(current.dueDate, today) : 0;

    body.innerHTML = `
      <div class="focus-card">
        <div class="item-meta" style="margin-top:0">
          <span class="badge accent">${eveningState.index + 1} von ${total}</span>
          ${isOverdue ? `<span class="badge overdue">${U.escapeHtml(U.formatOverdueLabel(overdueDays))}</span>` : '<span class="badge">Heute</span>'}
        </div>
        <h2 class="focus-task-title">${U.escapeHtml(current.title)}</h2>
        ${current.note ? `<p class="focus-note">${U.escapeHtml(current.note)}</p>` : ''}
      </div>

      <div class="overlay-actions-grid">
        <button type="button" class="primary-btn" id="ev-done-btn">Erledigt</button>
        <button type="button" class="secondary-btn" id="ev-tomorrow-btn">Auf morgen</button>
        <button type="button" class="secondary-btn" id="ev-nextweek-btn">Nächste Woche</button>
        <button type="button" class="secondary-btn" id="ev-later-btn">Später (ohne Datum)</button>
        <button type="button" class="secondary-btn" id="ev-keep-btn">Stehen lassen</button>
        <button type="button" class="danger-btn" id="ev-delete-btn">Löschen</button>
      </div>`;

    const advance = () => {
      eveningState.index += 1;
      persist();
      renderEveningMode();
    };

    document.getElementById('ev-done-btn').addEventListener('click', () => {
      toggleTodoDone(current.id);
      eveningState.index += 1;
      renderEveningMode();
    });
    document.getElementById('ev-tomorrow-btn').addEventListener('click', () => {
      current.dueDate = U.addDays(today, 1);
      advance();
    });
    document.getElementById('ev-nextweek-btn').addEventListener('click', () => {
      current.dueDate = U.getNextMondayStr(today);
      advance();
    });
    document.getElementById('ev-later-btn').addEventListener('click', () => {
      current.dueDate = null;
      advance();
    });
    document.getElementById('ev-keep-btn').addEventListener('click', () => {
      eveningState.index += 1;
      renderEveningMode();
    });
    document.getElementById('ev-delete-btn').addEventListener('click', () => {
      state.todos = state.todos.filter((t) => t.id !== current.id);
      advance();
    });
  }

  // ---- Bottom Sheets ----

  function openSheet(title, htmlContent, bindFn) {
    document.getElementById('sheet-title').textContent = title;
    const content = document.getElementById('sheet-content');
    content.innerHTML = htmlContent;
    document.getElementById('sheet-backdrop').classList.remove('hidden');
    document.getElementById('bottom-sheet').classList.remove('hidden');
    if (typeof bindFn === 'function') bindFn(content);
  }

  function closeSheet() {
    document.getElementById('sheet-backdrop').classList.add('hidden');
    document.getElementById('bottom-sheet').classList.add('hidden');
    document.getElementById('sheet-content').innerHTML = '';
  }

  function openTodoSheet(todoId, presetTitle) {
    const isEdit = Boolean(todoId);
    const existing = isEdit ? state.todos.find((t) => t.id === todoId) : null;
    const today = U.todayStr();
    const draft = existing
      ? { ...existing }
      : {
          title: presetTitle || '',
          dueDate: state.ui.todoView === 'later' ? null : today,
          priority: 'normal',
          repeat: 'none',
          note: '',
          linkedShoppingListId: U.isShoppingRelated(presetTitle || '')
            ? state.shoppingLists[0].id
            : null
        };

    const listOptions = state.shoppingLists
      .map(
        (l) =>
          `<option value="${l.id}" ${draft.linkedShoppingListId === l.id ? 'selected' : ''}>${U.escapeHtml(l.name)}</option>`
      )
      .join('');

    openSheet(
      isEdit ? 'Aufgabe bearbeiten' : 'Neue Aufgabe',
      `
      <div class="field-group">
        <label class="field-label" for="sh-todo-title">Aufgabe</label>
        <input id="sh-todo-title" type="text" class="text-input" value="${U.escapeHtml(draft.title)}" placeholder="Was steht an?">
      </div>
      <div class="field-group">
        <span class="field-label">Datum</span>
        <div class="chip-row">
          <button type="button" class="choice-chip ${draft.dueDate === today ? 'active' : ''}" data-date-preset="${today}">Heute</button>
          <button type="button" class="choice-chip ${draft.dueDate === U.addDays(today, 1) ? 'active' : ''}" data-date-preset="${U.addDays(today, 1)}">Morgen</button>
          <button type="button" class="choice-chip ${draft.dueDate === U.getNextMondayStr(today) ? 'active' : ''}" data-date-preset="${U.getNextMondayStr(today)}">Nächsten Montag</button>
          <button type="button" class="choice-chip ${draft.dueDate === null ? 'active' : ''}" data-date-preset="">Später</button>
        </div>
        <input id="sh-todo-date" type="date" class="text-input" value="${draft.dueDate || ''}">
      </div>
      <div class="field-group">
        <span class="field-label">Priorität</span>
        <div class="chip-row">
          <button type="button" class="choice-chip ${draft.priority === 'normal' ? 'active' : ''}" data-prio="normal">Normal</button>
          <button type="button" class="choice-chip ${draft.priority === 'high' ? 'active' : ''}" data-prio="high">Wichtig</button>
        </div>
      </div>
      <div class="field-group">
        <label class="field-label" for="sh-todo-repeat">Wiederholung</label>
        <select id="sh-todo-repeat" class="select-input">
          <option value="none" ${draft.repeat === 'none' ? 'selected' : ''}>Keine</option>
          <option value="daily" ${draft.repeat === 'daily' ? 'selected' : ''}>Täglich</option>
          <option value="weekly" ${draft.repeat === 'weekly' ? 'selected' : ''}>Wöchentlich</option>
          <option value="monthly" ${draft.repeat === 'monthly' ? 'selected' : ''}>Monatlich</option>
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="sh-todo-shop">Einkaufsliste verknüpfen</label>
        <select id="sh-todo-shop" class="select-input">
          <option value="">Keine Verknüpfung</option>
          ${listOptions}
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="sh-todo-note">Notiz</label>
        <textarea id="sh-todo-note" class="textarea-input" placeholder="Optionale Details...">${U.escapeHtml(draft.note || '')}</textarea>
      </div>
      <div class="sheet-footer-row">
        ${isEdit ? '<button type="button" id="sh-todo-del" class="danger-btn">Löschen</button>' : ''}
        <button type="button" id="sh-todo-save" class="primary-btn">Speichern</button>
      </div>`,
      (root) => {
        let selectedPrio = draft.priority;
        const dateInput = root.querySelector('#sh-todo-date');

        root.querySelectorAll('[data-date-preset]').forEach((btn) => {
          btn.addEventListener('click', () => {
            dateInput.value = btn.dataset.datePreset;
            root.querySelectorAll('[data-date-preset]').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
          });
        });

        root.querySelectorAll('[data-prio]').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedPrio = btn.dataset.prio;
            root.querySelectorAll('[data-prio]').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
          });
        });

        const titleInput = root.querySelector('#sh-todo-title');
        const shopSelect = root.querySelector('#sh-todo-shop');
        titleInput.addEventListener('blur', () => {
          if (!shopSelect.value && U.isShoppingRelated(titleInput.value)) {
            shopSelect.value = state.shoppingLists[0].id;
          }
        });

        root.querySelector('#sh-todo-save').addEventListener('click', () => {
          const title = titleInput.value.trim();
          if (!title) return;
          const dueDate = dateInput.value || null;
          const repeat = root.querySelector('#sh-todo-repeat').value;
          const linked = shopSelect.value || null;
          const note = root.querySelector('#sh-todo-note').value.trim();

          if (isEdit && existing) {
            existing.title = title;
            existing.dueDate = dueDate;
            existing.priority = selectedPrio;
            existing.repeat = repeat;
            existing.linkedShoppingListId = linked;
            existing.note = note;
          } else {
            state.todos.push({
              id: U.uid(),
              title,
              dueDate,
              priority: selectedPrio,
              repeat,
              note,
              linkedShoppingListId: linked,
              done: false,
              completedAt: null,
              createdAt: Date.now()
            });
          }
          persist();
          closeSheet();
          renderActiveTab();
        });

        const delBtn = root.querySelector('#sh-todo-del');
        if (delBtn && existing) {
          delBtn.addEventListener('click', () => {
            const removed = existing;
            state.todos = state.todos.filter((t) => t.id !== existing.id);
            persist();
            closeSheet();
            renderActiveTab();
            U.showToast('Aufgabe gelöscht', 'Rückgängig', () => {
              state.todos.push(removed);
              persist();
              renderActiveTab();
            });
          });
        }
      }
    );
  }

  function openShoppingItemSheet(listId, itemId) {
    const list = getShoppingListById(listId);
    const item = list && list.items.find((i) => i.id === itemId);
    if (!item) return;

    const catOptions = state.settings.categoryOrder
      .map(
        (id) => `<option value="${id}" ${item.category === id ? 'selected' : ''}>${U.escapeHtml(getCategoryName(id))}</option>`
      )
      .join('');

    openSheet(
      'Artikel bearbeiten',
      `
      <div class="field-group">
        <label class="field-label" for="sh-sitem-name">Produkt</label>
        <input id="sh-sitem-name" type="text" class="text-input" value="${U.escapeHtml(item.name)}">
      </div>
      <div class="field-group">
        <label class="field-label" for="sh-sitem-qty">Menge (optional)</label>
        <input id="sh-sitem-qty" type="text" class="text-input" value="${U.escapeHtml(item.qty || '')}" placeholder="z. B. 2x oder 500g">
      </div>
      <div class="field-group">
        <label class="field-label" for="sh-sitem-cat">Kategorie</label>
        <select id="sh-sitem-cat" class="select-input">${catOptions}</select>
      </div>
      <div class="sheet-footer-row">
        <button type="button" id="sh-sitem-del" class="danger-btn">Entfernen</button>
        <button type="button" id="sh-sitem-save" class="primary-btn">Speichern</button>
      </div>`,
      (root) => {
        root.querySelector('#sh-sitem-save').addEventListener('click', () => {
          const name = root.querySelector('#sh-sitem-name').value.trim();
          if (!name) return;
          const cat = root.querySelector('#sh-sitem-cat').value;
          item.name = name;
          item.qty = root.querySelector('#sh-sitem-qty').value.trim();
          item.category = cat;

          // Kategorie für eigenes Produkt merken
          const custom = state.customProducts.find((p) => p.name.toLowerCase() === name.toLowerCase());
          if (custom) custom.category = cat;
          else if (!Catalog.ITEMS.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
            state.customProducts.push({ name, category: cat, count: 1 });
          }

          persist();
          closeSheet();
          renderActiveTab();
        });
        root.querySelector('#sh-sitem-del').addEventListener('click', () => {
          list.items = list.items.filter((i) => i.id !== item.id);
          persist();
          closeSheet();
          renderActiveTab();
        });
      }
    );
  }

  function openNewShoppingListSheet() {
    openSheet(
      'Neue Einkaufsliste',
      `
      <div class="field-group">
        <label class="field-label" for="sh-new-slist-name">Name der Liste</label>
        <input id="sh-new-slist-name" type="text" class="text-input" placeholder="z. B. Drogerie oder Wochenmarkt">
      </div>
      <button type="button" id="sh-new-slist-save" class="primary-btn">Liste erstellen</button>`,
      (root) => {
        root.querySelector('#sh-new-slist-save').addEventListener('click', () => {
          const name = root.querySelector('#sh-new-slist-name').value.trim();
          if (!name) return;
          const id = U.uid();
          state.shoppingLists.push({ id, name, items: [] });
          state.ui.activeShoppingListId = id;
          persist();
          closeSheet();
          renderActiveTab();
        });
      }
    );
  }

  function openManageShoppingListSheet() {
    const activeList = getActiveShoppingList();
    const canDelete = state.shoppingLists.length > 1;
    openSheet(
      'Liste verwalten',
      `
      <div class="field-group">
        <label class="field-label" for="sh-edit-slist-name">Listenname</label>
        <input id="sh-edit-slist-name" type="text" class="text-input" value="${U.escapeHtml(activeList.name)}">
      </div>
      <div class="sheet-footer-row">
        ${canDelete ? '<button type="button" id="sh-edit-slist-del" class="danger-btn">Liste löschen</button>' : ''}
        <button type="button" id="sh-edit-slist-save" class="primary-btn">Speichern</button>
      </div>`,
      (root) => {
        root.querySelector('#sh-edit-slist-save').addEventListener('click', () => {
          const name = root.querySelector('#sh-edit-slist-name').value.trim();
          if (!name) return;
          activeList.name = name;
          persist();
          closeSheet();
          renderActiveTab();
        });
        const delBtn = root.querySelector('#sh-edit-slist-del');
        if (delBtn && canDelete) {
          delBtn.addEventListener('click', () => {
            state.shoppingLists = state.shoppingLists.filter((l) => l.id !== activeList.id);
            state.todos.forEach((t) => {
              if (t.linkedShoppingListId === activeList.id) {
                t.linkedShoppingListId = state.shoppingLists[0].id;
              }
            });
            state.ui.activeShoppingListId = state.shoppingLists[0].id;
            state.ui.shoppingMode = false;
            persist();
            closeSheet();
            renderActiveTab();
          });
        }
      }
    );
  }

  function openFinishShoppingSheet() {
    const activeList = getActiveShoppingList();
    const checkedCount = activeList.items.filter((i) => i.checked).length;
    const openCount = activeList.items.filter((i) => !i.checked).length;

    openSheet(
      'Einkauf beenden',
      `
      <p style="margin:0;color:var(--text-muted)">
        ${checkedCount} abgehakte Artikel werden aus der Liste entfernt. ${openCount} offene Artikel bleiben für das nächste Mal erhalten.
      </p>
      <div class="sheet-footer-row">
        <button type="button" id="sh-finish-cancel" class="secondary-btn">Weiter einkaufen</button>
        <button type="button" id="sh-finish-confirm" class="primary-btn">Einkauf abschließen</button>
      </div>`,
      (root) => {
        root.querySelector('#sh-finish-cancel').addEventListener('click', closeSheet);
        root.querySelector('#sh-finish-confirm').addEventListener('click', () => {
          activeList.items = activeList.items.filter((i) => !i.checked);
          state.ui.shoppingMode = false;
          showShoppingInputInMode = false;
          persist();
          closeSheet();
          renderActiveTab();

          const linkedTodo = getTodayOpenTodos().find(
            (t) => t.linkedShoppingListId === activeList.id
          );
          if (linkedTodo) {
            U.showToast(
              `Einkauf abgeschlossen. "${linkedTodo.title}" abhaken?`,
              'Abhaken',
              () => toggleTodoDone(linkedTodo.id)
            );
          } else {
            U.showToast('Einkauf abgeschlossen');
          }
        });
      }
    );
  }

  function openCategoryOrderSheet() {
    function renderOrderRows(root) {
      const listEl = root.querySelector('#cat-order-list');
      listEl.innerHTML = state.settings.categoryOrder
        .map(
          (catId, idx) => `
        <div class="cat-order-row">
          <span>${U.escapeHtml(getCategoryName(catId))}</span>
          <div style="display:flex;gap:6px">
            <button type="button" class="mini-btn" data-cat-up="${idx}" ${idx === 0 ? 'disabled style="opacity:0.4"' : ''}>Hoch</button>
            <button type="button" class="mini-btn" data-cat-down="${idx}" ${idx === state.settings.categoryOrder.length - 1 ? 'disabled style="opacity:0.4"' : ''}>Runter</button>
          </div>
        </div>`
        )
        .join('');

      listEl.querySelectorAll('[data-cat-up]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.catUp);
          if (i <= 0) return;
          const arr = state.settings.categoryOrder;
          [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
          persist();
          renderOrderRows(root);
          renderShoppingTab();
        });
      });
      listEl.querySelectorAll('[data-cat-down]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.catDown);
          const arr = state.settings.categoryOrder;
          if (i >= arr.length - 1) return;
          [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
          persist();
          renderOrderRows(root);
          renderShoppingTab();
        });
      });
    }

    openSheet(
      'Supermarkt-Reihenfolge',
      `
      <p style="margin:0;font-size:0.88rem;color:var(--text-muted)">Passe die Reihenfolge der Abteilungen an deinen Stamm-Supermarkt an.</p>
      <div id="cat-order-list" class="section-stack" style="gap:7px"></div>
      <button type="button" id="cat-reset-btn" class="secondary-btn">Standard wiederherstellen</button>`,
      (root) => {
        renderOrderRows(root);
        root.querySelector('#cat-reset-btn').addEventListener('click', () => {
          state.settings.categoryOrder = Storage.getDefaultCategoryOrder();
          persist();
          renderOrderRows(root);
          renderShoppingTab();
        });
      }
    );
  }

  function openNewPackingSheet() {
    openSheet(
      'Neue Packliste',
      `
      <div class="field-group">
        <label class="field-label" for="sh-new-pack-name">Name der Packliste</label>
        <input id="sh-new-pack-name" type="text" class="text-input" placeholder="z. B. Sommerurlaub oder Konferenz">
      </div>
      <button type="button" id="sh-new-pack-save" class="primary-btn">Erstellen</button>`,
      (root) => {
        root.querySelector('#sh-new-pack-save').addEventListener('click', () => {
          const name = root.querySelector('#sh-new-pack-name').value.trim();
          if (!name) return;
          const id = U.uid();
          state.packingLists.push({ id, name, items: [] });
          state.ui.activePackingListId = id;
          persist();
          closeSheet();
          renderActiveTab();
        });
      }
    );
  }

  function openManagePackingSheet(packId) {
    const pack = state.packingLists.find((p) => p.id === packId);
    if (!pack) return;
    openSheet(
      'Packliste bearbeiten',
      `
      <div class="field-group">
        <label class="field-label" for="sh-pack-name">Name</label>
        <input id="sh-pack-name" type="text" class="text-input" value="${U.escapeHtml(pack.name)}">
      </div>
      <button type="button" id="sh-pack-dup" class="secondary-btn">Packliste duplizieren</button>
      <div class="sheet-footer-row">
        <button type="button" id="sh-pack-del" class="danger-btn">Löschen</button>
        <button type="button" id="sh-pack-save" class="primary-btn">Speichern</button>
      </div>`,
      (root) => {
        root.querySelector('#sh-pack-save').addEventListener('click', () => {
          const name = root.querySelector('#sh-pack-name').value.trim();
          if (!name) return;
          pack.name = name;
          persist();
          closeSheet();
          renderActiveTab();
        });
        root.querySelector('#sh-pack-dup').addEventListener('click', () => {
          const copyId = U.uid();
          state.packingLists.push({
            id: copyId,
            name: `${pack.name} (Kopie)`,
            items: pack.items.map((i) => ({ ...i, id: U.uid(), checked: false }))
          });
          state.ui.activePackingListId = copyId;
          persist();
          closeSheet();
          renderActiveTab();
        });
        root.querySelector('#sh-pack-del').addEventListener('click', () => {
          state.packingLists = state.packingLists.filter((p) => p.id !== pack.id);
          state.ui.activePackingListId = null;
          persist();
          closeSheet();
          renderActiveTab();
        });
      }
    );
  }

  function openNoteSheet(noteId) {
    const existing = noteId ? state.notes.find((n) => n.id === noteId) : null;
    openSheet(
      existing ? 'Notiz bearbeiten' : 'Neue Notiz',
      `
      <div class="field-group">
        <label class="field-label" for="sh-note-title">Titel</label>
        <input id="sh-note-title" type="text" class="text-input" value="${U.escapeHtml(existing ? existing.title : '')}" placeholder="Kurze Überschrift">
      </div>
      <div class="field-group">
        <label class="field-label" for="sh-note-body">Inhalt</label>
        <textarea id="sh-note-body" class="textarea-input" style="min-height:160px" placeholder="Gedanken, Ideen, Links oder Zutaten...">${U.escapeHtml(existing ? existing.body : '')}</textarea>
      </div>
      <div class="sheet-footer-row">
        ${existing ? '<button type="button" id="sh-note-del" class="danger-btn">Löschen</button>' : ''}
        <button type="button" id="sh-note-save" class="primary-btn">Speichern</button>
      </div>`,
      (root) => {
        root.querySelector('#sh-note-save').addEventListener('click', () => {
          const title = root.querySelector('#sh-note-title').value.trim();
          const body = root.querySelector('#sh-note-body').value.trim();
          if (!title && !body) return;
          if (existing) {
            existing.title = title || 'Ohne Titel';
            existing.body = body;
            existing.updatedAt = Date.now();
          } else {
            state.notes.unshift({
              id: U.uid(),
              title: title || 'Ohne Titel',
              body,
              pinned: false,
              updatedAt: Date.now()
            });
          }
          persist();
          closeSheet();
          renderActiveTab();
        });
        const delBtn = root.querySelector('#sh-note-del');
        if (delBtn && existing) {
          delBtn.addEventListener('click', () => {
            const removed = existing;
            state.notes = state.notes.filter((n) => n.id !== existing.id);
            persist();
            closeSheet();
            renderActiveTab();
            U.showToast('Notiz gelöscht', 'Rückgängig', () => {
              state.notes.unshift(removed);
              persist();
              renderActiveTab();
            });
          });
        }
      }
    );
  }

  function openRoutineSheet(routineId) {
    const existing = routineId ? state.routines.find((r) => r.id === routineId) : null;
    openSheet(
      existing ? 'Routine bearbeiten' : 'Neue Routine',
      `
      <div class="field-group">
        <label class="field-label" for="sh-routine-title">Titel</label>
        <input id="sh-routine-title" type="text" class="text-input" value="${U.escapeHtml(existing ? existing.title : '')}" placeholder="z. B. B12 nehmen oder kurz dehnen">
      </div>
      <div class="field-group">
        <label class="field-label" for="sh-routine-time">Tageszeit</label>
        <select id="sh-routine-time" class="select-input">
          <option value="morning" ${existing && existing.timeOfDay === 'morning' ? 'selected' : ''}>Morgens</option>
          <option value="day" ${existing && existing.timeOfDay === 'day' ? 'selected' : ''}>Tagsüber</option>
          <option value="evening" ${existing && existing.timeOfDay === 'evening' ? 'selected' : ''}>Abends</option>
          <option value="any" ${!existing || existing.timeOfDay === 'any' ? 'selected' : ''}>Jederzeit</option>
        </select>
      </div>
      <div class="sheet-footer-row">
        ${existing ? '<button type="button" id="sh-routine-del" class="danger-btn">Löschen</button>' : ''}
        <button type="button" id="sh-routine-save" class="primary-btn">Speichern</button>
      </div>`,
      (root) => {
        root.querySelector('#sh-routine-save').addEventListener('click', () => {
          const title = root.querySelector('#sh-routine-title').value.trim();
          if (!title) return;
          const timeOfDay = root.querySelector('#sh-routine-time').value;
          if (existing) {
            existing.title = title;
            existing.timeOfDay = timeOfDay;
          } else {
            state.routines.push({
              id: U.uid(),
              title,
              timeOfDay,
              history: {}
            });
          }
          persist();
          closeSheet();
          renderActiveTab();
        });
        const delBtn = root.querySelector('#sh-routine-del');
        if (delBtn && existing) {
          delBtn.addEventListener('click', () => {
            state.routines = state.routines.filter((r) => r.id !== existing.id);
            persist();
            closeSheet();
            renderActiveTab();
          });
        }
      }
    );
  }

  function openSettingsSheet() {
    openSheet(
      'Einstellungen',
      `
      <div class="field-group">
        <span class="field-label">Darstellung</span>
        <div class="chip-row">
          <button type="button" class="choice-chip ${state.settings.theme === 'system' ? 'active' : ''}" data-theme-opt="system">System</button>
          <button type="button" class="choice-chip ${state.settings.theme === 'light' ? 'active' : ''}" data-theme-opt="light">Hell</button>
          <button type="button" class="choice-chip ${state.settings.theme === 'dark' ? 'active' : ''}" data-theme-opt="dark">Dunkel</button>
        </div>
      </div>

      <div class="field-group">
        <span class="field-label">Optionale Tabs in der Leiste</span>
        <label class="toggle-row">
          <span>Tages-Routinen (Tab "Tag")</span>
          <input id="set-tab-routines" type="checkbox" class="switch-input" ${state.settings.tabs.routines ? 'checked' : ''}>
        </label>
        <label class="toggle-row">
          <span>Packlisten</span>
          <input id="set-tab-packing" type="checkbox" class="switch-input" ${state.settings.tabs.packing ? 'checked' : ''}>
        </label>
        <label class="toggle-row">
          <span>Notizen</span>
          <input id="set-tab-notes" type="checkbox" class="switch-input" ${state.settings.tabs.notes ? 'checked' : ''}>
        </label>
      </div>

      <div class="field-group">
        <span class="field-label">Einkauf</span>
        <button type="button" id="set-open-cats" class="secondary-btn">Supermarkt-Kategorien sortieren</button>
      </div>

      <div class="field-group">
        <span class="field-label">Datensicherung (lokal auf diesem Gerät)</span>
        <div class="sheet-footer-row" style="margin-top:0">
          <button type="button" id="set-export-btn" class="secondary-btn">Backup speichern</button>
          <button type="button" id="set-import-btn" class="secondary-btn">Backup laden</button>
        </div>
      </div>`,
      (root) => {
        root.querySelectorAll('[data-theme-opt]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.settings.theme = btn.dataset.themeOpt;
            applyTheme();
            persist();
            root.querySelectorAll('[data-theme-opt]').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
          });
        });

        const bindTabToggle = (id, key) => {
          root.querySelector(id).addEventListener('change', (e) => {
            state.settings.tabs[key] = e.target.checked;
            persist();
            renderNavAndPanels();
            renderActiveTab();
          });
        };
        bindTabToggle('#set-tab-routines', 'routines');
        bindTabToggle('#set-tab-packing', 'packing');
        bindTabToggle('#set-tab-notes', 'notes');

        root.querySelector('#set-open-cats').addEventListener('click', () => {
          closeSheet();
          openCategoryOrderSheet();
        });

        root.querySelector('#set-export-btn').addEventListener('click', () => {
          Storage.exportJson(state);
          U.showToast('Backup-Datei gespeichert');
        });

        root.querySelector('#set-import-btn').addEventListener('click', () => {
          document.getElementById('backup-file-input').click();
        });
      }
    );
  }

  // ---- Initialisierung ----

  function bindGlobalEvents() {
    // To-Do Segmented Control
    document.querySelectorAll('[data-todo-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ui.todoView = btn.dataset.todoView;
        persist();
        renderTodosTab();
      });
    });

    // To-Do Quick Add
    const todoInput = document.getElementById('todo-quick-input');
    document.getElementById('todo-quick-form').addEventListener('submit', (e) => {
      e.preventDefault();
      addQuickTodo(todoInput.value);
      todoInput.value = '';
    });
    document.getElementById('todo-open-details-btn').addEventListener('click', () => {
      const preset = todoInput.value.trim();
      todoInput.value = '';
      openTodoSheet(null, preset);
    });

    // Shopping Quick Add & Live Suggestions
    const shopInput = document.getElementById('shopping-quick-input');
    shopInput.addEventListener('input', renderShoppingSuggestions);
    document.getElementById('shopping-quick-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = shopInput.value.trim();
      if (!val) return;
      addShoppingItemToList(state.ui.activeShoppingListId, val);
      shopInput.value = '';
      renderShoppingSuggestions();
    });

    // Notizen Suche & Neu
    document.getElementById('notes-search-input').addEventListener('input', (e) => {
      notesSearchQuery = e.target.value;
      renderNotesTab();
    });
    document.getElementById('notes-new-btn').addEventListener('click', () => openNoteSheet(null));

    // Overlays & Sheet schließen
    document.getElementById('focus-close-btn').addEventListener('click', closeFocusMode);
    document.getElementById('evening-close-btn').addEventListener('click', closeEveningMode);
    document.getElementById('sheet-backdrop').addEventListener('click', closeSheet);
    document.getElementById('sheet-close-btn').addEventListener('click', closeSheet);

    // Backup-Datei Import
    document.getElementById('backup-file-input').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          state = Storage.importJson(String(reader.result || ''));
          applyTheme();
          closeSheet();
          renderNavAndPanels();
          renderActiveTab();
          U.showToast('Backup erfolgreich geladen');
        } catch (err) {
          U.showToast('Backup-Datei konnte nicht gelesen werden');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  function init() {
    applyTheme();
    bindGlobalEvents();
    renderNavAndPanels();
    renderActiveTab();
    registerServiceWorker();
  }

  init();
})();

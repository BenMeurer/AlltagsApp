(function () {
  const STORAGE_KEY = 'alltags_app_state_v1';

  function getDefaultCategoryOrder() {
    return window.AppCatalog.CATEGORIES.map((c) => c.id);
  }

  function getDefaultState() {
    const today = window.AppUtils.todayStr();
    const uid = window.AppUtils.uid;

    return {
      version: 1,
      settings: {
        theme: 'system',
        tabs: {
          routines: true,
          packing: true,
          notes: true
        },
        categoryOrder: getDefaultCategoryOrder()
      },
      ui: {
        activeTab: 'todos',
        todoView: 'today',
        activeShoppingListId: 'list-main',
        shoppingMode: false,
        activePackingListId: null
      },
      todos: [
        {
          id: uid(),
          title: 'Wocheneinkauf erledigen',
          dueDate: today,
          priority: 'normal',
          repeat: 'none',
          note: 'Einkaufsliste direkt hier drunter öffnen oder starten.',
          linkedShoppingListId: 'list-main',
          done: false,
          completedAt: null,
          createdAt: Date.now() - 2000
        },
        {
          id: uid(),
          title: 'Müll rausbringen',
          dueDate: today,
          priority: 'normal',
          repeat: 'weekly',
          note: '',
          linkedShoppingListId: null,
          done: false,
          completedAt: null,
          createdAt: Date.now() - 1000
        }
      ],
      shoppingLists: [
        {
          id: 'list-main',
          name: 'Einkauf',
          items: [
            {
              id: uid(),
              name: 'Milch',
              category: 'chilled',
              qty: '2x',
              checked: false,
              addedAt: Date.now() - 3000
            },
            {
              id: uid(),
              name: 'Tofu',
              category: 'chilled',
              qty: '',
              checked: false,
              addedAt: Date.now() - 2000
            },
            {
              id: uid(),
              name: 'Bananen',
              category: 'produce',
              qty: '',
              checked: false,
              addedAt: Date.now() - 1000
            }
          ]
        }
      ],
      customProducts: [],
      productUsage: {
        milch: 3,
        tofu: 3,
        bananen: 3,
        haferflocken: 2,
        brot: 2,
        hummus: 2
      },
      packingLists: [
        {
          id: 'pack-weekend',
          name: 'Wochenendtrip',
          items: [
            { id: uid(), name: 'T-Shirts', group: 'Kleidung', qty: '3x', checked: false },
            { id: uid(), name: 'Unterwäsche & Socken', group: 'Kleidung', qty: '3x', checked: false },
            { id: uid(), name: 'Pullover', group: 'Kleidung', qty: '1x', checked: false },
            { id: uid(), name: 'Zahnbürste & Zahnpasta', group: 'Hygiene', qty: '', checked: false },
            { id: uid(), name: 'Deo', group: 'Hygiene', qty: '', checked: false },
            { id: uid(), name: 'Handyladekabel & Powerbank', group: 'Technik', qty: '', checked: false },
            { id: uid(), name: 'Kopfhörer', group: 'Technik', qty: '', checked: false },
            { id: uid(), name: 'Trinkflasche', group: 'Sonstiges', qty: '', checked: false }
          ]
        },
        {
          id: 'pack-sport',
          name: 'Sporttasche',
          items: [
            { id: uid(), name: 'Sportshirt & Hose', group: 'Kleidung', qty: '', checked: false },
            { id: uid(), name: 'Sportschuhe', group: 'Kleidung', qty: '', checked: false },
            { id: uid(), name: 'Handtuch', group: 'Hygiene', qty: '', checked: false },
            { id: uid(), name: 'Duschgel', group: 'Hygiene', qty: '', checked: false },
            { id: uid(), name: 'Trinkflasche', group: 'Sonstiges', qty: '', checked: false },
            { id: uid(), name: 'Vorhängeschloss', group: 'Sonstiges', qty: '', checked: false }
          ]
        }
      ],
      notes: [
        {
          id: uid(),
          title: 'Ideen & schnelle Notizen',
          body: 'Hier kannst du Gedanken festhalten und bei Bedarf direkt als To-Do oder auf die Einkaufsliste übernehmen.',
          pinned: true,
          updatedAt: Date.now()
        }
      ],
      routines: [
        {
          id: uid(),
          title: 'B12 nehmen',
          timeOfDay: 'morning',
          history: {}
        },
        {
          id: uid(),
          title: 'Kurz bewegen oder dehnen',
          timeOfDay: 'day',
          history: {}
        },
        {
          id: uid(),
          title: '15 Minuten lesen',
          timeOfDay: 'evening',
          history: {}
        }
      ]
    };
  }

  function normalizeState(raw) {
    const fallback = getDefaultState();
    if (!raw || typeof raw !== 'object') return fallback;

    const defaultOrder = getDefaultCategoryOrder();
    const rawOrder = Array.isArray(raw.settings && raw.settings.categoryOrder)
      ? raw.settings.categoryOrder.filter((id) => defaultOrder.includes(id))
      : [];
    defaultOrder.forEach((id) => {
      if (!rawOrder.includes(id)) rawOrder.push(id);
    });

    const shoppingLists =
      Array.isArray(raw.shoppingLists) && raw.shoppingLists.length > 0
        ? raw.shoppingLists.map((list) => ({
            id: list.id || window.AppUtils.uid(),
            name: list.name || 'Einkauf',
            items: Array.isArray(list.items)
              ? list.items.map((item) => ({
                  id: item.id || window.AppUtils.uid(),
                  name: String(item.name || ''),
                  category: defaultOrder.includes(item.category) ? item.category : 'other',
                  qty: String(item.qty || ''),
                  checked: Boolean(item.checked),
                  addedAt: Number(item.addedAt) || Date.now()
                }))
              : []
          }))
        : fallback.shoppingLists;

    const activeShoppingListId = shoppingLists.some(
      (l) => l.id === (raw.ui && raw.ui.activeShoppingListId)
    )
      ? raw.ui.activeShoppingListId
      : shoppingLists[0].id;

    const tabs = {
      routines: raw.settings && raw.settings.tabs ? raw.settings.tabs.routines !== false : true,
      packing: raw.settings && raw.settings.tabs ? raw.settings.tabs.packing !== false : true,
      notes: raw.settings && raw.settings.tabs ? raw.settings.tabs.notes !== false : true
    };

    let activeTab = (raw.ui && raw.ui.activeTab) || 'todos';
    if (
      activeTab !== 'todos' &&
      activeTab !== 'shopping' &&
      !tabs[activeTab]
    ) {
      activeTab = 'todos';
    }

    return {
      version: 1,
      settings: {
        theme:
          raw.settings && ['system', 'light', 'dark'].includes(raw.settings.theme)
            ? raw.settings.theme
            : 'system',
        tabs,
        categoryOrder: rawOrder
      },
      ui: {
        activeTab,
        todoView:
          raw.ui && ['today', 'upcoming', 'later'].includes(raw.ui.todoView)
            ? raw.ui.todoView
            : 'today',
        activeShoppingListId,
        shoppingMode: Boolean(raw.ui && raw.ui.shoppingMode),
        activePackingListId: (raw.ui && raw.ui.activePackingListId) || null
      },
      todos: Array.isArray(raw.todos) ? raw.todos : fallback.todos,
      shoppingLists,
      customProducts: Array.isArray(raw.customProducts) ? raw.customProducts : [],
      productUsage:
        raw.productUsage && typeof raw.productUsage === 'object' ? raw.productUsage : {},
      packingLists: Array.isArray(raw.packingLists) ? raw.packingLists : fallback.packingLists,
      notes: Array.isArray(raw.notes) ? raw.notes : fallback.notes,
      routines: Array.isArray(raw.routines) ? raw.routines : fallback.routines
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = getDefaultState();
        save(fresh);
        return fresh;
      }
      return normalizeState(JSON.parse(raw));
    } catch (err) {
      return getDefaultState();
    }
  }

  function save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      // Speicher voll oder blockiert
    }
  }

  function exportJson(state) {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alltag-backup-${window.AppUtils.todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.todos)) {
      throw new Error('Ungültige Backup-Datei');
    }
    const normalized = normalizeState(parsed);
    save(normalized);
    return normalized;
  }

  window.AppStorage = {
    getDefaultCategoryOrder,
    getDefaultState,
    load,
    save,
    exportJson,
    importJson
  };
})();

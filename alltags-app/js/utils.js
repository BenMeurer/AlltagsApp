(function () {
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function toDateStr(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function todayStr() {
    return toDateStr(new Date());
  }

  function parseDateParts(dateStr) {
    const parts = String(dateStr).split('-');
    return {
      y: Number(parts[0]),
      m: Number(parts[1]),
      d: Number(parts[2])
    };
  }

  function addDays(dateStr, days) {
    const { y, m, d } = parseDateParts(dateStr);
    const utc = new Date(Date.UTC(y, m - 1, d + days));
    const yy = utc.getUTCFullYear();
    const mm = String(utc.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(utc.getUTCDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  }

  function addMonths(dateStr, months) {
    const { y, m, d } = parseDateParts(dateStr);
    const targetMonthIndex = m - 1 + months;
    const targetYear = y + Math.floor(targetMonthIndex / 12);
    const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
    const maxDay = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
    const clampedDay = Math.min(d, maxDay);
    const yy = targetYear;
    const mm = String(normalizedMonth + 1).padStart(2, '0');
    const dd = String(clampedDay).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  }

  function diffDays(fromDateStr, toDateStr) {
    const a = parseDateParts(fromDateStr);
    const b = parseDateParts(toDateStr);
    const tA = Date.UTC(a.y, a.m - 1, a.d);
    const tB = Date.UTC(b.y, b.m - 1, b.d);
    return Math.round((tB - tA) / 86400000);
  }

  function getNextMondayStr(fromDateStr) {
    const base = fromDateStr || todayStr();
    const { y, m, d } = parseDateParts(base);
    const dayOfWeek = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=So..6=Sa
    const delta = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
    return addDays(base, delta);
  }

  function formatDateShort(dateStr) {
    if (!dateStr) return 'Später';
    const today = todayStr();
    const diff = diffDays(today, dateStr);
    if (diff === 0) return 'Heute';
    if (diff === 1) return 'Morgen';
    if (diff === -1) return 'Gestern';
    const { y, m, d } = parseDateParts(dateStr);
    const dt = new Date(y, m - 1, d);
    const weekdays = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
    const months = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
    return `${weekdays[dt.getDay()]}, ${d}. ${months[m - 1]}.`;
  }

  function formatDateLong(dateStr) {
    if (!dateStr) return 'Ohne Datum';
    const today = todayStr();
    const diff = diffDays(today, dateStr);
    if (diff === 0) return 'Heute';
    if (diff === 1) return 'Morgen';
    const { y, m, d } = parseDateParts(dateStr);
    const dt = new Date(y, m - 1, d);
    const weekdays = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
    const months = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
    return `${weekdays[dt.getDay()]}, ${d}. ${months[m - 1]}`;
  }

  function formatOverdueLabel(days) {
    if (days <= 1) return 'Überfällig (1 Tag)';
    return `Überfällig (${days} Tage)`;
  }

  function getLastNDays(n) {
    const today = todayStr();
    const list = [];
    for (let i = n - 1; i >= 0; i--) {
      list.push(addDays(today, -i));
    }
    return list;
  }

  function isShoppingRelated(text) {
    if (!text) return false;
    return /\b(einkauf|einkaufen|wocheneinkauf|supermarkt|lebensmittel|besorgen|rewe|edeka|aldi|lidl|penny|netto|kaufland|dm|rossmann|biomarkt|alnatura|denns)\b/i.test(
      text
    );
  }

  function parseShoppingInput(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return { name: '', qty: '' };

    // Muster: "2x Tofu", "2 x Tofu", "500g Haferflocken", "1,5l Milch"
    const unitMatch = trimmed.match(/^(\d+(?:[.,]\d+)?\s*(?:x|g|kg|ml|l|stk|st|pack|pck|bund|dose|dosen|glas|gläser|tafel|tafeln)?)\s+(.+)$/i);
    if (unitMatch) {
      const qtyRaw = unitMatch[1].replace(/\s+/g, '');
      const nameRaw = unitMatch[2].trim();
      if (nameRaw.length > 0) {
        const normalizedQty = /^\d+$/.test(qtyRaw) ? `${qtyRaw}x` : qtyRaw;
        return { name: nameRaw, qty: normalizedQty };
      }
    }

    return { name: trimmed, qty: '' };
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  let toastTimer = null;

  function showToast(message, actionLabel, onAction) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }

    container.innerHTML = '';
    const toast = document.createElement('div');
    toast.className = 'toast';

    const textSpan = document.createElement('span');
    textSpan.className = 'toast-text';
    textSpan.textContent = message;
    toast.appendChild(textSpan);

    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-action';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => {
        if (toastTimer) clearTimeout(toastTimer);
        container.innerHTML = '';
        onAction();
      });
      toast.appendChild(btn);
    }

    container.appendChild(toast);

    toastTimer = setTimeout(() => {
      container.innerHTML = '';
      toastTimer = null;
    }, actionLabel ? 4600 : 2800);
  }

  window.AppUtils = {
    uid,
    toDateStr,
    todayStr,
    addDays,
    addMonths,
    diffDays,
    getNextMondayStr,
    formatDateShort,
    formatDateLong,
    formatOverdueLabel,
    getLastNDays,
    isShoppingRelated,
    parseShoppingInput,
    escapeHtml,
    showToast
  };
})();

// Everything about saving, loading, export and import.
const Store = (() => {
  const KEY = 'hustle-log-v1';
  const OUTCOMES = ['No answer', 'Call back', 'Interested', 'Yes', 'No'];

  const empty = () => ({ daily: [], prospects: [], decisions: [] });
  let data = empty();
  let problem = '';

  // These helpers force every record into the expected shape, so a bad
  // import file can't break the app.
  const text = v => (typeof v === 'string' ? v : '');
  const date = v => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  const num = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
  const id = v => text(v) || Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function clean(raw) {
    const list = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
    const byDate = new Map();
    for (const d of list(raw.daily)) {
      if (!date(d.date)) continue;
      byDate.set(d.date, {
        date: d.date,
        callsMade: Math.floor(num(d.callsMade)),
        callsAnswered: Math.floor(num(d.callsAnswered)),
        yeses: Math.floor(num(d.yeses)),
        learned: text(d.learned),
      });
    }
    return {
      daily: [...byDate.values()],
      prospects: list(raw.prospects).map(p => ({
        id: id(p.id),
        name: text(p.name),
        contact: text(p.contact),
        dateContacted: date(p.dateContacted),
        outcome: OUTCOMES.includes(p.outcome) ? p.outcome : OUTCOMES[0],
        objection: text(p.objection),
        notes: text(p.notes),
        followUpDate: date(p.followUpDate),
      })),
      decisions: list(raw.decisions).map(d => ({
        id: id(d.id),
        date: date(d.date),
        amountSpent: num(d.amountSpent),
        expectation: text(d.expectation),
        stopLoss: num(d.stopLoss),
        checkBackDate: date(d.checkBackDate),
        status: d.status === 'closed' ? 'closed' : 'open',
        result: text(d.result),
        amountReturned: num(d.amountReturned),
        closedDate: date(d.closedDate),
      })),
    };
  }

  function load() {
    problem = '';
    let saved = null;
    try {
      saved = localStorage.getItem(KEY);
      data = saved ? clean(JSON.parse(saved)) : empty();
    } catch (err) {
      data = empty();
      // Keep a copy of unreadable data instead of silently writing over it.
      try { if (saved) localStorage.setItem(KEY + '-damaged', saved); } catch (e) { /* storage full */ }
      problem = 'Saved data could not be read. Import your latest backup.';
    }
    return problem;
  }

  // Runs a change and saves it. If saving fails, the change is undone.
  function update(change) {
    const before = JSON.stringify(data);
    change(data);
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (err) {
      data = JSON.parse(before);
      alert('Could not save. Browser storage may be full or blocked (for example in private browsing).');
      return false;
    }
  }

  function exportJSON() {
    return JSON.stringify({ app: 'hustle-log', version: 1, ...data }, null, 2);
  }

  // Returns the cleaned data from a backup file, or throws if it isn't one.
  function parseBackup(fileText) {
    const raw = JSON.parse(fileText);
    if (!raw || raw.app !== 'hustle-log' || !Array.isArray(raw.daily) ||
        !Array.isArray(raw.prospects) || !Array.isArray(raw.decisions)) {
      throw new Error('Not a Hustle Log backup');
    }
    return clean(raw);
  }

  function prospectsCSV() {
    const columns = [
      ['Name', 'name'], ['Phone or email', 'contact'], ['Date contacted', 'dateContacted'],
      ['Outcome', 'outcome'], ['Objection', 'objection'], ['Notes', 'notes'],
      ['Next follow-up', 'followUpDate'],
    ];
    const cell = v => {
      let s = String(v);
      // Stops spreadsheet apps from running typed text as a formula.
      // Plain phone numbers like +1 555 0100 are left alone.
      if (/^[=+\-@\t\r]/.test(s) && !/^[+-][\d\s().-]*$/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const rows = [columns.map(c => cell(c[0]))];
    for (const p of data.prospects) rows.push(columns.map(c => cell(p[c[1]])));
    return rows.map(r => r.join(',')).join('\r\n');
  }

  return {
    OUTCOMES, load, update, exportJSON, parseBackup, prospectsCSV,
    newId: () => id(''),
    replaceAll: next => update(d => Object.assign(d, next)),
    get data() { return data; },
  };
})();

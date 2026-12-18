/* Advising logic: DPR parsing, progress, eligibility and the semester planner.
 * Pure functions (no DOM) so they can be tested in Node.
 */
(function (root) {
  const D = root.ADVISE_DATA;
  const C = D.COURSES;

  // ---------- grades ----------
  const GRADE_RANK = { 'A+': 13, 'A': 12, 'A-': 11, 'B+': 10, 'B': 9, 'B-': 8, 'C+': 7, 'C': 6, 'C-': 5, 'D+': 4, 'D': 3, 'D-': 2, 'F': 0, 'WU': 0, 'NC': 0, 'U': 0 };
  const PASS_MARKS = ['CR', 'TR', 'T', 'P', 'RP', 'S', 'TCR', 'EXM', 'EX', 'AP', 'PC'];
  const IP_MARKS = ['IP', 'REG', 'ENR', '**', 'NR'];
  const IGNORE_MARKS = ['W', 'AU', 'I', 'RD', 'WU']; // withdrawn/incomplete/etc. don't count

  function gradeStatus(grade) {
    const g = (grade || '').toUpperCase();
    if (!g) return 'done';
    if (IP_MARKS.includes(g)) return 'ip';
    if (PASS_MARKS.includes(g)) return 'done';
    if (g in GRADE_RANK) {
      if (GRADE_RANK[g] >= GRADE_RANK['C-']) return 'done';
      if (GRADE_RANK[g] >= GRADE_RANK['D-']) return 'low'; // passes for units/GE, not for the major
      return 'fail';
    }
    if (IGNORE_MARKS.includes(g)) return 'ignore';
    return 'done';
  }
  function better(a, b) { // returns the better of two course records
    const order = { done: 3, ip: 2, low: 1, fail: 0, ignore: -1 };
    if (order[a.status] !== order[b.status]) return order[a.status] > order[b.status] ? a : b;
    return (GRADE_RANK[a.grade] || 0) >= (GRADE_RANK[b.grade] || 0) ? a : b;
  }

  // ---------- course id normalization (labs fold into their lecture) ----------
  const LAB_ALIAS = {};
  Object.values(C).forEach(c => {
    if (c.lab) LAB_ALIAS[c.id + 'L'] = c.id;
    (c.labIds || []).forEach(l => { LAB_ALIAS[l] = c.id; });
  });
  LAB_ALIAS['COMP 111AL'] = 'COMP 111A';
  LAB_ALIAS['COMP 111BL'] = 'COMP 111B';
  function normalizeId(subject, num) {
    const id = subject.toUpperCase() + ' ' + num.toUpperCase();
    if (LAB_ALIAS[id]) return { id: LAB_ALIAS[id], isLab: true };
    return { id, isLab: false };
  }

  // ---------- DPR parsing ----------
  const TERM_RE = /\b(?:(FA|SP|SU|WI|FALL|SPRING|SUMMER|WINTER)\s?'?(\d{4}|\d{2})|(\d{2}|\d{4})\s?\/?\s?(FA|SP|SU|WI))\b/i;
  const COURSE_RE = /\b([A-Z]{2,5})\s{0,3}(\d{3}[A-Z]{0,3})\b/g;
  const UNITS_RE = /(?:^|\s)(\d{1,2}\.\d{1,2})(?=\s|$)/;
  const GRADE_TOKEN = /^(A\+|A-|A|B\+|B-|B|C\+|C-|C|D\+|D-|D|F|CR|NC|WU|IP|TR|T|P|RP|W|AU|I|RD|REG|EXM|EX|AP|PC|S|U|\*\*)$/i;
  const NOT_SUBJECTS = new Set(['GPA', 'UNITS', 'UNIT', 'TERM', 'TOTAL', 'PAGE', 'CSUN', 'DPR', 'CAT', 'ID', 'SUB', 'NEEDS', 'FROM', 'EARNED', 'HOURS', 'IN', 'OR', 'AND', 'TO', 'THE', 'OF', 'MIN', 'MAX', 'YEAR', 'FALL', 'SPRING', 'SUMMER', 'WINTER', 'FA', 'SP', 'SU', 'WI', 'ZIP', 'CA', 'BLDG', 'ROOM', 'GE', 'UD', 'LD']);

  function normTerm(m) {
    if (!m) return '';
    let s = (m[1] || m[4] || '').toUpperCase().slice(0, 2);
    let y = m[2] || m[3] || '';
    if (y.length === 2) y = '20' + y;
    return s + ' ' + y;
  }

  function parseDPR(text) {
    const out = { courses: {}, labs: 0, lines: 0, catalogYear: null, earnedUnits: null, warnings: [], _lab: {} };
    if (!text || !text.trim()) return out;
    // Program catalog year: uAchieve header row "12/17/2026 11:00 PM  COMP SCI  2025  <id> ..."
    const yr = text.match(/(?:AM|PM)\s+[A-Z][A-Z &\/-]{1,30}?\s+(20\d{2})\s+\d{6,}/) ||
               text.match(/catalog\s*year\s*[:\-]?\s*(?:(?:fall|spring|fa|sp)\s*)?(20\d{2})/i);
    if (yr) out.catalogYear = parseInt(yr[1], 10);
    const geYr = text.match(/(20\d{2})\s+GE\s+CATALOG\s+YEAR/i);
    const gePlanLetter = text.match(/GENERAL\s+EDUCATION\s+PLAN\s+([A-Z])\b/i);
    if (geYr) out.geCatalogYear = parseInt(geYr[1], 10);
    if (gePlanLetter) out.gePlanLetter = gePlanLetter[1].toUpperCase();
    const earned = text.match(/EARNED:\s*(\d{1,3}(?:\.\d{1,2})?)\s*UNITS/i) ||
                   text.match(/(\d{2,3}(?:\.\d{1,2})?)\s*units?\s*(?:earned|completed)\b(?!\))/i);
    if (earned) out.earnedUnits = parseFloat(earned[1]);
    const inprog = text.match(/IN-PROGRESS\s*(\d{1,3}(?:\.\d{1,2})?)\s*UNITS/i);
    if (inprog) out.ipUnits = parseFloat(inprog[1]);
    if (/ALL REQUIREMENTS COMPLETED/i.test(text)) out.overall = /IN-PROGRESS COURSES USED/i.test(text) ? 'complete-ip' : 'complete';
    else if (/(AT LEAST ONE REQUIREMENT HAS NOT BEEN SATISFIED|REQUIREMENTS? NOT (?:YET )?(?:MET|COMPLETE))/i.test(text)) out.overall = 'incomplete';
    out.ge = parseGEStatus(text);

    // uAchieve rows: "23FA COMS 151   3.0 A   PUBLIC SPEAKING". When copied from the web page or a PDF the
    // columns may land on separate lines, so match across any whitespace first.
    const UA = /\b(\d{2})(FA|SP|SU|WI)\s+([A-Z]{2,5})\s+(\d{3}[A-Z]{0,3}|\d[A-Z]\d{4})\s+(\d{1,2}\.\d{1,2})\s+(>?[A-Z][A-Z+\-*]{0,2})?/g;
    let um, uaCount = 0;
    while ((um = UA.exec(text)) !== null) {
      uaCount++;
      const term = um[2] + ' 20' + um[1];
      const units = parseFloat(um[5]);
      let grade = (um[6] || '').replace(/^>/, '');
      if (!GRADE_TOKEN.test(grade)) grade = '';
      if (/^\d[A-Z]\d{4}$/.test(um[4])) { // transfer course with no CSUN equivalent (e.g. "1T8886"): units only
        out.lines++; continue;
      }
      const { id, isLab } = normalizeId(um[3], um[4]);
      out.lines++;
      if (isLab) { out.labs++; if (gradeStatus(grade) !== 'ignore' && units > 0) out._lab[id] = Math.max(out._lab[id] || 0, units); continue; }
      const rec = { id, term, units, grade, status: gradeStatus(grade), known: !!C[id] };
      if (rec.status === 'ignore') continue;
      out.courses[id] = out.courses[id] ? better(out.courses[id], rec) : rec;
    }
    if (uaCount === 0) text.split(/\r?\n/).forEach(raw => {
      const line = raw.replace(/\t/g, ' ').trim();
      if (!line) return;
      const unitsM = line.match(UNITS_RE);
      if (!unitsM) return; // course rows always show units
      COURSE_RE.lastIndex = 0;
      let cm, found = null;
      while ((cm = COURSE_RE.exec(line)) !== null) {
        if (NOT_SUBJECTS.has(cm[1].toUpperCase())) continue;
        found = cm; break;
      }
      if (!found) return;
      // units must appear after the course number
      const afterCourse = line.slice(found.index + found[0].length);
      const u = afterCourse.match(UNITS_RE);
      if (!u) return;
      const units = parseFloat(u[1]);
      if (units > 15) return;
      const afterUnits = afterCourse.slice(afterCourse.indexOf(u[1]) + u[1].length).trim().split(/\s+/);
      let grade = '';
      for (let i = 0; i < Math.min(afterUnits.length, 3); i++) {
        const t = afterUnits[i].replace(/[(),;]/g, '');
        if (GRADE_TOKEN.test(t)) { grade = t.toUpperCase(); break; }
      }
      // A grade may also sit before the course (some layouts): "FA23 A- COMP 110 3.0"
      if (!grade) {
        const before = line.slice(0, found.index).trim().split(/\s+/);
        const t = (before[before.length - 1] || '').toUpperCase();
        if (GRADE_TOKEN.test(t)) grade = t;
      }
      const termM = line.match(TERM_RE);
      const term = normTerm(termM);
      if (/\bTR\b|\bTRANSFER\b|\bT\s/i.test(line) && !grade) grade = 'TR';
      const { id, isLab } = normalizeId(found[1], found[2]);
      out.lines++;
      if (isLab) { out.labs++; if (gradeStatus(grade) !== 'ignore' && units > 0) out._lab[id] = Math.max(out._lab[id] || 0, units); return; }
      const rec = { id, term, units, grade, status: gradeStatus(grade), known: !!C[id] };
      if (rec.status === 'ignore') return;
      out.courses[id] = out.courses[id] ? better(out.courses[id], rec) : rec;
    });
    // fold lab units into the lecture taken the same term
    Object.values(out.courses).forEach(r => {
      const lu = out._lab[r.id];
      if (lu && C[r.id] && r.units + lu <= C[r.id].units + 0.01) r.units += lu;
    });
    delete out._lab;
    return out;
  }

  // ---------- GE status from DPR headings ("... MET" / "... NOT MET") ----------
  // Patterns cover the lettered plans (A1..F) and Plan J numbered areas (1A..5C).
  const GE_PATTERNS = {
    OLD: {
      'A1': [/A1 ORAL COMMUNICATION/], 'A2': [/A2 WRITTEN COMMUNICATION/], 'A3': [/A3 CRITICAL THINKING/],
      'B13': [/SECTION B\b[^.]{0,60}?(?:SCIENTIFIC|SCIENCE)/, /B1 PHYSICAL SCIENCE/], 'B4': [/B4 MATH/], 'B5': [/SECTION B5/, /B5 UPPER DIVISION/],
      'C1': [/C1 ARTS(?! AND)/], 'C2': [/C2 HUMANITIES/], 'C3': [/SECTION C3/, /C3 AMERICAN HISTORY/],
      'D1-1': [/SECTION D\b[^.]{0,20}SOCIAL SCIENCES/, /D1 SOCIAL SCIENCES/], 'D34': [/SECTION D3[^.]{0,120}SECTION D4/, /D3 CONSTITUTION/],
      'E': [/SECTION E\b/], 'F-1': [/CSUN SECTION F\b/, /SECTION F: COMPARATIVE/], 'F-2': [/SECTION F UPPER DIVISION/],
      'ES': [/ETHNIC STUDIES (?:GRADUATION )?REQUIREMENT/], 'UD': [/GENERAL EDUCATION UPPER DIVISION REQUIREMENTS?/],
    },
    J: {
      '1A': [/(?:AREA )?1A ENGLISH COMPOSITION/, /1A WRITTEN/], '1B': [/(?:AREA )?1B CRITICAL THINKING/], '1C': [/(?:AREA )?1C ORAL COMMUNICATION/],
      '2': [/AREA 2 MATHEMATICAL[^.]{0,40}?(?!UPPER)/], '2UD': [/AREA 2[^.]{0,60}UPPER DIVISION/, /AREA 5[^.]{0,60}UPPER DIVISION/],
      '3A': [/(?:AREA )?3A ARTS/], '3B': [/(?:AREA )?3B HUMANITIES/], '4-1': [/AREA 4\b[^.]{0,10}SOCIAL AND BEHAVIORAL/], '4AB': [/4A[^.]{0,80}4B/, /AMERICAN INSTITUTIONS/],
      '5ABC': [/AREA 5\b[^.]{0,10}PHYSICAL AND BIOLOGICAL/], 'F-1': [/CSUN SECTION F\b/, /SECTION F: COMPARATIVE/], 'F-2': [/SECTION F UPPER DIVISION/],
      'USH': [/AMERICAN HISTORY/], 'LLL': [/LIFELONG LEARNING/], 'ES': [/ETHNIC STUDIES (?:GRADUATION )?REQUIREMENT/], 'UD': [/GENERAL EDUCATION UPPER DIVISION REQUIREMENTS?/],
    },
  };
  function parseGEStatus(text) {
    // Heading text only (drop course rows and "LAPC:" transfer lines), one long upper-case string.
    const head = text.split(/\r?\n/).map(l => l.replace(/\t/g, ' ').trim())
      .filter(l => l && !/^\d{2}(?:FA|SP|SU|WI)\b/i.test(l) && !/^[A-Z]{2,5}:\s/.test(l))
      .join(' ').toUpperCase().replace(/\s+/g, ' ');
    const res = { OLD: {}, J: {} };
    ['OLD', 'J'].forEach(plan => Object.entries(GE_PATTERNS[plan]).forEach(([area, pats]) => {
      for (const p of pats) {
        const m = head.match(p);
        if (!m) continue;
        const win = head.slice(m.index, m.index + 220);
        const st = win.match(/\b(NOT MET|MET|HAS BEEN MET|IN-PROGRESS|IP)\b/);
        if (st) { res[plan][area] = st[1] === 'NOT MET' ? false : (st[1] === 'IN-PROGRESS' || st[1] === 'IP') ? 'ip' : true; break; }
      }
    }));
    return res;
  }

  // ---------- state helpers ----------
  function emptyState() {
    return { taken: {}, geDone: {}, gePlan: 'J', electives: [], choices: { lifesci: 'BIOL 106', physsci: 'PHYS 220A', algo: 'COMP 482' },
      startTerm: nextTermFrom(new Date()), maxUnits: 15, maxTech: 4, otherUnits: 0, countIP: true };
  }
  function nextTermFrom(d) {
    const y = d.getFullYear(), m = d.getMonth(); // 0-11
    if (m <= 3) return 'FA ' + y;   // Jan–Apr: next term to plan is Fall
    if (m <= 9) return 'SP ' + (y + 1); // May–Oct: plan from next Spring
    return 'SP ' + (y + 1);
  }
  function termSeq(start, n) {
    let [s, y] = start.split(' '); y = parseInt(y, 10);
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push(s + ' ' + y);
      if (s === 'FA') { s = 'SP'; y++; } else { s = 'FA'; }
    }
    return out;
  }

  function doneSet(state, includeIP) {
    const s = new Set();
    Object.values(state.taken).forEach(r => {
      if (r.status === 'done' || (includeIP && r.status === 'ip')) s.add(r.id);
    });
    // GE tags (oral communication / writing) as pseudo-courses
    const plan = D.GE_PLANS[state.gePlan];
    plan.areas.forEach(a => { if (a.tag && state.geDone[a.id]) s.add('GE:' + a.tag); });
    return s;
  }

  function groupMet(group, set) { return group.some(id => set.has(id)); }
  function prereqStatus(id, set) {
    const c = C[id];
    if (!c) return { met: true, missing: [] };
    const missing = c.prereq.filter(g => !groupMet(g, set));
    return { met: missing.length === 0, missing };
  }
  function prettyGroup(g) { return g.map(x => x === 'GE:ORAL' ? 'GE Oral Communication' : x).join(' or '); }

  // ---------- requirement progress ----------
  function reqStatus(req, state) {
    // returns {status: done|ip|todo, by: [ids]}
    let best = { status: 'todo', by: [] };
    req.anyOf.forEach(opt => {
      const sts = opt.map(id => (state.taken[id] || {}).status);
      if (sts.every(s => s === 'done')) best = { status: 'done', by: opt };
      else if (best.status !== 'done' && sts.every(s => s === 'done' || s === 'ip')) best = { status: 'ip', by: opt };
    });
    if (best.status === 'todo') {
      const low = req.anyOf.flat().filter(id => (state.taken[id] || {}).status === 'low');
      if (low.length) best.low = low;
    }
    return best;
  }

  // Science: GEOL 110 may count for only one of the two science requirements.
  function majorProgress(state) {
    const rows = D.MAJOR.map(r => Object.assign({ req: r }, reqStatus(r, state)));
    const life = rows.find(r => r.req.id === 'lifesci'), phys = rows.find(r => r.req.id === 'physsci');
    if (life.status !== 'todo' && phys.status !== 'todo' && life.by[0] === 'GEOL 110' && phys.by[0] === 'GEOL 110') {
      const alt = D.MAJOR.find(r => r.id === 'physsci').anyOf.filter(o => o[0] !== 'GEOL 110')
        .map(o => ({ by: o, st: (state.taken[o[0]] || {}).status })).find(x => x.st === 'done' || x.st === 'ip');
      if (alt) { phys.status = alt.st; phys.by = alt.by; } else { phys.status = 'todo'; phys.by = []; phys.note = 'GEOL 110/112 already counts as your life science.'; }
    }
    return rows;
  }

  function isCoreCourse(id) { return D.MAJOR.some(r => r.anyOf.flat().includes(id)); }
  function countsAsElective(id) {
    if (C[id] && C[id].elective) return true;
    const m = id.match(/^COMP (\d{3})/);
    return !!(m && +m[1] >= 400 && +m[1] < 600 && /^COMP \d{3}L?$/.test(id) && !D.ELECTIVE_EXCLUDED.includes(id) && !isCoreCourse(id));
  }
  function electiveProgress(state) {
    let done = 0, ip = 0, math481 = 0; const list = [];
    Object.values(state.taken).forEach(r => {
      if (!countsAsElective(r.id) || (r.status !== 'done' && r.status !== 'ip')) return;
      let u = r.units || (C[r.id] ? C[r.id].units : 3);
      if (r.id === 'MATH 481A') { u = Math.min(u, 3 - math481); math481 += u; }
      if (r.status === 'done') done += u; else ip += u;
      list.push(r);
    });
    return { done: Math.min(done, D.ELECTIVE_UNITS), ip: Math.min(ip, Math.max(0, D.ELECTIVE_UNITS - done)), need: D.ELECTIVE_UNITS, list };
  }

  function geProgress(state) {
    const plan = D.GE_PLANS[state.gePlan];
    const major = majorProgress(state);
    return plan.areas.map(a => {
      const mark = state.geDone[a.id];
      let status = mark === 'ip' ? 'ip' : mark ? 'done' : 'todo', by = mark === 'ip' ? 'in progress (from DPR)' : mark ? (state.geFromDPR ? 'met on your DPR' : 'marked complete') : '';
      if (a.by && status === 'todo') {
        const sts = a.by.map(x => x.startsWith('@') ? major.find(r => r.req.id === x.slice(1)).status : (state.taken[x] || {}).status || 'todo');
        if (sts.every(s => s === 'done')) { status = 'done'; by = 'by your major'; }
        else if (sts.every(s => s === 'done' || s === 'ip')) { status = 'ip'; by = 'by your major (in progress)'; }
        else by = 'satisfied by ' + [...new Set(a.by.map(x => x.startsWith('@') ? (x === '@intro' ? 'COMP 110/L' : 'your two science electives') : x))].join(' + ');
      }
      return { area: a, status, by };
    });
  }

  function unitsSummary(state) {
    let done = 0, ip = 0;
    Object.values(state.taken).forEach(r => {
      if (r.status === 'done' || r.status === 'low') done += r.units || 0;
      else if (r.status === 'ip') ip += r.units || 0;
    });
    done += +state.otherUnits || 0;
    return { done, ip };
  }

  // ---------- what can I take next ----------
  function descendants(id, pool) {
    // number of courses in pool that (transitively) need id
    const seen = new Set();
    const stack = [id];
    while (stack.length) {
      const x = stack.pop();
      pool.forEach(y => {
        if (seen.has(y) || !C[y]) return;
        if (C[y].prereq.some(g => g.includes(x))) { seen.add(y); stack.push(y); }
      });
    }
    return seen.size;
  }

  function remainingMajorCourses(state) {
    const rows = majorProgress(state);
    const out = [];
    rows.forEach(r => {
      if (r.status !== 'todo') return;
      const id = r.req.id;
      if (id === 'intro') {
        if ((state.taken['COMP 111A'] || {}).status === 'done') out.push('COMP 111B'); else out.push('COMP 110');
      } else if (id === 'lifesci') out.push(state.choices.lifesci || 'BIOL 106');
      else if (id === 'physsci') {
        let p = state.choices.physsci || 'PHYS 220A';
        if (p === 'GEOL 110' && (state.choices.lifesci === 'GEOL 110' || out.includes('GEOL 110') || rows.find(x => x.req.id === 'lifesci').by[0] === 'GEOL 110')) p = 'PHYS 220A';
        out.push(p);
      } else if (id === 'algo') out.push(state.choices.algo || 'COMP 482');
      else out.push(r.req.anyOf[0][0]);
    });
    return out;
  }

  function nextCourses(state) {
    const set = doneSet(state, state.countIP);
    const remaining = remainingMajorCourses(state);
    const ep = electiveProgress(state);
    const electiveNeed = ep.need - ep.done - ep.ip;
    const pool = remaining.concat(electiveNeed > 0 ? Object.keys(C).filter(id => C[id].elective) : []);
    const res = { ready: [], blocked: [] };
    pool.forEach(id => {
      if (set.has(id) || (state.taken[id] && state.taken[id].status === 'ip')) return;
      const ps = prereqStatus(id, set);
      const item = { id, course: C[id], unlocks: descendants(id, remaining), core: remaining.includes(id), missing: ps.missing };
      (ps.met ? res.ready : res.blocked).push(item);
    });
    const sorter = (a, b) => (b.core - a.core) || (b.unlocks - a.unlocks) || a.id.localeCompare(b.id);
    res.ready.sort(sorter); res.blocked.sort(sorter);
    return res;
  }

  // ---------- semester planner ----------
  function buildPlan(state) {
    const plan = D.GE_PLANS[state.gePlan];
    const set = doneSet(state, true); // in-progress courses finish before the first planned term
    const items = [];
    const roadIdx = {};
    D.ROADMAP.forEach((sem, i) => sem.forEach(id => { roadIdx[id] = i; }));

    remainingMajorCourses(state).forEach(id => {
      if (set.has(id)) return;
      items.push({ key: id, label: id, title: C[id].title, units: C[id].units, prereq: C[id].prereq, terms: C[id].terms, kind: 'major', road: roadIdx[id] ?? 5 });
    });

    // electives
    const ep = electiveProgress(state);
    let need = ep.need - ep.done - ep.ip;
    (state.electives || []).forEach(id => {
      if (need <= 0 || set.has(id) || !C[id]) return;
      items.push({ key: id, label: id, title: C[id].title, units: C[id].units, prereq: C[id].prereq, kind: 'elective', road: 6 });
      need -= C[id].units;
    });
    let n = 1;
    while (need > 0) {
      const u = Math.min(3, need);
      items.push({ key: 'ELECTIVE' + n, label: 'CS senior elective', title: '400/500-level COMP course (pick from the Electives tab)', units: u, prereq: [['COMP 380']], kind: 'elective', road: 6 });
      need -= u; n++;
    }

    // GE
    geProgress(state).forEach(g => {
      if (g.status !== 'todo' || g.area.overlap || g.area.by) return;
      const it = { key: 'GE:' + (g.area.tag || g.area.id), label: 'GE', title: g.area.name, units: g.area.units, prereq: [], kind: 'ge', ud: !!g.area.ud,
        road: g.area.tag ? -1 : 3 };
      if (g.area.ud) it.prereq = [];
      items.push(it);
    });

    // free electives to reach 120 units
    const us = unitsSummary(state);
    let total = us.done + us.ip + items.reduce((s, i) => s + i.units, 0);
    let f = 1;
    while (total < D.TOTAL_UNITS) {
      const u = Math.min(3, D.TOTAL_UNITS - total);
      items.push({ key: 'FREE' + f, label: 'Free elective', title: 'Any course (minor, internship, interest) to reach 120 units', units: u, prereq: [], kind: 'free', road: 9 });
      total += u; f++;
    }

    // critical path length (how many semesters of courses depend on an item)
    const keys = new Set(items.map(i => i.key));
    const depth = {};
    function dep(it, guard) {
      if (depth[it.key] != null) return depth[it.key];
      if (guard > 30) return 0;
      let d = 0;
      items.forEach(o => { if (o.prereq.some(g => g.includes(it.key))) d = Math.max(d, 1 + dep(o, guard + 1)); });
      return (depth[it.key] = d);
    }
    items.forEach(i => dep(i, 0));
    if (keys.has('COMP 490')) depth['COMP 490'] += 1; // senior design takes a whole year

    const terms = termSeq(state.startTerm, 16);
    const sems = [];
    let cumulative = us.done + us.ip;
    const left = items.slice();
    const have = new Set(set);
    const cap = Math.max(6, +state.maxUnits || 15);
    for (let t = 0; t < terms.length && left.length; t++) {
      const season = terms[t].split(' ')[0];
      const ok = left.filter(it => it.prereq.every(g => groupMet(g, have)) &&
        (!it.terms || it.terms.includes(season)) && (!it.ud || cumulative >= 60));
      ok.sort((a, b) => (depth[b.key] - depth[a.key]) || (kindRank(a) - kindRank(b)) || (a.road - b.road));
      const pick = []; let u = 0, tech = 0;
      const maxTech = Math.max(1, +state.maxTech || 4);
      ok.forEach(it => {
        const isTech = it.kind === 'major' || it.kind === 'elective';
        if (u + it.units <= cap && (!isTech || tech < maxTech)) { pick.push(it); u += it.units; if (isTech) tech++; }
      });
      pick.forEach(it => { have.add(it.key); left.splice(left.indexOf(it), 1); });
      cumulative += u;
      sems.push({ term: terms[t], items: pick, units: u });
    }
    while (sems.length && !sems[sems.length - 1].items.length) sems.pop();
    const ipTerms = Object.values(state.taken).filter(r => r.status === 'ip' && /^(FA|SP) \d{4}$/.test(r.term)).map(r => r.term);
    const termKey = t => +t.slice(3) * 2 + (t.startsWith('FA') ? 1 : 0);
    const lastIP = ipTerms.sort((a, b) => termKey(a) - termKey(b)).pop() || null;
    return { semesters: sems, unscheduled: left, graduation: sems.length ? sems[sems.length - 1].term : null, finishIP: lastIP, totalUnits: total };
  }
  function kindRank(i) { return { major: 0, elective: 1, ge: 2, free: 3 }[i.kind]; }

  const api = { parseDPR, gradeStatus, emptyState, termSeq, doneSet, prereqStatus, prettyGroup, majorProgress, electiveProgress,
    geProgress, unitsSummary, nextCourses, buildPlan, countsAsElective, remainingMajorCourses, nextTermFrom };
  root.Advise = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

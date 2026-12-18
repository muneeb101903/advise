(function () {
  const D = window.ADVISE_DATA, A = window.Advise, C = D.COURSES;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const KEY = 'matador-advise-v1';

  let state = load();
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.taken) return Object.assign(A.emptyState(), s); } catch (e) { /* storage unavailable */ }
    return A.emptyState();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }
  function changed() { save(); render(); }

  // ---------- tabs ----------
  let tab = 'import';
  function show(t) {
    tab = t;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    document.querySelectorAll('main > section').forEach(s => s.classList.toggle('hide', s.id !== 'tab-' + t));
    render();
    window.scrollTo(0, 0);
  }
  $('#tabs').addEventListener('click', e => { if (e.target.dataset.tab) show(e.target.dataset.tab); });
  document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); show(g.dataset.go); } });

  // ---------- helpers ----------
  const chip = (st, text) => `<span class="chip ${st}">${esc(text || { done: 'Done', ip: 'In progress', todo: 'Needed', low: 'Grade too low', fail: 'Failed' }[st] || st)}</span>`;
  const title = id => C[id] ? C[id].title : '';
  function bar(done, ip, total) {
    const d = Math.min(100, 100 * done / total), p = Math.min(100 - d, 100 * ip / total);
    return `<div class="bar"><i class="d" style="width:${d}%"></i><i class="p" style="width:${p}%"></i></div>`;
  }

  // ---------- 1. import ----------
  $('#courseList').innerHTML = Object.keys(C).sort().map(id => `<option value="${id}">${esc(C[id].title)}</option>`).join('');
  $('#parse').onclick = () => {
    const r = A.parseDPR($('#dpr').value);
    const n = Object.keys(r.courses).length;
    if (!n) { $('#parseMsg').textContent = "I couldn't find any course rows. Make sure the pasted text includes course numbers, units and grades."; return; }
    state.taken = r.courses;
    // GE plan: prefer the DPR's own GE catalog year / plan letter
    if (r.gePlanLetter === 'J' || (r.geCatalogYear && r.geCatalogYear >= 2025)) state.gePlan = 'J';
    else if (r.geCatalogYear || r.gePlanLetter) state.gePlan = 'OLD';
    else if (r.catalogYear) state.gePlan = r.catalogYear >= 2025 ? 'J' : 'OLD';
    // GE areas the DPR reports as MET / in progress
    const geFound = r.ge[state.gePlan] || {};
    state.geDone = {};
    D.GE_PLANS[state.gePlan].areas.forEach(a => {
      if (geFound[a.id] != null) state.geDone[a.id] = geFound[a.id];
      else if (a.ud && geFound.UD) state.geDone[a.id] = geFound.UD;
    });
    state.geFromDPR = Object.keys(state.geDone).length > 0;
    state.overall = r.overall || null;
    if (r.earnedUnits) {
      const counted = Object.values(r.courses).filter(c => c.status === 'done' || c.status === 'low').reduce((s, c) => s + c.units, 0);
      state.otherUnits = Math.max(0, Math.round((r.earnedUnits - counted) * 10) / 10);
    }
    const geN = Object.values(state.geDone).filter(v => v).length;
    $('#parseMsg').textContent = `Found ${n} courses` + (r.catalogYear ? `, catalog year ${r.catalogYear}` : '') +
      (r.earnedUnits ? `, ${r.earnedUnits} units earned` : '') + (geN ? `, ${geN} GE areas already met` : '') +
      '. Check the GE list below, then open Progress.';
    changed();
  };
  $('#sample').onclick = () => { $('#dpr').value = SAMPLE; $('#parse').click(); };
  $('#addBtn').onclick = () => {
    const id = $('#addId').value.trim().toUpperCase().replace(/\s+/g, ' ').replace(/^([A-Z]+)(\d)/, '$1 $2');
    if (!/^[A-Z]{2,5} \d{3}[A-Z]{0,3}$/.test(id)) { $('#addId').focus(); return; }
    const grade = $('#addGrade').value;
    state.taken[id] = { id, term: '', units: C[id] ? C[id].units : 3, grade, status: A.gradeStatus(grade), known: !!C[id] };
    $('#addId').value = '';
    changed();
  };
  $('#takenRows').addEventListener('click', e => { const id = e.target.dataset.del; if (id) { delete state.taken[id]; changed(); } });
  $('#otherUnits').onchange = e => { state.otherUnits = Math.max(0, +e.target.value || 0); changed(); };
  $('#gePlan').onchange = e => { state.gePlan = e.target.value; changed(); };
  $('#geChecks').addEventListener('change', e => { const a = e.target.dataset.ge; if (a) { state.geDone[a] = e.target.checked; changed(); } });
  // switching GE plan by hand keeps checkboxes that exist in both plans only
  const lifeOpts = D.MAJOR.find(r => r.id === 'lifesci').anyOf.map(o => o[0]);
  const physOpts = D.MAJOR.find(r => r.id === 'physsci').anyOf.map(o => o[0]);
  $('#chLife').innerHTML = lifeOpts.map(id => `<option value="${id}">${id} ${esc(title(id))}</option>`).join('');
  $('#chPhys').innerHTML = physOpts.map(id => `<option value="${id}">${id} ${esc(title(id))}</option>`).join('');
  $('#chLife').onchange = e => { state.choices.lifesci = e.target.value; changed(); };
  $('#chPhys').onchange = e => { state.choices.physsci = e.target.value; changed(); };
  $('#chAlgo').onchange = e => { state.choices.algo = e.target.value; changed(); };
  $('#reset').onclick = () => { if (confirm('Erase your saved courses and choices from this browser?')) { state = A.emptyState(); $('#dpr').value = ''; $('#parseMsg').textContent = ''; changed(); show('import'); } };

  function renderImport() {
    const rows = Object.values(state.taken).sort((a, b) => a.id.localeCompare(b.id));
    $('#takenRows').innerHTML = rows.length ? rows.map(r => `<tr><td><b>${esc(r.id)}</b><div class="note">${esc(title(r.id) || 'Not a CS-major course')}</div></td><td>${esc(r.term)}</td><td>${r.units}</td><td>${esc(r.grade)} ${r.status !== 'done' ? chip(r.status) : ''}</td><td><button class="x" data-del="${esc(r.id)}" title="Remove">×</button></td></tr>`).join('')
      : '<tr><td colspan="5" class="note">No courses yet.</td></tr>';
    $('#otherUnits').value = state.otherUnits || 0;
    const ge = A.geProgress(state);
    $('#geChecks').innerHTML = ge.map(g => {
      const auto = g.area.by && g.by.startsWith('by your major');
      return `<label class="req" style="cursor:pointer"><span><input type="checkbox" data-ge="${g.area.id}" ${g.status === 'done' || auto ? 'checked' : ''} ${auto ? 'disabled' : ''}> <span class="nm">${esc(g.area.name)}</span>${g.area.units ? ` <span class="note">${g.area.units} units</span>` : ''}</span><span class="by">${esc(g.area.by && g.status === 'todo' ? g.by : auto ? g.by : '')}</span></label>`;
    }).join('');
    $('#chLife').value = state.choices.lifesci; $('#chPhys').value = state.choices.physsci; $('#chAlgo').value = state.choices.algo;
  }

  // ---------- 2. progress ----------
  function renderProgress() {
    const us = A.unitsSummary(state), major = A.majorProgress(state), ep = A.electiveProgress(state), ge = A.geProgress(state);
    const mDone = major.filter(r => r.status === 'done').length, mIp = major.filter(r => r.status === 'ip').length;
    const geReal = ge.filter(g => !g.area.overlap);
    const gDone = geReal.filter(g => g.status === 'done').length, gIp = geReal.filter(g => g.status === 'ip').length;
    $('#stats').innerHTML = [
      ['Units toward 120', `${us.done}`, `${us.ip} in progress`, bar(us.done, us.ip, D.TOTAL_UNITS)],
      ['Major requirements', `${mDone}/${major.length}`, `${mIp} in progress`, bar(mDone, mIp, major.length)],
      ['Senior elective units', `${ep.done}/15`, `${ep.ip} in progress`, bar(ep.done, ep.ip, 15)],
      ['GE & campus areas', `${gDone}/${geReal.length}`, `${gIp} in progress`, bar(gDone, gIp, geReal.length)],
    ].map(([h, big, sub, b]) => `<div class="card stat"><div class="note">${h}</div><div class="big">${big}</div><div class="sub">${sub}</div>${b}</div>`).join('');

    const warn = [];
    Object.values(state.taken).forEach(r => {
      if ((r.status === 'low' || r.status === 'fail') && (C[r.id] && !C[r.id].elective || A.countsAsElective(r.id))) warn.push(`<b>${esc(r.id)}</b>: grade ${esc(r.grade)} is below the C- the major requires. You'll need to repeat it.`);
    });
    major.forEach(r => { if (r.note) warn.push(esc(r.note)); });
    if (state.overall === 'complete-ip') warn.unshift('<b>Your DPR says all requirements are complete once your in-progress courses pass.</b> Pass them with a C- or better (C for transfer work) and you graduate.');
    if (state.overall === 'complete') warn.unshift('<b>Your DPR says all requirements are complete.</b> Make sure you have applied for graduation.');
    if (!Object.keys(state.taken).length) warn.push('No courses loaded yet. Go to <a href="#" data-go="import">My record</a> and paste your DPR or try the sample student.');
    $('#warnings').innerHTML = warn.map(w => `<div class="callout${w.startsWith('<b>Your DPR says all') ? ' good' : ''}">${w}</div>`).join('');

    let lastSec = '';
    $('#majorList').innerHTML = major.map(r => {
      const head = r.req.section !== lastSec ? `<div class="note" style="margin-top:10px;font-weight:600;text-transform:uppercase;font-size:11.5px;letter-spacing:.5px">${esc(lastSec = r.req.section)}</div>` : '';
      const by = r.by.length ? (r.by.length === 1 && r.req.name.startsWith(r.by[0]) ? title(r.by[0]) : r.by.map(x => x + ' ' + title(x)).join(' + ')) : (r.req.anyOf.length > 1 ? 'one of: ' + r.req.anyOf.map(o => o.join(' + ')).join(', ') : title(r.req.anyOf[0][0]));
      return `${head}<div class="req"><div><div class="nm">${esc(r.req.name)}</div><div class="by">${esc(by)}</div></div>${chip(r.status)}</div>`;
    }).join('');

    $('#elecHead').textContent = `${ep.done + ep.ip} of 15 units`;
    const planned = (state.electives || []).filter(id => !state.taken[id]);
    $('#elecList').innerHTML = (ep.list.map(r => `<div class="req"><div><div class="nm">${esc(r.id)}</div><div class="by">${esc(title(r.id))}</div></div>${chip(r.status)}</div>`).join('') +
      planned.map(id => `<div class="req"><div><div class="nm">${esc(id)}</div><div class="by">${esc(title(id))}</div></div>${chip('todo', 'Planned')}</div>`).join('')) ||
      '<p class="note">None yet. Browse <a href="#" data-go="electives">electives by career</a>.</p>';

    $('#geList').innerHTML = ge.map(g => `<div class="req"><div><div class="nm">${esc(g.area.name)}</div><div class="by">${esc(g.by)}</div></div>${g.area.overlap && g.status === 'todo' ? chip('todo', 'Check DPR') : chip(g.status)}</div>`).join('');
  }

  // ---------- 3. next ----------
  $('#countIP').onchange = e => { state.countIP = e.target.checked; changed(); };
  function courseCard(it, ready) {
    const c = it.course;
    const terms = c.terms ? ` · <b>${c.terms[0] === 'FA' ? 'Fall' : 'Spring'} only</b>` : '';
    const unlock = it.unlocks ? ` · unlocks ${it.unlocks} required course${it.unlocks > 1 ? 's' : ''}` : '';
    const miss = !ready ? `<div class="m" style="color:var(--bad)">Needs: ${it.missing.map(A.prettyGroup).map(esc).join('; ')}</div>` : '';
    const note = c.note ? `<div class="m note">${esc(c.note)}</div>` : '';
    return `<div class="course"><div class="row" style="justify-content:space-between"><span class="id">${esc(it.id)}</span><span class="note">${c.units} unit${c.units === 1 ? "" : "s"}</span></div><div class="t">${esc(c.title)}</div><div class="m">${it.core ? '<span class="chip" style="background:var(--bad-bg);color:var(--red)">Required</span>' : '<span class="chip" style="background:var(--todo-bg);color:var(--link)">Elective</span>'}${terms}${unlock}</div>${miss}${note}</div>`;
  }
  function renderNext() {
    $('#countIP').checked = !!state.countIP;
    const n = A.nextCourses(state);
    $('#readyList').innerHTML = n.ready.map(it => courseCard(it, true)).join('') || '<p class="note">Nothing ready yet. Check the list below.</p>';
    $('#blockedList').innerHTML = n.blocked.filter(it => it.core || it.missing.length <= 1).map(it => courseCard(it, false)).join('') || '<p class="note">Nothing blocked. 🎉</p>';
  }

  // ---------- 4. plan ----------
  const termName = t => { const [s, y] = t.split(' '); return (s === 'FA' ? 'Fall ' : 'Spring ') + y; };
  (function fillTerms() {
    const now = A.nextTermFrom(new Date());
    const first = A.termSeq('FA ' + (new Date().getFullYear() - 1), 1)[0];
    $('#startTerm').innerHTML = A.termSeq(first, 10).map(t => `<option value="${t}">${termName(t)}</option>`).join('');
    if (!state.startTerm) state.startTerm = now;
  })();
  $('#startTerm').onchange = e => { state.startTerm = e.target.value; changed(); };
  $('#maxUnits').onchange = e => { state.maxUnits = Math.min(21, Math.max(6, +e.target.value || 15)); changed(); };
  $('#maxTech').onchange = e => { state.maxTech = Math.min(6, Math.max(1, +e.target.value || 4)); changed(); };
  function renderPlan() {
    if (![...$('#startTerm').options].some(o => o.value === state.startTerm)) $('#startTerm').insertAdjacentHTML('beforeend', `<option value="${state.startTerm}">${termName(state.startTerm)}</option>`);
    $('#startTerm').value = state.startTerm; $('#maxUnits').value = state.maxUnits; $('#maxTech').value = state.maxTech || 4;
    const p = A.buildPlan(state);
    const left = p.unscheduled.length ? `<div class="callout">${p.unscheduled.length} item(s) couldn't be scheduled within 8 years. Try raising the units per semester.</div>` : '';
    $('#gradCallout').innerHTML = p.graduation
      ? `<div class="callout good">At this pace you finish in <b>${termName(p.graduation)}</b>, ${p.semesters.length} semester${p.semesters.length > 1 ? 's' : ''} from ${termName(state.startTerm)}. Apply for graduation the semester before.</div>${left}`
      : `<div class="callout good">Nothing left to schedule: once your in-progress courses pass, you've met every requirement this tool tracks${p.finishIP ? `. That puts your graduation at the end of <b>${termName(p.finishIP)}</b>` : ''}. Confirm with your DPR!</div>`;
    $('#semesters').innerHTML = p.semesters.map(s => `<div class="card"><h3><span>${termName(s.term)}</span><span class="note">${s.units} units</span></h3><ul>${s.items.map(i =>
      `<li class="k-${i.kind}"><span><b>${esc(i.label === 'GE' ? 'GE' : i.label)}</b> <span class="note">${esc(i.title)}</span></span><span class="note">${i.units}</span></li>`).join('')}</ul></div>`).join('');
  }

  // ---------- map ----------
  let mapSel = null;
  function renderMap() {
    const ids = new Set();
    A.majorProgress(state).forEach(r => { const opt = r.by.length ? r.by : null; (opt || [chosen(r.req)]).forEach(x => ids.add(x)); });
    (state.electives || []).forEach(x => ids.add(x));
    A.electiveProgress(state).list.forEach(r => { if (C[r.id]) ids.add(r.id); });
    const list = [...ids].filter(x => C[x]);
    const level = {};
    const lv = id => {
      if (level[id] != null) return level[id];
      level[id] = 0;
      let m = 0; C[id].prereq.forEach(g => g.forEach(p => { if (ids.has(p)) m = Math.max(m, lv(p) + 1); }));
      return (level[id] = m);
    };
    list.forEach(lv);
    const cols = {}; list.forEach(id => (cols[level[id]] = cols[level[id]] || []).push(id));
    const done = A.doneSet(state, false), ipSet = A.doneSet(state, true);
    const W = 150, H = 44, GX = 60, GY = 16, pos = {};
    let maxRows = 0;
    Object.keys(cols).forEach(k => { cols[k].sort(); maxRows = Math.max(maxRows, cols[k].length); cols[k].forEach((id, i) => { pos[id] = { x: 10 + k * (W + GX), y: 10 + i * (H + GY) }; }); });
    const width = 20 + Object.keys(cols).length * (W + GX), height = 20 + maxRows * (H + GY);
    const related = new Set();
    if (mapSel) {
      related.add(mapSel);
      const up = id => C[id].prereq.flat().forEach(p => { if (ids.has(p) && !related.has(p)) { related.add(p); up(p); } });
      const down = id => list.forEach(o => { if (C[o].prereq.flat().includes(id) && !related.has(o)) { related.add(o); down(o); } });
      up(mapSel); down(mapSel);
    }
    let edges = '';
    list.forEach(id => C[id].prereq.flat().forEach(p => {
      if (!pos[p]) return;
      const a = pos[p], b = pos[id], x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x, y2 = b.y + H / 2;
      const hl = mapSel && related.has(p) && related.has(id);
      edges += `<path class="${hl ? 'hl' : ''}" d="M${x1},${y1} C${x1 + GX / 2},${y1} ${x2 - GX / 2},${y2} ${x2},${y2}"/>`;
    }));
    const nodes = list.map(id => {
      const st = done.has(id) ? 'done' : ipSet.has(id) ? 'ip' : A.prereqStatus(id, A.doneSet(state, !!state.countIP)).met ? 'ready' : 'locked';
      const dim = mapSel && !related.has(id) ? ' opacity="0.35"' : '';
      const p = pos[id];
      return `<g class="n ${st}" data-id="${id}" transform="translate(${p.x},${p.y})"${dim}><rect width="${W}" height="${H}" rx="9"/><text x="10" y="18" font-weight="700">${id}</text><text x="10" y="34" font-size="10.5">${esc(C[id].title.slice(0, 24))}${C[id].title.length > 24 ? '…' : ''}</text></g>`;
    }).join('');
    $('#mapBox').innerHTML = `<svg width="${width}" height="${height}" role="img" aria-label="Prerequisite map">${edges}${nodes}</svg>`;
  }
  function chosen(req) {
    if (req.id === 'lifesci') return state.choices.lifesci; if (req.id === 'physsci') return state.choices.physsci;
    if (req.id === 'algo') return state.choices.algo; if (req.id === 'intro') return 'COMP 110'; return req.anyOf[0][0];
  }
  $('#mapBox').addEventListener('click', e => {
    const g = e.target.closest('.n'); mapSel = g ? (mapSel === g.dataset.id ? null : g.dataset.id) : null; renderMap();
    if (mapSel) {
      const c = C[mapSel], set = A.doneSet(state, !!state.countIP), ps = A.prereqStatus(mapSel, set);
      const unlocks = Object.keys(C).filter(o => C[o].prereq.flat().includes(mapSel));
      $('#mapDetail').innerHTML = `<h3>${esc(mapSel)} · ${esc(c.title)} <span class="note">${c.units} units</span></h3>
        <div><b>Needs:</b> ${c.prereq.length ? c.prereq.map(A.prettyGroup).map(esc).join('; ') : 'no CS prerequisites'} ${ps.met ? chip('done', 'Met') : chip('todo', 'Not met yet')}</div>
        <div><b>Unlocks:</b> ${unlocks.length ? unlocks.map(esc).join(', ') : 'nothing further'}</div>${c.note ? `<div class="note">${esc(c.note)}</div>` : ''}`;
    } else $('#mapDetail').innerHTML = '<span class="note">Click a course in the map.</span>';
  });

  // ---------- electives ----------
  $('#tracks').addEventListener('click', e => {
    const id = e.target.dataset.pick; if (!id) return;
    state.electives = state.electives || [];
    const i = state.electives.indexOf(id);
    if (i >= 0) state.electives.splice(i, 1); else state.electives.push(id);
    changed();
  });
  function renderElectives() {
    const set = A.doneSet(state, !!state.countIP);
    const ep = A.electiveProgress(state);
    $('#tracks').innerHTML = `<div class="callout">${ep.done + ep.ip} of 15 elective units done or in progress · ${(state.electives || []).length} planned.</div>` +
      D.TRACKS.map(t => `<div class="card"><h3>${esc(t.name)} <span class="note">· ${esc(t.blurb)}</span></h3><div class="cols">${t.courses.map(id => {
        const c = C[id], tk = state.taken[id], ps = A.prereqStatus(id, set), picked = (state.electives || []).includes(id);
        const st = tk && (tk.status === 'done' || tk.status === 'ip') ? chip(tk.status) : ps.met ? chip('done', 'Eligible') : chip('todo', 'Locked');
        const miss = !tk && !ps.met ? `<div class="m note">Needs ${ps.missing.map(A.prettyGroup).map(esc).join('; ')}</div>` : '';
        const btn = tk && tk.status !== 'fail' ? '' : `<button class="ghost" data-pick="${id}" style="padding:3px 9px;font-size:12.5px">${picked ? '✓ In plan' : '+ Plan'}</button>`;
        return `<div class="course"><div class="row" style="justify-content:space-between"><span class="id">${id}</span>${st}</div><div class="t">${esc(c.title)} · ${c.units} unit${c.units === 1 ? "" : "s"}</div>${miss}<div class="m">${btn}</div></div>`;
      }).join('')}</div></div>`).join('');
  }

  // ---------- about ----------
  $('#sources').innerHTML = D.sources.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('');

  function render() {
    $('#gePlan').value = state.gePlan;
    if (tab === 'import') renderImport();
    if (tab === 'progress') renderProgress();
    if (tab === 'next') renderNext();
    if (tab === 'plan') renderPlan();
    if (tab === 'map') renderMap();
    if (tab === 'electives') renderElectives();
  }

  const SAMPLE = `CSUN DEGREE PROGRESS REPORT (sample student, not a real record)
Catalog Year: Fall 2025
FA25 COMP 110    3.0 A-  INTRO TO ALGORITHMS
FA25 COMP 110L   1.0 A   INTRO TO ALGORITHMS LAB
FA25 MATH 150A   5.0 B   CALCULUS I
FA25 ENGL 113A   3.0 B+  APPROACHES TO UNIV WRITING
FA25 ART 110     3.0 A   ART TODAY
SP26 COMP 122    3.0 B   COMPUTER ARCH/ASSEMBLY
SP26 COMP 122L   1.0 A
SP26 COMP 182    3.0 B+  DATA STRUCTURES
SP26 COMP 182L   1.0 A
SP26 MATH 150B   5.0 C   CALCULUS II
SP26 PHIL 230    3.0 A-  FORMAL LOGIC
FA26 COMP 222    3.0 IP  COMPUTER ORGANIZATION
FA26 COMP 256    3.0 IP  DISCRETE STRUCTURES
FA26 COMP 256L   1.0 IP
FA26 COMP 282    3.0 IP  ADVANCED DATA STRUCTURES
FA26 COMS 151    3.0 IP  FUNDAMENTALS OF PUBLIC SPEAKING
FA26 BIOL 106    3.0 IP  BIOLOGICAL PRINCIPLES I
FA26 BIOL 106L   1.0 IP`;

  render();
})();

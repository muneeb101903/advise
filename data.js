/* CSUN B.S. Computer Science — requirement data.
 * Sources: CSUN University Catalog (catalog.csun.edu) — B.S. Computer Science program page,
 * COMP course list, 2025 4-year road map, GE Plan J (2025+) and the 2023 program page.
 * Prerequisite format: an array of groups that must ALL be met; each group lists alternatives (ANY one).
 * Unless noted, prerequisites need a C- or better.
 */
window.ADVISE_DATA = (function () {
  const C = {}; // course catalog
  function add(id, units, title, prereq, extra) {
    C[id] = Object.assign({ id, units, title, prereq: prereq || [] }, extra || {});
  }

  // ---- Lower division core ----
  add('COMP 110', 4, 'Intro to Algorithms and Programming + Lab', [], { lab: true, note: 'Needs C- in MATH 102/103/104/105/150A/255A (or concurrent placement).' });
  add('COMP 111A', 3, 'Intro to Algorithms and Programming A + Lab', [], { lab: true });
  add('COMP 111B', 3, 'Intro to Algorithms and Programming B + Lab', [['COMP 111A']], { lab: true });
  add('COMP 122', 4, 'Computer Architecture and Assembly Language + Lab', [['COMP 110', 'COMP 111B']], { lab: true, note: 'Also needs lower-division writing (GE 1A).' });
  add('COMP 182', 4, 'Data Structures and Program Design + Lab', [['COMP 110', 'COMP 111B']], { lab: true, note: 'Also needs lower-division writing (GE 1A).' });
  add('COMP 222', 3, 'Computer Organization', [['COMP 122'], ['COMP 182']]);
  add('COMP 256', 4, 'Discrete Structures for CS + Lab', [['COMP 182'], ['MATH 150A'], ['PHIL 230']], { lab: true });
  add('COMP 282', 3, 'Advanced Data Structures', [['COMP 182'], ['MATH 150A']]);
  add('MATH 150A', 5, 'Calculus I', [], { note: 'Needs math placement or C- in MATH 105.' });
  add('MATH 150B', 5, 'Calculus II', [['MATH 150A']]);
  add('MATH 262', 3, 'Introduction to Linear Algebra', [['MATH 150B']], { note: 'Needs a C or better in MATH 150B.' });
  add('PHIL 230', 3, 'Introduction to Formal Logic', []);

  // ---- Science electives ----
  add('BIOL 106', 4, 'Biological Principles I + Lab', [], { lab: true });
  add('BIOL 107', 4, 'Biological Principles II + Lab', [], { lab: true });
  add('GEOL 110', 4, 'Geology/Earth Science + Lab (GEOL 110/112)', [], { lab: true, labIds: ['GEOL 112'] });
  add('CHEM 101', 5, 'General Chemistry I + Lab', [], { lab: true, labIds: ['CHEM 101D', 'CHEM 101L'] });
  add('GEOG 101', 4, 'Physical Geography + Lab (GEOG 101/102)', [], { lab: true, labIds: ['GEOG 102'] });
  add('GEOG 103', 4, 'Weather and Climate + Lab (GEOG 103/105)', [], { lab: true, labIds: ['GEOG 105'] });
  add('GEOL 101', 4, 'Geology of Planet Earth + Lab (GEOL 101/102)', [], { lab: true, labIds: ['GEOL 102'] });
  add('PHYS 220A', 4, 'Mechanics + Lab', [], { lab: true, note: 'Check the catalog for its calculus prerequisite.' });

  // ---- Upper division core ----
  add('COMP 310', 3, 'Automata, Languages and Computation', [['COMP 256', 'MATH 326']], { ge: 'Upper-division Area 2 (2025+) / B5 (pre-2025)' });
  add('COMP 322', 4, 'Intro to Operating Systems and System Architecture + Lab', [['COMP 222']], { lab: true });
  add('COMP 324', 3, 'Computer Networking and Security', [['COMP 282']]);
  add('COMP 333', 3, 'Concepts of Programming Languages', [['COMP 282']]);
  add('COMP 380', 3, 'Introduction to Software Engineering + Lab', [['COMP 282'], ['PHIL 230'], ['GE:ORAL']], { lab: true });
  add('COMP 482', 3, 'Algorithm Design and Analysis', [['COMP 282'], ['COMP 256', 'MATH 320', 'MATH 326']]);
  add('MATH 482', 3, 'Combinatorial Algorithms', [], { note: 'Check the Math catalog for prerequisites.' });
  add('COMP 490', 3, 'Senior Design Project I + Lab', [['COMP 380']], { lab: true, terms: ['FA'] });
  add('COMP 491', 3, 'Senior Design Project II + Lab', [['COMP 490']], { lab: true, terms: ['SP'] });
  add('MATH 340', 4, 'Introduction to Probability and Statistics', [['MATH 150B']]);

  // ---- Senior (upper-division) electives ----
  const E = (id, units, title, prereq, extra) => add(id, units, title, prereq, Object.assign({ elective: true }, extra || {}));
  E('COMP 410', 3, 'Logic Programming', [['COMP 380']]);
  E('COMP 429', 3, 'Computer Network Software', [['COMP 324']]);
  E('COMP 430', 3, 'Language Design and Compilers', [['COMP 310'], ['COMP 380']]);
  E('COMP 440', 3, 'Database Design', [['COMP 380']]);
  E('COMP 442', 3, 'Machine Learning Principles', [['COMP 380'], ['MATH 340']]);
  E('COMP 465', 3, 'Computer Graphic Systems and Design + Lab', [['MATH 262']], { lab: true });
  E('COMP 467', 3, 'Multimedia Systems Design', [['COMP 380']]);
  E('COMP 484', 3, 'Web Engineering I + Lab', [['COMP 322', 'COMP 380']], { lab: true });
  E('COMP 485', 3, 'Human-Computer Interaction', [['COMP 380']]);
  E('COMP 521', 3, 'Advanced Operating Systems + Lab', [['COMP 322']], { lab: true });
  E('COMP 522', 3, 'Embedded Applications', [['COMP 322']]);
  E('COMP 524', 3, 'Cryptography and Computer System Security', [['COMP 324']]);
  E('COMP 528', 3, 'Mobile Computing', [['COMP 322', 'COMP 380']]);
  E('COMP 528L', 1, 'Mobile Computing Lab', [['COMP 322', 'COMP 380']]);
  E('COMP 529', 3, 'Advanced Network Topics + Lab', [['COMP 429'], ['MATH 340']], { lab: true });
  E('COMP 535', 3, 'Parallel and Distributed Computing + Lab', [['COMP 282'], ['COMP 322']], { lab: true });
  E('COMP 539', 3, 'Network Infrastructure', [['COMP 524', 'COMP 429']]);
  E('COMP 541', 3, 'Data Mining', [['COMP 380'], ['MATH 340', 'MATH 341']]);
  E('COMP 542', 3, 'Machine Learning', [['COMP 380'], ['MATH 262'], ['MATH 340', 'MATH 341']]);
  E('COMP 545', 3, 'Cloud Computing', [['COMP 322']]);
  E('COMP 560', 3, 'Expert Systems', [['COMP 569']]);
  E('COMP 565', 3, 'Advanced Computer Graphics', [['COMP 322']]);
  E('COMP 569', 3, 'Artificial Intelligence', [['COMP 380'], ['MATH 262'], ['MATH 340', 'MATH 341']]);
  E('COMP 582', 3, 'Software Requirements Analysis and Specification', [['COMP 380']]);
  E('COMP 583', 3, 'Software Engineering Management', [['COMP 380']]);
  E('COMP 584', 3, 'Advanced Web Engineering', [['COMP 380']]);
  E('COMP 585', 3, 'Graphical User Interfaces', [['COMP 322'], ['COMP 380']]);
  E('COMP 586', 3, 'Object-Oriented Software Development', [['COMP 322'], ['COMP 380']]);
  E('COMP 587', 3, 'Software Verification and Validation', [['COMP 380']]);
  E('COMP 589', 3, 'Software Metrics', [['COMP 380'], ['MATH 340']]);
  E('MATH 481A', 3, 'Numerical Analysis (max 3 elective units)', [], { note: 'Counts for at most 3 of the 15 elective units. Check the Math catalog for prerequisites.' });

  // Courses that are 400/500-level COMP but do NOT count as senior electives.
  const ELECTIVE_EXCLUDED = ['COMP 482', 'COMP 490', 'COMP 491', 'COMP 492', 'COMP 494', 'COMP 499', 'COMP 502', 'COMP 505'];

  // ---- Major requirement structure ----
  const MAJOR = [
    { id: 'intro', name: 'Intro programming', section: 'Lower division core', anyOf: [['COMP 110'], ['COMP 111A', 'COMP 111B']] },
    { id: 'c122', name: 'COMP 122/L', section: 'Lower division core', anyOf: [['COMP 122']] },
    { id: 'c182', name: 'COMP 182/L', section: 'Lower division core', anyOf: [['COMP 182']] },
    { id: 'c222', name: 'COMP 222', section: 'Lower division core', anyOf: [['COMP 222']] },
    { id: 'c256', name: 'COMP 256/L', section: 'Lower division core', anyOf: [['COMP 256']] },
    { id: 'c282', name: 'COMP 282', section: 'Lower division core', anyOf: [['COMP 282']] },
    { id: 'm150a', name: 'MATH 150A', section: 'Lower division core', anyOf: [['MATH 150A']] },
    { id: 'm150b', name: 'MATH 150B', section: 'Lower division core', anyOf: [['MATH 150B']] },
    { id: 'm262', name: 'MATH 262', section: 'Lower division core', anyOf: [['MATH 262']] },
    { id: 'p230', name: 'PHIL 230', section: 'Lower division core', anyOf: [['PHIL 230']] },
    { id: 'lifesci', name: 'Life science + lab', section: 'Science electives', anyOf: [['BIOL 106'], ['BIOL 107'], ['GEOL 110']] },
    { id: 'physsci', name: 'Physical science + lab', section: 'Science electives', anyOf: [['PHYS 220A'], ['CHEM 101'], ['GEOG 101'], ['GEOG 103'], ['GEOL 101'], ['GEOL 110']] },
    { id: 'c310', name: 'COMP 310', section: 'Upper division core', anyOf: [['COMP 310']] },
    { id: 'c322', name: 'COMP 322/L', section: 'Upper division core', anyOf: [['COMP 322']] },
    { id: 'c324', name: 'COMP 324', section: 'Upper division core', anyOf: [['COMP 324']] },
    { id: 'c333', name: 'COMP 333', section: 'Upper division core', anyOf: [['COMP 333']] },
    { id: 'c380', name: 'COMP 380/L', section: 'Upper division core', anyOf: [['COMP 380']] },
    { id: 'algo', name: 'COMP 482 or MATH 482', section: 'Upper division core', anyOf: [['COMP 482'], ['MATH 482']] },
    { id: 'c490', name: 'COMP 490/L (Fall)', section: 'Upper division core', anyOf: [['COMP 490']] },
    { id: 'c491', name: 'COMP 491/L (Spring)', section: 'Upper division core', anyOf: [['COMP 491']] },
    { id: 'm340', name: 'MATH 340', section: 'Upper division core', anyOf: [['MATH 340']] },
  ];
  const ELECTIVE_UNITS = 15;

  // ---- General Education plans ----
  // done: courses in the major that satisfy the area automatically.
  const GE_PLANS = {
    J: {
      name: 'GE Plan J (catalog 2025 and later)',
      areas: [
        { id: '1A', name: 'Area 1A English Composition', units: 3, tag: 'WRITING' },
        { id: '1B', name: 'Area 1B Critical Thinking', units: 3, by: ['PHIL 230'] },
        { id: '1C', name: 'Area 1C Oral Communication', units: 3, tag: 'ORAL' },
        { id: '2', name: 'Area 2 Math/Quantitative Reasoning', units: 3, by: ['MATH 150A'] },
        { id: '2UD', name: 'Upper-division Area 2 or 5', units: 3, by: ['COMP 310'] },
        { id: '3A', name: 'Area 3A Arts', units: 3 },
        { id: '3B', name: 'Area 3B Humanities', units: 3 },
        { id: '4-1', name: 'Area 4 Social & Behavioral Sciences', units: 3 },
        { id: '4-2', name: 'Area 4 Social & Behavioral Sciences (upper division)', units: 3, ud: true },
        { id: '4AB', name: 'Area 4A/4B U.S. Constitution & CA Government', units: 3 },
        { id: '5ABC', name: 'Areas 5A/5B/5C Sciences + Lab', units: 7, by: ['@lifesci', '@physsci'] },
        { id: 'F-1', name: 'Section F Comparative Cultural Studies', units: 3 },
        { id: 'F-2', name: 'Section F Comparative Cultural Studies (upper division)', units: 3, ud: true },
        { id: 'USH', name: 'Campus req.: American History', units: 3 },
        { id: 'LLL', name: 'Campus req.: Lifelong Learning', units: 3, by: ['@intro'] },
        { id: 'ES', name: 'Ethnic Studies (3 units, often overlaps another area)', units: 0, overlap: true },
      ],
    },
    OLD: {
      name: 'Pre-2025 GE plan (lettered areas, catalog 2018–2024)',
      areas: [
        { id: 'A1', name: 'A1 Oral Communication', units: 3, tag: 'ORAL' },
        { id: 'A2', name: 'A2 Written Communication', units: 3, tag: 'WRITING' },
        { id: 'A3', name: 'A3 Critical Thinking', units: 3, by: ['PHIL 230'] },
        { id: 'B13', name: 'B1–B3 Sciences + Lab', units: 7, by: ['@lifesci', '@physsci'] },
        { id: 'B4', name: 'B4 Math/Quantitative Reasoning', units: 3, by: ['MATH 150A'] },
        { id: 'B5', name: 'B5 Scientific Inquiry (upper division)', units: 3, by: ['COMP 310'] },
        { id: 'C1', name: 'C1 Arts', units: 3 },
        { id: 'C2', name: 'C2 Humanities', units: 3 },
        { id: 'C3', name: 'C3 American History', units: 3 },
        { id: 'D1-1', name: 'D1 Social Sciences', units: 3 },
        { id: 'D1-2', name: 'D1 Social Sciences (upper division)', units: 3, ud: true },
        { id: 'D34', name: 'D3/D4 U.S. Constitution & CA Government', units: 3 },
        { id: 'E', name: 'E Lifelong Learning', units: 3, by: ['@intro'] },
        { id: 'F-1', name: 'F Comparative Cultural Studies', units: 3 },
        { id: 'F-2', name: 'F Comparative Cultural Studies (upper division)', units: 3, ud: true },
        { id: 'ES', name: 'Ethnic Studies (3 units, often overlaps another area)', units: 0, overlap: true },
      ],
    },
  };

  const TRACKS = [
    { name: 'AI, Machine Learning & Data', blurb: 'ML engineer, data scientist, AI research.', courses: ['COMP 442', 'COMP 542', 'COMP 569', 'COMP 541', 'COMP 560', 'COMP 440'] },
    { name: 'Security & Networking', blurb: 'Security analyst, network/infrastructure engineer, DevSecOps.', courses: ['COMP 429', 'COMP 524', 'COMP 529', 'COMP 539'] },
    { name: 'Software Engineering', blurb: 'Large-scale software, QA, tech lead.', courses: ['COMP 586', 'COMP 587', 'COMP 582', 'COMP 583', 'COMP 589', 'COMP 440'] },
    { name: 'Web, Mobile & UX', blurb: 'Full-stack, mobile and front-end developer.', courses: ['COMP 484', 'COMP 584', 'COMP 528', 'COMP 528L', 'COMP 485', 'COMP 585'] },
    { name: 'Systems & Cloud', blurb: 'Backend, cloud, embedded, performance.', courses: ['COMP 521', 'COMP 545', 'COMP 535', 'COMP 522'] },
    { name: 'Graphics & Multimedia', blurb: 'Games, graphics, media tools.', courses: ['COMP 465', 'COMP 565', 'COMP 467'] },
    { name: 'Languages & Theory', blurb: 'Compilers, PL, grad school.', courses: ['COMP 430', 'COMP 410', 'MATH 481A'] },
  ];

  // Suggested 4-year order (2025 road map), used as a tie-breaker in the planner.
  const ROADMAP = [
    ['COMP 110', 'MATH 150A'],
    ['COMP 122', 'COMP 182', 'MATH 150B', 'PHIL 230'],
    ['COMP 222', 'COMP 282', 'COMP 256'],
    ['COMP 322', 'COMP 333', 'MATH 262'],
    ['COMP 310', 'COMP 324', 'COMP 380'],
    ['MATH 340'],
    ['COMP 482', 'COMP 490'],
    ['COMP 491'],
  ];

  return { COURSES: C, MAJOR, ELECTIVE_UNITS, ELECTIVE_EXCLUDED, GE_PLANS, TRACKS, ROADMAP, TOTAL_UNITS: 120,
    sources: [
      ['B.S. Computer Science program (catalog)', 'https://catalog.csun.edu/academics/comp/programs/bs-computer-science/'],
      ['COMP courses and prerequisites', 'https://catalog.csun.edu/academics/comp/courses/'],
      ['CS 4-year road map (2025+)', 'https://catalog.csun.edu/resource/road-map/2025/computer-science-2025/'],
      ['General Education (Plan J)', 'https://catalog.csun.edu/general-education/'],
      ['2023-24 B.S. CS (pre-2025 GE)', 'https://catalog.csun.edu/archive/2023/academics/comp/programs/bs-computer-science/'],
    ] };
})();

/* Sample mode. Builds MADE-UP data in the same shape as the real files, so the page can be
   seen full on day one. It reuses the real story ids and texts from the plan (so it follows
   the plan), but every state, tick, point and quote it adds is invented and labelled SAMPLE. */
window.CCSample = (function () {
  function makeProgress(plan, progress) {
    var ids = progress.stories.map(function (s) { return s.id; });
    var stories = progress.stories.map(function (s, i) {
      var total = (s.criteria || []).length;
      // Made-up pattern: first third verified, next few in progress, rest not started.
      var state = i < Math.ceil(ids.length / 3) ? 'verified' : (i < Math.ceil(ids.length / 2) ? 'in_progress' : 'not_started');
      var passed = state === 'verified' ? total : (state === 'in_progress' ? Math.floor(total / 2) : 0);
      return Object.assign({}, s, {
        criteria: (s.criteria || []).map(function (c, j) { return { text: c.text, passed: j < passed }; }),
        verification: { state: state, criteria_passed: passed, criteria_total: total, points_awarded: state === 'verified' ? 42 : 0, commit_sha: state === 'verified' ? 'sample0' : null }
      });
    });
    var t = { stories_total: stories.length, stories_verified: 0, stories_in_progress: 0, stories_not_started: 0, stories_submitted: 0, criteria_total: 0, criteria_passed: 0, points_awarded: 0 };
    stories.forEach(function (s) {
      var v = s.verification;
      t['stories_' + v.state] = (t['stories_' + v.state] || 0) + 1;
      t.criteria_total += v.criteria_total; t.criteria_passed += v.criteria_passed; t.points_awarded += v.points_awarded;
    });
    return Object.assign({}, progress, { totals: t, stories: stories });
  }

  var understanding = {
    entries: [
      { dimension: 'problem', heading: 'What it is', standing: 'confirmed', value: 'Staff re-key enrolments between three tools, and students cannot see when they will finish.' },
      { dimension: 'success_definition', heading: 'What good looks like', standing: 'not yet', value: 'A student enrols once and every system agrees within five minutes.' }
    ],
    unanswered: ['Who approves an audit request from the State?']
  };

  var measures = [
    { id: 'M-SAMPLE-1', statement: 'Time for a student enrolment to appear in every system', baseline: '2 days', baseline_from: 'made-up intake answer', target: '5 minutes', target_from: 'made-up measure', fraction: 0.15 }
  ];
  var notes = { notes: [{ at: '2026-12-08', text: 'Sample note: ask the registrar how open-entry start dates are chosen today.' }] };
  function enrichment(plan) {
    var first = (plan.stories || [])[0];
    var out = {};
    if (first) out[first.id] = { decisions: [{ statement: 'Sample decision: sync on a schedule rather than on every change.', rationale: 'made up for sample mode', evidence: 'sample' }], limitations: [] };
    return out;
  }
  var systemStatus = { state: 'connected', checked: 'a sample time' };

  return { makeProgress: makeProgress, understanding: understanding, measures: measures, notes: notes, enrichment: enrichment, systemStatus: systemStatus };
})();

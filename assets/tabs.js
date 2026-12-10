/* The eight tabs after Overview. Each renders from the data object app.js builds out of
   ./.colaberry/*.json (and the student's own command-center/*.json). No plan content here. */
(function () {
  'use strict';
  var C = window.CC;
  var esc = function (s) { return C.esc(s); };
  var T = {};

  // ---------- shared ----------
  function crumb(tab, name, label) {
    return '<div class="crumb"><a href="#/' + tab + '">← ' + esc(name) + '</a>' + (label ? ' / ' + esc(label) : '') + '</div>';
  }
  function storyById(d, id) { return (d.plan.stories || []).filter(function (s) { return s.id === id; })[0]; }
  function reqById(d, id) { return (d.plan.requirements || []).filter(function (r) { return r.id === id; })[0]; }
  function storyLink(tab, id) { return '<a href="#/' + tab + '/story/' + encodeURIComponent(id) + '">' + esc(id) + '</a>'; }
  function storyPage(d, tab, name, id) {
    return C.viewStory(d, id).replace('<a href="#/overview">← Overview</a>', '<a href="#/' + tab + '">← ' + esc(name) + '</a>');
  }
  function aboutCard(href, title, body) {
    return '<a class="card" href="' + href + '"><div style="font-weight:600">' + esc(title) + '</div><div class="note">' + body + '</div><div class="go">What will be here →</div></a>';
  }
  function aboutPage(tab, name, title, what, first) {
    return crumb(tab, name, title) + '<h1>' + esc(title) + '</h1><h2>What will be here</h2><p>' + what + '</p><h2>What has to happen first</h2><p>' + first + '</p>';
  }
  function words(text, max) { // wrap between words only, never mid-word
    var out = [], line = '';
    String(text).split(/\s+/).forEach(function (w) {
      if (line && (line + ' ' + w).length > max) { out.push(line); line = w; } else line = line ? line + ' ' + w : w;
    });
    if (line) out.push(line);
    return out;
  }
  function svgText(x, y, lines, opts) {
    opts = opts || {};
    return '<text x="' + x + '" y="' + y + '" font-size="' + (opts.size || 12) + '"' + (opts.anchor ? ' text-anchor="' + opts.anchor + '"' : '') + (opts.weight ? ' font-weight="' + opts.weight + '"' : '') + ' fill="' + (opts.fill || 'var(--ink)') + '">' +
      lines.map(function (l, i) { return '<tspan x="' + x + '" dy="' + (i ? (opts.size || 12) * 1.25 : 0) + '">' + esc(l) + '</tspan>'; }).join('') + '</text>';
  }
  function reqStoriesState(d, r) {
    var ids = r.fulfilled_by || [];
    var verified = ids.filter(function (id) { return C.stateOf(d, id) === 'verified'; });
    return { ids: ids, verified: verified };
  }
  function owners(d) {
    var map = {};
    (d.plan.stories || []).forEach(function (s) {
      var o = s.owner_agent || 'Owner not named';
      (map[o] = map[o] || []).push(s.id);
    });
    return map;
  }

  // ---------- 2. Outcomes ----------
  T.outcomes = function (d, p) {
    var measures = (d.plan.derived && d.plan.derived.measures) || [];
    if (d.sample) measures = window.CCSample.measures;
    var u = (d.understanding.entries || []);
    var said = u.filter(function (e) { return e.dimension === 'success_definition' || e.dimension === 'pain_points'; });
    if (p[0] === 'about') return aboutPage('outcomes', 'Outcomes', 'Outcome cards', 'One card per measure, showing BASELINE → TARGET as a bar, each end labelled with where it came from, the stories that move it, and its current value (on real data: "not measured yet").', 'The plan has to carry measures in <code>plan.derived.measures</code>. Today it carries none, so there is no number this project has committed to move. Add your measures at intake on the portal, then sync.');
    if (p[0]) {
      var m = measures.filter(function (x) { return x.id === p[0]; })[0];
      if (!m) return crumb('outcomes', 'Outcomes') + '<div class="empty">No measure ' + esc(p[0]) + ' in the plan.</div>';
      return crumb('outcomes', 'Outcomes', m.id) + '<h1>' + esc(m.statement) + C.sampleTag() + '</h1><p>Baseline: <b>' + esc(m.baseline || 'not stated') + '</b> (' + esc(m.baseline_from || 'source not recorded') + ')</p><p>Target: <b>' + esc(m.target || 'not set') + '</b> (' + esc(m.target_from || 'source not recorded') + ')</p><p>Current value: <b>not measured yet</b></p>';
    }
    var html = '<h1>Outcomes: the numbers this has to move</h1><p class="lede">From <code>plan.derived.measures</code>, and what you said good looks like at intake.</p>';
    if (said.length) {
      html += '<h2>As you stated it, not yet a measured target</h2>' + said.map(function (e) {
        return '<blockquote class="quote">“' + esc(e.value || e.quote || e.text) + '”<span class="who">' + esc(e.heading || e.dimension) + ' · ' + esc(e.standing || '') + C.sampleTag() + '</span></blockquote>';
      }).join('');
    } else {
      html += '<div class="empty">You have not stated a success definition or a current pain in the plan yet (<code>plan.derived.understanding</code> is empty), so there is nothing to quote here.</div>';
    }
    html += '<h2>Measures</h2>';
    if (!measures.length) {
      html += '<div class="empty">Your plan carries no numeric target yet. Nothing here is invented to fill the space.</div><div class="grid" style="margin-top:12px">' +
        aboutCard('#/outcomes/about', 'Outcome cards', 'One card per measure, baseline → target.') + '</div>';
      return html;
    }
    html += '<div class="grid">' + measures.map(function (m) {
      var f = m.fraction != null ? m.fraction : 0;
      return '<a class="card" href="#/outcomes/' + encodeURIComponent(m.id) + '"><div style="font-weight:600">' + esc(m.statement) + C.sampleTag() + '</div>' +
        '<svg viewBox="0 0 220 40" style="width:100%;margin-top:8px"><rect x="0" y="12" width="220" height="12" rx="6" fill="var(--none-soft)"/><rect x="0" y="12" width="' + (220 * f) + '" height="12" rx="6" fill="var(--accent)"/></svg>' +
        '<div class="note">Baseline ' + esc(m.baseline || '?') + ' → target ' + esc(m.target || '?') + '</div><div class="note">Current: not measured yet</div><div class="go">Open →</div></a>';
    }).join('') + '</div>';
    return html;
  };

  // ---------- 3. Users and use case ----------
  function roleStories(d, role) {
    var re = new RegExp('^As an? ' + role.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*,', 'i');
    return (d.plan.stories || []).filter(function (s) { return re.test(s.narrative || ''); });
  }
  function touch(s) {
    var w = s.workspace || {};
    if (w.kind === 'headless') return 'never opens a screen for this: it runs in the background (' + (w.ref || 'service') + ')';
    return 'opens ' + (w.ref || 'a page') + (w.action ? ' to ' + w.action : '');
  }
  T.users = function (d, p) {
    var roles = (d.plan.derived && d.plan.derived.roles) || [];
    var actors = (d.understanding.entries || []).filter(function (e) { return e.dimension === 'actors' || e.dimension === 'current_workflow'; });
    if (p[0]) {
      var role = p[0], ss = roleStories(d, role);
      return crumb('users', 'Users and use case', role) + '<h1>' + esc(role) + '</h1>' +
        (ss.length ? '<div class="tbl-wrap"><table><thead><tr><th>Story</th><th>What they want</th><th>How they touch the system</th><th>State</th></tr></thead><tbody>' + ss.map(function (s) {
          return '<tr><td>' + storyLink('users', s.id) + '</td><td>' + esc(s.narrative) + '</td><td>' + esc(touch(s)) + '</td><td>' + C.statePill(C.stateOf(d, s.id)) + C.sampleTag() + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty">No story is written from this role\'s point of view yet. It appears in the plan\'s role list, but no "As a ' + esc(role) + ', I want …" story exists.</div>');
    }
    var html = '<h1>Users and use case</h1><p class="lede">Roles from <code>plan.derived.roles</code>, each joined to the stories written "As a &lt;role&gt;, I want …".</p>';
    if (!actors.length) html += '<div class="empty">You have not described at intake who uses this today or how comfortable they are with tools, so those lines read "not stated".</div>';
    if (!roles.length) return html + '<div class="empty">The plan names no roles yet.</div>';
    html += '<div class="grid" style="margin-top:14px">' + roles.map(function (r) {
      var ss = roleStories(d, r);
      var first = ss[0];
      var want = first ? (first.narrative.split(/I want/i)[1] || '').split(/,\s*so that/i)[0].trim() : '';
      return '<a class="card" href="#/users/' + encodeURIComponent(r) + '"><div style="font-weight:600;text-transform:capitalize">' + esc(r) + '</div>' +
        '<div class="note"><b>Today:</b> not stated at intake</div>' +
        '<div class="note"><b>What changes:</b> ' + (want ? esc(want) : 'no story written from this role yet') + '</div>' +
        '<div class="note"><b>Comfort with tools:</b> not stated</div>' +
        '<div class="note"><b>How they touch it:</b> ' + (first ? esc(touch(first)) : 'not defined') + '</div>' +
        '<div class="go">' + ss.length + ' stor' + (ss.length === 1 ? 'y' : 'ies') + ' →</div></a>';
    }).join('') + '</div>';
    return html;
  };

  // ---------- 4. Guardrails ----------
  T.guardrails = function (d, p) {
    var g = (d.plan.derived && d.plan.derived.guardrails) || [];
    if (p[0] === 'story') return storyPage(d, 'guardrails', 'Guardrails', p[1]);
    if (p[0]) {
      var row = g.filter(function (x) { return x.id === p[0]; })[0];
      if (!row) return crumb('guardrails', 'Guardrails') + '<div class="empty">No guardrail ' + esc(p[0]) + '.</div>';
      var r = reqById(d, row.id) || {}, st = reqStoriesState(d, r);
      return crumb('guardrails', 'Guardrails', row.id) + '<h1>' + esc(row.id) + '</h1><p class="lede">' + esc(row.statement) + '</p>' +
        '<p>' + (row.kind === 'hard_rule' ? '<b>Never, no exceptions.</b> Nobody can let this through.' : '<b>Approval:</b> ' + (row.approver ? esc(row.approver) : 'approver not named yet')) + '</p>' +
        '<h2>Enforced by</h2>' + (st.ids.length ? '<ul>' + st.ids.map(function (id) { var s = storyById(d, id) || {}; return '<li>' + storyLink('guardrails', id) + ' ' + esc(s.title || '') + ' · owner ' + esc(s.owner_agent || '—') + ' · ' + C.statePill(C.stateOf(d, id)) + C.sampleTag() + '</li>'; }).join('') + '</ul>' : '<div class="empty">No story fulfils this guardrail.</div>') +
        (st.verified.length ? '' : '<p class="banner">A promise you have made and not yet kept: no story that enforces it is verified.</p>');
    }
    var html = '<h1>Guardrails: what must never happen</h1><p class="lede">From <code>plan.derived.guardrails</code>. Enforcement is read from the stories that fulfil each one and their verification state.</p>';
    if (!g.length) return html + '<div class="empty">The plan has no SAFE requirement, so there are no guardrails. That is worth fixing before building further.</div>';
    html += '<h2>Enforcement matrix' + C.sampleTag() + '</h2><div class="tbl-wrap"><table><thead><tr><th>Guardrail</th><th>Kind</th><th>Stories that fulfil it</th><th>Owner</th><th>Enforced?</th></tr></thead><tbody>';
    html += g.map(function (row) {
      var r = reqById(d, row.id) || {}, st = reqStoriesState(d, r);
      var kept = st.ids.length && st.verified.length;
      var ownersL = st.ids.map(function (id) { return (storyById(d, id) || {}).owner_agent; }).filter(Boolean);
      return '<tr' + (kept ? '' : ' class="gap"') + '><td><a href="#/guardrails/' + encodeURIComponent(row.id) + '"><b>' + esc(row.id) + '</b></a> ' + esc(row.statement) + '</td>' +
        '<td>' + (row.kind === 'hard_rule' ? 'never, no exceptions' : 'approval') + '</td>' +
        '<td>' + (st.ids.length ? st.ids.map(function (id) { return storyLink('guardrails', id); }).join(', ') : '<b>none</b>') + '</td>' +
        '<td>' + esc(ownersL.join(', ') || '—') + '</td>' +
        '<td>' + (kept ? '<span class="pill verified">enforced by a verified story</span>' : '<span class="pill overdue">promised, not yet kept</span>') + '</td></tr>';
    }).join('') + '</tbody></table></div>';
    // Approval points
    var gates = [];
    (d.plan.agents || []).forEach(function (a) { (a.approval_gates || []).forEach(function (x) { gates.push({ what: (typeof x === 'string' ? x : (x.statement || JSON.stringify(x))), who: (x && x.approver) || null, from: a.name }); }); });
    (d.understanding.entries || []).filter(function (e) { return e.dimension === 'approval_points'; }).forEach(function (e) { gates.push({ what: e.value || e.text, who: e.approver || null, from: 'what you said at intake' }); });
    g.filter(function (x) { return x.kind === 'approval'; }).forEach(function (x) { gates.push({ what: x.id + ': ' + x.statement, who: x.approver, from: 'guardrail' }); });
    html += '<h2>Approval points</h2>' + (gates.length ? '<div class="tbl-wrap"><table><thead><tr><th>What needs approval</th><th>Who approves</th><th>Source</th></tr></thead><tbody>' + gates.map(function (x) {
      return '<tr><td>' + esc(x.what) + '</td><td>' + (x.who ? esc(x.who) : '<span class="pill overdue">approver not named</span>') + '</td><td>' + esc(x.from) + '</td></tr>';
    }).join('') + '</tbody></table></div>' : '<div class="empty">No approval points are recorded.</div>');
    var unnamed = gates.filter(function (x) { return !x.who; });
    if (unnamed.length) html += '<h2>Questions for your instructor</h2><ul>' + unnamed.map(function (x) { return '<li>Who approves this: ' + esc(String(x.what).replace(/[.\s]+$/, '')) + '?</li>'; }).join('') + '</ul>';
    return html;
  };

  // ---------- 5. Systems ----------
  function storiesUsing(d, name) {
    var re = new RegExp('\\b' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
    return (d.plan.stories || []).filter(function (s) {
      return re.test([s.title, s.narrative, (s.acceptance || []).join(' '), s.task_guidance || ''].join(' '));
    });
  }
  function sysStatus(d) {
    return d.sample ? '<span class="pill verified">● connected (sample)</span>' + C.sampleTag() : '<span class="pill unchecked">● not checked from here</span>';
  }
  T.systems = function (d, p) {
    var systems = (d.plan.derived && d.plan.derived.systems) || [];
    var artifacts = (d.plan.derived && d.plan.derived.artifacts) || [];
    if (p[0] === 'story') return storyPage(d, 'systems', 'Systems', p[1]);
    if (p[0]) {
      var ss = storiesUsing(d, p[0]);
      return crumb('systems', 'Systems', p[0]) + '<h1>' + esc(p[0]) + '</h1><p>Status: ' + sysStatus(d) + ' · last checked: ' + (d.sample ? 'a sample time' : 'never') + '</p>' +
        '<h2>Stories and owners that use it</h2>' + (ss.length ? '<ul>' + ss.map(function (s) { return '<li>' + storyLink('systems', s.id) + ' ' + esc(s.title) + ' · ' + esc(s.owner_agent || '—') + '</li>'; }).join('') + '</ul>' : '<div class="empty">No story mentions this system by name.</div>');
    }
    var html = '<h1>Systems: what this connects to</h1><p class="lede">Names come from <code>plan.derived.systems</code>. Whether any is connected is a fact about your running system, which this repo cannot see, so every indicator stays grey until your system reports.</p>';
    if (!systems.length) return html + '<div class="empty">The plan names no systems.</div>';
    // Flow: systems → owners whose stories use them → what they produce.
    var mid = {}, edges = [];
    systems.forEach(function (n, i) { storiesUsing(d, n).forEach(function (s) { var o = s.owner_agent || 'Owner not named'; if (!(o in mid)) mid[o] = Object.keys(mid).length; edges.push([i, mid[o]]); }); });
    var midNames = Object.keys(mid), rows = Math.max(systems.length, midNames.length, 1);
    var H = rows * 46 + 30, W = 900;
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Data flow">';
    var seen = {};
    edges.forEach(function (e) {
      var k = e.join('-'); if (seen[k]) return; seen[k] = 1;
      var y1 = 30 + e[0] * 46 + 14, y2 = 30 + e[1] * 46 + 14;
      svg += '<path d="M190 ' + y1 + ' C 280 ' + y1 + ', 280 ' + y2 + ', 360 ' + y2 + '" fill="none" stroke="var(--ink-3)" marker-end="url(#ar)"/>';
    });
    svg += '<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--ink-3)"/></marker></defs>';
    svg += svgText(10, 16, ['Systems'], { weight: 700, fill: 'var(--ink-2)' }) + svgText(360, 16, ['Owners that touch them'], { weight: 700, fill: 'var(--ink-2)' }) + svgText(660, 16, ['What they produce'], { weight: 700, fill: 'var(--ink-2)' });
    systems.forEach(function (n, i) { var y = 30 + i * 46; svg += '<a href="#/systems/' + encodeURIComponent(n) + '"><rect x="10" y="' + y + '" width="180" height="28" rx="6" fill="var(--surface-2)" stroke="var(--line)"/>' + svgText(20, y + 18, [n]) + '</a>'; });
    midNames.forEach(function (n, i) { var y = 30 + i * 46; svg += '<rect x="360" y="' + y + '" width="230" height="28" rx="6" fill="var(--surface)" stroke="var(--accent)"/>' + svgText(370, y + 18, [n]); });
    svg += '<rect x="660" y="30" width="230" height="' + Math.max(28, H - 40) + '" rx="6" fill="none" stroke="var(--line)" stroke-dasharray="4 4"/>' +
      svgText(672, 52, artifacts.length ? artifacts.slice(0, 8).map(function (a) { return a.name || a.id || String(a); }) : words('No outputs named yet: plan.derived.artifacts is empty.', 30), { fill: 'var(--ink-3)' });
    svg += '</svg>';
    html += '<h2>Data flow</h2><div class="track-wrap">' + svg + '<div class="legend"><span>Arrows: a system named in a story owned by that team.</span></div></div>';
    html += '<h2>Status</h2><div class="tbl-wrap"><table><thead><tr><th>System</th><th>Status</th><th>Last checked</th><th>Used by</th></tr></thead><tbody>' + systems.map(function (n) {
      return '<tr><td><a href="#/systems/' + encodeURIComponent(n) + '">' + esc(n) + '</a></td><td>' + sysStatus(d) + '</td><td>' + (d.sample ? 'a sample time' : 'never') + '</td><td>' + (function (k) { return k + (k === 1 ? ' story' : ' stories'); })(storiesUsing(d, n).length) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
    return html;
  };

  // ---------- 6. Project management ----------
  var pmSort = { key: 'due_on', dir: 1 };
  function pd(v) { return v instanceof Date ? v : (/^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + 'T00:00:00') : new Date(v)); } // plan dates are local calendar days
  function dayDiff(a, b) { return Math.round((pd(b) - pd(a)) / 86400000); }
  T.pm = function (d, p) {
    if (p[0] === 'story') return storyPage(d, 'pm', 'Project management', p[1]);
    var sch = d.plan.schedule, rels = d.plan.releases || [];
    var html = '<h1>Project management</h1><p class="lede">Releases, dates and states read from <code>plan.json</code> and <code>progress.json</code> at runtime.</p>';
    // Gantt
    var dated = rels.filter(function (r) { return r.starts_on && r.ends_on; });
    if (!sch || !dated.length) {
      html += '<div class="empty">The plan carries no dates, so the chart is undated.</div>';
    } else {
      var start = pd(sch.build_start || dated[0].starts_on), endD = pd(sch.demo_day || sch.build_end);
      dated.forEach(function (r) { if (pd(r.ends_on) > endD) endD = pd(r.ends_on); if (pd(r.starts_on) < start) start = pd(r.starts_on); });
      endD = new Date(endD.getTime() + 2 * 86400000);
      var W = 900, L = 150, span = (endD - start) || 1, rowH = 34;
      var x = function (dt) { return L + (pd(dt) - start) / span * (W - L - 30); };
      var H = 40 + rels.length * rowH + 20;
      var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Release Gantt">';
      for (var t = new Date(start); t <= endD; t = new Date(t.getTime() + 2 * 86400000)) {
        svg += '<line x1="' + x(t) + '" x2="' + x(t) + '" y1="24" y2="' + (H - 10) + '" stroke="var(--line)"/>' + svgText(x(t), 16, [('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2)], { size: 10, anchor: 'middle', fill: 'var(--ink-3)' });
      }
      rels.forEach(function (r, i) {
        var y = 34 + i * rowH;
        svg += svgText(8, y + 15, [r.key + ' · ' + r.name], { size: 12 });
        if (r.starts_on && r.ends_on) {
          var ids = r.story_ids || [], v = ids.filter(function (id) { return C.stateOf(d, id) === 'verified'; }).length;
          var w = Math.max(6, x(new Date(pd(r.ends_on).getTime() + 86400000)) - x(r.starts_on));
          svg += '<rect x="' + x(r.starts_on) + '" y="' + y + '" width="' + w + '" height="20" rx="4" fill="' + (r.is_demo_target ? 'var(--accent)' : 'var(--ink-3)') + '"' + (r.is_roadmap ? ' opacity=".4"' : '') + '/>';
          svg += svgText(x(r.starts_on) + 6, y + 14, [v + '/' + ids.length + ' verified'], { size: 10, fill: 'var(--accent-ink)' });
        } else {
          svg += svgText(L, y + 14, ['not dated in the plan'], { size: 11, fill: 'var(--ink-3)' });
        }
      });
      var today = new Date();
      if (today >= start && today <= endD) svg += '<line x1="' + x(today) + '" x2="' + x(today) + '" y1="24" y2="' + (H - 10) + '" stroke="var(--warn)" stroke-width="2"/>' + svgText(x(today) + 4, H - 4, ['today'], { size: 10, fill: 'var(--warn)' });
      if (sch.demo_day) svg += '<line x1="' + x(sch.demo_day) + '" x2="' + x(sch.demo_day) + '" y1="24" y2="' + (H - 10) + '" stroke="var(--accent)" stroke-dasharray="4 3" stroke-width="2"/>' + svgText(x(sch.demo_day) - 4, H - 4, ['demo day ' + sch.demo_day], { size: 10, anchor: 'end', fill: 'var(--accent)' });
      svg += '</svg>';
      html += '<h2>Releases' + C.sampleTag() + '</h2><div class="track-wrap">' + svg + '<div class="legend"><span><i style="background:var(--accent)"></i>demo target release</span><span><i style="background:var(--ink-3)"></i>other release</span><span><i style="background:var(--warn)"></i>today</span><span>Build ' + esc(sch.build_start) + ' → ' + esc(sch.build_end) + ', demo day ' + esc(sch.demo_day) + '</span></div></div>';
    }
    // Story table
    var rows = (d.plan.stories || []).map(function (s) {
      var st = C.stateOf(d, s.id);
      return { id: s.id, title: s.title, release: s.release, state: st, due_on: s.due_on || '', due_baseline_on: s.due_baseline_on || '', slip: (s.due_on && s.due_baseline_on) ? dayDiff(s.due_baseline_on, s.due_on) : null };
    });
    rows.sort(function (a, b) { var A = a[pmSort.key], B = b[pmSort.key]; return (A == null ? 1e9 : A) > (B == null ? 1e9 : B) ? pmSort.dir : (A < B ? -pmSort.dir : 0); });
    var head = [['id', 'Story'], ['title', 'Title'], ['release', 'Release'], ['state', 'State'], ['due_on', 'Due'], ['due_baseline_on', 'First given'], ['slip', 'Slippage']];
    html += '<h2>Every story' + C.sampleTag() + '</h2><p class="muted">Click a column to sort.</p><div class="tbl-wrap"><table id="pm-table"><thead><tr>' + head.map(function (h) {
      return '<th><a href="javascript:void 0" data-sort="' + h[0] + '">' + h[1] + (pmSort.key === h[0] ? (pmSort.dir > 0 ? ' ▲' : ' ▼') : '') + '</a></th>';
    }).join('') + '</tr></thead><tbody>' + rows.map(function (r) {
      var s = storyById(d, r.id);
      return '<tr><td>' + storyLink('pm', r.id) + '</td><td>' + esc(r.title) + '</td><td>' + esc(r.release) + '</td><td>' + C.statePill(r.state) + (r.state !== 'verified' ? C.overdue(s) : '') + '</td><td>' + esc(r.due_on || '—') + '</td><td>' + esc(r.due_baseline_on || '—') + '</td><td>' + (r.slip == null ? '—' : (r.slip ? r.slip + ' days' : 'none')) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
    // Dependencies
    var unblocked = (d.plan.stories || []).filter(function (s) {
      return C.stateOf(d, s.id) !== 'verified' && (s.blocked_by || []).every(function (b) { return C.stateOf(d, b) === 'verified'; });
    });
    html += '<h2>Dependencies</h2><p>Ready to build now (nothing it waits on is unverified): ' + (unblocked.length ? unblocked.map(function (s) { return storyLink('pm', s.id); }).join(', ') : 'none') + C.sampleTag() + '</p>';
    var blocked = (d.plan.stories || []).filter(function (s) { return (s.blocked_by || []).length; });
    html += blocked.length ? '<div class="tbl-wrap"><table><thead><tr><th>Story</th><th>Waits on</th></tr></thead><tbody>' + blocked.map(function (s) {
      return '<tr><td>' + storyLink('pm', s.id) + ' ' + esc(s.title) + '</td><td>' + s.blocked_by.map(function (b) { return storyLink('pm', b) + ' ' + C.statePill(C.stateOf(d, b)); }).join(' ') + '</td></tr>';
    }).join('') + '</tbody></table></div>' : '<div class="empty">No story waits on another.</div>';
    var prep = (sch && sch.prep) || [];
    if (prep.length) html += '<h2>Demo prep</h2><ul>' + prep.map(function (x) { return '<li>' + esc(x.key) + ' · ' + esc(x.title) + ' · due ' + esc(x.due_on || '—') + '</li>'; }).join('') + '</ul>';
    return html;
  };

  // ---------- 7. AI agents ----------
  function agentRoster(d) {
    var agents = d.plan.agents || [];
    if (agents.length) return { scoped: true, list: agents.map(function (a) { return { name: a.name, a: a, owns: a.owns || [] }; }) };
    var o = owners(d);
    return { scoped: false, list: Object.keys(o).map(function (n) { return { name: n, a: null, owns: o[n] }; }) };
  }
  function agentGraph(d, roster) {
    var ownerOf = {};
    roster.list.forEach(function (n) { n.owns.forEach(function (id) { ownerOf[id] = n.name; }); });
    var edges = {}, depth = {}, lane = {};
    (d.plan.stories || []).forEach(function (s) {
      (s.blocked_by || []).forEach(function (b) {
        var from = ownerOf[b], to = ownerOf[s.id];
        if (from && to && from !== to) { var k = from + '\u0000' + to; (edges[k] = edges[k] || []).push(s.id); }
      });
    });
    var keys = Object.keys(edges);
    var names = roster.list.map(function (n) { return n.name; });
    names.forEach(function (n) { depth[n] = 0; });
    for (var i = 0; i < names.length; i++) keys.forEach(function (k) { var p = k.split('\u0000'); if (depth[p[1]] < depth[p[0]] + 1) depth[p[1]] = depth[p[0]] + 1; });
    // Lanes: a node's first child stays in its lane; others start new lanes.
    var nextLane = 0, children = {};
    keys.forEach(function (k) { var p = k.split('\u0000'); (children[p[0]] = children[p[0]] || []).push(p[1]); });
    function place(n, l) { if (n in lane) return; lane[n] = l; (children[n] || []).forEach(function (c, j) { place(c, j === 0 ? l : ++nextLane); }); }
    names.filter(function (n) { return depth[n] === 0; }).forEach(function (n) { place(n, nextLane); nextLane++; });
    names.forEach(function (n) { if (!(n in lane)) lane[n] = nextLane++; });
    // Compact lanes to 0..k
    var used = Object.keys(lane).map(function (n) { return lane[n]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
    names.forEach(function (n) { lane[n] = used.indexOf(lane[n]); });
    return { edges: keys.map(function (k) { var p = k.split('\u0000'); return { from: p[0], to: p[1], via: edges[k] }; }), depth: depth, lane: lane };
  }
  T.agents = function (d, p) {
    var roster = agentRoster(d);
    if (p[0] === 'story') return storyPage(d, 'agents', 'AI agents', p[1]);
    if (p[0]) {
      var n = roster.list.filter(function (x) { return x.name === p[0]; })[0];
      if (!n) return crumb('agents', 'AI agents') + '<div class="empty">No owner or agent named ' + esc(p[0]) + '.</div>';
      var a = n.a || {};
      return crumb('agents', 'AI agents', n.name) + '<h1>' + esc(n.name) + '</h1>' + (roster.scoped ? '' : '<p class="muted">A story owner from the plan, not a scoped AI agent.</p>') +
        '<p><b>Purpose:</b> ' + esc(a.purpose || 'not defined') + '</p><p><b>Trigger:</b> ' + esc(a.trigger || 'not defined') + '</p><p><b>Autonomy:</b> ' + esc(a.autonomy_level || 'not defined') + '</p>' +
        '<p><b>Runs:</b> no runs recorded</p><h2>Stories it owns</h2><ul>' + n.owns.map(function (id) { var s = storyById(d, id) || {}; return '<li>' + storyLink('agents', id) + ' ' + esc(s.title || '') + ' ' + C.statePill(C.stateOf(d, id)) + C.sampleTag() + '</li>'; }).join('') + '</ul>';
    }
    var html = '<h1>AI agents</h1>';
    if (!roster.scoped) html += '<div class="banner">Your plan has no scoped agent roster yet (<code>plan.agents</code> is empty). These are the <b>story owners</b> named in the plan, not AI agents, and they are shown as owners.</div>';
    var g = agentGraph(d, roster);
    var cols = Math.max.apply(null, roster.list.map(function (n) { return g.depth[n.name]; })) + 1;
    var lanes = Math.max.apply(null, roster.list.map(function (n) { return g.lane[n.name]; })) + 1;
    var W = 1100, colW = W / Math.max(cols, 1), nodeW = Math.min(150, colW - 22), nodeH = 58, laneH = 96;
    var H = 50 + lanes * laneH;
    var pos = {};
    roster.list.forEach(function (n) { pos[n.name] = { x: 10 + g.depth[n.name] * colW, y: 40 + g.lane[n.name] * laneH }; });
    var svg = '<svg class="wf-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Workflow"><defs><marker id="ar2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--ink-3)"/></marker></defs>';
    svg += svgText(10, 18, ['Entry: a person starts the build (no event or schedule trigger is defined in the plan)'], { size: 12, fill: 'var(--ink-2)', weight: 600 });
    g.edges.forEach(function (e, i) {
      var a = pos[e.from], b = pos[e.to];
      var x1 = a.x + nodeW, y1 = a.y + nodeH / 2, x2 = b.x, y2 = b.y + nodeH / 2, mx = (x1 + x2) / 2;
      svg += '<path d="M' + x1 + ' ' + y1 + ' C ' + mx + ' ' + y1 + ', ' + mx + ' ' + y2 + ', ' + (x2 - 2) + ' ' + y2 + '" fill="none" stroke="var(--ink-3)" marker-end="url(#ar2)"/>';
      var lx = x2 - 14, ly = y2 - 10;
      svg += '<circle cx="' + lx + '" cy="' + ly + '" r="8" fill="var(--surface)" stroke="var(--ink-3)"/>' + svgText(lx, ly + 4, [String(i + 1)], { size: 10, anchor: 'middle' });
    });
    roster.list.forEach(function (n) {
      var q = pos[n.name], human = !roster.scoped || /human|approval|assist/i.test((n.a && n.a.autonomy_level) || '');
      svg += '<a href="#/agents/' + encodeURIComponent(n.name) + '"><rect x="' + q.x + '" y="' + q.y + '" width="' + nodeW + '" height="' + nodeH + '" rx="' + (human ? 4 : 18) + '" fill="var(--surface)" stroke="' + (human ? 'var(--ink-3)' : 'var(--accent)') + '" stroke-width="1.5"/>' +
        svgText(q.x + 8, q.y + 18, words(n.name, Math.floor(nodeW / 7)).slice(0, 3), { size: 11.5 }) + '</a>';
    });
    svg += '</svg>';
    var key = '<ol class="wf-key">' + g.edges.map(function (e) {
      return '<li>' + esc(e.from) + ' → ' + esc(e.to) + ': finishing ' + e.via.map(function (id) { return (storyById(d, id) || {}).blocked_by.filter(function (b) { return roster.list.some(function (n) { return n.name === e.from && n.owns.indexOf(b) >= 0; }); }).join(', '); }).join(', ') + ' unblocks ' + e.via.join(', ') + '</li>';
    }).join('') + '</ol>';
    var stacked = '<div class="wf-stack">' + roster.list.slice().sort(function (a, b) { return g.depth[a.name] - g.depth[b.name]; }).map(function (n) {
      var outs = g.edges.filter(function (e) { return e.from === n.name; });
      return '<div class="card"><b>' + esc(n.name) + '</b><div class="note">' + (outs.length ? 'hands off to ' + outs.map(function (e) { return esc(e.to) + ' (unblocks ' + e.via.join(', ') + ')'; }).join('; ') : 'hands off to nobody') + '</div></div>';
    }).join('') + '</div>';
    html += '<h2>Workflow</h2><div class="track-wrap wf">' + svg + key + stacked + '<div class="legend"><span><i style="border:1.5px solid var(--ink-3);background:var(--surface)"></i>square: a person is in the loop (autonomy not defined for owners)</span><span><i style="border:1.5px solid var(--accent);border-radius:6px;background:var(--surface)"></i>rounded: runs on its own</span></div></div>';
    html += '<h2>Approval queue</h2><div class="empty">' + (roster.scoped ? 'Nothing is waiting: no agent has run, so nothing is queued for a person.' : 'No agent waits for a person, because no agent is defined yet. When agents with approval gates exist, what they wait on and who releases it shows here.') + '</div>';
    html += '<h2>Cards</h2><div class="grid">' + roster.list.map(function (n) {
      var a = n.a || {};
      return '<a class="card agent-card" href="#/agents/' + encodeURIComponent(n.name) + '"><div style="font-weight:600">' + esc(n.name) + '</div>' +
        (roster.scoped ? '' : '<div><span class="pill not_started">owner, not an agent</span></div>') +
        '<div class="kv"><div class="k">Owns</div><div class="v">' + n.owns.map(esc).join(', ') + '</div></div>' +
        '<div class="kv"><div class="k">Skills it needs</div><div class="v">' + ((a.skills || []).length ? a.skills.map(esc).join(', ') : 'none listed in the plan') + '</div></div>' +
        '<div class="kv"><div class="k">Skills built</div><div class="v">none built yet</div></div>' +
        '<div class="kv"><div class="k">Runs</div><div class="v">no runs recorded</div></div>' +
        '<div>' + n.owns.map(function (id) { return C.statePill(C.stateOf(d, id)); }).join('') + C.sampleTag() + '</div><div class="go">Open →</div></a>';
    }).join('') + '</div>';
    return html;
  };

  // ---------- 8. Knowledge base ----------
  var kbFilter = { kind: '', priority: '', text: '', q: '' };
  T.kb = function (d, p) {
    var reqs = d.plan.requirements || [], stories = d.plan.stories || [];
    if (p[0] === 'story') return storyPage(d, 'kb', 'Knowledge base', p[1]);
    if (p[0]) {
      var r = reqById(d, p[0]);
      if (!r) return crumb('kb', 'Knowledge base') + '<div class="empty">No requirement ' + esc(p[0]) + '.</div>';
      return crumb('kb', 'Knowledge base', r.id) + '<h1>' + esc(r.id) + '</h1><p class="lede">' + esc(r.statement) + '</p><p class="muted">' + esc(r.kind) + ' · ' + esc(r.priority) + ' · ' + esc(r.cluster || '') + '</p><h2>' + (r.kind === 'CONSTRAINT' ? 'Used by' : 'Fulfilled by') + '</h2>' +
        ((r.fulfilled_by || []).length ? '<ul>' + r.fulfilled_by.map(function (id) { return '<li>' + storyLink('kb', id) + ' ' + esc((storyById(d, id) || {}).title || '') + ' ' + C.statePill(C.stateOf(d, id)) + C.sampleTag() + '</li>'; }).join('') + '</ul>' : (r.kind === 'CONSTRAINT' ? '<div class="empty">A tool the other stories are built with. It has no story of its own, by design.</div>' : '<div class="empty"><b>Gap:</b> no story covers this requirement.</div>'));
    }
    var html = '<h1>Knowledge base</h1><p class="lede">Requirements, stories, what you said, decisions and notes. It grows with the project: decisions come from <code>.colaberry/enrichment/</code>, notes from <code>command-center/notes.json</code>.</p>';
    // Question box
    html += '<h2>Ask the page</h2><form id="kb-ask" class="ask"><input id="kb-q" type="search" placeholder="e.g. Canvas, GDPA, tuition" value="' + esc(kbFilter.q) + '" aria-label="Question"><button type="submit">Search</button></form><div id="kb-answer"></div><p class="muted">A local search over the loaded files, not an AI model. It shows matching entries and the tab each came from, and says so plainly when nothing matches.</p>';
    // Matrix
    var shown = reqs.filter(function (r) {
      return (!kbFilter.kind || r.kind === kbFilter.kind) && (!kbFilter.priority || r.priority === kbFilter.priority) &&
        (!kbFilter.text || (r.id + ' ' + r.statement).toLowerCase().indexOf(kbFilter.text.toLowerCase()) >= 0);
    });
    var kinds = reqs.map(function (r) { return r.kind; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var pris = reqs.map(function (r) { return r.priority; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    html += '<h2>Traceability' + C.sampleTag() + '</h2><div class="filters">Kind <select id="kb-kind"><option value="">all</option>' + kinds.map(function (k) { return '<option' + (k === kbFilter.kind ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select> Priority <select id="kb-pri"><option value="">all</option>' + pris.map(function (k) { return '<option' + (k === kbFilter.priority ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select> Text <input id="kb-text" value="' + esc(kbFilter.text) + '" placeholder="filter requirements"></div>';
    function matrix(list, constraint) {
      if (!list.length) return '<div class="empty">No requirement matches the filters.</div>';
      return '<div class="tbl-wrap"><table class="matrix"><thead><tr><th>Requirement</th>' + stories.map(function (s) { return '<th class="mcol" title="' + esc(s.title) + '"><a href="#/kb/story/' + encodeURIComponent(s.id) + '">' + esc(s.id.replace('STORY-', '')) + '</a></th>'; }).join('') + '</tr></thead><tbody>' +
        list.map(function (r) {
          var gap = !constraint && r.priority === 'must' && !(r.fulfilled_by || []).length;
          return '<tr' + (gap ? ' class="gap"' : '') + '><td><a href="#/kb/' + encodeURIComponent(r.id) + '"><b>' + esc(r.id) + '</b></a> <span class="muted">' + esc(r.kind) + '</span><div class="note">' + esc(r.statement) + '</div>' + (gap ? '<span class="pill overdue">gap: no story</span>' : '') + '</td>' +
            stories.map(function (s) {
              var on = (r.fulfilled_by || []).indexOf(s.id) >= 0;
              return '<td class="mcell">' + (on ? '<span class="dot ' + C.stateOf(d, s.id) + '" title="' + esc(s.id + ': ' + (constraint ? 'used by' : 'fulfils') + ', ' + C.STATE_LABEL[C.stateOf(d, s.id)]) + '"></span>' : '') + '</td>';
            }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>';
    }
    html += matrix(shown.filter(function (r) { return r.kind !== 'CONSTRAINT'; }), false);
    var cons = shown.filter(function (r) { return r.kind === 'CONSTRAINT'; });
    if (cons.length) html += '<h2>Built with, not built</h2><p class="muted">Constraints are the tools the other stories use. A filled cell means "used by", which is expected, not a gap.</p>' + matrix(cons, true);
    html += '<div class="legend"><span><i class="dot verified"></i>verified</span><span><i class="dot in_progress"></i>in progress</span><span><i class="dot not_started"></i>not started</span><span><i class="dot unchecked"></i>not checked yet</span></div>';
    // Panels
    var u = d.understanding;
    html += '<div class="panels"><section><h2>What you told us' + C.sampleTag() + '</h2>' + ((u.entries || []).length ? (u.entries || []).map(function (e) {
      return '<div class="note"><b>' + esc(e.heading || e.dimension) + '</b> (' + esc(e.standing || 'not yet') + '): ' + esc(e.value || e.text) + '</div>';
    }).join('') : '<div class="empty">Nothing recorded from intake yet.</div>') +
      '<h3>Open questions</h3>' + ((u.unanswered || []).length ? '<ul>' + u.unanswered.map(function (q) { return '<li>' + esc(q.question || q) + '</li>'; }).join('') + '</ul>' : '<div class="muted">None recorded.</div>') + '</section>';
    var dec = [];
    Object.keys(d.enrichment || {}).forEach(function (id) { var e = d.enrichment[id]; (e.decisions || []).forEach(function (x) { dec.push({ id: id, kind: 'decision', x: x }); }); (e.limitations || []).forEach(function (x) { dec.push({ id: id, kind: 'limit', x: x }); }); });
    html += '<section><h2>Decisions log' + C.sampleTag() + '</h2>' + (dec.length ? dec.map(function (e) { return '<div class="note"><b>' + esc(e.id) + '</b> ' + esc(e.kind) + ': ' + esc(e.x.statement) + (e.x.rationale ? ' (' + esc(e.x.rationale) + ')' : '') + '</div>'; }).join('') : '<div class="empty">No story has recorded a decision yet. Each story writes them to <code>.colaberry/enrichment/&lt;id&gt;.json</code> when it finishes.</div>') + '</section>';
    var notes = (d.notes && d.notes.notes) || [];
    html += '<section><h2>Notes' + C.sampleTag() + '</h2>' + (notes.length ? notes.map(function (n) { return '<div class="note"><b>' + esc(n.at || '') + '</b> ' + esc(n.text) + '</div>'; }).join('') : '<div class="empty">No notes yet. Add them to <code>command-center/notes.json</code> as <code>{"at": "date", "text": "…"}</code>.</div>') + '</section></div>';
    return html;
  };
  function kbSearch(d, q) {
    q = q.trim().toLowerCase();
    if (!q) return '';
    var hits = [];
    (d.plan.requirements || []).forEach(function (r) { if ((r.id + ' ' + r.statement + ' ' + (r.cluster || '')).toLowerCase().indexOf(q) >= 0) hits.push(['Knowledge base', '#/kb/' + r.id, r.id + ': ' + r.statement]); });
    (d.plan.stories || []).forEach(function (s) { if ((s.id + ' ' + s.title + ' ' + s.narrative + ' ' + (s.acceptance || []).join(' ')).toLowerCase().indexOf(q) >= 0) hits.push(['Project management', '#/pm/story/' + s.id, s.id + ': ' + s.title]); });
    agentRoster(d).list.forEach(function (n) { if ((n.name + ' ' + JSON.stringify(n.a || {})).toLowerCase().indexOf(q) >= 0) hits.push(['AI agents', '#/agents/' + encodeURIComponent(n.name), n.name]); });
    (d.understanding.entries || []).forEach(function (e) { if (JSON.stringify(e).toLowerCase().indexOf(q) >= 0) hits.push(['Knowledge base: what you told us', '#/kb', e.value || e.text]); });
    if (!hits.length) return '<div class="empty">Nothing on this page matches "' + esc(q) + '". I will not guess an answer.</div>';
    return '<ul>' + hits.slice(0, 25).map(function (h) { return '<li><a href="' + h[1] + '">' + esc(h[2]) + '</a> <span class="muted">· from ' + esc(h[0]) + '</span></li>'; }).join('') + '</ul>' + (hits.length > 25 ? '<p class="muted">' + (hits.length - 25) + ' more not shown.</p>' : '');
  }

  // ---------- 9. Data model ----------
  T.data = function (d, p) {
    var dm = d.dataModel, artifacts = (d.plan.derived && d.plan.derived.artifacts) || [];
    // `tables` is the demo-kit format (STORY-900); `entities` is the format STORY-000 first wrote.
    var ents = (dm && (dm.tables || dm.entities)) || [], rels = (dm && dm.relationships) || [];
    if (p[0]) {
      var e = ents.filter(function (x) { return x.name === p[0]; })[0];
      if (!e) return crumb('data', 'Data model') + '<div class="empty">No entity ' + esc(p[0]) + ' in the proposed model.</div>';
      return crumb('data', 'Data model', e.name) + '<h1>' + esc(e.name) + ' <span class="pill unchecked">proposed, not built</span></h1><p class="lede">' + esc(e.purpose || '') + '</p>' +
        '<h2>Fields</h2><div class="tbl-wrap"><table><thead><tr><th>Field</th><th>Type</th><th>Note</th></tr></thead><tbody>' + (e.fields || []).map(function (f) { return '<tr><td>' + esc(f.name) + (f.key ? ' 🔑' : '') + '</td><td>' + esc(f.type || '') + '</td><td>' + esc(f.note || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<h2>Written by</h2><p>' + esc((e.written_by || []).join(', ') || 'not decided') + '</p><h2>Read by</h2><p>' + esc((e.read_by || []).join(', ') || 'not decided') + '</p>' +
        '<h2>Requirements it serves</h2><ul>' + (e.requirements || []).map(function (id) { var r = reqById(d, id); return '<li><a href="#/kb/' + encodeURIComponent(id) + '">' + esc(id) + '</a> ' + esc(r ? r.statement : '(not in the plan)') + '</li>'; }).join('') + '</ul>';
    }
    var html = '<h1>Data model</h1><p class="lede">The tables behind the system. The entities are <b>your proposed design</b>, read from <code>command-center/data-model.json</code>, and none of them is built yet. Review the model before any table is created.</p>';
    if (!artifacts.length) html += '<div class="empty">The plan names no artifacts yet (<code>plan.derived.artifacts</code> is empty), so the diagram below comes only from the proposed model.</div>';
    if (!ents.length) return html + '<div class="empty" style="margin-top:12px">No proposed model yet: <code>command-center/data-model.json</code> is missing or empty.</div>';
    var bw = 230, gapX = 46, gapY = 56;
    var shownF = function (e) { var f = e.fields || []; return f.filter(function (x) { return x.key; }).concat(f.filter(function (x) { return !x.key; })).slice(0, 5); };
    var hOf = function (e) { return 32 + shownF(e).length * 14 + 8; };
    var rowH = Math.max.apply(null, ents.map(hOf));
    // Grid position from the model file when given ([column, row]); otherwise fill 4 across.
    var grid = ents.map(function (e, i) { return e.pos || [i % 4, Math.floor(i / 4)]; });
    var cols = Math.max.apply(null, grid.map(function (g) { return g[0]; })) + 1, rowsN = Math.max.apply(null, grid.map(function (g) { return g[1]; })) + 1;
    var W = cols * bw + (cols - 1) * gapX + 20, H = rowsN * (rowH + gapY) + 10, pos = {};
    ents.forEach(function (e, i) { pos[e.name] = { x: 10 + grid[i][0] * (bw + gapX), y: 10 + grid[i][1] * (rowH + gapY), h: hOf(e) }; });
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Entity relationship diagram">';
    rels.forEach(function (r) {
      var a = pos[r.from], b = pos[r.to]; if (!a || !b) return;
      var x1 = a.x + bw / 2, y1 = a.y + rowH / 2, x2 = b.x + bw / 2, y2 = b.y + rowH / 2;
      svg += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="var(--ink-3)" stroke-dasharray="' + (r.external ? '4 3' : '0') + '"/>';
      svg += '<rect x="' + ((x1 + x2) / 2 - 16) + '" y="' + ((y1 + y2) / 2 - 9) + '" width="32" height="16" rx="3" fill="var(--surface)" stroke="var(--line)"/>' + svgText((x1 + x2) / 2, (y1 + y2) / 2 + 3, [r.cardinality || '?'], { size: 10, anchor: 'middle', fill: 'var(--ink-2)' });
    });
    ents.forEach(function (e) {
      var q = pos[e.name], keyF = shownF(e);
      svg += '<a href="#/data/' + encodeURIComponent(e.name) + '"><rect x="' + q.x + '" y="' + q.y + '" width="' + bw + '" height="' + q.h + '" rx="6" fill="var(--surface)" stroke="' + (e.external ? 'var(--ink-3)' : 'var(--accent)') + '"' + (e.external ? ' stroke-dasharray="4 3"' : '') + '/>' +
        '<rect x="' + q.x + '" y="' + q.y + '" width="' + bw + '" height="22" rx="6" fill="' + (e.external ? 'var(--surface-2)' : 'var(--accent)') + '"/>' +
        svgText(q.x + 8, q.y + 16, [e.name + (e.external ? ' (external)' : '')], { size: 12, weight: 700, fill: e.external ? 'var(--ink)' : 'var(--accent-ink)' }) +
        svgText(q.x + 8, q.y + 38, keyF.map(function (f) { return (f.key ? '🔑 ' : '· ') + f.name; }), { size: 11, fill: 'var(--ink-2)' }) + '</a>';
    });
    svg += '</svg>';
    html += '<h2>Entity diagram <span class="pill unchecked">proposed, not built</span></h2><div class="track-wrap">' + svg + '<div class="legend"><span>Solid boxes: things the system stores. Dashed: external inputs and outputs at the edge. Labels on lines: cardinality. Click a box for its fields.</span></div></div>';
    return html;
  };

  // ---------- after render: wire interactive bits ----------
  T.after = function (tab, d, p) {
    if (tab === 'pm' && !p.length) {
      document.querySelectorAll('#pm-table [data-sort]').forEach(function (a) {
        a.addEventListener('click', function () {
          var k = a.getAttribute('data-sort');
          pmSort = { key: k, dir: pmSort.key === k ? -pmSort.dir : 1 };
          C.rerender();
        });
      });
    }
    if (tab === 'kb' && !p.length) {
      var ans = document.getElementById('kb-answer');
      if (kbFilter.q) ans.innerHTML = kbSearch(d, kbFilter.q);
      document.getElementById('kb-ask').addEventListener('submit', function (ev) { ev.preventDefault(); kbFilter.q = document.getElementById('kb-q').value; ans.innerHTML = kbSearch(d, kbFilter.q); });
      document.getElementById('kb-kind').addEventListener('change', function (ev) { kbFilter.kind = ev.target.value; C.rerender(); });
      document.getElementById('kb-pri').addEventListener('change', function (ev) { kbFilter.priority = ev.target.value; C.rerender(); });
      var t = document.getElementById('kb-text');
      t.addEventListener('change', function () { kbFilter.text = t.value; C.rerender(); });
    }
  };

  window.CCTabs = T;
})();

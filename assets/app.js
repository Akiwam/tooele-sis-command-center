/* Command Center. Everything shown is read at runtime from ./.colaberry/*.json.
   No plan content lives in this file: tab names and wording are the page's own, data is not. */
(function () {
  'use strict';

  var TABS = [
    { key: 'overview', name: 'Overview', built: true },
    { key: 'outcomes', name: 'Outcomes' },
    { key: 'users', name: 'Users and use case' },
    { key: 'guardrails', name: 'Guardrails' },
    { key: 'systems', name: 'Systems' },
    { key: 'pm', name: 'Project management' },
    { key: 'agents', name: 'AI agents' },
    { key: 'kb', name: 'Knowledge base' },
    { key: 'data', name: 'Data model' }
  ];
  var PAUSED_AT_OVERVIEW = false; // review checkpoint passed: all nine tabs are built
  var WEEK_MS = 7 * 24 * 3600 * 1000;

  var raw = { plan: null, progress: null, manifest: null, notes: null, dataModel: null, enrichment: {} };
  var urlMode = new URLSearchParams(location.search).get('mode');
  var mode = (urlMode || localStorage.getItem('cc-mode')) === 'sample' ? 'sample' : 'real';
  var view = document.getElementById('view');

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fetchJson(path) {
    return fetch(path + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(path + ' answered ' + r.status);
      return r.json();
    });
  }
  function isSample() { return mode === 'sample'; }
  function sampleTag() { return isSample() ? '<span class="sample-tag">SAMPLE</span>' : ''; }

  // The data the page renders, for the current mode.
  function data() {
    var plan = raw.plan, progress = raw.progress;
    var understanding = (plan.derived && plan.derived.understanding) || { entries: [], unanswered: [] };
    if (isSample()) {
      progress = window.CCSample.makeProgress(plan, progress);
      understanding = window.CCSample.understanding;
    }
    var byId = {};
    (progress.stories || []).forEach(function (s) { byId[s.id] = s; });
    var notes = raw.notes, enrichment = raw.enrichment;
    if (isSample()) { notes = window.CCSample.notes; enrichment = window.CCSample.enrichment(plan); }
    return { plan: plan, progress: progress, understanding: understanding, progById: byId, manifest: raw.manifest,
      notes: notes, dataModel: raw.dataModel, enrichment: enrichment, sample: isSample() };
  }

  // verification null means "not checked yet", which is different from not_started.
  function stateOf(d, id) {
    var p = d.progById[id];
    if (!p || !p.verification) return 'unchecked';
    return p.verification.state || 'unchecked';
  }
  var STATE_LABEL = { verified: 'verified', in_progress: 'in progress', submitted: 'submitted', not_started: 'not started', unchecked: 'not checked yet' };
  function statePill(st) { return '<span class="pill ' + esc(st) + '">' + esc(STATE_LABEL[st] || st) + '</span>'; }

  function fmtDate(iso) {
    var d = new Date(iso);
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) + ', ' +
      d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }
  function relAge(ms) {
    var m = Math.round(ms / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + ' minute' + (m === 1 ? '' : 's') + ' ago';
    var h = Math.round(m / 60);
    if (h < 24) return h + ' hour' + (h === 1 ? '' : 's') + ' ago';
    var dd = Math.round(h / 24);
    return dd + ' day' + (dd === 1 ? '' : 's') + ' ago';
  }

  // ---------- header: data age, mode, tabs ----------
  function renderStamp() {
    var el = document.getElementById('data-stamp');
    var gen = raw.manifest && raw.manifest.generated_at;
    if (!gen) { el.textContent = 'Data as of: unknown (manifest has no generated_at). Sync from the portal.'; el.className = 'stamp warn'; return; }
    var age = Date.now() - new Date(gen).getTime();
    var text = 'Data as of ' + fmtDate(gen) + ' (' + relAge(age) + ')';
    if (age > WEEK_MS) { text += ': over a week old, sync from the portal to refresh'; el.className = 'stamp warn'; }
    else el.className = 'stamp';
    el.textContent = text;
  }
  function renderMode() {
    document.querySelectorAll('.mode-btn').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-mode') === mode);
      b.setAttribute('aria-pressed', b.getAttribute('data-mode') === mode ? 'true' : 'false');
    });
    document.getElementById('sample-ribbon').hidden = !isSample();
  }
  function renderTabs(active) {
    document.getElementById('tabs').innerHTML = TABS.map(function (t) {
      return '<a href="#/' + t.key + '"' + (t.key === active ? ' class="on" aria-current="page"' : '') + '>' + esc(t.name) + '</a>';
    }).join('');
  }

  // ---------- Overview ----------
  function nextStory(d) {
    var stories = (d.plan.stories || []).slice().sort(function (a, b) {
      return String(a.due_on || '9999').localeCompare(String(b.due_on || '9999')) || a.id.localeCompare(b.id);
    });
    for (var i = 0; i < stories.length; i++) if (stateOf(d, stories[i].id) !== 'verified') return stories[i];
    return null;
  }

  function releaseStats(d, r) {
    var ids = r.story_ids || [];
    var v = ids.filter(function (id) { return stateOf(d, id) === 'verified'; }).length;
    return { total: ids.length, verified: v };
  }

  function releaseTrack(d, next) {
    var rels = d.plan.releases || [];
    if (!rels.length) return '<div class="empty">The plan has no releases yet, so there is no track to draw.</div>';
    var demoKey = d.plan.schedule && d.plan.schedule.demo_release_key;
    var W = 900, segW = W / rels.length, H = 120, y = 44, h = 34;
    var parts = rels.map(function (r, i) {
      var x = i * segW + 4, w = segW - 8, st = releaseStats(d, r);
      var frac = st.total ? st.verified / st.total : 0;
      var here = next && next.release === r.key;
      var isDemo = r.is_demo_target || r.key === demoKey;
      var out = '<a href="#/overview/release/' + encodeURIComponent(r.key) + '" aria-label="Release ' + esc(r.key) + ' ' + esc(r.name) + '">';
      out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="var(--none-soft)" stroke="' + (here ? 'var(--accent)' : 'var(--line)') + '" stroke-width="' + (here ? 3 : 1) + '"' + (r.is_roadmap ? ' opacity=".5"' : '') + '/>';
      if (frac > 0) out += '<rect x="' + x + '" y="' + y + '" width="' + (w * frac) + '" height="' + h + '" rx="6" fill="var(--ok)"/>';
      out += '<text x="' + (x + 10) + '" y="' + (y + 22) + '" font-size="14" font-weight="600" fill="var(--ink)">' + esc(r.key + ' · ' + r.name) + '</text>';
      var sub = st.total ? (st.verified + ' of ' + st.total + ' stories verified') : 'no stories in the plan';
      out += '<text x="' + (x + 2) + '" y="' + (y + h + 20) + '" font-size="12" fill="var(--ink-2)">' + esc(sub) + '</text>';
      if (isDemo) out += '<text x="' + (x + 2) + '" y="' + (y - 10) + '" font-size="12" font-weight="700" fill="var(--accent)">&#9873; demo target</text>';
      if (here) out += '<text x="' + (x + w - 2) + '" y="' + (y - 10) + '" font-size="12" font-weight="700" text-anchor="end" fill="var(--accent)">you are here &#9660;</text>';
      return out + '</a>';
    }).join('');
    return '<div class="track-wrap"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Release track">' + parts + '</svg>' +
      '<div class="legend"><span><i style="background:var(--ok)"></i>verified share of the release</span><span><i style="background:var(--none-soft);border:1px solid var(--line)"></i>not verified yet</span><span>Click a release to open it.</span></div></div>';
  }

  function quotes(d, dims) {
    return (d.understanding.entries || []).filter(function (e) { return dims.indexOf(e.dimension) >= 0; });
  }

  function viewOverview(d) {
    var p = d.plan.project || {};
    var t = d.progress.totals || {};
    var planIds = (d.plan.stories || []).map(function (s) { return s.id; });
    var extra = (d.progress.stories || []).map(function (s) { return s.id; }).filter(function (id) { return planIds.indexOf(id) < 0; });
    var next = nextStory(d);
    var html = '';

    if (PAUSED_AT_OVERVIEW) {
      html += '<div class="banner"><b>Build paused for your review.</b> Only the Overview is built so far. Check it, then say <b>build the rest</b> in Claude Code and the other eight tabs get built.</div>';
    }

    // Hero: the student's own words when the plan has them.
    html += '<section class="hero"><h1>' + esc(p.name || d.plan.project_name) + '</h1><p class="lede">' + esc(p.descriptor || d.plan.descriptor || '') + '</p>';
    var q = quotes(d, ['problem']).concat(quotes(d, ['success_definition']));
    if (q.length) {
      html += q.map(function (e) {
        return '<blockquote class="quote">“' + esc(e.value || e.quote || e.text) + '”<span class="who">' + esc(e.heading || e.dimension) + ' · as you stated it · ' + esc(e.standing || '') + sampleTag() + '</span></blockquote>';
      }).join('');
    } else {
      html += '<div class="empty">Nothing you said at intake is recorded yet (<code>plan.derived.understanding</code> is empty), so there is no problem statement or success definition in your own words to quote here. It will appear when the platform records it.</div>';
    }
    html += '</section>';

    html += '<h2>Where you are</h2>' + releaseTrack(d, next);

    html += '<h2>Next story to build</h2>';
    if (next) {
      html += '<a class="card next-card" href="#/overview/story/' + encodeURIComponent(next.id) + '"><div class="label">' + esc(next.id) + ' · release ' + esc(next.release) + ' · due ' + esc(next.due_on || 'no date') + '</div>' +
        '<div style="font-weight:600;font-size:1.05rem">' + esc(next.title) + '</div><div class="note">' + esc(next.narrative || '') + '</div>' +
        '<div style="margin-top:6px">' + statePill(stateOf(d, next.id)) + overdue(next) + sampleTag() + '</div><div class="go">Open the story →</div></a>';
    } else {
      html += '<div class="empty">Every story in the plan is verified.</div>';
    }

    html += '<h2>Headline counts' + sampleTag() + '</h2><div class="grid">';
    var extraNote = extra.length ? ('including ' + extra.join(' and ') + (extra.indexOf('STORY-000') >= 0 ? ' (STORY-000 is this Command Center)' : '') + ', which are tracked in progress but are not plan stories') : '';
    html += countCard('stories', t.stories_verified, t.stories_total, 'stories verified', (t.stories_total != null ? t.stories_total + ' stories, ' : '') + extraNote);
    html += countCard('criteria', t.criteria_passed, t.criteria_total, 'acceptance criteria passed', 'confirmed by the platform from your pushes');
    html += countCard('points', t.points_awarded, null, 'points awarded', 'from verified stories only');
    html += '</div>';

    // What is live and what is not.
    var systems = (d.plan.derived && d.plan.derived.systems) || [];
    html += '<h2>Live or not</h2><div class="grid">';
    html += '<a class="card" href="#/overview/count/stories"><div class="label">Verified and working</div><div class="big">' + esc(t.stories_verified || 0) + '</div><div class="note">' + ((t.stories_verified || 0) ? 'stories the platform has confirmed' : 'nothing is verified yet, so nothing is live') + sampleTag() + '</div><div class="go">See the breakdown →</div></a>';
    html += '<a class="card" href="#/overview/systems"><div class="label">Connected systems</div><div class="big" style="color:var(--none)">?</div><div class="note">' + esc(systems.length ? systems.join(', ') : 'none named') + ': not checked from here</div><div class="go">Why it is grey →</div></a>';
    html += '</div>';

    // STORY-900: one card out to the sample-data preview. A link only: this page never reads
    // demo/demo-spec.json, so none of the demo's made-up values can appear here as our own.
    html += '<h2>Where this is going</h2><div class="grid">';
    html += '<a class="card" href="demo/index.html"><div class="label">Preview the finished app</div><div class="note">A clickable preview filled with sample data, so you can see the destination before it is built. Nothing in it is real, and nothing in it is counted here.</div><div class="go">Open the demo →</div></a>';
    html += '</div>';
    return html;
  }

  function overdue(s) {
    if (!s.due_on) return '';
    var days = Math.floor((Date.now() - new Date(s.due_on + 'T23:59:59').getTime()) / 86400000) + 1;
    return days > 0 ? '<span class="pill overdue">' + days + ' day' + (days === 1 ? '' : 's') + ' past due</span>' : '';
  }

  function countCard(key, val, of, label, note) {
    var shown = val == null ? '—' : val;
    return '<a class="card" href="#/overview/count/' + key + '"><div class="big">' + esc(shown) + (of != null ? '<span class="muted" style="font-size:1.1rem"> / ' + esc(of) + '</span>' : '') + '</div>' +
      '<div class="label">' + esc(label) + '</div>' + (note ? '<div class="note">' + esc(note) + '</div>' : '') + '<div class="go">See the breakdown →</div></a>';
  }

  // ---------- Overview drill-downs ----------
  function titleOf(d, id) {
    var s = (d.plan.stories || []).filter(function (x) { return x.id === id; })[0];
    return s ? s.title : (id === 'STORY-000' ? 'Build your Command Center (not a plan story)' : '(tracked in progress, not a plan story)');
  }
  function crumb(label) { return '<div class="crumb"><a href="#/overview">← Overview</a>' + (label ? ' / ' + esc(label) : '') + '</div>'; }

  function viewCount(d, key) {
    var rows = (d.progress.stories || []).map(function (s) {
      var v = s.verification;
      var a = key === 'points' ? (v && v.points_awarded != null ? v.points_awarded : 'none yet')
        : key === 'criteria' ? (v ? (v.criteria_passed + ' / ' + v.criteria_total) : 'not checked yet')
        : null;
      return '<tr><td><a href="#/overview/story/' + encodeURIComponent(s.id) + '">' + esc(s.id) + '</a></td><td>' + esc(titleOf(d, s.id)) + '</td><td>' + esc(s.release || '—') + '</td><td>' + statePill(stateOf(d, s.id)) + '</td>' + (a != null ? '<td>' + esc(a) + '</td>' : '') + '</tr>';
    }).join('');
    var names = { stories: 'Stories by state', criteria: 'Acceptance criteria by story', points: 'Points by story' };
    var extraCol = key === 'points' ? '<th>Points</th>' : key === 'criteria' ? '<th>Passed</th>' : '';
    return crumb(names[key]) + '<h1>' + esc(names[key] || key) + sampleTag() + '</h1><p class="lede">Every story in <code>progress.json</code>, read as it is. The headline number is the file\'s own total, not a recount.</p>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Story</th><th>Title</th><th>Release</th><th>State</th>' + extraCol + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function viewRelease(d, key) {
    var r = (d.plan.releases || []).filter(function (x) { return x.key === key; })[0];
    if (!r) return crumb() + '<div class="empty">No release ' + esc(key) + ' in the plan.</div>';
    var st = releaseStats(d, r);
    var html = crumb('Release ' + r.key) + '<h1>' + esc(r.key + ' · ' + r.name) + '</h1><p class="lede">' + esc(r.goal || '') + '</p>';
    html += '<p class="muted">Dates: ' + esc(r.starts_on || 'not dated') + ' → ' + esc(r.ends_on || 'not dated') + (r.is_demo_target ? ' · demo target' : '') + (r.is_roadmap ? ' · roadmap (after demo)' : '') + '</p>';
    if (r.demo) html += '<p><b>What it demos:</b> ' + esc(r.demo) + '</p>';
    if (!st.total) return html + '<div class="empty">The plan lists no stories in this release yet, so there is nothing to track here. Stories appear when the platform adds them to <code>plan.json</code>.</div>';
    html += '<p>' + st.verified + ' of ' + st.total + ' stories verified' + sampleTag() + '</p><div class="tbl-wrap"><table><thead><tr><th>Story</th><th>Title</th><th>Due</th><th>State</th></tr></thead><tbody>';
    html += r.story_ids.map(function (id) {
      var s = (d.plan.stories || []).filter(function (x) { return x.id === id; })[0] || { title: '?' };
      return '<tr><td><a href="#/overview/story/' + encodeURIComponent(id) + '">' + esc(id) + '</a></td><td>' + esc(s.title) + '</td><td>' + esc(s.due_on || '—') + '</td><td>' + statePill(stateOf(d, id)) + '</td></tr>';
    }).join('');
    return html + '</tbody></table></div>';
  }

  function viewStory(d, id) {
    var s = (d.plan.stories || []).filter(function (x) { return x.id === id; })[0];
    var p = d.progById[id];
    var html = crumb(id) + '<h1>' + esc(id) + ' · ' + esc(s ? s.title : titleOf(d, id)) + '</h1>';
    if (s) {
      html += '<p class="lede">' + esc(s.narrative || '') + '</p>';
      html += '<p class="muted">Release ' + esc(s.release) + ' · owner ' + esc(s.owner_agent || 'not named') + ' · due ' + esc(s.due_on || '—') + (s.due_baseline_on && s.due_baseline_on !== s.due_on ? ' (first given ' + esc(s.due_baseline_on) + ')' : '') + '</p>';
    }
    html += '<p>' + statePill(stateOf(d, id)) + (s && stateOf(d, id) !== 'verified' ? overdue(s) : '') + sampleTag() + '</p>';
    html += '<h2>Acceptance criteria</h2>';
    var crit = p && p.criteria && p.criteria.length ? p.criteria : (s && s.acceptance ? s.acceptance.map(function (t) { return { text: t, passed: null }; }) : []);
    html += crit.length ? '<ul class="crit">' + crit.map(function (c) {
      return '<li>' + (c.passed === true ? '✅' : c.passed === false ? '⬜' : '·') + ' ' + esc(c.text) + '</li>';
    }).join('') + '</ul>' : '<div class="empty">No criteria recorded.</div>';
    if (s && s.failure_paths && s.failure_paths.length) html += '<h2>Failure paths</h2><ul>' + s.failure_paths.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>';
    if (s && s.fulfills && s.fulfills.length) {
      html += '<h2>Requirements it fulfils</h2><ul>' + s.fulfills.map(function (rid) {
        var r = (d.plan.requirements || []).filter(function (x) { return x.id === rid; })[0];
        return '<li><b>' + esc(rid) + '</b> ' + esc(r ? r.statement : '') + '</li>';
      }).join('') + '</ul>';
    }
    return html;
  }

  function viewSystemsNote(d) {
    var systems = (d.plan.derived && d.plan.derived.systems) || [];
    return crumb('Connected systems') + '<h1>Connected systems</h1><p class="lede">The plan names these systems. Whether any of them is connected right now is a fact about your running system, and nothing in this repo can tell. So every indicator stays grey until your own system reports otherwise.</p>' +
      (systems.length ? '<div class="tbl-wrap"><table><thead><tr><th>System</th><th>Status</th><th>Last checked</th></tr></thead><tbody>' + systems.map(function (n) {
        return '<tr><td>' + esc(n) + '</td><td><span class="pill unchecked">● not checked from here</span></td><td>never</td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="empty">The plan names no systems.</div>');
  }

  // ---------- other tabs (paused) ----------
  function viewNotBuilt(tab) {
    return '<h1>' + esc(tab.name) + '</h1><div class="empty">Not built yet. Say <b>build the rest</b> in Claude Code when the Overview looks right, and this tab gets built.</div>';
  }

  window.CC = { esc: esc, stateOf: stateOf, statePill: statePill, sampleTag: sampleTag, overdue: overdue,
    viewStory: viewStory, STATE_LABEL: STATE_LABEL, rerender: function () { route(); } };

  // ---------- router ----------
  function route() {
    var parts = (location.hash.replace(/^#\/?/, '') || 'overview').split('/').map(decodeURIComponent);
    var tab = TABS.filter(function (t) { return t.key === parts[0]; })[0] || TABS[0];
    renderTabs(tab.key);
    renderMode();
    renderStamp();
    if (!raw.plan) return;
    var d = data(), html;
    if (tab.key === 'overview') {
      if (parts[1] === 'count') html = viewCount(d, parts[2]);
      else if (parts[1] === 'release') html = viewRelease(d, parts[2]);
      else if (parts[1] === 'story') html = viewStory(d, parts[2]);
      else if (parts[1] === 'systems') html = viewSystemsNote(d);
      else html = viewOverview(d);
    } else if (PAUSED_AT_OVERVIEW || !window.CCTabs || !window.CCTabs[tab.key]) {
      html = viewNotBuilt(tab);
    } else {
      html = window.CCTabs[tab.key](d, parts.slice(1));
    }
    view.innerHTML = html;
    if (window.CCTabs && window.CCTabs.after) window.CCTabs.after(tab.key, d, parts.slice(1));
    document.getElementById('project-name').textContent = (d.plan.project && d.plan.project.name) || 'Command Center';
    document.title = 'Command Center · ' + ((d.plan.project && d.plan.project.name) || '');
  }

  document.querySelectorAll('.mode-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      mode = b.getAttribute('data-mode');
      localStorage.setItem('cc-mode', mode);
      route();
    });
  });
  window.addEventListener('hashchange', function () { route(); view.focus(); });

  Promise.all([fetchJson('./.colaberry/plan.json'), fetchJson('./.colaberry/progress.json'), fetchJson('./.colaberry/manifest.json')])
    .then(function (r) {
      raw.plan = r[0]; raw.progress = r[1]; raw.manifest = r[2];
      route();
      // Optional files: a missing one is an empty state, never an error.
      function opt(path) { return fetchJson(path).catch(function () { return null; }); }
      var ids = (raw.plan.stories || []).map(function (s) { return s.id; }).concat(['STORY-000', 'STORY-900']);
      return Promise.all([opt('./command-center/notes.json'), opt('./command-center/data-model.json')]
        .concat(ids.map(function (id) { return opt('./.colaberry/enrichment/' + id + '.json'); })))
        .then(function (o) {
          raw.notes = o[0]; raw.dataModel = o[1];
          ids.forEach(function (id, i) { if (o[i + 2]) raw.enrichment[id] = o[i + 2]; });
          route();
        });
    })
    .catch(function (e) {
      view.innerHTML = '<div class="empty"><b>Could not load the data files.</b> ' + esc(e.message) + '. Open this page through a web server (GitHub Pages, or <code>python -m http.server</code> in the repo root), not by double-clicking the file.</div>';
    });
  setInterval(renderStamp, 60000);
  route();
})();

/* Two-stage gap-fill quiz engine for the english-learning workspace.
 *
 * Usage in a lesson:
 *   <div data-quiz="quiz-data"></div>
 *   <script type="application/json" id="quiz-data">
 *     { "lessonId": "0001", "items": [ ... ] }
 *   <\/script>
 *   <script src="../assets/quiz.js"><\/script>
 *
 * Gap item (default type):
 *   { "id": "t1", "area": "Verb tenses", "label": "present perfect vs past simple",
 *     "prompt": "I ___ at this company for three years.",
 *     "verb": "review",              // optional: base verb shown in brackets after the gap
 *     "answers": ["have worked"],    // any normalized form counts
 *     "hint": "...", "explain": "...",
 *     "source": "British Council: present perfect", "sourceUrl": "https://..." }
 *
 * Open item (self-checked against a checklist + model):
 *   { "id": "o1", "area": "Nuanced argument", "type": "open",
 *     "prompt": "Rewrite ...", "checklist": ["..."], "model": "..." }
 *
 * Flow: check -> wrong items get a hint only -> check again -> still-wrong items
 * get a "Show answer" button. Wrong answers must be self-corrected if possible;
 * answers never appear before the second attempt. Per-area results render at the
 * end, plus a copy-to-clipboard summary to paste back to the teacher. Progress
 * is saved under localStorage key "eng-quiz:<lessonId>" to support retakes.
 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[.,!?;:]+\s*$/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function make(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function citeLink(item) {
    var a = make('a', 'cite', item.source || 'source');
    if (item.sourceUrl) {
      a.href = item.sourceUrl;
      a.target = '_blank';
      a.rel = 'noopener';
    }
    return a;
  }

  function today() { return new Date().toISOString().slice(0, 10); }

  function init(root) {
    var script = document.getElementById(root.getAttribute('data-quiz'));
    if (!script) return;
    var data;
    try { data = JSON.parse(script.textContent); }
    catch (e) { console.error('quiz: bad JSON', e); return; }

    var items = data.items || [];
    var byArea = [];
    var st = {};        // id -> state
    var attempts = 0;
    var resultsShown = false;

    var banner = make('div', 'quiz-banner');
    banner.style.display = 'none';
    root.appendChild(banner);

    var list = make('ol', 'quiz-list');
    root.appendChild(list);

    var actions = make('div', 'quiz-actions no-print');
    root.appendChild(actions);

    var results = make('div', 'results');
    root.appendChild(results);

    items.forEach(function (item, i) {
      if (byArea.indexOf(item.area) === -1) byArea.push(item.area);
      var li = make('li', 'quiz-item');
      li.setAttribute('data-item-id', item.id);
      var meta = make('div', 'item-meta');
      meta.appendChild(make('span', 'area-label', item.area));
      meta.appendChild(make('span', '', String(i + 1)));
      li.appendChild(meta);
      list.appendChild(li);
      if (item.type === 'open') buildOpen(item, li);
      else buildGap(item, li);
    });

    var checkBtn = make('button', 'primary', 'Check my answers');
    actions.appendChild(checkBtn);
    checkBtn.addEventListener('click', onCheck);

    function buildGap(item, li) {
      var s = st[item.id] = {
        li: li, status: 'pending', firstTry: false, fixed: false, revealed: false
      };
      var p = make('p', 'quiz-prompt');
      var parts = String(item.prompt).split('___');
      var input = null;
      for (var i = 0; i < parts.length; i++) {
        p.appendChild(document.createTextNode(parts[i]));
        if (i < parts.length - 1) {
          input = make('input', 'gap-input');
          input.type = 'text';
          input.setAttribute('autocomplete', 'off');
          input.setAttribute('autocapitalize', 'off');
          input.setAttribute('spellcheck', 'false');
          input.size = Math.min(24, Math.max(10, (item.answers[0] || '').length + 4));
          p.appendChild(input);
          if (item.verb) p.appendChild(document.createTextNode(' (' + item.verb + ')'));
        }
      }
      li.appendChild(p);
      s.input = input;
      s.fb = make('div', 'feedback');
      li.appendChild(s.fb);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); checkBtn.click(); }
      });
    }

    function buildOpen(item, li) {
      var s = st[item.id] = {
        li: li, status: 'pending', open: true, firstTry: false, fixed: false, revealed: false
      };
      li.appendChild(make('p', 'quiz-prompt', item.prompt));
      var ta = make('textarea', 'open-prompt');
      ta.rows = 3;
      ta.placeholder = 'Write 15\u201325 words\u2026';
      li.appendChild(ta);
      s.input = ta;
      var btn = make('button', 'secondary', 'Reveal model + checklist');
      btn.style.marginTop = '0.4rem';
      li.appendChild(btn);
      btn.addEventListener('click', function () {
        s.status = 'done';
        s.answer = ta.value.trim();
        var fb = make('div', 'feedback ok');
        fb.appendChild(make('p', '', 'Check your rewrite against this, then compare:'));
        var ul = make('ul', 'open-checklist');
        (item.checklist || []).forEach(function (c) { ul.appendChild(make('li', '', c)); });
        fb.appendChild(ul);
        fb.appendChild(make('blockquote', 'model', item.model));
        li.appendChild(fb);
        btn.remove();
        li.classList.add('resolved');
        maybeFinish();
      });
    }

    function onCheck() {
      var gaps = items.filter(function (it) { return it.type !== 'open'; });
      var unfilled = gaps.filter(function (it) {
        return st[it.id].status !== 'done' && !st[it.id].input.value.trim();
      });
      if (unfilled.length) {
        unfilled.forEach(function (it) { st[it.id].input.classList.add('needs-fill'); });
        var first = st[unfilled[0].id];
        first.fb.innerHTML = '';
        first.fb.className = 'feedback retry';
        first.fb.appendChild(make('p', '',
          'Fill every gap first. A guessed answer counts; an empty one doesn\u2019t.'));
        first.input.focus();
        return;
      }
      attempts++;
      gaps.forEach(function (it) {
        var s = st[it.id];
        s.input.classList.remove('needs-fill');
        if (s.status === 'done') return;
        var ok = it.answers.some(function (a) { return norm(a) === norm(s.input.value); });
        s.fb.innerHTML = '';
        s.fb.className = 'feedback';
        if (ok) {
          var firstTry = (s.status === 'pending');
          s.status = 'done';
          s.firstTry = firstTry;
          if (!firstTry) s.fixed = true;
          s.input.readOnly = true;
          s.li.classList.add('resolved');
          if (!firstTry) s.li.classList.add('was-wrong');
          s.fb.classList.add('ok');
          s.fb.appendChild(make('p', '',
            (firstTry ? '\u2713 Correct. ' : '\u2713 Correct \u2014 good self-correction. ') + it.explain));
          s.fb.appendChild(citeLink(it));
        } else if (s.status === 'pending') {
          s.status = 'wrong1';
          s.li.classList.add('was-wrong');
          s.fb.classList.add('retry');
          s.fb.appendChild(make('p', '', 'Not it. Hint: ' + it.hint));
          s.fb.appendChild(make('p', '', 'The answer stays hidden \u2014 look again and fix it yourself.'));
        } else if (s.status === 'wrong1') {
          s.status = 'wrong2';
          s.fb.classList.add('retry');
          s.fb.appendChild(make('p', '', 'Still not it. Hint: ' + it.hint));
          var btn = make('button', 'show-answer-btn', 'Show the answer');
          s.fb.appendChild(btn);
          btn.addEventListener('click', function () {
            s.status = 'done';
            s.revealed = true;
            s.input.readOnly = true;
            s.li.classList.add('resolved');
            s.fb.innerHTML = '';
            s.fb.className = 'feedback reveal';
            s.fb.appendChild(make('p', '', 'Answer: ' + it.answers[0] + '. ' + it.explain));
            s.fb.appendChild(citeLink(it));
            maybeFinish();
          });
        }
      });
      checkBtn.textContent = attempts === 1 ? 'Check again (fix the amber ones)' : 'Check again';
      maybeFinish();
    }

    function maybeFinish() {
      var allDone = items.every(function (it) { return st[it.id].status === 'done'; });
      if (allDone && !resultsShown) {
        resultsShown = true;
        checkBtn.remove();
        renderResults();
      }
    }

    function renderResults() {
      results.innerHTML = '';
      results.appendChild(make('h2', '', 'Where you stand'));
      results.appendChild(make('p', '',
        'First-try correct per area. Plain cards are solid ground we will only polish; amber cards are teaching priorities.'));

      var perArea = byArea.map(function (area) {
        var areaItems = items.filter(function (it) { return it.area === area && it.type !== 'open'; });
        var first = areaItems.filter(function (it) { return st[it.id].firstTry; }).length;
        var missed = areaItems.filter(function (it) { return !st[it.id].firstTry; })
          .map(function (it) { return it.label || it.id; });
        return { area: area, first: first, total: areaItems.length, missed: missed,
                 open: areaItems.length === 0 };
      });

      var grid = make('div', 'area-grid');
      perArea.forEach(function (a) {
        var card = make('div', 'area-card');
        if (!a.open && a.total > 0 && a.first / a.total < 0.5) card.classList.add('priority');
        card.appendChild(make('div', 'area-name', a.area));
        card.appendChild(make('div', 'area-score', a.open ? 'self-checked' : a.first + ' / ' + a.total));
        if (a.missed.length) card.appendChild(make('div', 'cite', 'to review: ' + a.missed.join(', ')));
        grid.appendChild(card);
      });
      results.appendChild(grid);

      var priorities = perArea
        .filter(function (a) { return !a.open && a.total > 0 && a.first / a.total < 0.5; })
        .map(function (a) { return a.area; });

      var openItems = items.filter(function (it) { return it.type === 'open'; });
      var openAnswer = openItems.length ? st[openItems[0].id].input.value.trim() : '';
      var fixedCount = items.filter(function (it) { return it.type !== 'open' && st[it.id].fixed; }).length;
      var revealedCount = items.filter(function (it) {
        return it.type !== 'open' && st[it.id].revealed;
      }).length;

      var lines = [];
      lines.push('Diagnostic results \u2014 lesson ' + (data.lessonId || '?') + ' \u2014 ' + today());
      lines.push('First-try correct by area:');
      perArea.forEach(function (a) {
        if (a.open) return;
        lines.push('- ' + a.area + ': ' + a.first + '/' + a.total +
          (a.missed.length ? ' (missed: ' + a.missed.join('; ') + ')' : ''));
      });
      lines.push(priorities.length
        ? 'Priorities for teaching: ' + priorities.join(', ')
        : 'No area below half; sequence from individual misses instead.');
      lines.push('Fixed after a hint: ' + fixedCount + '. Revealed (2 misses): ' + revealedCount + '.');
      if (openAnswer) lines.push('Open rewrite: "' + openAnswer + '"');

      var payload = { date: today(), lessonId: data.lessonId, perArea: perArea,
                      priorities: priorities, openAnswer: openAnswer, lines: lines };
      try { localStorage.setItem('eng-quiz:' + (data.lessonId || 'x'), JSON.stringify(payload)); }
      catch (e) { /* private mode; the copy button still works */ }

      var copyBtn = make('button', 'primary', 'Copy results for your teacher');
      copyBtn.addEventListener('click', function () {
        var text = lines.join('\n');
        function done() {
          copyBtn.textContent = 'Copied \u2713 \u2014 paste it into the chat';
          setTimeout(function () { copyBtn.textContent = 'Copy results for your teacher'; }, 5000);
        }
        function fallback() {
          var ta = document.createElement('textarea');
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); done(); }
          catch (e) { window.prompt('Copy this:', text); }
          ta.remove();
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, fallback);
        } else fallback();
      });
      results.appendChild(copyBtn);
      results.appendChild(make('p', 'cite',
        'Saved in this browser on ' + today() + '. Paste the summary into the chat so the next lesson targets the right gaps.'));
    }

    /* restore banner for retakes (spaced repetition) */
    var savedKey = 'eng-quiz:' + (data.lessonId || 'x');
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(savedKey) || 'null'); } catch (e) {}
    if (saved && saved.date) {
      banner.style.display = '';
      banner.appendChild(make('p', '',
        'You completed this lesson on ' + saved.date +
        '. Retake it (same ideas, fresh start) to see what stuck \u2014 that\u2019s spaced repetition, not a grade.'));
      var retake = make('button', 'secondary', 'Retake now');
      retake.addEventListener('click', function () {
        try { localStorage.removeItem(savedKey); } catch (e) {}
        location.reload();
      });
      banner.appendChild(retake);
    }
  }

  function boot() {
    var roots = document.querySelectorAll('[data-quiz]');
    for (var i = 0; i < roots.length; i++) init(roots[i]);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

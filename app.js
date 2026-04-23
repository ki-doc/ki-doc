// CyberAware — Main app logic
(function () {
  const { PHISHING_EMAILS, QUIZ_QUESTIONS, SCENARIOS, ACHIEVEMENTS, COMMON_WEAK_PASSWORDS } = window.CA_DATA;

  // ----- State -----
  const STORAGE_KEY = 'cyberaware-v1';
  const defaultState = () => ({
    xp: 0,
    level: 1,
    streak: 0,
    lastPlayDate: null,
    achievements: {},
    stats: {
      phishingCorrect: 0,
      phishingWrong: 0,
      quizCorrect: 0,
      quizWrong: 0,
      scenariosCompleted: 0,
      roundsPlayed: 0,
      gamesPlayed: {},
    },
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed);
    } catch {
      return defaultState();
    }
  }
  function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

  let state = loadState();

  // ----- Level / XP system -----
  function xpForNextLevel(level) { return 100 + (level - 1) * 50; }

  function addXP(amount) {
    state.xp += amount;
    let leveledUp = false;
    while (state.xp >= xpForNextLevel(state.level)) {
      state.xp -= xpForNextLevel(state.level);
      state.level += 1;
      leveledUp = true;
      if (state.level >= 5) unlockAchievement('level_5');
      if (state.level >= 10) unlockAchievement('level_10');
    }
    saveState();
    renderStats();
    toast(`+${amount} XP`, 'xp', '✨');
    if (leveledUp) toast(`Level ${state.level} erreicht!`, 'level', '🎉');
  }

  // ----- Streak -----
  function todayKey() { return new Date().toISOString().slice(0, 10); }
  function yesterdayKey() {
    const d = new Date(); d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  }
  function touchStreak() {
    const today = todayKey();
    if (state.lastPlayDate === today) return;
    if (state.lastPlayDate === yesterdayKey()) state.streak += 1;
    else state.streak = 1;
    state.lastPlayDate = today;
    if (state.streak >= 3) unlockAchievement('streak_3');
    if (state.streak >= 7) unlockAchievement('streak_7');
    saveState();
    renderStats();
  }

  // ----- Achievements -----
  function unlockAchievement(id) {
    if (state.achievements[id]) return;
    const def = ACHIEVEMENTS.find(a => a.id === id);
    if (!def) return;
    state.achievements[id] = Date.now();
    saveState();
    toast(`Abzeichen: ${def.title}`, 'ach', def.icon);
  }

  function trackGame(game) {
    state.stats.gamesPlayed[game] = (state.stats.gamesPlayed[game] || 0) + 1;
    state.stats.roundsPlayed += 1;
    unlockAchievement('first_steps');
    const uniqueGames = Object.keys(state.stats.gamesPlayed);
    const expected = ['phishing', 'password', 'quiz', 'scenario'];
    if (expected.every(g => uniqueGames.includes(g))) unlockAchievement('all_games');
    saveState();
  }

  // ----- Rendering header stats -----
  function renderStats() {
    document.getElementById('stat-level').textContent = state.level;
    const need = xpForNextLevel(state.level);
    document.getElementById('stat-xp').textContent = `${state.xp} / ${need}`;
    document.getElementById('xp-fill').style.width = `${Math.min(100, (state.xp / need) * 100)}%`;
    document.getElementById('stat-streak').textContent = state.streak;
  }

  // ----- Toasts -----
  function toast(msg, type, emo) {
    const root = document.getElementById('toast-root');
    const t = document.createElement('div');
    t.className = `toast ${type || ''}`;
    t.innerHTML = `<span class="emo">${emo || '✅'}</span><span>${msg}</span>`;
    root.appendChild(t);
    setTimeout(() => t.remove(), 3000);
  }

  // ----- Router / View mgmt -----
  const viewRoot = document.getElementById('view-root');
  const views = {
    home: renderHome,
    games: renderGames,
    achievements: renderAchievements,
    profile: renderProfile,
    'game:phishing': () => renderPhishingGame(),
    'game:password': () => renderPasswordGame(),
    'game:quiz': () => renderQuizGame(),
    'game:scenario': () => renderScenarioGame(),
  };

  function nav(to) {
    viewRoot.innerHTML = '';
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.nav === to.split(':')[0]));
    const fn = views[to] || views.home;
    fn();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.addEventListener('click', (e) => {
    const navTarget = e.target.closest('[data-nav]');
    if (navTarget) { nav(navTarget.dataset.nav); return; }
    const gameTarget = e.target.closest('[data-game]');
    if (gameTarget) nav('game:' + gameTarget.dataset.game);
  });

  // ----- Utils -----
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  // ----- View: Home -----
  function renderHome() {
    const tpl = document.getElementById('tpl-home');
    viewRoot.appendChild(tpl.content.cloneNode(true));
  }

  // ----- View: Games -----
  function renderGames() {
    const tpl = document.getElementById('tpl-games');
    viewRoot.appendChild(tpl.content.cloneNode(true));
  }

  // ----- View: Achievements -----
  function renderAchievements() {
    const total = ACHIEVEMENTS.length;
    const unlocked = Object.keys(state.achievements).length;
    const section = el(`
      <section class="section">
        <h2>Erfolge</h2>
        <p class="section-sub">${unlocked} von ${total} freigeschaltet.</p>
        <div class="ach-grid"></div>
      </section>
    `);
    const grid = section.querySelector('.ach-grid');
    ACHIEVEMENTS.forEach(a => {
      const isUnlocked = !!state.achievements[a.id];
      const card = el(`
        <div class="ach-card ${isUnlocked ? 'unlocked' : ''}">
          ${isUnlocked ? '<span class="ach-badge">✓</span>' : ''}
          <div class="ach-icon">${a.icon}</div>
          <h4>${a.title}</h4>
          <p>${a.desc}</p>
        </div>
      `);
      grid.appendChild(card);
    });
    viewRoot.appendChild(section);
  }

  // ----- View: Profile -----
  function renderProfile() {
    const s = state.stats;
    const phishTotal = s.phishingCorrect + s.phishingWrong;
    const quizTotal = s.quizCorrect + s.quizWrong;
    const phishAcc = phishTotal ? Math.round(100 * s.phishingCorrect / phishTotal) : 0;
    const quizAcc = quizTotal ? Math.round(100 * s.quizCorrect / quizTotal) : 0;

    const section = el(`
      <section class="section">
        <h2>Mein Profil</h2>
        <p class="section-sub">Dein Fortschritt auf einen Blick.</p>
        <div class="profile-grid">
          <div class="profile-stat">
            <div class="label">Level</div>
            <div class="big-number">${state.level}</div>
          </div>
          <div class="profile-stat">
            <div class="label">Gesamt-XP</div>
            <div class="big-number">${state.xp + accumulatedXPForLevel(state.level)}</div>
          </div>
          <div class="profile-stat">
            <div class="label">Streak</div>
            <div class="big-number">🔥 ${state.streak}</div>
          </div>
          <div class="profile-stat">
            <div class="label">Gespielte Runden</div>
            <div class="big-number">${s.roundsPlayed}</div>
          </div>
          <div class="profile-stat">
            <div class="label">Phishing-Trefferquote</div>
            <div class="big-number">${phishAcc}%</div>
            <div class="small">${s.phishingCorrect} richtig / ${phishTotal} insgesamt</div>
          </div>
          <div class="profile-stat">
            <div class="label">Quiz-Trefferquote</div>
            <div class="big-number">${quizAcc}%</div>
            <div class="small">${s.quizCorrect} richtig / ${quizTotal} insgesamt</div>
          </div>
        </div>
        <div class="danger-zone">
          <p>Alle Daten werden nur lokal in deinem Browser gespeichert.</p>
          <button class="btn ghost" id="reset-btn">Fortschritt zurücksetzen</button>
        </div>
      </section>
    `);
    section.querySelector('#reset-btn').addEventListener('click', () => {
      if (confirm('Wirklich allen Fortschritt löschen?')) {
        localStorage.removeItem(STORAGE_KEY);
        state = loadState();
        renderStats();
        nav('home');
        toast('Fortschritt zurückgesetzt.', '', '🔄');
      }
    });
    viewRoot.appendChild(section);
  }

  function accumulatedXPForLevel(level) {
    let sum = 0;
    for (let l = 1; l < level; l++) sum += xpForNextLevel(l);
    return sum;
  }

  // ===== GAME: Phishing =====
  function renderPhishingGame() {
    touchStreak();
    const total = 5;
    const pool = shuffle(PHISHING_EMAILS).slice(0, total);
    let index = 0;
    let correct = 0;
    let perfect = true;

    const shell = el(`
      <section class="game-shell">
        <div class="game-header">
          <h2>🎣 Phishing-Detektiv</h2>
          <div class="round-meta"><span id="round-info"></span></div>
        </div>
        <div id="game-area"></div>
      </section>
    `);
    viewRoot.appendChild(shell);
    const area = shell.querySelector('#game-area');
    const roundInfo = shell.querySelector('#round-info');

    function renderRound() {
      const mail = pool[index];
      roundInfo.textContent = `Runde ${index + 1} / ${total} · ✅ ${correct}`;
      area.innerHTML = '';
      const card = el(`
        <div>
          <p class="small">Lies die E-Mail genau. Ist sie <strong>legitim</strong> oder <strong>Phishing</strong>?</p>
          <div class="email-card">
            <div class="email-meta">
              <div class="email-row"><span class="k">Von</span><span class="v"><strong>${mail.fromName}</strong> &lt;${mail.from}&gt;</span></div>
              <div class="email-row"><span class="k">An</span><span class="v">${mail.to}</span></div>
              <div class="email-subject">${mail.subject}</div>
            </div>
            <div class="email-body"></div>
          </div>
          <div class="email-actions">
            <button class="btn success" data-answer="legit">✅ Legitim</button>
            <button class="btn danger" data-answer="phish">🎣 Phishing</button>
          </div>
          <div id="fb"></div>
        </div>
      `);
      card.querySelector('.email-body').textContent = mail.body;
      area.appendChild(card);

      card.querySelectorAll('[data-answer]').forEach(btn => {
        btn.addEventListener('click', () => {
          const guess = btn.dataset.answer === 'phish';
          card.querySelectorAll('[data-answer]').forEach(b => b.disabled = true);
          const wasCorrect = (guess === mail.isPhishing);
          if (wasCorrect) {
            correct++;
            state.stats.phishingCorrect++;
            addXP(15);
          } else {
            perfect = false;
            state.stats.phishingWrong++;
          }
          saveState();
          if (state.stats.phishingCorrect >= 10) unlockAchievement('phishing_master');

          const fb = card.querySelector('#fb');
          fb.appendChild(el(`
            <div class="feedback ${wasCorrect ? 'correct' : 'wrong'} mt-md">
              <span class="feedback-icon">${wasCorrect ? '✅' : '❌'}</span>
              <div>
                <h4>${wasCorrect ? 'Richtig!' : 'Leider falsch.'}</h4>
                <p>${mail.isPhishing ? 'Diese E-Mail war tatsächlich <strong>Phishing</strong>.' : 'Diese E-Mail war <strong>legitim</strong>.'}</p>
                <ul>${mail.reasons.map(r => `<li>${r}</li>`).join('')}</ul>
              </div>
            </div>
          `));

          const next = el(`<div class="mt-md"><button class="btn primary">${index === total - 1 ? 'Ergebnis sehen' : 'Nächste E-Mail →'}</button></div>`);
          next.querySelector('button').addEventListener('click', () => {
            index++;
            if (index >= total) return renderSummary();
            renderRound();
          });
          fb.appendChild(next);
        });
      });
    }

    function renderSummary() {
      trackGame('phishing');
      if (perfect) unlockAchievement('perfect_round');
      area.innerHTML = '';
      area.appendChild(renderGameSummary({
        emoji: correct === total ? '🏆' : correct >= total * 0.7 ? '🎉' : '📚',
        title: correct === total ? 'Perfekt!' : correct >= total * 0.7 ? 'Gut gemacht!' : 'Weiter üben!',
        subtitle: `Du hast ${correct} von ${total} richtig erkannt.`,
        stats: [
          { num: correct, lab: 'Richtig' },
          { num: total - correct, lab: 'Falsch' },
          { num: correct * 15, lab: 'XP erhalten' },
        ],
        retry: () => nav('game:phishing'),
      }));
    }

    renderRound();
  }

  // ===== GAME: Password Forge =====
  function renderPasswordGame() {
    touchStreak();
    trackGame('password');

    const shell = el(`
      <section class="game-shell">
        <div class="game-header">
          <h2>🔐 Passwort-Schmiede</h2>
          <div class="round-meta">Live-Analyse deines Passworts</div>
        </div>

        <div class="password-play">
          <div class="panel">
            <label class="small">Dein Passwort-Entwurf</label>
            <input type="text" class="pw-input" id="pw-input" placeholder="Beginne zu tippen..." autocomplete="off" spellcheck="false" />
            <div class="pw-meter">
              <div class="meter-bar"><div class="meter-fill" id="pw-fill"></div></div>
              <div class="meter-label"><span>Stärke: <strong id="pw-strength">Sehr schwach</strong></span><span id="pw-length">0 Zeichen</span></div>
            </div>
            <ul class="criteria" id="pw-crit">
              <li data-k="len"><span class="mark">⬜</span> Mindestens 12 Zeichen</li>
              <li data-k="upper"><span class="mark">⬜</span> Groß- und Kleinbuchstaben</li>
              <li data-k="num"><span class="mark">⬜</span> Mindestens eine Zahl</li>
              <li data-k="sym"><span class="mark">⬜</span> Mindestens ein Sonderzeichen</li>
              <li data-k="nocommon"><span class="mark">⬜</span> Kein bekanntes Passwort / Wort</li>
              <li data-k="notrep"><span class="mark">⬜</span> Keine triviale Wiederholung</li>
            </ul>
            <div class="tips-box">
              💡 <strong>Tipp:</strong> Eine Passphrase aus 4+ zufälligen Wörtern (z.B. <code>Tiger-Donner-42-Apfel</code>) ist leichter zu merken und extrem sicher.
            </div>
            <div class="mt-md flex-row">
              <button class="btn ghost" id="pw-generate">🎲 Passphrase generieren</button>
              <button class="btn primary" id="pw-submit" disabled>Passwort einreichen</button>
            </div>
          </div>

          <div class="panel">
            <div class="crack-panel">
              <h4>Geschätzte Crack-Zeit (Offline, GPU)</h4>
              <div class="crack-time" id="pw-time">—</div>
              <div class="crack-hint" id="pw-hint">Tippe links, um eine Analyse zu starten.</div>
            </div>
            <div class="mt-md">
              <h4 class="small" style="text-transform:uppercase;color:var(--muted);letter-spacing:1px;">Entropie</h4>
              <div style="font-size:22px;font-weight:800;" id="pw-entropy">0 bit</div>
              <div class="small">Je höher, desto besser. 60+ bit ist solide, 80+ bit stark.</div>
            </div>
            <div class="mt-md">
              <h4 class="small" style="text-transform:uppercase;color:var(--muted);letter-spacing:1px;">Gefundene Schwächen</h4>
              <ul id="pw-issues" class="criteria"></ul>
            </div>
          </div>
        </div>
      </section>
    `);
    viewRoot.appendChild(shell);

    const input = shell.querySelector('#pw-input');
    const fill = shell.querySelector('#pw-fill');
    const strengthLabel = shell.querySelector('#pw-strength');
    const lengthLabel = shell.querySelector('#pw-length');
    const crit = shell.querySelector('#pw-crit');
    const timeEl = shell.querySelector('#pw-time');
    const hintEl = shell.querySelector('#pw-hint');
    const entropyEl = shell.querySelector('#pw-entropy');
    const issuesEl = shell.querySelector('#pw-issues');
    const submitBtn = shell.querySelector('#pw-submit');
    const generateBtn = shell.querySelector('#pw-generate');

    let submitted = false;

    function evaluatePassword(pw) {
      const lower = pw.toLowerCase();
      const len = pw.length;
      let charset = 0;
      const has = {
        lower: /[a-zäöüß]/.test(pw),
        upper: /[A-ZÄÖÜ]/.test(pw),
        num: /[0-9]/.test(pw),
        sym: /[^a-zA-Z0-9äöüÄÖÜß]/.test(pw),
      };
      if (has.lower) charset += 26;
      if (has.upper) charset += 26;
      if (has.num) charset += 10;
      if (has.sym) charset += 32;
      if (charset === 0) charset = 1;

      let entropy = len * Math.log2(charset);

      const issues = [];
      let commonHit = false;
      for (const w of COMMON_WEAK_PASSWORDS) {
        if (lower.includes(w)) { commonHit = true; break; }
      }
      if (commonHit) { entropy -= 18; issues.push('Enthält ein häufig genutztes Wort.'); }
      const repeated = /(.)\1{2,}/.test(pw);
      if (repeated) { entropy -= 8; issues.push('Hat wiederholende Zeichen (z.B. "aaa").'); }
      if (/(01234|12345|23456|34567|45678|56789|qwert|qwertz|asdf)/i.test(pw)) {
        entropy -= 12; issues.push('Enthält eine Tastaturfolge.');
      }
      if (/^[0-9]+$/.test(pw) && pw.length > 0) {
        entropy = Math.min(entropy, len * Math.log2(10));
        issues.push('Nur Zahlen — sehr leicht zu knacken.');
      }
      if (len === 0) entropy = 0;
      entropy = Math.max(0, entropy);

      const crit = {
        len: len >= 12,
        upper: has.upper && has.lower,
        num: has.num,
        sym: has.sym,
        nocommon: len > 0 && !commonHit,
        notrep: len > 0 && !repeated,
      };

      let strength, fillPct, color;
      if (entropy < 28)       { strength = 'Sehr schwach'; fillPct = 10; color = '#ef4444'; }
      else if (entropy < 40)  { strength = 'Schwach';      fillPct = 30; color = '#f59e0b'; }
      else if (entropy < 60)  { strength = 'Mittel';       fillPct = 55; color = '#fbbf24'; }
      else if (entropy < 80)  { strength = 'Stark';        fillPct = 80; color = '#22c55e'; }
      else                    { strength = 'Exzellent';    fillPct = 100; color = '#22d3ee'; }

      const guessesPerSec = 1e11;
      const combos = Math.pow(2, entropy);
      const seconds = combos / guessesPerSec;

      return { len, entropy, strength, fillPct, color, seconds, crit, issues };
    }

    function formatDuration(sec) {
      if (sec < 1e-3) return 'sofort';
      if (sec < 1) return 'unter 1 Sekunde';
      const units = [
        { n: 60, name: 'Sekunden' },
        { n: 60, name: 'Minuten' },
        { n: 24, name: 'Stunden' },
        { n: 365, name: 'Tage' },
        { n: 1000, name: 'Jahre' },
        { n: 1000, name: 'tausend Jahre' },
        { n: 1000, name: 'Millionen Jahre' },
        { n: 1000, name: 'Milliarden Jahre' },
      ];
      let v = sec;
      let unit = 'Sekunden';
      for (const u of units) {
        if (v < u.n) { unit = u.name; break; }
        v /= u.n; unit = u.name;
      }
      if (v > 1e9) return 'praktisch unmöglich';
      if (v >= 100) return `${Math.round(v).toLocaleString('de-DE')} ${unit}`;
      return `${v.toFixed(1)} ${unit}`;
    }

    function update() {
      const pw = input.value;
      const r = evaluatePassword(pw);
      fill.style.width = r.fillPct + '%';
      fill.style.background = r.color;
      strengthLabel.textContent = r.strength;
      lengthLabel.textContent = `${r.len} Zeichen`;
      entropyEl.textContent = `${r.entropy.toFixed(1)} bit`;
      timeEl.textContent = formatDuration(r.seconds);
      timeEl.style.color = r.color;
      hintEl.textContent = pw.length
        ? 'Basierend auf ~100 Mrd. Versuchen/Sek. – typische GPU-Offline-Attacke.'
        : 'Tippe links, um eine Analyse zu starten.';

      crit.querySelectorAll('li').forEach(li => {
        const k = li.dataset.k;
        const ok = r.crit[k];
        li.classList.toggle('met', !!ok);
        li.querySelector('.mark').textContent = ok ? '✅' : '⬜';
      });

      issuesEl.innerHTML = r.issues.length
        ? r.issues.map(i => `<li>⚠️ ${i}</li>`).join('')
        : '<li class="met">✅ Keine offensichtlichen Schwächen.</li>';

      const strongEnough = r.entropy >= 60;
      submitBtn.disabled = !strongEnough || submitted;
      submitBtn.textContent = strongEnough ? 'Passwort einreichen ✅' : 'Zu schwach (≥ 60 bit nötig)';
    }

    input.addEventListener('input', update);
    update();

    submitBtn.addEventListener('click', () => {
      if (submitted) return;
      submitted = true;
      const r = evaluatePassword(input.value);
      const earned = Math.min(50, Math.round(20 + (r.entropy - 60) * 0.6));
      addXP(earned);
      if (r.seconds > 60 * 60 * 24 * 365 * 100) unlockAchievement('password_pro');
      submitBtn.disabled = true;

      const box = el(`
        <div class="feedback correct mt-md">
          <span class="feedback-icon">🔐</span>
          <div>
            <h4>Passwort eingereicht</h4>
            <p>Stärke: <strong>${r.strength}</strong> · Entropie: <strong>${r.entropy.toFixed(1)} bit</strong> · Crack-Zeit: <strong>${formatDuration(r.seconds)}</strong></p>
            <p class="mt-sm">Du hast <strong>+${earned} XP</strong> erhalten. Denk dran: niemals Passwörter wiederverwenden und am besten einen Passwort-Manager nutzen!</p>
          </div>
        </div>
      `);
      shell.querySelector('#pw-issues').parentElement.appendChild(box);
    });

    generateBtn.addEventListener('click', () => {
      const words = ['Anker', 'Donner', 'Apfel', 'Eule', 'Berg', 'Himmel', 'Schiff', 'Wolke', 'Stein', 'Flamme', 'Mond', 'Tiger', 'Wal', 'Nebel', 'Pfeil', 'Komet'];
      const pick = () => words[Math.floor(Math.random() * words.length)];
      const num = Math.floor(Math.random() * 90 + 10);
      const sym = '!@#$%?'[Math.floor(Math.random() * 6)];
      input.value = `${pick()}-${pick()}-${pick()}${sym}${num}`;
      update();
      input.focus();
    });
  }

  // ===== GAME: Quiz =====
  function renderQuizGame() {
    touchStreak();
    const total = 8;
    const pool = shuffle(QUIZ_QUESTIONS).slice(0, total);
    let index = 0;
    let correct = 0;
    let perfect = true;

    const shell = el(`
      <section class="game-shell">
        <div class="game-header">
          <h2>🧠 Awareness Quiz</h2>
          <div class="round-meta"><span id="round-info"></span></div>
        </div>
        <div id="q-area"></div>
      </section>
    `);
    viewRoot.appendChild(shell);
    const area = shell.querySelector('#q-area');
    const roundInfo = shell.querySelector('#round-info');

    function renderQ() {
      const q = pool[index];
      roundInfo.textContent = `Frage ${index + 1} / ${total} · ✅ ${correct}`;
      area.innerHTML = '';
      const box = el(`
        <div class="quiz-question">
          <h3>${q.q}</h3>
          <div class="quiz-options"></div>
          <div id="fb"></div>
        </div>
      `);
      const opts = box.querySelector('.quiz-options');
      q.options.forEach((opt, i) => {
        const b = el(`<button class="quiz-option">${opt}</button>`);
        b.addEventListener('click', () => {
          box.querySelectorAll('.quiz-option').forEach((btn, j) => {
            btn.disabled = true;
            if (j === q.correct) btn.classList.add('correct');
            if (j === i && i !== q.correct) btn.classList.add('wrong');
          });
          const wasCorrect = i === q.correct;
          if (wasCorrect) {
            correct++;
            state.stats.quizCorrect++;
            addXP(10);
          } else {
            perfect = false;
            state.stats.quizWrong++;
          }
          saveState();
          if (state.stats.quizCorrect >= 5) unlockAchievement('quiz_rookie');
          if (state.stats.quizCorrect >= 25) unlockAchievement('quiz_sage');

          const fb = box.querySelector('#fb');
          fb.appendChild(el(`
            <div class="feedback ${wasCorrect ? 'correct' : 'wrong'} mt-md">
              <span class="feedback-icon">${wasCorrect ? '✅' : '❌'}</span>
              <div>
                <h4>${wasCorrect ? 'Richtig!' : 'Nicht ganz.'}</h4>
                <p>${q.explain}</p>
              </div>
            </div>
          `));
          const next = el(`<div class="mt-md"><button class="btn primary">${index === total - 1 ? 'Ergebnis sehen' : 'Weiter →'}</button></div>`);
          next.querySelector('button').addEventListener('click', () => {
            index++;
            if (index >= total) return renderSummary();
            renderQ();
          });
          fb.appendChild(next);
        });
        opts.appendChild(b);
      });
      area.appendChild(box);
    }

    function renderSummary() {
      trackGame('quiz');
      if (perfect) unlockAchievement('perfect_round');
      area.innerHTML = '';
      area.appendChild(renderGameSummary({
        emoji: correct === total ? '🏆' : correct >= total * 0.7 ? '🎉' : '📚',
        title: correct === total ? 'Volle Punktzahl!' : correct >= total * 0.7 ? 'Sehr gut!' : 'Nochmal versuchen?',
        subtitle: `Du hast ${correct} von ${total} richtig beantwortet.`,
        stats: [
          { num: correct, lab: 'Richtig' },
          { num: total - correct, lab: 'Falsch' },
          { num: correct * 10, lab: 'XP erhalten' },
        ],
        retry: () => nav('game:quiz'),
      }));
    }

    renderQ();
  }

  // ===== GAME: Scenarios =====
  function renderScenarioGame() {
    touchStreak();
    const sc = SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)];
    let step = 0;
    let mistakes = 0;

    const shell = el(`
      <section class="game-shell">
        <div class="game-header">
          <h2>🎭 Szenario: ${sc.title}</h2>
          <div class="round-meta"><span id="round-info"></span></div>
        </div>
        <div class="scenario-intro">${sc.intro}</div>
        <div id="s-area"></div>
      </section>
    `);
    viewRoot.appendChild(shell);
    const area = shell.querySelector('#s-area');
    const roundInfo = shell.querySelector('#round-info');

    function renderStep() {
      const s = sc.steps[step];
      roundInfo.textContent = `Schritt ${step + 1} / ${sc.steps.length}`;
      area.innerHTML = '';
      const box = el(`
        <div class="scenario-step">
          <div class="scenario-situation"></div>
          <div class="scenario-choices"></div>
          <div id="fb"></div>
        </div>
      `);
      box.querySelector('.scenario-situation').textContent = s.situation;
      const choicesEl = box.querySelector('.scenario-choices');
      s.choices.forEach(c => {
        const btn = el(`<button class="scenario-choice">${c.text}</button>`);
        btn.addEventListener('click', () => {
          box.querySelectorAll('.scenario-choice').forEach(b => b.disabled = true);
          btn.classList.add('chosen', c.good ? 'good' : 'bad');
          if (c.good) addXP(15);
          else mistakes++;
          const fb = box.querySelector('#fb');
          fb.appendChild(el(`
            <div class="feedback ${c.good ? 'correct' : 'wrong'} mt-md">
              <span class="feedback-icon">${c.good ? '✅' : '⚠️'}</span>
              <div>
                <h4>${c.good ? 'Gute Entscheidung' : 'Riskant'}</h4>
                <p>${c.feedback}</p>
              </div>
            </div>
          `));
          const next = el(`<div class="mt-md"><button class="btn primary">${step === sc.steps.length - 1 ? 'Szenario abschließen' : 'Weiter →'}</button></div>`);
          next.querySelector('button').addEventListener('click', () => {
            step++;
            if (step >= sc.steps.length) return renderSummary();
            renderStep();
          });
          fb.appendChild(next);
        });
        choicesEl.appendChild(btn);
      });
      area.appendChild(box);
    }

    function renderSummary() {
      trackGame('scenario');
      state.stats.scenariosCompleted++;
      saveState();
      if (mistakes === 0) {
        unlockAchievement('scenario_hero');
        unlockAchievement('perfect_round');
        addXP(15); // bonus
      }
      area.innerHTML = '';
      area.appendChild(renderGameSummary({
        emoji: mistakes === 0 ? '🏆' : '🎯',
        title: mistakes === 0 ? 'Flawless Victory!' : 'Szenario gemeistert',
        subtitle: mistakes === 0 ? 'Keine Fehler – perfekt gespielt.' : `Du hast ${mistakes} Fehlentscheidung(en) getroffen.`,
        stats: [
          { num: sc.steps.length - mistakes, lab: 'Gute Entscheidungen' },
          { num: mistakes, lab: 'Fehler' },
        ],
        retry: () => nav('game:scenario'),
      }));
    }

    renderStep();
  }

  function renderGameSummary({ emoji, title, subtitle, stats, retry }) {
    const box = el(`
      <div class="summary">
        <div class="big-emoji">${emoji}</div>
        <h2>${title}</h2>
        <p>${subtitle}</p>
        <div class="summary-stats">
          ${stats.map(s => `<div class="summary-stat"><div class="num">${s.num}</div><div class="lab">${s.lab}</div></div>`).join('')}
        </div>
        <div class="summary-actions">
          <button class="btn primary" id="retry-btn">Nochmal spielen</button>
          <button class="btn ghost" data-nav="games">Andere Spiele</button>
          <button class="btn ghost" data-nav="achievements">Erfolge ansehen</button>
        </div>
      </div>
    `);
    box.querySelector('#retry-btn').addEventListener('click', retry);
    return box;
  }

  // ----- Init -----
  renderStats();
  nav('home');
})();

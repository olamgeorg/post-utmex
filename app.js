// ============================================
// FILE 4: app.js
// ============================================
(function() {
  // ---------- STATE ----------
  let practiceQuestions = [...FULL_QUESTIONS];
  let examQuestions = [...FULL_QUESTIONS];
  let practiceIndex = 0;
  let examIndex = 0;
  let practiceSelected = null;
  let examSelected = null;
  let practiceAnswered = false;
  let examAnswered = false;
  let practiceScore = 0;
  let examScore = 0;
  let practiceTotal = 0;
  let examTotal = 0;
  let examLocked = false; // prevents changing answers in exam

  // DOM refs
  const practiceDisplay = document.getElementById('practiceDisplay');
  const examDisplay = document.getElementById('examDisplay');
  const practiceProgress = document.getElementById('practiceProgress');
  const examProgress = document.getElementById('examProgress');
  const navStats = document.getElementById('navStats');
  const themeSelect = document.getElementById('themeSelect');
  const accentColor = document.getElementById('accentColor');
  const shuffleToggle = document.getElementById('shuffleToggle');
  const showAnswerToggle = document.getElementById('showAnswerToggle');
  const statPractice = document.getElementById('statPractice');
  const statExam = document.getElementById('statExam');
  const resetStatsBtn = document.getElementById('resetStatsBtn');

  // ---------- HELPERS ----------
  function shuffleArray(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
  }

  function getQuestions(base) {
      let qs = base.map(q => ({ ...q }));
      if (shuffleToggle.checked) {
          qs = shuffleArray(qs);
      }
      return qs;
  }

  function updateNavStats() {
      const total = practiceTotal + examTotal;
      navStats.textContent = `📊 ${total}`;
  }

  // ---------- PRACTICE MODE ----------
  function renderPractice() {
      if (practiceQuestions.length === 0 || practiceIndex >= practiceQuestions.length) {
          practiceDisplay.innerHTML = `<div style="text-align:center;padding:30px 0;">
              <h3>🎉 Practice Complete!</h3>
              <p>Score: ${practiceScore}/${practiceTotal}</p>
              <button class="btn btn-primary" onclick="resetPractice()">↻ Restart Practice</button>
          </div>`;
          practiceProgress.style.width = '100%';
          return;
      }
      const q = practiceQuestions[practiceIndex];
      let html = `<div class="question-text">${practiceIndex+1}. ${q.q}</div><div class="options-grid">`;
      const letters = ['A', 'B', 'C', 'D'];
      q.opts.forEach((opt, idx) => {
          let cls = 'option-btn';
          if (practiceAnswered) {
              cls += ' disabled';
              if (idx === q.ans) cls += ' correct';
              else if (practiceSelected === idx && idx !== q.ans) cls += ' wrong';
              else if (practiceSelected === idx) cls += ' selected';
          } else {
              if (practiceSelected === idx) cls += ' selected';
          }
          html += `<button class="${cls}" data-optindex="${idx}" data-mode="practice">${letters[idx]}. ${opt}</button>`;
      });
      html += `</div>`;
      if (practiceAnswered) {
          const isCorrect = practiceSelected === q.ans;
          if (showAnswerToggle.checked) {
              html += `<div class="feedback ${isCorrect ? 'correct' : 'wrong'}">${isCorrect ? '✅ Correct!' : '❌ Incorrect. The correct answer is ' + letters[q.ans] + '.'}</div>`;
          } else {
              html += `<div class="feedback ${isCorrect ? 'correct' : 'wrong'}">${isCorrect ? '✅ Correct!' : '❌ Incorrect'}</div>`;
          }
          html += `<div class="btn-row"><button class="btn btn-primary" id="practiceNextBtn">${practiceIndex < practiceQuestions.length-1 ? 'Next →' : 'Finish'}</button></div>`;
      }
      practiceDisplay.innerHTML = html;
      practiceProgress.style.width = `${((practiceIndex) / practiceQuestions.length) * 100}%`;

      if (!practiceAnswered) {
          document.querySelectorAll('#practiceDisplay .option-btn').forEach(btn => {
              btn.addEventListener('click', function() {
                  if (practiceAnswered) return;
                  const idx = parseInt(this.dataset.optindex);
                  practiceSelected = idx;
                  practiceAnswered = true;
                  if (idx === q.ans) practiceScore++;
                  practiceTotal++;
                  renderPractice();
                  updateNavStats();
                  // tone
                  this.classList.add('tone-click');
                  setTimeout(() => this.classList.remove('tone-click'), 300);
              });
          });
      } else {
          const nextBtn = document.getElementById('practiceNextBtn');
          if (nextBtn) {
              nextBtn.addEventListener('click', function() {
                  if (practiceIndex < practiceQuestions.length - 1) {
                      practiceIndex++;
                      practiceSelected = null;
                      practiceAnswered = false;
                      renderPractice();
                  } else {
                      practiceDisplay.innerHTML = `<div style="text-align:center;padding:30px 0;">
                          <h3>🏁 Practice Complete!</h3>
                          <p>Score: ${practiceScore}/${practiceTotal}</p>
                          <button class="btn btn-primary" onclick="resetPractice()">↻ Restart Practice</button>
                      </div>`;
                      practiceProgress.style.width = '100%';
                  }
              });
          }
      }
      // update stats display
      document.querySelector('#page-practice .page-header p').textContent = `Score: ${practiceScore} · Progress: ${practiceIndex+1}/${practiceQuestions.length}`;
      statPractice.textContent = practiceTotal;
  }

  // ---------- EXAM MODE ----------
  function renderExam() {
      if (examQuestions.length === 0 || examIndex >= examQuestions.length) {
          examDisplay.innerHTML = `<div style="text-align:center;padding:30px 0;">
              <h3>🎯 Exam Complete!</h3>
              <p>Score: ${examScore}/${examTotal}</p>
              <button class="btn btn-primary" onclick="resetExam()">↻ Restart Exam</button>
          </div>`;
          examProgress.style.width = '100%';
          return;
      }
      const q = examQuestions[examIndex];
      let html = `<div class="question-text">${examIndex+1}. ${q.q}</div><div class="options-grid exam-mode">`;
      const letters = ['A', 'B', 'C', 'D'];
      q.opts.forEach((opt, idx) => {
          let cls = 'option-btn';
          if (examLocked) {
              cls += ' disabled';
              if (examSelected === idx) cls += ' selected';
              if (idx === q.ans && examSelected !== null) cls += ' correct';
              if (examSelected === idx && idx !== q.ans && examSelected !== null) cls += ' wrong';
          } else {
              if (examSelected === idx) cls += ' selected';
          }
          html += `<button class="${cls}" data-optindex="${idx}" data-mode="exam">${letters[idx]}. ${opt}</button>`;
      });
      html += `</div>`;
      if (examLocked) {
          const isCorrect = examSelected === q.ans;
          html += `<div class="feedback ${isCorrect ? 'correct' : 'wrong'}">${isCorrect ? '✅ Correct!' : '❌ Incorrect. Answer: ' + letters[q.ans]}</div>`;
          html += `<div class="btn-row"><button class="btn btn-primary" id="examNextBtn">${examIndex < examQuestions.length-1 ? 'Next →' : 'Finish'}</button></div>`;
      } else {
          html += `<div style="height:10px;"></div>`;
          html += `<div class="btn-row"><button class="btn btn-secondary" id="examLockBtn">🔒 Submit Answer</button></div>`;
      }
      examDisplay.innerHTML = html;
      examProgress.style.width = `${((examIndex) / examQuestions.length) * 100}%`;

      if (!examLocked) {
          // option click
          document.querySelectorAll('#examDisplay .option-btn').forEach(btn => {
              btn.addEventListener('click', function() {
                  if (examLocked) return;
                  const idx = parseInt(this.dataset.optindex);
                  examSelected = idx;
                  renderExam();
                  // tone
                  this.classList.add('tone-click');
                  setTimeout(() => this.classList.remove('tone-click'), 300);
              });
          });
          // lock button
          const lockBtn = document.getElementById('examLockBtn');
          if (lockBtn) {
              lockBtn.addEventListener('click', function() {
                  if (examSelected === null) {
                      alert('Please select an answer first.');
                      return;
                  }
                  examLocked = true;
                  const q = examQuestions[examIndex];
                  if (examSelected === q.ans) examScore++;
                  examTotal++;
                  renderExam();
                  updateNavStats();
                  statExam.textContent = examTotal;
              });
          }
      } else {
          const nextBtn = document.getElementById('examNextBtn');
          if (nextBtn) {
              nextBtn.addEventListener('click', function() {
                  if (examIndex < examQuestions.length - 1) {
                      examIndex++;
                      examSelected = null;
                      examLocked = false;
                      renderExam();
                  } else {
                      examDisplay.innerHTML = `<div style="text-align:center;padding:30px 0;">
                          <h3>🏁 Exam Complete!</h3>
                          <p>Score: ${examScore}/${examTotal}</p>
                          <button class="btn btn-primary" onclick="resetExam()">↻ Restart Exam</button>
                      </div>`;
                      examProgress.style.width = '100%';
                  }
              });
          }
      }
      document.querySelector('#page-exam .page-header p').textContent = `Score: ${examScore} · Progress: ${examIndex+1}/${examQuestions.length}`;
      statExam.textContent = examTotal;
  }

  // ---------- RESET FUNCTIONS ----------
  window.resetPractice = function() {
      practiceQuestions = getQuestions(FULL_QUESTIONS);
      practiceIndex = 0;
      practiceSelected = null;
      practiceAnswered = false;
      practiceScore = 0;
      practiceTotal = 0;
      renderPractice();
      updateNavStats();
  };

  window.resetExam = function() {
      examQuestions = getQuestions(FULL_QUESTIONS);
      examIndex = 0;
      examSelected = null;
      examLocked = false;
      examScore = 0;
      examTotal = 0;
      renderExam();
      updateNavStats();
  };

  // ---------- NAVIGATION ----------
  document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', function() {
          document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
          this.classList.add('active');
          const page = this.dataset.page;
          document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
          document.getElementById(`page-${page}`).classList.add('active');
      });
  });

  // ---------- SETTINGS ----------
  function applyTheme(theme) {
      if (theme === 'dark') document.body.classList.add('dark');
      else document.body.classList.remove('dark');
      localStorage.setItem('phys112-theme', theme);
  }

  themeSelect.addEventListener('change', function() {
      applyTheme(this.value);
  });

  accentColor.addEventListener('input', function() {
      const val = this.value;
      document.documentElement.style.setProperty('--accent', val);
      localStorage.setItem('phys112-accent', val);
      document.querySelectorAll('.progress-fill').forEach(el => {
          el.style.background = `linear-gradient(90deg, ${val}, #7c3aed)`;
      });
  });

  shuffleToggle.addEventListener('change', function() {
      localStorage.setItem('phys112-shuffle', this.checked);
      resetPractice();
      resetExam();
  });

  showAnswerToggle.addEventListener('change', function() {
      localStorage.setItem('phys112-showAnswer', this.checked);
      renderPractice();
  });

  resetStatsBtn.addEventListener('click', function() {
      if (confirm('Reset all statistics?')) {
          practiceScore = 0;
          practiceTotal = 0;
          examScore = 0;
          examTotal = 0;
          statPractice.textContent = '0';
          statExam.textContent = '0';
          updateNavStats();
          renderPractice();
          renderExam();
      }
  });

  // Load saved settings
  const savedTheme = localStorage.getItem('phys112-theme') || 'light';
  themeSelect.value = savedTheme;
  applyTheme(savedTheme);

  const savedAccent = localStorage.getItem('phys112-accent') || '#2563eb';
  accentColor.value = savedAccent;
  document.documentElement.style.setProperty('--accent', savedAccent);
  document.querySelectorAll('.progress-fill').forEach(el => {
      el.style.background = `linear-gradient(90deg, ${savedAccent}, #7c3aed)`;
  });

  const savedShuffle = localStorage.getItem('phys112-shuffle');
  if (savedShuffle !== null) shuffleToggle.checked = savedShuffle === 'true';

  const savedShowAnswer = localStorage.getItem('phys112-showAnswer');
  if (savedShowAnswer !== null) showAnswerToggle.checked = savedShowAnswer === 'true';

  // ---------- INIT ----------
  resetPractice();
  resetExam();
  updateNavStats();

  // PWA
  if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('data:text/javascript,' + encodeURIComponent(`
          self.addEventListener('install', e => e.waitUntil(skipWaiting()));
          self.addEventListener('activate', e => e.waitUntil(clients.claim()));
      `)).catch(() => {});
  }

  console.log('Physics 112 Quiz · developed by Georg');
})();
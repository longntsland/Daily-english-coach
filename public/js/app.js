import { ProgressStore, SRS_INTERVALS, getTodayEpochDay } from './storage.js';
import { audioPlayer } from './audio.js';
import { renderQuizRunner, escapeHtml } from './quiz.js';

const TYPE_LABEL = {
  daily: 'Bài học hằng ngày · 8 phút',
  weekly_review: 'Ôn tập tuần · Hội thoại & Quiz 10 câu',
  rest: 'Ngày nghỉ · Ôn SRS & Giữ chuỗi',
  milestone: 'Kiểm tra cột mốc · 20 câu & 2 bài đọc'
};

const TYPE_SHORT = {
  daily: '📘 Bài mới',
  weekly_review: '💬 Ôn tuần',
  rest: '🌿 Nghỉ / SRS',
  milestone: '🏆 Cột mốc'
};

class English90App {
  constructor() {
    this.store = new ProgressStore();
    this.data = null;
    this.lessonsByDay = new Map();
    this.vocabById = new Map();
    this.activeTab = 'today';
    this.activeDay = 1;
    this.selectedPhase = 1;
    this.vaultFilter = 'all';
    this.vaultQuery = '';

    this.mainEl = document.getElementById('main-content');
    this.headerTitleEl = document.getElementById('header-title');
    this.headerSubEl = document.getElementById('header-sub');
    this.btnBackEl = document.getElementById('btn-back');
    this.btnSpeedEl = document.getElementById('btn-speed');
    this.streakCountEl = document.getElementById('streak-count');
    this.dueBadgeEl = document.getElementById('srs-due-badge');
    this.toastEl = document.getElementById('toast');
  }

  async init() {
    this.initTelegram();
    await this.store.load();

    // Sync saved speed & dark mode
    audioPlayer.setRate(this.store.meta.speed || 1.0);
    this.btnSpeedEl.textContent = `${audioPlayer.rate.toFixed(1)}x`;
    if (this.store.meta.dark) {
      document.documentElement.classList.add('dark');
    }

    try {
      const res = await fetch('./data/lessons.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.data = await res.json();
    } catch (err) {
      this.mainEl.innerHTML = `
        <div class="card">
          <h3>Không tải được dữ liệu bài học</h3>
          <p style="color:var(--text-muted)">Chi tiết: ${escapeHtml(err.message)}</p>
        </div>
      `;
      return;
    }

    for (const lesson of this.data.lessons) {
      this.lessonsByDay.set(lesson.day, lesson);
      if (Array.isArray(lesson.vocab)) {
        for (const v of lesson.vocab) {
          this.vocabById.set(v.id, { ...v, day: lesson.day, phase: lesson.phase });
        }
      }
    }

    // Determine initial day from URL (?day=X) or Telegram start_param (day_X)
    const initialDay = this.resolveInitialDay();
    this.activeDay = initialDay;
    const lesson = this.lessonsByDay.get(this.activeDay);
    this.selectedPhase = lesson ? lesson.phase : 1;

    this.bindGlobalControls();
    this.updateChrome();
    this.renderCurrentTab();
  }

  initTelegram() {
    const tg = window.Telegram && window.Telegram.WebApp;
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
      if (tg.colorScheme === 'dark') {
        document.documentElement.classList.add('dark');
      }
      if (tg.BackButton) {
        tg.BackButton.onClick(() => {
          this.switchTab('roadmap');
        });
      }
    } catch (_) {}
  }

  resolveInitialDay() {
    const params = new URLSearchParams(window.location.search);
    let d = parseInt(params.get('day'), 10);
    if (!d) {
      try {
        const startParam = window.Telegram?.WebApp?.initDataUnsafe?.start_param || '';
        const m = startParam.match(/day[_-]?(\d+)/i);
        if (m) d = parseInt(m[1], 10);
      } catch (_) {}
    }
    if (d >= 1 && d <= 90) return d;
    return this.store.meta.currentDay || 1;
  }

  bindGlobalControls() {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioPlayer.stop();
        this.switchTab(btn.dataset.tab);
      });
    });

    this.btnBackEl.addEventListener('click', () => {
      audioPlayer.stop();
      this.switchTab('roadmap');
    });

    this.btnSpeedEl.addEventListener('click', async () => {
      const next = audioPlayer.rate === 1.0 ? 0.8 : 1.0;
      audioPlayer.setRate(next);
      this.btnSpeedEl.textContent = `${next.toFixed(1)}x`;
      this.store.meta.speed = next;
      await this.store.saveMeta();
      this.toast(next === 0.8 ? 'Đã chuyển giọng đọc chậm (0.8x)' : 'Đã chuyển giọng đọc chuẩn (1.0x)');
    });
  }

  toast(msg) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, 2400);
  }

  updateChrome() {
    this.streakCountEl.textContent = String(this.store.getEffectiveStreak());
    const dueCount = this.store.getDueVocabIds().length;
    if (dueCount > 0) {
      this.dueBadgeEl.textContent = dueCount > 99 ? '99+' : String(dueCount);
      this.dueBadgeEl.classList.remove('hidden');
    } else {
      this.dueBadgeEl.classList.add('hidden');
    }

    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === this.activeTab);
    });
  }

  switchTab(tab) {
    this.activeTab = tab;
    this.updateChrome();
    this.renderCurrentTab();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  openDay(day) {
    audioPlayer.stop();
    this.activeDay = Math.max(1, Math.min(90, day));
    this.activeTab = 'today';
    const url = new URL(window.location.href);
    url.searchParams.set('day', String(this.activeDay));
    window.history.replaceState({}, '', url.toString());
    this.updateChrome();
    this.renderCurrentTab();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  renderCurrentTab() {
    this.btnBackEl.classList.add('hidden');
    try {
      window.Telegram?.WebApp?.BackButton?.hide();
    } catch (_) {}

    if (this.activeTab === 'today') {
      this.renderLesson(this.activeDay);
    } else if (this.activeTab === 'roadmap') {
      this.headerTitleEl.textContent = 'Lộ trình 90 ngày';
      this.headerSubEl.textContent = `${this.store.done.days.length}/90 ngày hoàn thành`;
      this.renderRoadmap();
    } else if (this.activeTab === 'vault') {
      this.headerTitleEl.textContent = 'Kho từ vựng & SRS';
      this.headerSubEl.textContent = `Chu kỳ ôn: ${SRS_INTERVALS.join(' – ')} ngày`;
      this.renderVault();
    } else if (this.activeTab === 'profile') {
      this.headerTitleEl.textContent = 'Hồ sơ & Thành tích';
      this.headerSubEl.textContent = 'Lưu tự động trên Telegram CloudStorage';
      this.renderProfile();
    }
  }

  /* =========================================================
     LESSON DISPATCHER (4 TYPES: daily, weekly_review, rest, milestone)
     ========================================================= */
  renderLesson(day) {
    const lesson = this.lessonsByDay.get(day);
    if (!lesson) {
      this.mainEl.innerHTML = `<div class="card">Không tìm thấy bài học Ngày ${day}.</div>`;
      return;
    }

    this.headerTitleEl.textContent = `Ngày ${lesson.day} / 90`;
    this.headerSubEl.textContent = `Chặng ${lesson.phase} · Tuần ${lesson.week}`;
    this.btnBackEl.classList.remove('hidden');
    try {
      window.Telegram?.WebApp?.BackButton?.show();
    } catch (_) {}

    if (lesson.type === 'daily') {
      this.renderDailyLesson(lesson);
    } else if (lesson.type === 'weekly_review') {
      this.renderWeeklyReview(lesson);
    } else if (lesson.type === 'rest') {
      this.renderRestDay(lesson);
    } else if (lesson.type === 'milestone') {
      this.renderMilestone(lesson);
    }
  }

  /* ---------------------------------------------------------
     1. DAILY LESSON (4 fixed stages: Flashcard -> Pattern -> Quiz -> SRS)
     --------------------------------------------------------- */
  renderDailyLesson(lesson) {
    let stage = 0; // 0: vocab, 1: pattern, 2: quiz, 3: srs, 4: complete
    const completedStages = new Set();
    let vocabIdx = 0;
    const seenVocab = new Set([0]);
    let quizResult = null;
    let srsReviewedCount = 0;

    const isAlreadyDone = this.store.isDayDone(lesson.day);

    const renderShell = () => {
      audioPlayer.stop();
      const stepLabels = [
        { n: 'Chặng 1', t: 'Từ vựng' },
        { n: 'Chặng 2', t: 'Mẫu câu' },
        { n: 'Chặng 3', t: 'Quiz 4 câu' },
        { n: 'Chặng 4', t: 'Ôn SRS' }
      ];

      this.mainEl.innerHTML = `
        <div class="hero-card">
          <div class="hero-meta">
            <span class="tag">Ngày ${lesson.day} · ~${lesson.estimatedMinutes || 8} phút</span>
            <span class="tag">${isAlreadyDone ? '✅ Đã học' : '📘 Bài mới'}</span>
          </div>
          <h1 class="hero-title">${escapeHtml(lesson.title)}</h1>
          <p class="hero-topic">${escapeHtml(lesson.topic)}</p>
        </div>

        <div class="stepper" id="daily-stepper">
          ${stepLabels
            .map(
              (s, i) => `
            <button type="button" class="step-pill ${stage === i ? 'active' : ''} ${completedStages.has(i) ? 'done' : ''}" data-stage="${i}">
              <span class="step-num">${completedStages.has(i) ? '✓' : s.n}</span>
              <span>${s.t}</span>
            </button>
          `
            )
            .join('')}
        </div>

        <div id="daily-stage-body"></div>
      `;

      this.mainEl.querySelectorAll('#daily-stepper .step-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
          stage = Number(btn.dataset.stage);
          renderShell();
        });
      });

      const body = this.mainEl.querySelector('#daily-stage-body');
      if (stage === 0) renderStageVocab(body);
      else if (stage === 1) renderStagePattern(body);
      else if (stage === 2) renderStageQuiz(body);
      else if (stage === 3) renderStageSrs(body);
      else renderStageComplete(body);
    };

    const renderStageVocab = (body) => {
      const vocab = lesson.vocab || [];
      let flipped = false;

      const drawCard = () => {
        const v = vocab[vocabIdx];
        if (!v) return;
        seenVocab.add(vocabIdx);
        body.innerHTML = `
          <div class="dot-progress">
            ${vocab
              .map(
                (_, i) =>
                  `<span class="dot ${i === vocabIdx ? 'active' : seenVocab.has(i) ? 'seen' : ''}"></span>`
              )
              .join('')}
          </div>

          <div class="flashcard-stage">
            <div class="flashcard ${flipped ? 'flipped' : ''}" id="fc-card">
              <div class="flashcard-face flashcard-front">
                <div class="fc-top">
                  <span class="tag tag-soft">${escapeHtml(v.pos || 'phr')}</span>
                  <span>Thẻ ${vocabIdx + 1} / ${vocab.length}</span>
                </div>
                <div class="fc-center">
                  <h2 class="fc-word">${escapeHtml(v.word)}</h2>
                  <div class="fc-ipa">${escapeHtml(v.ipa)}</div>
                  <button type="button" class="audio-btn" id="fc-play-word">🔊 Nghe phát âm</button>
                </div>
                <div class="fc-hint">👆 Chạm vào thẻ để lật xem nghĩa & ví dụ</div>
              </div>

              <div class="flashcard-face flashcard-back">
                <div class="fc-top">
                  <span class="tag tag-accent">${escapeHtml(v.word)}</span>
                  <span>${escapeHtml(v.ipa)}</span>
                </div>
                <div class="fc-center" style="padding:8px 0">
                  <p class="fc-meaning">${escapeHtml(v.meaning)}</p>
                  <div class="fc-colloc">🔗 ${escapeHtml(v.collocation)}</div>
                  <div class="fc-example-box">
                    <p class="fc-example-en">${escapeHtml(v.example)}</p>
                    <p class="fc-example-vi">${escapeHtml(v.exampleVi)}</p>
                  </div>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <button type="button" class="audio-btn" id="fc-play-ex">🔊 Nghe ví dụ</button>
                  <span class="fc-hint">Chạm để lật lại</span>
                </div>
              </div>
            </div>
          </div>

          <div class="btn-row" style="margin-bottom:10px;">
            <button type="button" class="btn btn-outline" id="fc-prev" ${vocabIdx === 0 ? 'disabled' : ''}>← Trước</button>
            <button type="button" class="btn btn-secondary" id="fc-flip">🔄 Lật thẻ</button>
            ${
              vocabIdx + 1 < vocab.length
                ? `<button type="button" class="btn btn-primary" id="fc-next">Tiếp →</button>`
                : `<button type="button" class="btn btn-success" id="fc-done">Sang Mẫu câu →</button>`
            }
          </div>
        `;

        const cardEl = body.querySelector('#fc-card');
        cardEl.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          flipped = !flipped;
          cardEl.classList.toggle('flipped', flipped);
        });

        body.querySelector('#fc-flip').addEventListener('click', () => {
          flipped = !flipped;
          cardEl.classList.toggle('flipped', flipped);
        });

        body.querySelector('#fc-play-word').addEventListener('click', (e) => {
          e.stopPropagation();
          audioPlayer.play(v.audioWord ? `./${v.audioWord}` : '', v.word);
        });

        body.querySelector('#fc-play-ex').addEventListener('click', (e) => {
          e.stopPropagation();
          audioPlayer.play(v.audioExample ? `./${v.audioExample}` : '', v.example);
        });

        body.querySelector('#fc-prev').addEventListener('click', () => {
          if (vocabIdx > 0) {
            vocabIdx -= 1;
            flipped = false;
            drawCard();
          }
        });

        const nextBtn = body.querySelector('#fc-next');
        if (nextBtn) {
          nextBtn.addEventListener('click', () => {
            vocabIdx += 1;
            flipped = false;
            drawCard();
          });
        }

        const doneBtn = body.querySelector('#fc-done');
        if (doneBtn) {
          doneBtn.addEventListener('click', async () => {
            await this.store.registerLessonVocab(lesson);
            this.updateChrome();
            completedStages.add(0);
            stage = 1;
            renderShell();
          });
        }
      };

      drawCard();
    };

    const renderStagePattern = (body) => {
      const p = lesson.pattern;
      body.innerHTML = `
        <div class="card">
          <div style="margin-bottom:8px;">
            <span class="tag tag-soft">Chặng 2 · Mẫu câu xương sống</span>
          </div>
          <div class="formula-box">${escapeHtml(p.formula)}</div>
          <p style="margin:0 0 14px; font-size:14px; color:var(--text-muted)">💡 ${escapeHtml(p.usage)}</p>

          <h4 style="margin:0 0 10px; font-size:13px; text-transform:uppercase; color:var(--text-muted);">Ví dụ thay thế thực tế</h4>
          ${(p.examples || [])
            .map(
              (ex, i) => `
            <div class="example-item">
              <div class="example-item-top">
                <div>
                  <p class="example-en">${escapeHtml(ex.en)}</p>
                  <p class="example-vi">${escapeHtml(ex.vi)}</p>
                </div>
                <button type="button" class="audio-btn pat-play" data-idx="${i}" aria-label="Nghe ví dụ">🔊</button>
              </div>
            </div>
          `
            )
            .join('')}

          <button type="button" class="btn btn-primary btn-block" id="btn-to-quiz" style="margin-top:8px;">
            Sang Chặng 3: Luyện tập nhanh (4 câu) →
          </button>
        </div>
      `;

      body.querySelectorAll('.pat-play').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ex = p.examples[Number(btn.dataset.idx)];
          audioPlayer.play(ex.audio ? `./${ex.audio}` : '', ex.en);
        });
      });

      body.querySelector('#btn-to-quiz').addEventListener('click', () => {
        completedStages.add(1);
        stage = 2;
        renderShell();
      });
    };

    const renderStageQuiz = (body) => {
      renderQuizRunner(body, lesson.quiz || [], {
        title: 'Chặng 3 · Quiz',
        onFinish: (res) => {
          quizResult = res;
          completedStages.add(2);
          body.innerHTML = `
            <div class="card celebrate-card">
              <div class="celebrate-emoji">${res.percent >= 75 ? '🎯' : '💪'}</div>
              <h3 style="margin:0 0 6px;">Kết quả Quiz: ${res.correct}/${res.total} câu đúng (${res.percent}%)</h3>
              <p style="color:var(--text-muted); margin:0 0 16px;">
                ${res.percent >= 75 ? 'Phản xạ rất tốt! Tiếp tục chặng cuối để chốt bài hôm nay.' : 'Bạn đã làm quen tốt rồi, chặng SRS sẽ giúp ghi nhớ sâu hơn.'}
              </p>
              <button type="button" class="btn btn-primary btn-block" id="btn-to-srs">
                Sang Chặng 4: Ôn tập SRS →
              </button>
            </div>
          `;
          body.querySelector('#btn-to-srs').addEventListener('click', () => {
            stage = 3;
            renderShell();
          });
        }
      });
    };

    const renderStageSrs = async (body) => {
      await this.store.registerLessonVocab(lesson);
      const todayIds = new Set((lesson.vocab || []).map((v) => v.id));
      const dueEntries = this.store.getDueVocabIds(todayIds).slice(0, 5);

      let reviewQueue = [];
      let isWarmupToday = false;

      if (dueEntries.length > 0) {
        reviewQueue = dueEntries
          .map((e) => this.vocabById.get(e.id))
          .filter(Boolean);
      } else {
        // Cold-start or no due words: quick active-recall warmup with today's 5 words
        isWarmupToday = true;
        reviewQueue = (lesson.vocab || []).slice(0, 5).map((v) => ({
          ...v,
          day: lesson.day,
          phase: lesson.phase
        }));
      }

      let idx = 0;
      let revealed = false;

      const drawSrsCard = () => {
        if (idx >= reviewQueue.length) {
          completedStages.add(3);
          this.store.completeDay(lesson.day, quizResult ? quizResult.percent : null).then(() => {
            this.updateChrome();
            stage = 4;
            renderShell();
          });
          return;
        }

        const item = reviewQueue[idx];
        body.innerHTML = `
          <div class="card">
            <div class="quiz-header">
              <span class="tag tag-soft">${isWarmupToday ? 'Ôn nóng từ hôm nay' : 'SRS đến hạn ôn'}</span>
              <span class="tag tag-warning">${idx + 1} / ${reviewQueue.length}</span>
            </div>
            <p style="font-size:12.5px; color:var(--text-muted); margin:0 0 12px;">
              ${
                isWarmupToday
                  ? 'Chưa có từ cũ đến hạn hôm nay — hãy tự kiểm tra nhanh lại từ vừa học để kích hoạt trí nhớ!'
                  : 'Nhớ lại nghĩa tiếng Việt & cách dùng trước khi bấm xem đáp án.'
              }
            </p>

            <div style="text-align:center; padding:18px 10px; background:var(--bg); border-radius:14px; border:1px solid var(--border); margin-bottom:14px;">
              <div class="fc-word" style="font-size:26px;">${escapeHtml(item.word)}</div>
              <div class="fc-ipa">${escapeHtml(item.ipa)}</div>
              <button type="button" class="audio-btn" id="srs-play">🔊 Nghe từ</button>

              ${
                revealed
                  ? `
                <div style="margin-top:16px; padding-top:14px; border-top:1px solid var(--border); text-align:left;">
                  <div style="font-size:17px; font-weight:800; color:var(--primary); margin-bottom:4px;">${escapeHtml(item.meaning)}</div>
                  <div style="font-size:13px; color:var(--accent); font-weight:700; margin-bottom:6px;">🔗 ${escapeHtml(item.collocation)}</div>
                  <div style="font-size:13.5px; font-weight:600;">${escapeHtml(item.example)}</div>
                  <div style="font-size:12.5px; color:var(--text-muted);">${escapeHtml(item.exampleVi)}</div>
                </div>
              `
                  : ''
              }
            </div>

            ${
              !revealed
                ? `<button type="button" class="btn btn-primary btn-block" id="srs-reveal">👀 Hiện đáp án</button>`
                : `
                <div class="btn-row">
                  <button type="button" class="btn btn-danger" id="srs-forgot">😅 Chưa nhớ (1 ngày)</button>
                  <button type="button" class="btn btn-success" id="srs-remember">✅ Đã nhớ</button>
                </div>
              `
            }
          </div>
        `;

        body.querySelector('#srs-play').addEventListener('click', () => {
          audioPlayer.play(item.audioWord ? `./${item.audioWord}` : '', item.word);
        });

        const revealBtn = body.querySelector('#srs-reveal');
        if (revealBtn) {
          revealBtn.addEventListener('click', () => {
            revealed = true;
            drawSrsCard();
          });
        }

        const forgotBtn = body.querySelector('#srs-forgot');
        if (forgotBtn) {
          forgotBtn.addEventListener('click', async () => {
            await this.store.recordSrsReview(item.id, item.phase, false);
            srsReviewedCount += 1;
            idx += 1;
            revealed = false;
            drawSrsCard();
          });
        }

        const remBtn = body.querySelector('#srs-remember');
        if (remBtn) {
          remBtn.addEventListener('click', async () => {
            const r = await this.store.recordSrsReview(item.id, item.phase, true);
            this.toast(`Lịch ôn tiếp theo: sau ${r.nextIntervalDays} ngày`);
            srsReviewedCount += 1;
            idx += 1;
            revealed = false;
            drawSrsCard();
          });
        }
      };

      drawSrsCard();
    };

    const renderStageComplete = (body) => {
      body.innerHTML = `
        <div class="card celebrate-card">
          <div class="celebrate-emoji">🎉</div>
          <h2 style="margin:0 0 6px;">Hoàn thành Ngày ${lesson.day}!</h2>
          <p style="color:var(--text-muted); margin:0 0 16px;">
            Bạn đã học <strong>5 từ mới</strong>, <strong>1 mẫu câu xương sống</strong>, hoàn thành Quiz và ôn <strong>${srsReviewedCount} thẻ SRS</strong>.
          </p>
          <div class="stats-grid" style="text-align:left;">
            <div class="stat-box">
              <div class="stat-val">🔥 ${this.store.getEffectiveStreak()}</div>
              <div class="stat-label">Chuỗi ngày liên tiếp</div>
            </div>
            <div class="stat-box">
              <div class="stat-val">${this.store.done.days.length}/90</div>
              <div class="stat-label">Tiến độ lộ trình</div>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-outline" id="btn-go-roadmap">Xem Lộ trình</button>
            ${
              lesson.day < 90
                ? `<button type="button" class="btn btn-primary" id="btn-next-day">Ngày ${lesson.day + 1} →</button>`
                : ''
            }
          </div>
        </div>
      `;

      body.querySelector('#btn-go-roadmap').addEventListener('click', () => this.switchTab('roadmap'));
      const nextDayBtn = body.querySelector('#btn-next-day');
      if (nextDayBtn) {
        nextDayBtn.addEventListener('click', () => this.openDay(lesson.day + 1));
      }
    };

    renderShell();
  }

  /* ---------------------------------------------------------
     2. WEEKLY REVIEW (Bilingual dialogue + 10-question quiz)
     --------------------------------------------------------- */
  renderWeeklyReview(lesson) {
    let phase = 'dialogue'; // 'dialogue' | 'quiz' | 'done'
    let showVi = true;
    let isPlayingAll = false;
    let finalRes = null;

    const render = () => {
      audioPlayer.stop();
      this.mainEl.innerHTML = `
        <div class="hero-card">
          <div class="hero-meta">
            <span class="tag">Ngày ${lesson.day} · Thứ 7 Ôn tập</span>
            <span class="tag">${this.store.isDayDone(lesson.day) ? '✅ Đã hoàn thành' : '💬 Ôn tuần'}</span>
          </div>
          <h1 class="hero-title">${escapeHtml(lesson.title)}</h1>
          <p class="hero-topic">${escapeHtml(lesson.topic)}</p>
        </div>
        <div id="wr-body"></div>
      `;

      const body = this.mainEl.querySelector('#wr-body');

      if (phase === 'dialogue') {
        const dlg = lesson.dialogue;
        const speakers = [...new Set((dlg.lines || []).map((l) => l.speaker))];
        body.innerHTML = `
          <div class="card">
            <h3 style="margin:0 0 4px;">💬 ${escapeHtml(dlg.title)}</h3>
            <p style="margin:0 0 12px; font-size:13px; color:var(--text-muted);">${escapeHtml(dlg.context)}</p>

            <div class="dialogue-toolbar">
              <button type="button" class="audio-btn" id="dlg-play-all">▶️ Nghe cả đoạn</button>
              <button type="button" class="btn btn-outline btn-sm" id="dlg-toggle-vi">
                ${showVi ? '👁️ Ẩn dịch tiếng Việt' : '👁️ Hiện dịch tiếng Việt'}
              </button>
            </div>

            <div id="dlg-lines">
              ${(dlg.lines || [])
                .map((line, i) => {
                  const isSecond = speakers.indexOf(line.speaker) % 2 === 1;
                  return `
                  <div class="dialogue-line" data-line="${i}">
                    <div class="avatar-circle ${isSecond ? 'alt' : ''}">${escapeHtml(line.speaker.slice(0, 1).toUpperCase())}</div>
                    <div class="dialogue-body">
                      <div class="dialogue-speaker">${escapeHtml(line.speaker)}</div>
                      <p class="dialogue-en">${escapeHtml(line.en)}</p>
                      <p class="dialogue-vi ${showVi ? '' : 'hidden'}">${escapeHtml(line.vi)}</p>
                    </div>
                    <button type="button" class="icon-btn dlg-line-play" data-line="${i}" aria-label="Nghe câu này">🔊</button>
                  </div>
                `;
                })
                .join('')}
            </div>

            <button type="button" class="btn btn-primary btn-block" id="wr-start-quiz" style="margin-top:12px;">
              Làm Quiz tổng hợp 10 câu →
            </button>
          </div>
        `;

        const playAllBtn = body.querySelector('#dlg-play-all');
        const lineEls = Array.from(body.querySelectorAll('.dialogue-line'));

        playAllBtn.addEventListener('click', async () => {
          if (isPlayingAll) {
            audioPlayer.stop();
            isPlayingAll = false;
            playAllBtn.textContent = '▶️ Nghe cả đoạn';
            lineEls.forEach((el) => el.classList.remove('speaking'));
            return;
          }
          isPlayingAll = true;
          playAllBtn.textContent = '⏹️ Dừng nghe';
          const seq = (dlg.lines || []).map((l) => ({
            audio: l.audio ? `./${l.audio}` : '',
            text: l.en,
            voice: l.voice || 'female'
          }));
          await audioPlayer.playSequence(seq, (activeIdx) => {
            lineEls.forEach((el, idx) => el.classList.toggle('speaking', idx === activeIdx));
          });
          isPlayingAll = false;
          playAllBtn.textContent = '▶️ Nghe cả đoạn';
        });

        body.querySelectorAll('.dlg-line-play').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.line);
            const line = dlg.lines[idx];
            lineEls.forEach((el, i) => el.classList.toggle('speaking', i === idx));
            audioPlayer
              .play(line.audio ? `./${line.audio}` : '', line.en, { voice: line.voice || 'female' })
              .then(() => lineEls[idx]?.classList.remove('speaking'));
          });
        });

        body.querySelector('#dlg-toggle-vi').addEventListener('click', () => {
          showVi = !showVi;
          body.querySelectorAll('.dialogue-vi').forEach((p) => p.classList.toggle('hidden', !showVi));
          body.querySelector('#dlg-toggle-vi').textContent = showVi
            ? '👁️ Ẩn dịch tiếng Việt'
            : '👁️ Hiện dịch tiếng Việt';
        });

        body.querySelector('#wr-start-quiz').addEventListener('click', () => {
          audioPlayer.stop();
          phase = 'quiz';
          render();
        });
      } else if (phase === 'quiz') {
        renderQuizRunner(body, lesson.quiz || [], {
          title: `Ôn Tuần ${lesson.week}`,
          onFinish: async (res) => {
            finalRes = res;
            await this.store.completeDay(lesson.day, res.percent);
            this.updateChrome();
            phase = 'done';
            render();
          }
        });
      } else {
        body.innerHTML = `
          <div class="card celebrate-card">
            <div class="celebrate-emoji">🌟</div>
            <h2 style="margin:0 0 6px;">Hoàn thành Ôn tập Tuần ${lesson.week}!</h2>
            <p style="color:var(--text-muted); margin:0 0 16px;">
              Điểm Quiz tổng hợp: <strong>${finalRes.correct}/${finalRes.total} (${finalRes.percent}%)</strong>
            </p>
            <div class="btn-row">
              <button type="button" class="btn btn-outline" id="wr-retry">Làm lại</button>
              <button type="button" class="btn btn-primary" id="wr-next">Ngày ${lesson.day + 1} →</button>
            </div>
          </div>
        `;
        body.querySelector('#wr-retry').addEventListener('click', () => {
          phase = 'dialogue';
          render();
        });
        body.querySelector('#wr-next').addEventListener('click', () => this.openDay(lesson.day + 1));
      }
    };

    render();
  }

  /* ---------------------------------------------------------
     3. REST DAY (SRS Review + Missed Days Catch-up + Keep Streak)
     --------------------------------------------------------- */
  renderRestDay(lesson) {
    const dueEntries = this.store.getDueVocabIds();
    const missedDays = this.store
      .getMissedDays(lesson.day)
      .filter((d) => {
        const l = this.lessonsByDay.get(d);
        return l && l.type !== 'rest';
      })
      .slice(-5);

    const isDone = this.store.isDayDone(lesson.day);

    this.mainEl.innerHTML = `
      <div class="hero-card rest-hero">
        <div class="hero-meta">
          <span class="tag">Ngày ${lesson.day} · Chủ Nhật</span>
          <span class="tag">${isDone ? '✅ Đã giữ chuỗi' : '🌿 Nghỉ ngơi'}</span>
        </div>
        <h1 class="hero-title">${escapeHtml(lesson.title)}</h1>
        <p class="hero-topic">${escapeHtml(lesson.message)}</p>
      </div>

      <div class="card">
        <h3 style="margin:0 0 8px;">🧠 Ôn tập SRS nhẹ nhàng</h3>
        <p style="margin:0 0 12px; font-size:13.5px; color:var(--text-muted);">
          Hiện có <strong>${dueEntries.length} từ</strong> đến hạn ôn lại. Chỉ cần 2 phút để giữ trí nhớ bền vững.
        </p>
        <div id="rest-srs-area">
          ${
            dueEntries.length > 0
              ? `<button type="button" class="btn btn-primary btn-block" id="btn-rest-srs">Ôn ngay ${Math.min(dueEntries.length, 8)} từ đến hạn</button>`
              : `<div class="tag tag-success" style="padding:8px 12px;">✨ Tuyệt vời! Không có từ nào bị tồn đọng hôm nay.</div>`
          }
        </div>
      </div>

      ${
        missedDays.length > 0
          ? `
        <div class="card">
          <h3 style="margin:0 0 6px;">📌 Học bù bài bị lỡ</h3>
          <p style="margin:0 0 10px; font-size:13px; color:var(--text-muted);">Chọn một bài học còn thiếu trước đó nếu bạn rảnh:</p>
          <div class="day-list">
            ${missedDays
              .map((d) => {
                const l = this.lessonsByDay.get(d);
                return `
                <button type="button" class="day-row missed-jump" data-day="${d}">
                  <span class="day-num">N${d}</span>
                  <div class="day-info">
                    <div class="day-name">${escapeHtml(l.title)}</div>
                    <div class="day-type-label">${escapeHtml(TYPE_SHORT[l.type])}</div>
                  </div>
                  <span>→</span>
                </button>
              `;
              })
              .join('')}
          </div>
        </div>
      `
          : ''
      }

      <div class="card">
        <p style="margin:0 0 12px; font-size:13.5px;">💡 ${escapeHtml(lesson.tip)}</p>
        <button type="button" class="btn ${isDone ? 'btn-outline' : 'btn-success'} btn-block" id="btn-rest-checkin">
          ${isDone ? '✅ Đã xác nhận giữ chuỗi hôm nay' : '🔥 Xác nhận giữ chuỗi ngày nghỉ'}
        </button>
      </div>
    `;

    this.mainEl.querySelectorAll('.missed-jump').forEach((btn) => {
      btn.addEventListener('click', () => this.openDay(Number(btn.dataset.day)));
    });

    const srsBtn = this.mainEl.querySelector('#btn-rest-srs');
    if (srsBtn) {
      srsBtn.addEventListener('click', () => {
        const queue = dueEntries
          .slice(0, 8)
          .map((e) => this.vocabById.get(e.id))
          .filter(Boolean);
        this.renderInlineSrsWidget(this.mainEl.querySelector('#rest-srs-area'), queue, () => {
          this.updateChrome();
          this.toast('Đã hoàn thành phiên ôn SRS!');
        });
      });
    }

    this.mainEl.querySelector('#btn-rest-checkin').addEventListener('click', async () => {
      await this.store.completeDay(lesson.day);
      this.updateChrome();
      this.toast(`Đã giữ chuỗi thành công! Streak: ${this.store.getEffectiveStreak()} ngày 🔥`);
      this.renderRestDay(lesson);
    });
  }

  /* ---------------------------------------------------------
     4. MILESTONE TEST (Days 30, 60, 90: 2 Readings + 20 Questions + Badge)
     --------------------------------------------------------- */
  renderMilestone(lesson) {
    let step = 'intro'; // 'intro' | 'reading1' | 'reading2' | 'quiz' | 'result'
    let totalCorrect = 0;
    let totalQuestions = 0;

    const readings = lesson.readings || [];
    const quiz = lesson.quiz || [];
    const hasBadge = this.store.meta.badges.includes(lesson.badge?.id);

    const render = () => {
      audioPlayer.stop();
      this.mainEl.innerHTML = `
        <div class="hero-card milestone-hero">
          <div class="hero-meta">
            <span class="tag">Ngày ${lesson.day} · Kiểm tra Cột mốc</span>
            <span class="tag">${hasBadge ? `${lesson.badge.icon} Đã đạt huy hiệu` : '🏆 Thử thách'}</span>
          </div>
          <h1 class="hero-title">${escapeHtml(lesson.title)}</h1>
          <p class="hero-topic">${escapeHtml(lesson.topic)}</p>
        </div>
        <div id="ms-body"></div>
      `;

      const body = this.mainEl.querySelector('#ms-body');

      if (step === 'intro') {
        body.innerHTML = `
          <div class="card">
            <div style="text-align:center; padding:8px 0 14px;">
              <div style="font-size:48px;">${escapeHtml(lesson.badge?.icon || '🏆')}</div>
              <h3 style="margin:6px 0 4px;">Huy hiệu: ${escapeHtml(lesson.badge?.name)}</h3>
              <p style="margin:0; font-size:13.5px; color:var(--text-muted);">${escapeHtml(lesson.badge?.desc)}</p>
            </div>
            <ul style="font-size:14px; padding-left:20px; margin:0 0 16px;">
              <li><strong>Phần 1:</strong> ${readings.length} đoạn đọc hiểu ngắn (${readings.reduce((s, r) => s + (r.questions?.length || 0), 0)} câu hỏi)</li>
              <li><strong>Phần 2:</strong> ${quiz.length} câu hỏi tổng hợp kiến thức Chặng ${lesson.phase}</li>
              <li><strong>Điều kiện nhận huy hiệu:</strong> Đạt từ <strong>${lesson.passScore || 70}%</strong> trở lên</li>
            </ul>
            <button type="button" class="btn btn-primary btn-block" id="ms-start">
              🚀 Bắt đầu bài kiểm tra tổng kết
            </button>
          </div>
        `;
        body.querySelector('#ms-start').addEventListener('click', () => {
          totalCorrect = 0;
          totalQuestions = 0;
          step = readings.length > 0 ? 'reading1' : 'quiz';
          render();
        });
      } else if (step === 'reading1' || step === 'reading2') {
        const rIdx = step === 'reading1' ? 0 : 1;
        const r = readings[rIdx];
        body.innerHTML = `
          <div class="card">
            <div class="quiz-header">
              <span class="tag tag-warning">Đọc hiểu ${rIdx + 1}/${readings.length}</span>
              <button type="button" class="audio-btn" id="ms-read-audio">🔊 Nghe bài đọc</button>
            </div>
            <h3 style="margin:0 0 10px;">${escapeHtml(r.title)}</h3>
            <div class="reading-box">${escapeHtml(r.text)}</div>
            ${
              r.viSummary
                ? `<details style="font-size:13px; color:var(--text-muted);"><summary style="cursor:pointer; font-weight:600;">💡 Xem tóm tắt tiếng Việt (tùy chọn)</summary><p style="margin:6px 0 0;">${escapeHtml(r.viSummary)}</p></details>`
                : ''
            }
          </div>
          <div id="ms-reading-quiz"></div>
        `;

        body.querySelector('#ms-read-audio').addEventListener('click', () => {
          audioPlayer.play(r.audio ? `./${r.audio}` : '', r.text);
        });

        const rQuestions = (r.questions || []).map((q) => ({ ...q, kind: 'reading' }));
        renderQuizRunner(body.querySelector('#ms-reading-quiz'), rQuestions, {
          title: `Câu hỏi Bài đọc ${rIdx + 1}`,
          onFinish: (res) => {
            totalCorrect += res.correct;
            totalQuestions += res.total;
            if (rIdx + 1 < readings.length) {
              step = 'reading2';
            } else {
              step = 'quiz';
            }
            render();
          }
        });
      } else if (step === 'quiz') {
        renderQuizRunner(body, quiz, {
          title: `Tổng kết Chặng ${lesson.phase}`,
          onFinish: async (res) => {
            totalCorrect += res.correct;
            totalQuestions += res.total;
            const percent = totalQuestions ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
            const passed = percent >= (lesson.passScore || 70);
            await this.store.completeDay(lesson.day, percent, passed ? lesson.badge?.id : null);
            this.updateChrome();
            step = 'result';
            render();
          }
        });
      } else {
        const percent = totalQuestions ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
        const passed = percent >= (lesson.passScore || 70);
        body.innerHTML = `
          <div class="card celebrate-card">
            <div class="celebrate-emoji">${passed ? escapeHtml(lesson.badge?.icon || '🏆') : '📝'}</div>
            <h2 style="margin:0 0 6px;">
              ${passed ? `Chúc mừng! Mở khóa huy hiệu "${escapeHtml(lesson.badge?.name)}"` : 'Cố thêm một chút nữa nhé!'}
            </h2>
            <p style="font-size:15px; margin:0 0 8px;">
              Điểm tổng kết: <strong>${totalCorrect}/${totalQuestions} (${percent}%)</strong>
            </p>
            <p style="color:var(--text-muted); font-size:13.5px; margin:0 0 18px;">
              ${
                passed
                  ? 'Huy hiệu đã được lưu vào Telegram CloudStorage của bạn.'
                  : `Bạn cần tối thiểu ${lesson.passScore || 70}% để mở khóa huy hiệu. Hãy ôn lại và thử lại ngay!`
              }
            </p>
            <div class="btn-row">
              <button type="button" class="btn btn-outline" id="ms-retry">Làm lại bài thi</button>
              ${
                lesson.day < 90
                  ? `<button type="button" class="btn btn-primary" id="ms-next">Sang Ngày ${lesson.day + 1} →</button>`
                  : `<button type="button" class="btn btn-success" id="ms-profile">Xem Huy hiệu 🏆</button>`
              }
            </div>
          </div>
        `;
        body.querySelector('#ms-retry').addEventListener('click', () => {
          step = 'intro';
          render();
        });
        const nextBtn = body.querySelector('#ms-next');
        if (nextBtn) nextBtn.addEventListener('click', () => this.openDay(lesson.day + 1));
        const profBtn = body.querySelector('#ms-profile');
        if (profBtn) profBtn.addEventListener('click', () => this.switchTab('profile'));
      }
    };

    render();
  }

  /* =========================================================
     ROADMAP VIEW (3 Phases · 12 Weeks · 90 Days)
     ========================================================= */
  renderRoadmap() {
    const phases = this.data.phases || [];
    const currentPhaseLessons = this.data.lessons.filter((l) => l.phase === this.selectedPhase);
    const weeksMap = new Map();
    for (const l of currentPhaseLessons) {
      if (!weeksMap.has(l.week)) weeksMap.set(l.week, []);
      weeksMap.get(l.week).push(l);
    }

    const doneCount = this.store.done.days.length;
    const pct = Math.round((doneCount / 90) * 100);
    const activePhaseObj = phases.find((p) => p.id === this.selectedPhase);

    this.mainEl.innerHTML = `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:13px; font-weight:700;">
          <span>Tiến độ tổng thể 90 ngày</span>
          <span style="color:var(--primary)">${doneCount}/90 ngày (${pct}%)</span>
        </div>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>

      <div class="phase-tabs">
        ${phases
          .map(
            (p) => `
          <button type="button" class="phase-tab ${p.id === this.selectedPhase ? 'active' : ''}" data-phase="${p.id}">
            Chặng ${p.id}<br><span style="font-weight:500; font-size:10.5px;">N${p.startDay}–${p.endDay}</span>
          </button>
        `
          )
          .join('')}
      </div>

      ${
        activePhaseObj
          ? `
        <div class="card" style="padding:13px 14px;">
          <div style="font-weight:800; font-size:14.5px;">${escapeHtml(activePhaseObj.badge?.icon || '')} ${escapeHtml(activePhaseObj.title)}</div>
          <div style="font-size:12.5px; color:var(--text-muted); margin-top:2px;">${escapeHtml(activePhaseObj.goal || activePhaseObj.subtitle)}</div>
        </div>
      `
          : ''
      }

      ${Array.from(weeksMap.entries())
        .map(([weekNum, lessons]) => {
          const weekDone = lessons.filter((l) => this.store.isDayDone(l.day)).length;
          return `
          <div class="week-card">
            <div class="week-title">
              <span>Tuần ${weekNum}</span>
              <span class="tag tag-soft">${weekDone}/${lessons.length} ngày</span>
            </div>
            <div class="day-list">
              ${lessons
                .map((l) => {
                  const done = this.store.isDayDone(l.day);
                  const isCur = l.day === this.store.meta.currentDay;
                  return `
                  <button type="button" class="day-row ${done ? 'done' : ''} ${isCur ? 'current' : ''}" data-day="${l.day}">
                    <span class="day-num">${done ? '✓' : `N${l.day}`}</span>
                    <div class="day-info">
                      <div class="day-name">${escapeHtml(l.title)}</div>
                      <div class="day-type-label">${escapeHtml(TYPE_SHORT[l.type])} · ${escapeHtml(l.topic)}</div>
                    </div>
                    <span style="font-size:12px; color:var(--text-muted);">${isCur ? 'Hôm nay' : '→'}</span>
                  </button>
                `;
                })
                .join('')}
            </div>
          </div>
        `;
        })
        .join('')}
    `;

    this.mainEl.querySelectorAll('.phase-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedPhase = Number(btn.dataset.phase);
        this.renderRoadmap();
      });
    });

    this.mainEl.querySelectorAll('.day-row').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.openDay(Number(btn.dataset.day));
      });
    });
  }

  /* =========================================================
     VOCABULARY VAULT & ON-DEMAND SRS
     ========================================================= */
  renderVault() {
    const dueEntries = this.store.getDueVocabIds();
    const srsMap = this.store.getAllSrsMap();
    const learnedCount = Object.keys(srsMap).length;
    const today = getTodayEpochDay();

    const allVocab = Array.from(this.vocabById.values());

    const levelLabel = (state) => {
      if (!state) return '<span class="tag" style="background:var(--border); color:var(--text-muted);">Chưa học</span>';
      const [lvl, dueDay] = state;
      if (dueDay <= today) return '<span class="tag" style="background:var(--danger-soft); color:var(--danger);">Cần ôn</span>';
      if (lvl >= SRS_INTERVALS.length) return '<span class="tag tag-success">Thuộc lòng</span>';
      return `<span class="tag tag-soft">Cấp ${lvl + 1} (${SRS_INTERVALS[lvl]}d)</span>`;
    };

    const renderVaultRows = () => {
      const q = this.vaultQuery.trim().toLowerCase();
      const filtered = allVocab.filter((v) => {
        const state = srsMap[v.id];
        if (this.vaultFilter === 'due') {
          if (!state || state[1] > today) return false;
        } else if (this.vaultFilter === 'learned') {
          if (!state) return false;
        }
        if (!q) return true;
        return (
          v.word.toLowerCase().includes(q) ||
          v.meaning.toLowerCase().includes(q) ||
          (v.collocation || '').toLowerCase().includes(q)
        );
      });

      const listEl = this.mainEl.querySelector('#vault-list');
      if (!listEl) return;
      listEl.innerHTML = `
        ${
          filtered.length === 0
            ? `<div class="card" style="text-align:center; color:var(--text-muted);">Không có từ nào phù hợp bộ lọc.</div>`
            : filtered
                .slice(0, 60)
                .map(
                  (v) => `
              <div class="vocab-row">
                <div style="flex:1; min-width:0;">
                  <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                    <strong style="font-size:15px;">${escapeHtml(v.word)}</strong>
                    <span style="font-size:12px; color:var(--primary);">${escapeHtml(v.ipa)}</span>
                    ${levelLabel(srsMap[v.id])}
                  </div>
                  <div style="font-size:13px; margin-top:2px;">${escapeHtml(v.meaning)}</div>
                  <div style="font-size:12px; color:var(--text-muted);">N${v.day} · 🔗 ${escapeHtml(v.collocation)}</div>
                </div>
                <button type="button" class="icon-btn vault-play" data-vid="${escapeHtml(v.id)}" aria-label="Nghe từ">🔊</button>
              </div>
            `
                )
                .join('')
        }
        ${
          filtered.length > 60
            ? `<p style="text-align:center; font-size:12px; color:var(--text-muted);">Hiển thị 60/${filtered.length} kết quả. Dùng ô tìm kiếm để lọc nhanh hơn.</p>`
            : ''
        }
      `;

      listEl.querySelectorAll('.vault-play').forEach((btn) => {
        btn.addEventListener('click', () => {
          const v = this.vocabById.get(btn.dataset.vid);
          if (v) audioPlayer.play(v.audioWord ? `./${v.audioWord}` : '', v.word);
        });
      });
    };

    this.mainEl.innerHTML = `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <div>
            <div style="font-size:15px; font-weight:800;">Ôn tập ngắt quãng (SRS)</div>
            <div style="font-size:12.5px; color:var(--text-muted);">Đã mở khóa ${learnedCount}/${allVocab.length} từ · ${dueEntries.length} từ đến hạn</div>
          </div>
          ${
            dueEntries.length > 0
              ? `<button type="button" class="btn btn-primary btn-sm" id="vault-start-srs">Ôn ngay (${dueEntries.length})</button>`
              : ''
          }
        </div>
        <div id="vault-srs-runner"></div>
      </div>

      <input type="search" class="search-input" id="vault-search" placeholder="🔍 Tìm từ tiếng Anh, cụm từ hoặc nghĩa tiếng Việt..." value="${escapeHtml(this.vaultQuery)}" />

      <div class="filter-row">
        <button type="button" class="btn btn-sm ${this.vaultFilter === 'due' ? 'btn-primary' : 'btn-outline'}" data-filter="due">Cần ôn (${dueEntries.length})</button>
        <button type="button" class="btn btn-sm ${this.vaultFilter === 'learned' ? 'btn-primary' : 'btn-outline'}" data-filter="learned">Đã học (${learnedCount})</button>
        <button type="button" class="btn btn-sm ${this.vaultFilter === 'all' ? 'btn-primary' : 'btn-outline'}" data-filter="all">Tất cả (${allVocab.length})</button>
      </div>

      <div id="vault-list"></div>
    `;

    renderVaultRows();

    this.mainEl.querySelector('#vault-search').addEventListener('input', (e) => {
      this.vaultQuery = e.target.value;
      renderVaultRows();
    });

    this.mainEl.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.vaultFilter = btn.dataset.filter;
        this.renderVault();
      });
    });

    const startSrsBtn = this.mainEl.querySelector('#vault-start-srs');
    if (startSrsBtn) {
      startSrsBtn.addEventListener('click', () => {
        const queue = dueEntries
          .slice(0, 10)
          .map((e) => this.vocabById.get(e.id))
          .filter(Boolean);
        this.renderInlineSrsWidget(this.mainEl.querySelector('#vault-srs-runner'), queue, () => {
          this.updateChrome();
          this.toast('Đã hoàn thành lượt ôn tập SRS!');
          this.renderVault();
        });
      });
    }
  }

  renderInlineSrsWidget(container, queue, onComplete) {
    let idx = 0;
    let revealed = false;

    const draw = () => {
      if (idx >= queue.length) {
        container.innerHTML = `<div class="tag tag-success" style="padding:8px 12px;">✅ Hoàn thành ${queue.length} thẻ ôn tập!</div>`;
        if (onComplete) onComplete();
        return;
      }
      const item = queue[idx];
      container.innerHTML = `
        <div style="margin-top:10px; padding:14px; border-radius:14px; background:var(--bg); border:1px solid var(--border);">
          <div style="display:flex; justify-content:space-between; font-size:12px; color:var(--text-muted); margin-bottom:8px;">
            <span>Thẻ ${idx + 1}/${queue.length} (Ngày ${item.day})</span>
            <button type="button" class="audio-btn" id="in-srs-play" style="padding:4px 10px; font-size:12px;">🔊 Nghe</button>
          </div>
          <div style="font-size:22px; font-weight:800; text-align:center;">${escapeHtml(item.word)}</div>
          <div style="font-size:13px; color:var(--primary); text-align:center; margin-bottom:10px;">${escapeHtml(item.ipa)}</div>
          ${
            revealed
              ? `
            <div style="padding:10px; background:var(--surface); border-radius:10px; margin-bottom:10px;">
              <div style="font-weight:800; color:var(--primary);">${escapeHtml(item.meaning)}</div>
              <div style="font-size:12.5px; color:var(--accent); font-weight:700;">🔗 ${escapeHtml(item.collocation)}</div>
              <div style="font-size:13px; margin-top:4px;">${escapeHtml(item.example)}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-danger btn-sm" id="in-srs-no">😅 Chưa nhớ</button>
              <button type="button" class="btn btn-success btn-sm" id="in-srs-yes">✅ Đã nhớ</button>
            </div>
          `
              : `<button type="button" class="btn btn-primary btn-sm btn-block" id="in-srs-show">👀 Xem đáp án</button>`
          }
        </div>
      `;

      container.querySelector('#in-srs-play').addEventListener('click', () => {
        audioPlayer.play(item.audioWord ? `./${item.audioWord}` : '', item.word);
      });

      const showBtn = container.querySelector('#in-srs-show');
      if (showBtn) {
        showBtn.addEventListener('click', () => {
          revealed = true;
          draw();
        });
      }

      const noBtn = container.querySelector('#in-srs-no');
      if (noBtn) {
        noBtn.addEventListener('click', async () => {
          await this.store.recordSrsReview(item.id, item.phase, false);
          idx += 1;
          revealed = false;
          draw();
        });
      }

      const yesBtn = container.querySelector('#in-srs-yes');
      if (yesBtn) {
        yesBtn.addEventListener('click', async () => {
          await this.store.recordSrsReview(item.id, item.phase, true);
          idx += 1;
          revealed = false;
          draw();
        });
      }
    };

    draw();
  }

  /* =========================================================
     PROFILE & BADGES VIEW
     ========================================================= */
  renderProfile() {
    const srsMap = this.store.getAllSrsMap();
    const learnedWords = Object.keys(srsMap).length;
    const dueCount = this.store.getDueVocabIds().length;
    const phases = this.data.phases || [];
    const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
    const displayName = tgUser ? [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') : 'Học viên English 90';

    this.mainEl.innerHTML = `
      <div class="card">
        <div style="display:flex; align-items:center; gap:12px;">
          <div class="avatar-circle" style="width:46px; height:46px; font-size:18px;">
            ${escapeHtml(displayName.slice(0, 1).toUpperCase())}
          </div>
          <div>
            <div style="font-size:16px; font-weight:800;">${escapeHtml(displayName)}</div>
            <div style="font-size:12.5px; color:var(--text-muted);">
              Mục tiêu: A1+/A2 → B1 · Ngày hiện tại: <strong>Ngày ${this.store.meta.currentDay}</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-box">
          <div class="stat-val">🔥 ${this.store.getEffectiveStreak()}</div>
          <div class="stat-label">Streak hiện tại</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">${this.store.done.days.length}/90</div>
          <div class="stat-label">Ngày đã hoàn thành</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">${learnedWords}</div>
          <div class="stat-label">Từ đã đưa vào SRS</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">${dueCount}</div>
          <div class="stat-label">Từ đến hạn ôn</div>
        </div>
      </div>

      <div class="card">
        <h3 style="margin:0 0 12px; font-size:15px;">🏆 Huy hiệu hoàn thành chặng</h3>
        <div class="badge-grid">
          ${phases
            .map((p) => {
              const earned = this.store.meta.badges.includes(p.badge?.id);
              return `
              <div class="badge-card ${earned ? '' : 'locked'}">
                <div class="badge-icon">${escapeHtml(p.badge?.icon || '🏅')}</div>
                <div class="badge-name">${escapeHtml(p.badge?.name || `Chặng ${p.id}`)}</div>
                <div style="font-size:10.5px; color:var(--text-muted); margin-top:3px;">
                  ${earned ? 'Đã đạt ✓' : `Ngày ${p.endDay}`}
                </div>
              </div>
            `;
            })
            .join('')}
        </div>
      </div>

      <div class="card">
        <h3 style="margin:0 0 10px; font-size:15px;">⚙️ Tùy chỉnh & Sao lưu</h3>
        <div style="display:flex; flex-direction:column; gap:9px;">
          <button type="button" class="btn btn-outline btn-block" id="btn-toggle-dark">
            ${document.documentElement.classList.contains('dark') ? '☀️ Chuyển giao diện Sáng' : '🌙 Chuyển giao diện Tối'}
          </button>
          <button type="button" class="btn btn-outline btn-block" id="btn-export">
            📤 Sao chép dữ liệu tiến độ (JSON)
          </button>
          <button type="button" class="btn btn-outline btn-block" id="btn-import">
            📥 Khôi phục tiến độ từ JSON
          </button>
          <button type="button" class="btn btn-outline btn-block" id="btn-reset" style="color:var(--danger); border-color:var(--danger-soft);">
            🗑️ Đặt lại toàn bộ tiến độ học
          </button>
        </div>
      </div>
    `;

    this.mainEl.querySelector('#btn-toggle-dark').addEventListener('click', async () => {
      const dark = document.documentElement.classList.toggle('dark');
      this.store.meta.dark = dark;
      await this.store.saveMeta();
      this.renderProfile();
    });

    this.mainEl.querySelector('#btn-export').addEventListener('click', async () => {
      const dataStr = this.store.exportJSON();
      try {
        await navigator.clipboard.writeText(dataStr);
        this.toast('Đã sao chép tiến độ JSON vào clipboard!');
      } catch (_) {
        this.toast('Đã xuất tiến độ (xem trong console).');
        console.log(dataStr);
      }
    });

    this.mainEl.querySelector('#btn-import').addEventListener('click', async () => {
      const raw = window.prompt('Dán chuỗi JSON tiến độ đã sao lưu vào đây:');
      if (!raw || !raw.trim()) return;
      try {
        await this.store.importJSON(raw.trim());
        this.updateChrome();
        this.toast('Khôi phục tiến độ thành công!');
        this.renderProfile();
      } catch (_) {
        this.toast('Chuỗi JSON không hợp lệ, vui lòng kiểm tra lại.');
      }
    });

    this.mainEl.querySelector('#btn-reset').addEventListener('click', async () => {
      if (window.confirm('Bạn có chắc muốn xóa toàn bộ tiến độ và streak hiện tại?')) {
        await this.store.resetAll();
        this.updateChrome();
        this.toast('Đã đặt lại tiến độ học.');
        this.renderProfile();
      }
    });
  }
}

const app = new English90App();
app.init();

import { audioPlayer } from './audio.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function haptic(type) {
  try {
    const hf = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.HapticFeedback;
    if (!hf) return;
    if (type === 'success' || type === 'error' || type === 'warning') {
      hf.notificationOccurred(type);
    } else {
      hf.impactOccurred('light');
    }
  } catch (_) {}
}

function shuffleWords(words) {
  const arr = words.map((w, idx) => ({ w, idx }));
  if (arr.length <= 1) return arr;
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Avoid exact same order as answer if possible
  const same = arr.every((item, i) => item.idx === i);
  if (same && arr.length >= 2) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

const LETTERS = ['A', 'B', 'C', 'D'];
const KIND_LABEL = {
  fill: 'Điền từ',
  listen: 'Nghe hiểu',
  order: 'Sắp xếp câu',
  reading: 'Đọc hiểu'
};

/**
 * Mounts an interactive sequential quiz inside `container`.
 * Calls `onFinish({ correct, total, percent })` when user completes all questions.
 */
export function renderQuizRunner(container, questions, { title = 'Luyện tập nhanh', onFinish, onProgress }) {
  let index = 0;
  let correctCount = 0;

  function renderQuestion() {
    audioPlayer.stop();
    const q = questions[index];
    if (!q) {
      const percent = questions.length ? Math.round((correctCount / questions.length) * 100) : 100;
      if (onFinish) onFinish({ correct: correctCount, total: questions.length, percent });
      return;
    }

    if (onProgress) onProgress(index, questions.length);

    const kind = q.kind || 'fill';
    const progressPct = Math.round((index / questions.length) * 100);

    container.innerHTML = `
      <div class="card">
        <div class="quiz-header">
          <span class="tag tag-soft">${escapeHtml(title)} · Câu ${index + 1}/${questions.length}</span>
          <span class="tag tag-accent">${escapeHtml(KIND_LABEL[kind] || 'Quiz')}</span>
        </div>
        <div class="progress-bar"><div class="progress-fill" style="width:${progressPct}%"></div></div>
        <p class="quiz-prompt">${escapeHtml(q.prompt)}</p>
        <div id="quiz-body"></div>
        <div id="quiz-feedback" class="quiz-feedback hidden"></div>
        <button id="quiz-next" class="btn btn-primary btn-block hidden">
          ${index + 1 < questions.length ? 'Câu tiếp theo →' : 'Hoàn thành bài kiểm tra ✓'}
        </button>
      </div>
    `;

    const bodyEl = container.querySelector('#quiz-body');
    const feedbackEl = container.querySelector('#quiz-feedback');
    const nextBtn = container.querySelector('#quiz-next');

    nextBtn.addEventListener('click', () => {
      index += 1;
      renderQuestion();
    });

    const showFeedback = (isOk, extraHtml = '') => {
      if (isOk) {
        correctCount += 1;
        haptic('success');
      } else {
        haptic('error');
      }
      feedbackEl.className = `quiz-feedback ${isOk ? 'ok' : 'err'}`;
      feedbackEl.innerHTML = `
        <strong>${isOk ? '✅ Chính xác!' : '❌ Chưa đúng rồi.'}</strong>
        ${extraHtml}
        ${q.explain ? `<div style="margin-top:4px">${escapeHtml(q.explain)}</div>` : ''}
      `;
      feedbackEl.classList.remove('hidden');
      nextBtn.classList.remove('hidden');
    };

    if (kind === 'fill' || kind === 'listen' || kind === 'reading') {
      let listenHtml = '';
      if (kind === 'listen') {
        listenHtml = `
          <div style="display:flex; gap:8px; margin-bottom:14px; flex-wrap:wrap;">
            <button type="button" class="audio-btn" id="q-play-btn">🔊 Nghe audio</button>
            <button type="button" class="audio-btn" id="q-slow-btn">🐢 Nghe chậm (0.8x)</button>
          </div>
        `;
      }

      const optsHtml = (q.options || [])
        .map(
          (opt, i) => `
          <button type="button" class="quiz-opt" data-idx="${i}">
            <span class="opt-letter">${LETTERS[i] || i + 1}</span>
            <span>${escapeHtml(opt)}</span>
          </button>
        `
        )
        .join('');

      bodyEl.innerHTML = `${listenHtml}<div class="quiz-options">${optsHtml}</div>`;

      if (kind === 'listen') {
        const playFn = (rate) => audioPlayer.play(q.audio ? `./${q.audio}` : '', q.audioText || '', { rate });
        bodyEl.querySelector('#q-play-btn').addEventListener('click', () => playFn(audioPlayer.rate));
        bodyEl.querySelector('#q-slow-btn').addEventListener('click', () => playFn(0.8));
      }

      const optBtns = Array.from(bodyEl.querySelectorAll('.quiz-opt'));
      let answered = false;

      optBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const chosen = Number(btn.dataset.idx);
          const isOk = chosen === q.answer;
          optBtns.forEach((b, i) => {
            b.disabled = true;
            if (i === q.answer) b.classList.add('correct');
            else if (i === chosen && !isOk) b.classList.add('wrong');
          });
          const transcriptHtml =
            kind === 'listen' && q.audioText
              ? `<div style="margin-top:4px; font-style:italic;">🎧 "${escapeHtml(q.audioText)}"</div>`
              : '';
          showFeedback(isOk, transcriptHtml);
        });
      });
    } else if (kind === 'order') {
      const bank = shuffleWords(q.words || []);
      const placed = []; // indices into `bank`
      let checked = false;

      bodyEl.innerHTML = `
        <div class="order-zone" id="order-zone">
          <span style="font-size:12px; color:var(--text-muted)">Chạm vào các từ bên dưới để ghép thành câu...</span>
        </div>
        <div class="word-bank" id="word-bank"></div>
        <div class="btn-row" id="order-actions">
          <button type="button" class="btn btn-outline btn-sm" id="order-reset">↺ Xóa ghép lại</button>
          <button type="button" class="btn btn-primary btn-sm" id="order-check" disabled>Kiểm tra ✓</button>
        </div>
      `;

      const zoneEl = bodyEl.querySelector('#order-zone');
      const bankEl = bodyEl.querySelector('#word-bank');
      const resetBtn = bodyEl.querySelector('#order-reset');
      const checkBtn = bodyEl.querySelector('#order-check');
      const actionsEl = bodyEl.querySelector('#order-actions');

      function redrawOrder() {
        if (placed.length === 0) {
          zoneEl.innerHTML = `<span style="font-size:12px; color:var(--text-muted)">Chạm vào các từ bên dưới để ghép thành câu...</span>`;
        } else {
          zoneEl.innerHTML = placed
            .map(
              (bankIdx, pos) =>
                `<button type="button" class="word-chip placed" data-pos="${pos}" ${checked ? 'disabled' : ''}>${escapeHtml(bank[bankIdx].w)}</button>`
            )
            .join('');
          if (!checked) {
            zoneEl.querySelectorAll('.word-chip').forEach((chip) => {
              chip.addEventListener('click', () => {
                haptic('light');
                placed.splice(Number(chip.dataset.pos), 1);
                redrawOrder();
              });
            });
          }
        }

        bankEl.innerHTML = bank
          .map(
            (item, bIdx) =>
              `<button type="button" class="word-chip ${placed.includes(bIdx) ? 'used' : ''}" data-bidx="${bIdx}" ${checked ? 'disabled' : ''}>${escapeHtml(item.w)}</button>`
          )
          .join('');

        if (!checked) {
          bankEl.querySelectorAll('.word-chip:not(.used)').forEach((chip) => {
            chip.addEventListener('click', () => {
              haptic('light');
              placed.push(Number(chip.dataset.bidx));
              redrawOrder();
            });
          });
        }

        checkBtn.disabled = placed.length !== bank.length || checked;
      }

      resetBtn.addEventListener('click', () => {
        if (checked) return;
        placed.length = 0;
        redrawOrder();
      });

      checkBtn.addEventListener('click', () => {
        if (checked) return;
        checked = true;
        const userSentence = placed.map((bIdx) => bank[bIdx].w).join(' ').trim();
        const expected = (q.answerText || (q.words || []).join(' ')).trim();
        const normalize = (s) => s.replace(/\s+/g, ' ').trim().toLowerCase();
        const isOk = normalize(userSentence) === normalize(expected);
        zoneEl.classList.add(isOk ? 'correct' : 'wrong');
        actionsEl.classList.add('hidden');
        redrawOrder();
        const extra = !isOk
          ? `<div style="margin-top:4px;">Đáp án đúng: <strong>${escapeHtml(expected)}</strong></div>`
          : '';
        showFeedback(isOk, extra);
      });

      redrawOrder();
    }
  }

  renderQuestion();
}

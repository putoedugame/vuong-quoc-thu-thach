/* =========================================================
   VQTT - Main Application Controller & Screen Router
   ========================================================= */
window.VQTT = window.VQTT || {};

(function (ns) {
  let activeGame = null;
  let currentScreen = 'home';

  function showScreen(id) {
    if (currentScreen === 'game' && id !== 'game' && activeGame) {
      activeGame.destroy();
      activeGame = null;
    }
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const target = document.getElementById('screen-' + id);
    if (target) target.classList.add('active');
    currentScreen = id;
    syncSoundButtons();

    if (id === 'modes') renderModesScreen();
    if (id === 'data') renderDataScreen();
    if (id === 'map') renderMapScreen();
  }

  function syncSoundButtons() {
    const on = ns.State.data.settings.music || ns.State.data.settings.soundEffects;
    document.querySelectorAll('[data-action="toggle-sound"]').forEach(btn => {
      btn.innerHTML = on ? '🔊 Âm thanh' : '🔇 Tắt tiếng';
      btn.title = on ? 'Nhấn để tắt âm thanh' : 'Nhấn để bật âm thanh';
    });
  }

  function toggleFullscreen() {
    ns.Audio.play('click');
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        ns.UI.toast('Trình duyệt không cho phép bật toàn màn hình tự động.', 'warn');
      });
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  // ---- HOME ----
  function initHome() {
    const saved = ns.State.peekSaved();
    const banner = document.getElementById('restore-banner');
    if (saved && banner) {
      const stCount = saved.parsed.students.length;
      const modeName = ns.State.MODES[saved.parsed.mode]?.short || 'Trắc nghiệm';
      banner.classList.remove('hidden');
      banner.querySelector('#restore-text').textContent =
        saved.hasProgress
          ? `Tìm thấy phiên chơi chưa kết thúc (${stCount} học sinh • ${modeName}).`
          : `Tìm thấy bộ dữ liệu đã lưu (${stCount} học sinh • ${modeName}).`;
      banner.querySelector('[data-action="restore-session"]').onclick = () => {
        ns.Audio.unlock();
        ns.State.loadFromObject(saved.parsed);
        ns.UI.toast('Đã khôi phục dữ liệu gần nhất!', 'success');
        if (saved.hasProgress && saved.parsed.currentGame && ns.Games[saved.parsed.currentGame]) {
          startGame(saved.parsed.currentGame);
        } else {
          showScreen('map');
        }
      };
      banner.querySelector('[data-action="dismiss-restore"]').onclick = () => {
        banner.classList.add('hidden');
      };
    }
  }

  // ---- MODES ----
  function renderModesScreen() {
    const grid = document.getElementById('modes-grid');
    const curMode = ns.State.data.mode;
    grid.innerHTML = ['call-name', 'quiz', 'essay'].map(mid => {
      const m = ns.State.MODES[mid];
      const req = mid === 'call-name'
        ? 'Cần: Danh sách học sinh'
        : (mid === 'quiz' ? 'Cần: Học sinh + Câu hỏi A/B/C/D' : 'Cần: Học sinh + Câu hỏi tự luận');
      return `
        <button class="mode-portal mode-${mid} ${curMode === mid ? 'is-selected' : ''}" data-mode="${mid}" type="button">
          <img class="mode-portal-art" src="assets/images/modes/portal-${mid}.png" alt="" aria-hidden="true" draggable="false" />
          <div class="mode-portal-content">
            <div class="mode-portal-title">${m.label}</div>
            <div class="mode-portal-desc">${m.desc}</div>
            <div class="mode-req-pill">${req}</div>
          </div>
          <span class="btn-3d btn-gold mode-portal-cta">CHỌN CHẾ ĐỘ ➜</span>
        </button>`;
    }).join('');

    grid.querySelectorAll('.mode-portal').forEach(btn => {
      btn.onclick = () => {
        ns.Audio.unlock();
        ns.Audio.play('click');
        ns.State.data.mode = btn.dataset.mode;
        ns.State.save();
        showScreen('data');
      };
    });
  }

  // ---- DATA PREP SCREEN ----
  function renderDataScreen() {
    const mode = ns.State.data.mode;
    const modeMeta = ns.State.MODES[mode];
    const badge = document.getElementById('data-mode-badge');
    badge.className = 'pill ' + modeMeta.pillClass;
    badge.textContent = modeMeta.icon + ' ' + modeMeta.label;

    const grid = document.getElementById('data-grid');
    const qCard = document.getElementById('data-questions-card');
    const addQBtn = document.getElementById('btn-open-add-q');
    const showQ = mode !== 'call-name';
    qCard.classList.toggle('hidden', !showQ);
    addQBtn.classList.toggle('hidden', !showQ);
    grid.classList.toggle('single-col', !showQ);

    document.getElementById('chk-shuffle-q').checked = !!ns.State.data.settings.shuffleQuestions;
    document.getElementById('chk-repeat-q').checked = !!ns.State.data.settings.allowRepeatQuestions;

    renderStudentList();
    if (showQ) renderQuestionList();
  }

  function renderStudentList() {
    const list = ns.State.data.students;
    document.getElementById('student-count').textContent = list.length;
    const box = document.getElementById('student-list');
    if (!list.length) {
      box.innerHTML = `<div style="padding:26px 12px;text-align:center;color:#DDD6FE;font-weight:700;">Chưa có học sinh nào. Thêm tên ở ô bên trên hoặc bấm “Tải file Excel / Word”.</div>`;
      return;
    }
    box.innerHTML = list.map((st, i) => `
      <div class="student-row">
        <div class="row-idx">${i + 1}</div>
        <div class="row-main">
          <div class="row-title">${ns.UI.esc(st.name)}</div>
          ${st.group ? `<div class="row-meta">${ns.UI.esc(st.group)}</div>` : ''}
        </div>
        <div class="row-actions">
          <button class="mini-act-btn" data-edit-st="${st.id}" title="Sửa tên">✏️ Sửa</button>
          <button class="mini-act-btn del" data-del-st="${st.id}" title="Xóa học sinh">🗑</button>
        </div>
      </div>`).join('');

    box.querySelectorAll('[data-edit-st]').forEach(btn => {
      btn.onclick = () => {
        const st = ns.State.getStudentById(btn.dataset.editSt);
        if (!st) return;
        const root = document.getElementById('modal-root');
        const bd = document.createElement('div');
        bd.className = 'modal-backdrop';
        bd.innerHTML = `
          <div class="modal-box narrow fantasy-panel">
            <div class="modal-header"><div class="modal-title">✏️ SỬA HỌC SINH</div></div>
            <div class="modal-body" style="display:flex;flex-direction:column;gap:10px;">
              <div><label class="field-label">Tên học sinh *</label><input id="ed-name" class="input-box" value="${ns.UI.esc(st.name)}"></div>
              <div><label class="field-label">Nhóm / Tổ</label><input id="ed-grp" class="input-box" value="${ns.UI.esc(st.group || '')}"></div>
            </div>
            <div class="modal-footer">
              <button class="btn-3d btn-glass" data-act="cancel">Hủy</button>
              <button class="btn-3d btn-green" data-act="save">Lưu</button>
            </div>
          </div>`;
        bd.querySelector('[data-act="cancel"]').onclick = () => bd.remove();
        bd.querySelector('[data-act="save"]').onclick = () => {
          const r = ns.DataManager.updateStudent(st.id, bd.querySelector('#ed-name').value, bd.querySelector('#ed-grp').value);
          if (!r.ok) { ns.UI.toast(r.error, 'error'); return; }
          ns.State.save();
          renderStudentList();
          bd.remove();
        };
        root.appendChild(bd);
      };
    });

    box.querySelectorAll('[data-del-st]').forEach(btn => {
      btn.onclick = async () => {
        const st = ns.State.getStudentById(btn.dataset.delSt);
        if (!st) return;
        const ok = await ns.UI.confirm('Xóa học sinh', `Bạn có chắc muốn xóa "${st.name}" khỏi danh sách?`, 'Xóa');
        if (!ok) return;
        ns.DataManager.deleteStudent(st.id);
        ns.State.save();
        renderStudentList();
        ns.UI.toast('Đã xóa học sinh.', 'success');
      };
    });
  }

  function renderQuestionList() {
    const mode = ns.State.data.mode;
    const isQuiz = mode === 'quiz';
    const bank = isQuiz ? ns.State.data.questions.quiz : ns.State.data.questions.essay;
    document.getElementById('q-panel-title').textContent = isQuiz ? '📘 CÂU HỎI TRẮC NGHIỆM' : '💬 CÂU HỎI TỰ LUẬN';
    document.getElementById('question-count').textContent = bank.length;

    const box = document.getElementById('question-list');
    if (!bank.length) {
      box.innerHTML = `<div style="padding:26px 12px;text-align:center;color:#DDD6FE;font-weight:700;">Chưa có câu hỏi nào. Nhấn “THÊM CÂU HỎI” hoặc tải file Excel / Word.</div>`;
      return;
    }
    box.innerHTML = bank.map((q, i) => `
      <div class="question-row">
        <div class="row-idx" style="background:${isQuiz ? '#2DD4BF' : '#C084FC'};color:#1E1B4B;">${i + 1}</div>
        <div class="row-main">
          <div class="row-title">${ns.UI.esc(q.text)}</div>
          ${isQuiz
            ? `<div class="row-meta">A: ${ns.UI.esc(q.options.A)} | B: ${ns.UI.esc(q.options.B)} | C: ${ns.UI.esc(q.options.C)} | D: ${ns.UI.esc(q.options.D)} • <strong style="color:#86EFAC;">Đúng: ${q.correctAnswer}</strong></div>`
            : `<div class="row-meta">${q.hint ? 'Gợi ý: ' + ns.UI.esc(q.hint) : 'Không có gợi ý'}</div>`}
        </div>
        <div class="row-actions">
          <button class="mini-act-btn" data-edit-q="${q.id}">✏️</button>
          <button class="mini-act-btn del" data-del-q="${q.id}">🗑</button>
        </div>
      </div>`).join('');

    box.querySelectorAll('[data-edit-q]').forEach(btn => {
      btn.onclick = () => {
        const q = bank.find(x => x.id === btn.dataset.editQ);
        if (!q) return;
        ns.UI.showQuestionEditor(isQuiz ? 'quiz' : 'essay', q, (payload) => {
          const r = isQuiz
            ? ns.DataManager.updateQuizQuestion(q.id, payload)
            : ns.DataManager.updateEssayQuestion(q.id, payload);
          if (r.ok) { ns.State.save(); renderQuestionList(); ns.UI.toast('Đã cập nhật câu hỏi!', 'success'); }
          return r;
        });
      };
    });

    box.querySelectorAll('[data-del-q]').forEach(btn => {
      btn.onclick = async () => {
        const ok = await ns.UI.confirm('Xóa câu hỏi', 'Bạn có chắc muốn xóa câu hỏi này?', 'Xóa');
        if (!ok) return;
        ns.DataManager.deleteQuestion(isQuiz ? 'quiz' : 'essay', btn.dataset.delQ);
        ns.State.save();
        renderQuestionList();
      };
    });
  }

  function bindDataEvents() {
    const addName = document.getElementById('inp-student-name');
    const addGrp = document.getElementById('inp-student-group');
    const doAddStudent = () => {
      const r = ns.DataManager.addStudent(addName.value, addGrp.value);
      if (!r.ok) { ns.UI.toast(r.error, 'warn'); addName.focus(); return; }
      addName.value = ''; addGrp.value = '';
      addName.focus();
      ns.State.save();
      renderStudentList();
      ns.Audio.play('click');
      ns.UI.toast('Đã thêm học sinh: ' + r.item.name, 'success');
    };
    document.getElementById('btn-add-student').onclick = doAddStudent;
    addName.addEventListener('keydown', e => { if (e.key === 'Enter') doAddStudent(); });

    // Bulk paste modal
    document.getElementById('btn-bulk-students').onclick = () => {
      const root = document.getElementById('modal-root');
      const bd = document.createElement('div');
      bd.className = 'modal-backdrop';
      bd.innerHTML = `
        <div class="modal-box fantasy-panel">
          <div class="modal-header"><div class="modal-title">📋 DÁN NHANH DANH SÁCH HỌC SINH</div></div>
          <div class="modal-body">
            <p style="font-size:0.9rem;color:#DDD6FE;margin-bottom:8px;">Mỗi dòng một tên học sinh (tự động loại bỏ số thứ tự ở đầu dòng nếu có):</p>
            <textarea id="bulk-txt" class="input-box" rows="9" placeholder="Nguyễn Minh An&#10;Trần Gia Bảo&#10;Lê Hoàng Chi"></textarea>
          </div>
          <div class="modal-footer">
            <button class="btn-3d btn-glass" data-act="cancel">Hủy</button>
            <button class="btn-3d btn-green" data-act="add">Thêm vào danh sách</button>
          </div>
        </div>`;
      bd.querySelector('[data-act="cancel"]').onclick = () => bd.remove();
      bd.querySelector('[data-act="add"]').onclick = () => {
        const r = ns.DataManager.addStudentsBulk(bd.querySelector('#bulk-txt').value);
        if (!r.ok) { ns.UI.toast(r.error, 'warn'); return; }
        ns.State.save();
        renderStudentList();
        ns.UI.toast(`Đã thêm ${r.count} học sinh!`, 'success');
        bd.remove();
      };
      root.appendChild(bd);
    };

    document.getElementById('btn-clear-students').onclick = async () => {
      if (!ns.State.data.students.length) return;
      const ok = await ns.UI.confirm('Xóa toàn bộ học sinh', 'Toàn bộ danh sách học sinh và tiến độ lượt chơi sẽ được xóa. Tiếp tục?', 'Xóa hết');
      if (!ok) return;
      ns.DataManager.clearAllStudents();
      renderStudentList();
      ns.UI.toast('Đã xóa toàn bộ danh sách học sinh.', 'warn');
    };

    document.getElementById('btn-open-add-q').onclick = () => {
      const type = ns.State.data.mode === 'essay' ? 'essay' : 'quiz';
      ns.UI.showQuestionEditor(type, null, (payload) => {
        const r = type === 'quiz'
          ? ns.DataManager.addQuizQuestion(payload)
          : ns.DataManager.addEssayQuestion(payload);
        if (r.ok) { ns.State.save(); renderQuestionList(); ns.UI.toast('Đã thêm câu hỏi mới!', 'success'); }
        return r;
      });
    };

    document.getElementById('btn-clear-q').onclick = async () => {
      const type = ns.State.data.mode === 'essay' ? 'essay' : 'quiz';
      if (!ns.State.data.questions[type].length) return;
      const ok = await ns.UI.confirm('Xóa toàn bộ câu hỏi', 'Bạn có chắc muốn xóa tất cả câu hỏi của chế độ này?', 'Xóa hết');
      if (!ok) return;
      ns.DataManager.clearQuestions(type);
      ns.State.save();
      renderQuestionList();
      ns.UI.toast('Đã xóa toàn bộ câu hỏi.', 'warn');
    };

    document.getElementById('chk-shuffle-q').onchange = (e) => {
      ns.State.data.settings.shuffleQuestions = e.target.checked;
      ns.State.save();
    };
    document.getElementById('chk-repeat-q').onchange = (e) => {
      ns.State.data.settings.allowRepeatQuestions = e.target.checked;
      ns.State.save();
    };

    // File Import handlers
    const fileImp = document.getElementById('file-import-input');
    const jsonImp = document.getElementById('file-json-input');

    document.getElementById('btn-import-excel').onclick = () => {
      fileImp.accept = '.xlsx,.xls,.csv';
      fileImp.value = '';
      fileImp.click();
    };
    document.getElementById('btn-import-word').onclick = () => {
      fileImp.accept = '.docx,.doc,.txt';
      fileImp.value = '';
      fileImp.click();
    };

    fileImp.onchange = async () => {
      const file = fileImp.files?.[0];
      if (!file) return;
      try {
        const parsed = await ns.ImportExport.readFile(file);
        ns.UI.showImportPreview(parsed, file.name, (edited, replace) => {
          if (edited.students.length) {
            if (replace) ns.State.data.students = [];
            edited.students.forEach(s => {
              ns.State.data.students.push({ id: ns.State.uid('st'), name: s.name.trim(), group: (s.group || '').trim() });
            });
            ns.State.resetAllSessions();
          }
          if (edited.quiz.length) {
            if (replace) ns.State.data.questions.quiz = [];
            edited.quiz.forEach(q => {
              ns.State.data.questions.quiz.push({
                id: ns.State.uid('q'), type: 'quiz', text: q.text.trim(),
                options: { A: q.A.trim(), B: q.B.trim(), C: q.C.trim(), D: q.D.trim() },
                correctAnswer: q.correctAnswer.trim().toUpperCase(),
                explanation: (q.explanation || '').trim()
              });
            });
          }
          if (edited.essay.length) {
            if (replace) ns.State.data.questions.essay = [];
            edited.essay.forEach(e => {
              ns.State.data.questions.essay.push({
                id: ns.State.uid('e'), type: 'essay', text: e.text.trim(), hint: (e.hint || '').trim()
              });
            });
          }
          ns.State.save();
          renderDataScreen();
          ns.UI.toast(`Đã nhập thành công từ "${file.name}"!`, 'success');
        });
      } catch (err) {
        ns.UI.toast(err.message || 'Lỗi đọc tệp!', 'error');
      }
    };

    document.getElementById('btn-export-json').onclick = () => {
      ns.ImportExport.exportJson();
      ns.UI.toast('Đã tải xuống tệp sao lưu JSON!', 'success');
    };
    document.getElementById('btn-import-json').onclick = () => {
      jsonImp.value = '';
      jsonImp.click();
    };
    jsonImp.onchange = async () => {
      const f = jsonImp.files?.[0];
      if (!f) return;
      try {
        await ns.ImportExport.importJson(f);
        renderDataScreen();
        ns.UI.toast('Đã khôi phục dữ liệu JSON thành công!', 'success');
      } catch (err) {
        ns.UI.toast(err.message || 'Tệp JSON không hợp lệ!', 'error');
      }
    };

    document.getElementById('btn-load-sample').onclick = async () => {
      const ok = await ns.UI.confirm('Nạp dữ liệu mẫu', 'Thao tác này sẽ nạp lại 12 học sinh, 12 câu trắc nghiệm và 6 câu tự luận mẫu. Tiếp tục?', 'Nạp mẫu');
      if (!ok) return;
      ns.DataManager.loadDefaultSample();
      renderDataScreen();
      ns.UI.toast('Đã nạp dữ liệu mẫu sẵn sàng chơi!', 'success');
    };

    document.getElementById('btn-save-data').onclick = () => {
      ns.State.save();
      ns.Audio.play('correct');
      ns.UI.toast('Đã lưu dữ liệu cục bộ trên trình duyệt!', 'success');
    };

    document.getElementById('btn-continue-map').onclick = () => {
      const v = ns.DataManager.validateBeforePlay(ns.State.data.mode);
      if (!v.ok) { ns.UI.toast(v.message, 'error'); return; }
      ns.State.save();
      ns.Audio.play('click');
      showScreen('map');
    };
  }

  // ---- WORLD MAP ----
  function renderMapScreen() {
    const mode = ns.State.data.mode;
    const modeMeta = ns.State.MODES[mode];
    const badge = document.getElementById('map-mode-badge');
    badge.className = 'pill ' + modeMeta.pillClass;
    badge.textContent = modeMeta.icon + ' ' + modeMeta.label;
    document.getElementById('map-student-badge').textContent = `👥 ${ns.State.data.students.length} học sinh`;

    const grid = document.getElementById('map-grid');
    const total = ns.State.data.students.length;
    grid.innerHTML = ns.State.GAMES.map(g => {
      const se = ns.State.getSession(g.id);
      const used = se.usedStudentIds.length;
      const statusCls = used === 0 ? '' : (used >= total && total > 0 ? 'done' : 'playing');
      const statusTxt = used === 0 ? 'Chưa chơi' : (used >= total && total > 0 ? '✓ Hoàn thành' : `Đang chơi ${used}/${total}`);
      return `
        <div class="map-card">
          <div class="map-thumb-wrap">
            <img src="${g.thumb}" alt="${g.name}">
            <span class="map-status-badge ${statusCls}">${statusTxt}</span>
          </div>
          <div class="map-card-body">
            <div class="map-card-title">${g.name}</div>
            <div class="map-card-zone">${g.zone}</div>
            <button class="btn-3d btn-gold btn-sm" data-play-game="${g.id}" style="width:100%;">🎮 VÀO CHƠI</button>
          </div>
        </div>`;
    }).join('');

    grid.querySelectorAll('[data-play-game]').forEach(btn => {
      btn.onclick = () => {
        ns.Audio.unlock();
        ns.Audio.play('click');
        startGame(btn.dataset.playGame);
      };
    });
  }

  // ---- GAME LAUNCHER ----
  function startGame(gameId) {
    const v = ns.DataManager.validateBeforePlay(ns.State.data.mode);
    if (!v.ok) {
      ns.UI.toast(v.message, 'error');
      showScreen('data');
      return;
    }
    const meta = ns.State.GAMES.find(g => g.id === gameId);
    const game = ns.Games[gameId];
    if (!meta || !game) return;

    ns.State.data.currentGame = gameId;
    ns.State.save();
    showScreen('game');

    document.getElementById('hud-game-name').textContent = meta.name;
    const modeMeta = ns.State.MODES[ns.State.data.mode];
    const mb = document.getElementById('hud-mode-badge');
    mb.className = 'pill ' + modeMeta.pillClass;
    mb.textContent = modeMeta.short;

    const stage = document.getElementById('game-stage');
    const randBtn = document.getElementById('btn-pick-random');

    const updateHud = () => {
      const se = ns.State.getSession(gameId);
      const total = ns.State.data.students.length;
      const done = se.usedStudentIds.length;
      const rem = Math.max(0, total - done);
      document.getElementById('hud-prog-text').textContent = `${done}/${total} • Còn ${rem}`;
      document.getElementById('hud-prog-fill').style.width = (total ? Math.round((done / total) * 100) : 0) + '%';
      randBtn.disabled = rem === 0;
    };

    const showResult = () => {
      const se = ns.State.getSession(gameId);
      ns.UI.showResultModal(meta, se, ns.State.data.students.length, ns.State.data.mode, {
        onContinue: () => updateHud(),
        onReplay: async () => {
          const ok = await ns.UI.confirm('Chơi lại lượt mới', 'Đặt lại toàn bộ trạng thái đã gọi và câu hỏi đã dùng cho trò chơi này?', 'Chơi lại');
          if (!ok) return;
          ns.State.resetSession(gameId);
          startGame(gameId);
        },
        onMap: () => showScreen('map'),
        onHome: () => showScreen('home')
      });
    };

    const ctx = {
      mode: ns.State.data.mode,
      setBusy(b) { randBtn.disabled = b || ns.State.getRemainingStudents(gameId).length === 0; },
      onStateChange: updateHud,
      onAllFinished: () => showResult(),
      async handleQuestionExhausted() {
        const choice = await ns.UI.showExhaustedModal(ns.State.data.mode);
        if (choice === 'reload') {
          ns.QuestionEngine.resetQuestionRound(gameId, ns.State.data.mode);
          ns.UI.toast('Đã làm mới vòng câu hỏi!', 'success');
        } else if (choice === 'manage') {
          showScreen('data');
        }
      }
    };

    activeGame = game;
    game.mount(stage, ctx);

    randBtn.onclick = () => {
      if (activeGame && !randBtn.disabled) {
        ns.Audio.unlock();
        activeGame.pickRandom();
      }
    };

    document.getElementById('btn-game-replay').onclick = async () => {
      const ok = await ns.UI.confirm('Chơi lại lượt mới', `Đặt lại trạng thái trò "${meta.name}" để bắt đầu lượt mới?`, 'Chơi lại');
      if (!ok) return;
      ns.State.resetSession(gameId);
      startGame(gameId);
    };

    document.getElementById('btn-game-result').onclick = () => showResult();
  }

  // ---- GLOBAL BINDINGS ----
  function initApp() {
    ns.UI.init();
    bindDataEvents();

    // Global action buttons
    document.querySelectorAll('[data-action="goto"]').forEach(btn => {
      btn.onclick = () => {
        ns.Audio.unlock();
        ns.Audio.play('click');
        showScreen(btn.dataset.target);
      };
    });
    document.querySelectorAll('[data-action="toggle-sound"]').forEach(btn => {
      btn.onclick = () => {
        const on = ns.Audio.toggleAll();
        syncSoundButtons();
        ns.UI.toast(on ? 'Đã bật âm thanh & nhạc nền!' : 'Đã tắt âm thanh.', on ? 'success' : '');
      };
    });
    document.querySelectorAll('[data-action="toggle-fs"]').forEach(btn => {
      btn.onclick = toggleFullscreen;
    });
    document.querySelectorAll('[data-action="open-guide"]').forEach(btn => {
      btn.onclick = () => { ns.Audio.unlock(); ns.UI.showGuideModal(); };
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.code === 'KeyF') toggleFullscreen();
      if (e.code === 'KeyM') { ns.Audio.toggleAll(); syncSoundButtons(); }
      if (e.code === 'Space' && currentScreen === 'game' && !document.querySelector('#modal-root .modal-backdrop')) {
        e.preventDefault();
        const rb = document.getElementById('btn-pick-random');
        if (rb && !rb.disabled) rb.click();
      }
      if (e.code === 'Escape') {
        const guideClose = document.querySelector('#modal-root [data-act="close"]');
        if (guideClose) guideClose.click();
      }
    });

    initHome();
    syncSoundButtons();
  }

  document.addEventListener('DOMContentLoaded', initApp);
})(window.VQTT);

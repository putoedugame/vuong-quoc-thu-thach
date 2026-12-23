/* =========================================================
   VQTT - UI Manager: Sparkles, Fireworks, Toasts & Modals
   ========================================================= */
window.VQTT = window.VQTT || {};

(function (ns) {
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---- Background Ambient Sparkles ----
  const sparkles = [];
  let bgCanvas, bgCtx;
  function initSparkles() {
    bgCanvas = document.getElementById('bg-sparkles-canvas');
    if (!bgCanvas) return;
    bgCtx = bgCanvas.getContext('2d');
    const resize = () => {
      bgCanvas.width = window.innerWidth;
      bgCanvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    for (let i = 0; i < 38; i++) {
      sparkles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: Math.random() * 2.4 + 0.8,
        vy: -0.25 - Math.random() * 0.4,
        vx: (Math.random() - 0.5) * 0.25,
        a: Math.random(),
        da: 0.008 + Math.random() * 0.015,
        color: i % 3 === 0 ? '#FFE066' : (i % 3 === 1 ? '#7DD3FC' : '#F5D0FE')
      });
    }
    const tick = () => {
      bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
      sparkles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.a += p.da;
        if (p.a > 1 || p.a < 0.15) p.da *= -1;
        if (p.y < -10) { p.y = bgCanvas.height + 10; p.x = Math.random() * bgCanvas.width; }
        bgCtx.globalAlpha = Math.max(0.08, Math.min(0.85, p.a));
        bgCtx.fillStyle = p.color;
        bgCtx.beginPath();
        bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        bgCtx.fill();
      });
      bgCtx.globalAlpha = 1;
      requestAnimationFrame(tick);
    };
    tick();
  }

  // ---- Fireworks & Celebration Particles ----
  let fwCanvas, fwCtx;
  const fwParticles = [];
  let fwRunning = false;

  function initFireworks() {
    fwCanvas = document.getElementById('fireworks-canvas');
    if (!fwCanvas) return;
    fwCtx = fwCanvas.getContext('2d');
    const resize = () => {
      fwCanvas.width = window.innerWidth;
      fwCanvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
  }

  function spawnBurst(cx, cy, count, palette) {
    const colors = palette || ['#FFE066', '#4ADE80', '#38BDF8', '#F472B6', '#C084FC', '#FB923C', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const spd = 2.6 + Math.random() * 6.4;
      fwParticles.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        g: 0.12 + Math.random() * 0.06,
        life: 1,
        decay: 0.012 + Math.random() * 0.014,
        size: 3 + Math.random() * 4.5,
        color: colors[i % colors.length],
        shape: Math.random() > 0.45 ? 'circle' : 'rect'
      });
    }
    if (!fwRunning) {
      fwRunning = true;
      const loop = () => {
        if (!fwCtx) return;
        fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);
        for (let i = fwParticles.length - 1; i >= 0; i--) {
          const p = fwParticles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.g;
          p.vx *= 0.985;
          p.life -= p.decay;
          if (p.life <= 0) { fwParticles.splice(i, 1); continue; }
          fwCtx.globalAlpha = Math.max(0, p.life);
          fwCtx.fillStyle = p.color;
          if (p.shape === 'circle') {
            fwCtx.beginPath();
            fwCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            fwCtx.fill();
          } else {
            fwCtx.save();
            fwCtx.translate(p.x, p.y);
            fwCtx.rotate(p.life * 8);
            fwCtx.fillRect(-p.size, -p.size / 2, p.size * 2, p.size);
            fwCtx.restore();
          }
        }
        fwCtx.globalAlpha = 1;
        if (fwParticles.length > 0) requestAnimationFrame(loop);
        else { fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height); fwRunning = false; }
      };
      requestAnimationFrame(loop);
    }
  }

  const UI = {
    esc,
    init() {
      initSparkles();
      initFireworks();
    },

    toast(msg, type) {
      const box = document.getElementById('toast-container');
      if (!box) return;
      const el = document.createElement('div');
      el.className = 'toast ' + (type || '');
      const ico = type === 'success' ? '✅' : (type === 'error' ? '⚠️' : (type === 'warn' ? '💡' : '✨'));
      el.innerHTML = `<span>${ico}</span><span>${esc(msg)}</span>`;
      box.appendChild(el);
      setTimeout(() => {
        el.style.transition = 'opacity 0.25s, transform 0.25s';
        el.style.opacity = '0';
        el.style.transform = 'translateX(20px)';
        setTimeout(() => el.remove(), 260);
      }, 3200);
    },

    fireworks(isGrand) {
      const w = window.innerWidth, h = window.innerHeight;
      if (isGrand) {
        const bursts = [
          [w * 0.25, h * 0.34, 48, 0],
          [w * 0.75, h * 0.3, 48, 220],
          [w * 0.5, h * 0.25, 62, 420],
          [w * 0.35, h * 0.45, 44, 700],
          [w * 0.65, h * 0.42, 44, 900]
        ];
        bursts.forEach(([x, y, c, d]) => setTimeout(() => spawnBurst(x, y, c), d));
      } else {
        spawnBurst(w * 0.35, h * 0.38, 36);
        setTimeout(() => spawnBurst(w * 0.65, h * 0.36, 36), 160);
      }
    },

    bubbleBurst(x, y) {
      spawnBurst(x, y, 28, ['#A5F3FC', '#67E8F9', '#2DD4BF', '#FFFFFF', '#E0F2FE']);
    },

    setArenaPaused(paused) {
      const arena = document.querySelector('#game-stage .arena');
      if (arena) arena.classList.toggle('is-paused', !!paused);
      ns.Audio.duck(!!paused);
    },

    closeAllModals() {
      document.getElementById('modal-root').innerHTML = '';
      this.setArenaPaused(false);
    },

    confirm(title, message, okLabel, cancelLabel) {
      ns.Audio.play('panelOpen');
      return new Promise(resolve => {
        const root = document.getElementById('modal-root');
        const backdrop = document.createElement('div');
        backdrop.className = 'modal-backdrop';
        backdrop.innerHTML = `
          <div class="modal-box narrow fantasy-panel">
            <div class="modal-header">
              <div class="modal-title">${esc(title)}</div>
            </div>
            <div class="modal-body" style="font-size:1.05rem;line-height:1.5;text-align:center;">
              ${esc(message)}
            </div>
            <div class="modal-footer" style="justify-content:center;">
              <button class="btn-3d btn-glass" data-act="cancel">${esc(cancelLabel || 'Hủy')}</button>
              <button class="btn-3d btn-red" data-act="ok">${esc(okLabel || 'Xác nhận')}</button>
            </div>
          </div>`;
        const done = (val) => { ns.Audio.play('panelClose'); backdrop.remove(); resolve(val); };
        backdrop.querySelector('[data-act="cancel"]').onclick = () => done(false);
        backdrop.querySelector('[data-act="ok"]').onclick = () => done(true);
        root.appendChild(backdrop);
      });
    },

    showGuideModal() {
      ns.Audio.play('panelOpen');
      const root = document.getElementById('modal-root');
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML = `
        <div class="modal-box fantasy-panel">
          <div class="modal-header">
            <div class="modal-title">📖 HƯỚNG DẪN SỬ DỤNG VƯƠNG QUỐC THỬ THÁCH</div>
            <button class="btn-3d btn-red btn-icon btn-sm" data-act="close">✕</button>
          </div>
          <div class="modal-body" style="line-height:1.65;font-size:0.98rem;">
            <p style="margin-bottom:10px;"><strong style="color:#FFE066;">Bước 1 – Chọn 1 trong 3 chế độ độc lập:</strong> Gọi tên học sinh (chỉ cần tên), Trắc nghiệm (A/B/C/D) hoặc Tự luận (giáo viên nghe và chấm).</p>
            <p style="margin-bottom:10px;"><strong style="color:#FFE066;">Bước 2 – Chuẩn bị dữ liệu:</strong> Nhập tay, dán hàng loạt hoặc tải trực tiếp file <strong>Excel (.xlsx)</strong> / <strong>Word (.docx)</strong> từ thư mục <code>mau-du-lieu/</code>. Game có bước xem trước &amp; báo lỗi từng dòng trước khi nạp.</p>
            <p style="margin-bottom:10px;"><strong style="color:#FFE066;">Bước 3 – Chọn 1 trong 5 trò chơi trên bản đồ:</strong> Cầu Gỗ Định Mệnh, Bắn Gà Siêu Tốc, Tiêu Diệt Virus, Hố Đen Vũ Trụ, và UFO Truy Tìm Bí Ẩn (dùng thẻ tên học sinh).</p>
            <p style="margin-bottom:10px;"><strong style="color:#FFE066;">Bước 4 – Chơi mượt trên lớp:</strong> Nhấn <strong>CHỌN NGẪU NHIÊN</strong> hoặc bấm trực tiếp vào bất kỳ nhân vật/thẻ nào chưa khóa. Học sinh và câu hỏi sẽ <strong>không bị lặp lại</strong> trong cùng lượt.</p>
            <div style="margin-top:12px;padding:12px;border-radius:14px;background:rgba(255,255,255,0.08);border:1.5px solid rgba(255,212,59,0.4);">
              <strong style="color:#FFE066;">⌨️ Phím tắt nhanh:</strong>
              <div>• <strong>Space</strong>: Chọn ngẫu nhiên khi đang trong trò chơi</div>
              <div>• <strong>F</strong>: Bật/tắt toàn màn hình</div>
              <div>• <strong>M</strong>: Bật/tắt âm thanh</div>
              <div>• <strong>Esc</strong>: Đóng bảng hướng dẫn</div>
            </div>
            <p style="margin-top:12px;font-size:0.88rem;color:#DDD6FE;">💾 Mọi dữ liệu và tiến độ được lưu trực tiếp trên trình duyệt máy tính này (localStorage). Có thể bấm “Sao lưu JSON” để chuyển dữ liệu sang máy chiếu khác.</p>
          </div>
          <div class="modal-footer">
            <button class="btn-3d btn-gold" data-act="close">ĐÃ HIỂU, BẮT ĐẦU THÔI!</button>
          </div>
        </div>`;
      backdrop.querySelectorAll('[data-act="close"]').forEach(b => b.onclick = () => {
        ns.Audio.play('panelClose'); backdrop.remove();
      });
      backdrop.onclick = (e) => { if (e.target === backdrop) { ns.Audio.play('panelClose'); backdrop.remove(); } };
      root.appendChild(backdrop);
    },

    showNameplate(student, avatarSrc) {
      ns.Audio.play('correct');
      this.fireworks(false);
      return new Promise(resolve => {
        const root = document.getElementById('modal-root');
        const backdrop = document.createElement('div');
        backdrop.className = 'modal-backdrop semi-clear';
        backdrop.innerHTML = `
          <div class="nameplate-box">
            <div class="nameplate-label">🌟 HỌC SINH ĐƯỢC CHỌN 🌟</div>
            ${avatarSrc ? `<img class="nameplate-avatar" src="${esc(avatarSrc)}" alt="">` : ''}
            <div class="nameplate-name">${esc(student.name)}</div>
            ${student.group ? `<div class="nameplate-group">${esc(student.group)}</div>` : '<div style="height:10px;"></div>'}
            <button class="btn-3d btn-green btn-lg" data-act="next">TIẾP TỤC ➜</button>
          </div>`;
        const close = () => {
          ns.Audio.play('panelClose');
          backdrop.remove();
          resolve();
        };
        backdrop.querySelector('[data-act="next"]').onclick = close;
        root.appendChild(backdrop);
      });
    },

    showQuestionPanel(student, avatarSrc, mode, question) {
      this.setArenaPaused(true);
      ns.Audio.play('panelOpen');
      return new Promise(resolve => {
        const root = document.getElementById('modal-root');
        const backdrop = document.createElement('div');
        backdrop.className = 'modal-backdrop semi-clear';

        if (mode === 'quiz') {
          backdrop.innerHTML = `
            <div class="modal-box question-card">
              <div class="q-student-bar">
                <div class="q-student-name">
                  ${avatarSrc ? `<img class="q-student-avatar" src="${esc(avatarSrc)}" alt="">` : ''}
                  <span>${esc(student.name)}</span>
                </div>
                <span class="pill pill-quiz">TRẮC NGHIỆM</span>
              </div>
              <div class="q-text">${esc(question.text)}</div>
              <div class="q-options-grid">
                ${['A', 'B', 'C', 'D'].map(L => `
                  <button class="ans-btn" data-letter="${L}">
                    <span class="ans-letter">${L}</span>
                    <span>${esc(question.options[L])}</span>
                  </button>`).join('')}
              </div>
              <div id="q-feedback-area"></div>
              <div class="modal-footer hidden" id="q-next-footer" style="justify-content:center;">
                <button class="btn-3d btn-gold btn-lg" data-act="continue">XEM KẾT QUẢ &amp; TIẾP TỤC ➜</button>
              </div>
            </div>`;

          let answered = false;
          let resultBool = false;
          const btns = backdrop.querySelectorAll('.ans-btn');
          btns.forEach(btn => {
            btn.onclick = () => {
              if (answered) return;
              answered = true;
              const picked = btn.dataset.letter;
              const correct = question.correctAnswer;
              resultBool = (picked === correct);

              btns.forEach(b => {
                b.disabled = true;
                const l = b.dataset.letter;
                if (l === correct) b.classList.add('is-correct');
                else if (l === picked && !resultBool) b.classList.add('is-wrong');
                else b.classList.add('is-dim');
              });

              const fb = backdrop.querySelector('#q-feedback-area');
              if (resultBool) {
                ns.Audio.play('correct');
                this.fireworks(false);
                fb.innerHTML = `<div class="q-feedback-banner correct">
                  <div>🎉 TUYỆT VỜI! Đáp án ${correct} hoàn toàn chính xác!</div>
                  ${question.explanation ? `<div class="q-explain">${esc(question.explanation)}</div>` : ''}
                </div>`;
              } else {
                ns.Audio.play('wrong');
                fb.innerHTML = `<div class="q-feedback-banner wrong">
                  <div>😅 Tiếc quá! Đáp án đúng là <strong>${correct}</strong>. Không sao đâu, lượt sau cố gắng nhé!</div>
                  ${question.explanation ? `<div class="q-explain">${esc(question.explanation)}</div>` : ''}
                </div>`;
              }
              backdrop.querySelector('#q-next-footer').classList.remove('hidden');
            };
          });

          backdrop.querySelector('[data-act="continue"]').onclick = () => {
            ns.Audio.play('panelClose');
            backdrop.remove();
            this.setArenaPaused(false);
            resolve({ outcome: resultBool ? 'correct' : 'wrong', lock: true });
          };
        } else {
          // Essay Mode (teacher grades manually!)
          backdrop.innerHTML = `
            <div class="modal-box question-card">
              <div class="q-student-bar">
                <div class="q-student-name">
                  ${avatarSrc ? `<img class="q-student-avatar" src="${esc(avatarSrc)}" alt="">` : ''}
                  <span>${esc(student.name)}</span>
                </div>
                <span class="pill pill-essay">TỰ LUẬN</span>
              </div>
              <div class="q-text">${esc(question.text)}</div>
              <div style="text-align:center;margin-bottom:8px;">
                ${question.hint ? `<button class="btn-3d btn-glass btn-sm" data-act="toggle-hint">👁 Xem gợi ý cho giáo viên</button>` : ''}
              </div>
              <div class="essay-hint-box hidden" id="essay-hint-el">
                <strong>💡 Gợi ý / Đáp án tham khảo:</strong> ${esc(question.hint || '')}
              </div>
              <div class="essay-actions">
                <button class="btn-3d btn-green btn-lg" data-act="pass">✓ ĐÚNG / HOÀN THÀNH</button>
                <button class="btn-3d btn-orange" data-act="fail-lock">😅 CHƯA ĐÚNG (Khóa lượt)</button>
                <button class="btn-3d btn-glass" data-act="retry">↻ THỬ LẠI (Giữ lượt)</button>
              </div>
            </div>`;
          const hBtn = backdrop.querySelector('[data-act="toggle-hint"]');
          if (hBtn) {
            hBtn.onclick = () => {
              const el = backdrop.querySelector('#essay-hint-el');
              el.classList.toggle('hidden');
              hBtn.textContent = el.classList.contains('hidden') ? '👁 Xem gợi ý cho giáo viên' : '🙈 Ẩn gợi ý';
            };
          }
          const finish = (outcome, lock) => {
            if (outcome === 'correct') { ns.Audio.play('correct'); this.fireworks(false); }
            else if (outcome === 'wrong') ns.Audio.play('wrong');
            backdrop.remove();
            this.setArenaPaused(false);
            resolve({ outcome, lock });
          };
          backdrop.querySelector('[data-act="pass"]').onclick = () => finish('correct', true);
          backdrop.querySelector('[data-act="fail-lock"]').onclick = () => finish('wrong', true);
          backdrop.querySelector('[data-act="retry"]').onclick = () => finish('retry', false);
        }

        root.appendChild(backdrop);
      });
    },

    showExhaustedModal(mode) {
      ns.Audio.play('panelOpen');
      return new Promise(resolve => {
        const root = document.getElementById('modal-root');
        const backdrop = document.createElement('div');
        backdrop.className = 'modal-backdrop';
        backdrop.innerHTML = `
          <div class="modal-box narrow fantasy-panel">
            <div class="modal-header"><div class="modal-title">📭 ĐÃ HẾT CÂU HỎI</div></div>
            <div class="modal-body" style="text-align:center;line-height:1.55;">
              Tất cả câu hỏi <strong>${mode === 'essay' ? 'Tự luận' : 'Trắc nghiệm'}</strong> đều đã được sử dụng trong lượt này, nhưng vẫn còn học sinh chưa gọi.<br><br>
              Thầy/cô muốn làm gì tiếp theo?
            </div>
            <div class="modal-footer" style="justify-content:center;">
              <button class="btn-3d btn-teal" data-act="reload">🔄 Dùng lại bộ câu hỏi</button>
              <button class="btn-3d btn-purple" data-act="manage">➕ Thêm câu hỏi mới</button>
              <button class="btn-3d btn-glass" data-act="cancel">Đóng</button>
            </div>
          </div>`;
        const done = (v) => { backdrop.remove(); resolve(v); };
        backdrop.querySelector('[data-act="reload"]').onclick = () => done('reload');
        backdrop.querySelector('[data-act="manage"]').onclick = () => done('manage');
        backdrop.querySelector('[data-act="cancel"]').onclick = () => done('cancel');
        root.appendChild(backdrop);
      });
    },

    showResultModal(gameMeta, session, totalStudents, mode, handlers) {
      const doneCount = session.usedStudentIds.length;
      const remaining = Math.max(0, totalStudents - doneCount);
      const finishedAll = remaining === 0 && totalStudents > 0;
      if (finishedAll) {
        ns.Audio.play('victory');
        this.fireworks(true);
      } else {
        ns.Audio.play('panelOpen');
      }
      const root = document.getElementById('modal-root');
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML = `
        <div class="modal-box fantasy-panel" style="max-width:600px;">
          <div class="modal-header" style="justify-content:center;">
            <div class="modal-title">${finishedAll ? '🏆 HOÀN THÀNH XUẤT SẮC!' : '📊 TIẾN ĐỘ LƯỢT CHƠI'}</div>
          </div>
          <div class="modal-body" style="text-align:center;">
            <div style="font-size:1.1rem;font-weight:800;color:#FFE066;margin-bottom:12px;">${esc(gameMeta.name)} • ${esc(ns.State.MODES[mode].label)}</div>
            <div style="display:grid;grid-template-columns:repeat(${mode === 'call-name' ? 2 : 3},1fr);gap:10px;margin-bottom:16px;">
              <div style="padding:12px;border-radius:16px;background:rgba(59,130,246,0.22);border:2px solid #60A5FA;">
                <div style="font-size:1.8rem;font-weight:900;">${doneCount}/${totalStudents}</div>
                <div style="font-size:0.85rem;font-weight:700;">Đã tham gia</div>
              </div>
              <div style="padding:12px;border-radius:16px;background:rgba(245,158,11,0.22);border:2px solid #FBBF24;">
                <div style="font-size:1.8rem;font-weight:900;">${remaining}</div>
                <div style="font-size:0.85rem;font-weight:700;">Còn lại</div>
              </div>
              ${mode !== 'call-name' ? `
              <div style="padding:12px;border-radius:16px;background:rgba(34,197,94,0.22);border:2px solid #4ADE80;">
                <div style="font-size:1.8rem;font-weight:900;">${session.correctCount}✓ / ${session.wrongCount}•</div>
                <div style="font-size:0.85rem;font-weight:700;">Đúng / Chưa đúng</div>
              </div>` : ''}
            </div>
            <p style="font-size:1rem;color:#F3E8FF;line-height:1.5;">
              ${finishedAll ? 'Chúc mừng cả lớp! Tất cả học sinh đều đã hoàn thành lượt chơi trong Vương Quốc Thử Thách.' : `Vẫn còn ${remaining} học sinh chưa tham gia. Thầy/cô có thể tiếp tục ngay hoặc đổi sang trò chơi khác!`}
            </p>
          </div>
          <div class="modal-footer" style="justify-content:center;">
            ${remaining > 0 ? `<button class="btn-3d btn-green" data-act="continue">▶ CHƠI TIẾP</button>` : ''}
            <button class="btn-3d btn-orange" data-act="replay">🔄 CHƠI LẠI</button>
            <button class="btn-3d btn-purple" data-act="map">🗺 ĐỔI TRÒ CHƠI</button>
            <button class="btn-3d btn-glass" data-act="home">🏠 TRANG CHỦ</button>
          </div>
        </div>`;
      const close = () => backdrop.remove();
      const cBtn = backdrop.querySelector('[data-act="continue"]');
      if (cBtn) cBtn.onclick = () => { close(); handlers.onContinue && handlers.onContinue(); };
      backdrop.querySelector('[data-act="replay"]').onclick = () => { close(); handlers.onReplay && handlers.onReplay(); };
      backdrop.querySelector('[data-act="map"]').onclick = () => { close(); handlers.onMap && handlers.onMap(); };
      backdrop.querySelector('[data-act="home"]').onclick = () => { close(); handlers.onHome && handlers.onHome(); };
      root.appendChild(backdrop);
    },

    showQuestionEditor(type, existing, onSave) {
      ns.Audio.play('panelOpen');
      const root = document.getElementById('modal-root');
      const isQuiz = type === 'quiz';
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML = `
        <div class="modal-box fantasy-panel">
          <div class="modal-header">
            <div class="modal-title">${existing ? '✏️ SỬA CÂU HỎI' : '➕ THÊM CÂU HỎI'} ${isQuiz ? 'TRẮC NGHIỆM' : 'TỰ LUẬN'}</div>
            <button class="btn-3d btn-red btn-icon btn-sm" data-act="close">✕</button>
          </div>
          <div class="modal-body" style="display:flex;flex-direction:column;gap:10px;">
            <div>
              <label class="field-label">Nội dung câu hỏi *</label>
              <textarea id="qe-text" class="input-box" rows="2" placeholder="Nhập câu hỏi...">${esc(existing ? existing.text : '')}</textarea>
            </div>
            ${isQuiz ? `
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div><label class="field-label">Phương án A *</label><input id="qe-a" class="input-box" value="${esc(existing ? existing.options.A : '')}"></div>
                <div><label class="field-label">Phương án B *</label><input id="qe-b" class="input-box" value="${esc(existing ? existing.options.B : '')}"></div>
                <div><label class="field-label">Phương án C *</label><input id="qe-c" class="input-box" value="${esc(existing ? existing.options.C : '')}"></div>
                <div><label class="field-label">Phương án D *</label><input id="qe-d" class="input-box" value="${esc(existing ? existing.options.D : '')}"></div>
              </div>
              <div style="display:grid;grid-template-columns:160px 1fr;gap:10px;">
                <div>
                  <label class="field-label">Đáp án đúng *</label>
                  <select id="qe-ans" class="input-box">
                    ${['A', 'B', 'C', 'D'].map(L => `<option value="${L}" ${(existing?.correctAnswer === L) ? 'selected' : ''} style="color:#111;">${L}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="field-label">Giải thích (không bắt buộc)</label>
                  <input id="qe-exp" class="input-box" value="${esc(existing ? existing.explanation : '')}" placeholder="Hiển thị sau khi học sinh trả lời...">
                </div>
              </div>
            ` : `
              <div>
                <label class="field-label">Gợi ý / Đáp án tham khảo (chỉ giáo viên xem)</label>
                <textarea id="qe-hint" class="input-box" rows="2" placeholder="Nhập gợi ý nếu có...">${esc(existing ? existing.hint : '')}</textarea>
              </div>
            `}
            <div id="qe-err" style="color:#FDA4AF;font-weight:800;font-size:0.9rem;"></div>
          </div>
          <div class="modal-footer">
            <button class="btn-3d btn-glass" data-act="close">Hủy</button>
            <button class="btn-3d btn-green" data-act="save">💾 LƯU CÂU HỎI</button>
          </div>
        </div>`;

      const close = () => { ns.Audio.play('panelClose'); backdrop.remove(); };
      backdrop.querySelectorAll('[data-act="close"]').forEach(b => b.onclick = close);
      backdrop.querySelector('[data-act="save"]').onclick = () => {
        const text = backdrop.querySelector('#qe-text').value;
        const payload = isQuiz ? {
          text,
          A: backdrop.querySelector('#qe-a').value,
          B: backdrop.querySelector('#qe-b').value,
          C: backdrop.querySelector('#qe-c').value,
          D: backdrop.querySelector('#qe-d').value,
          correctAnswer: backdrop.querySelector('#qe-ans').value,
          explanation: backdrop.querySelector('#qe-exp').value
        } : {
          text,
          hint: backdrop.querySelector('#qe-hint').value
        };
        const res = onSave(payload);
        if (!res.ok) {
          backdrop.querySelector('#qe-err').textContent = '⚠️ ' + res.error;
        } else {
          close();
        }
      };
      root.appendChild(backdrop);
    },

    showImportPreview(parsed, fileName, onApply) {
      ns.Audio.play('panelOpen');
      const root = document.getElementById('modal-root');
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop';

      const stErr = parsed.students.filter(x => x.error).length;
      const qErr = parsed.quiz.filter(x => x.error).length;
      const eErr = parsed.essay.filter(x => x.error).length;

      function renderTable() {
        const body = backdrop.querySelector('#imp-body');
        let html = `<div style="margin-bottom:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <span class="pill pill-call-name">Học sinh: ${parsed.students.length} ${stErr ? `(${stErr} lỗi)` : ''}</span>
          <span class="pill pill-quiz">Trắc nghiệm: ${parsed.quiz.length} ${qErr ? `(${qErr} lỗi)` : ''}</span>
          <span class="pill pill-essay">Tự luận: ${parsed.essay.length} ${eErr ? `(${eErr} lỗi)` : ''}</span>
          <label class="toggle-pill" style="margin-left:auto;"><input type="checkbox" id="imp-replace" checked> Thay thế dữ liệu cũ cùng loại</label>
        </div>
        <p style="font-size:0.86rem;color:#FDE68A;margin-bottom:10px;">Thầy/cô có thể sửa trực tiếp các dòng lỗi (nền đỏ) bên dưới trước khi bấm “Áp dụng dữ liệu”.</p>`;

        if (parsed.students.length) {
          html += `<h4 style="color:#93C5FD;margin:8px 0 6px;">👥 Học sinh (${parsed.students.length})</h4>
            <div style="overflow-x:auto;margin-bottom:12px;"><table style="width:100%;border-collapse:collapse;font-size:0.86rem;">
              <thead><tr style="background:rgba(255,255,255,0.12);"><th style="padding:6px;text-align:left;">Tên học sinh</th><th style="padding:6px;text-align:left;">Nhóm</th><th style="padding:6px;">Trạng thái</th><th style="padding:6px;"></th></tr></thead>
              <tbody>${parsed.students.map((s, i) => `
                <tr style="background:${s.name.trim() ? 'rgba(255,255,255,0.04)' : 'rgba(225,29,72,0.28)'};border-bottom:1px solid rgba(255,255,255,0.1);">
                  <td style="padding:4px;"><input class="input-box" style="padding:5px 8px;" data-kind="st" data-idx="${i}" data-field="name" value="${esc(s.name)}"></td>
                  <td style="padding:4px;width:120px;"><input class="input-box" style="padding:5px 8px;" data-kind="st" data-idx="${i}" data-field="group" value="${esc(s.group)}"></td>
                  <td style="padding:4px;text-align:center;color:${s.name.trim() ? '#86EFAC' : '#FDA4AF'};font-weight:800;">${s.name.trim() ? 'Hợp lệ' : 'Thiếu tên'}</td>
                  <td style="padding:4px;text-align:center;"><button class="mini-act-btn del" data-del="st" data-idx="${i}">✕</button></td>
                </tr>`).join('')}</tbody></table></div>`;
        }

        if (parsed.quiz.length) {
          html += `<h4 style="color:#5EEAD4;margin:8px 0 6px;">📘 Câu hỏi trắc nghiệm (${parsed.quiz.length})</h4>
            <div style="overflow-x:auto;margin-bottom:12px;"><table style="width:100%;border-collapse:collapse;font-size:0.82rem;">
              <thead><tr style="background:rgba(255,255,255,0.12);"><th style="padding:6px;text-align:left;">Câu hỏi</th><th>A</th><th>B</th><th>C</th><th>D</th><th>ĐA</th><th></th></tr></thead>
              <tbody>${parsed.quiz.map((q, i) => {
                const bad = !q.text.trim() || !q.A.trim() || !q.B.trim() || !q.C.trim() || !q.D.trim() || !['A','B','C','D'].includes(q.correctAnswer.trim().toUpperCase());
                return `<tr style="background:${bad ? 'rgba(225,29,72,0.3)' : 'rgba(255,255,255,0.04)'};border-bottom:1px solid rgba(255,255,255,0.1);">
                  <td style="padding:4px;min-width:210px;"><input class="input-box" style="padding:4px 6px;" data-kind="q" data-idx="${i}" data-field="text" value="${esc(q.text)}"></td>
                  <td style="padding:4px;"><input class="input-box" style="padding:4px 6px;" data-kind="q" data-idx="${i}" data-field="A" value="${esc(q.A)}"></td>
                  <td style="padding:4px;"><input class="input-box" style="padding:4px 6px;" data-kind="q" data-idx="${i}" data-field="B" value="${esc(q.B)}"></td>
                  <td style="padding:4px;"><input class="input-box" style="padding:4px 6px;" data-kind="q" data-idx="${i}" data-field="C" value="${esc(q.C)}"></td>
                  <td style="padding:4px;"><input class="input-box" style="padding:4px 6px;" data-kind="q" data-idx="${i}" data-field="D" value="${esc(q.D)}"></td>
                  <td style="padding:4px;width:54px;"><input class="input-box" style="padding:4px 6px;text-align:center;" data-kind="q" data-idx="${i}" data-field="correctAnswer" value="${esc(q.correctAnswer)}"></td>
                  <td style="padding:4px;text-align:center;"><button class="mini-act-btn del" data-del="q" data-idx="${i}">✕</button></td>
                </tr>`;
              }).join('')}</tbody></table></div>`;
        }

        if (parsed.essay.length) {
          html += `<h4 style="color:#D8B4FE;margin:8px 0 6px;">💬 Câu hỏi tự luận (${parsed.essay.length})</h4>
            <div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:0.84rem;">
              <thead><tr style="background:rgba(255,255,255,0.12);"><th style="padding:6px;text-align:left;">Câu hỏi</th><th style="padding:6px;text-align:left;">Gợi ý</th><th></th></tr></thead>
              <tbody>${parsed.essay.map((e, i) => `
                <tr style="background:${e.text.trim() ? 'rgba(255,255,255,0.04)' : 'rgba(225,29,72,0.28)'};border-bottom:1px solid rgba(255,255,255,0.1);">
                  <td style="padding:4px;"><input class="input-box" style="padding:5px 8px;" data-kind="e" data-idx="${i}" data-field="text" value="${esc(e.text)}"></td>
                  <td style="padding:4px;"><input class="input-box" style="padding:5px 8px;" data-kind="e" data-idx="${i}" data-field="hint" value="${esc(e.hint)}"></td>
                  <td style="padding:4px;text-align:center;"><button class="mini-act-btn del" data-del="e" data-idx="${i}">✕</button></td>
                </tr>`).join('')}</tbody></table></div>`;
        }

        if (!parsed.students.length && !parsed.quiz.length && !parsed.essay.length) {
          html += `<div style="padding:20px;text-align:center;color:#FDA4AF;font-weight:800;">Không tìm thấy dữ liệu hợp lệ trong tệp này. Hãy đối chiếu file mẫu trong thư mục mau-du-lieu/ nhé!</div>`;
        }

        body.innerHTML = html;
        body.querySelectorAll('input[data-kind]').forEach(inp => {
          inp.oninput = () => {
            const k = inp.dataset.kind, idx = +inp.dataset.idx, f = inp.dataset.field;
            if (k === 'st') parsed.students[idx][f] = inp.value;
            if (k === 'q') parsed.quiz[idx][f] = f === 'correctAnswer' ? inp.value.toUpperCase() : inp.value;
            if (k === 'e') parsed.essay[idx][f] = inp.value;
          };
        });
        body.querySelectorAll('button[data-del]').forEach(b => {
          b.onclick = () => {
            const k = b.dataset.del, idx = +b.dataset.idx;
            if (k === 'st') parsed.students.splice(idx, 1);
            if (k === 'q') parsed.quiz.splice(idx, 1);
            if (k === 'e') parsed.essay.splice(idx, 1);
            renderTable();
          };
        });
      }

      backdrop.innerHTML = `
        <div class="modal-box wide fantasy-panel">
          <div class="modal-header">
            <div class="modal-title">📥 XEM TRƯỚC &amp; KIỂM LỖI: ${esc(fileName)}</div>
            <button class="btn-3d btn-red btn-icon btn-sm" data-act="close">✕</button>
          </div>
          <div class="modal-body nice-scroll" id="imp-body"></div>
          <div class="modal-footer">
            <div id="imp-err" style="color:#FDA4AF;font-weight:800;margin-right:auto;font-size:0.9rem;"></div>
            <button class="btn-3d btn-glass" data-act="close">Hủy</button>
            <button class="btn-3d btn-green" data-act="apply">✅ ÁP DỤNG DỮ LIỆU</button>
          </div>
        </div>`;
      renderTable();

      backdrop.querySelectorAll('[data-act="close"]').forEach(b => b.onclick = () => backdrop.remove());
      backdrop.querySelector('[data-act="apply"]').onclick = () => {
        const badSt = parsed.students.some(s => !s.name.trim());
        const badQ = parsed.quiz.some(q => !q.text.trim() || !q.A.trim() || !q.B.trim() || !q.C.trim() || !q.D.trim() || !['A','B','C','D'].includes(q.correctAnswer.trim().toUpperCase()));
        const badE = parsed.essay.some(e => !e.text.trim());
        if (badSt || badQ || badE) {
          backdrop.querySelector('#imp-err').textContent = '⚠️ Vẫn còn dòng thiếu thông tin hoặc sai đáp án (A/B/C/D). Hãy sửa hoặc bấm ✕ để xóa dòng lỗi.';
          return;
        }
        const replace = backdrop.querySelector('#imp-replace')?.checked ?? true;
        onApply(parsed, replace);
        backdrop.remove();
      };
      root.appendChild(backdrop);
    }
  };

  ns.UI = UI;
})(window.VQTT);

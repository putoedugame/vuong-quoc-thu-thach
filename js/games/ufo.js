/* =========================================================
   GAME 5: UFO TRUY TÌM BÍ ẨN
   Strictly uses STUDENT CARDS (no alien target cards!)
   Supports 4 card states: NORMAL / HOVER / SUCKING / SELECTED
   ========================================================= */
window.VQTT = window.VQTT || {};
window.VQTT.Games = window.VQTT.Games || {};

(function (ns) {
  const MAX_PER_WAVE = 12;
  const CARD_FRONTS = Array.from({ length: 6 }, (_, i) =>
    `assets/images/games/ufo/cards-front/card_front_${String(i + 1).padStart(2, '0')}.png`
  );
  const CARD_BACKS = Array.from({ length: 6 }, (_, i) =>
    `assets/images/games/ufo/cards-back/card_back_${String(i + 1).padStart(2, '0')}.png`
  );

  function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

  function calcNameFontSize(name) {
    const len = (name || '').length;
    if (len <= 10) return '1.08rem';
    if (len <= 16) return '0.94rem';
    if (len <= 22) return '0.82rem';
    return '0.72rem';
  }

  function calcShowcaseFontSize(name) {
    const len = (name || '').length;
    if (len <= 10) return '1.75rem';
    if (len <= 16) return '1.48rem';
    if (len <= 24) return '1.24rem';
    return '1.05rem';
  }

  ns.Games['ufo'] = {
    id: 'ufo',
    _busy: false,
    _waveSlots: [],
    _stage: null,
    _ctx: null,

    mount(stageEl, ctx) {
      this._stage = stageEl;
      this._ctx = ctx;
      this._busy = false;
      this._buildWave();
    },

    _buildWave() {
      const remaining = ns.State.getRemainingStudents('ufo');
      const total = ns.State.data.students.length;
      const done = total - remaining.length;
      const batch = remaining.slice(0, MAX_PER_WAVE);
      const showFront = !!ns.State.data.settings.ufoShowNamesInitially;

      this._waveSlots = batch.map((st, i) => ({
        studentId: st.id,
        studentName: st.name,
        frontSrc: CARD_FRONTS[i % CARD_FRONTS.length],
        backSrc: CARD_BACKS[i % CARD_BACKS.length],
        status: 'active' // active | selected | locked
      }));

      this._stage.innerHTML = `
        <div class="arena arena-ufo" id="ufo-arena">
          <div class="wave-banner" style="display:flex;align-items:center;gap:12px;pointer-events:auto;">
            <span>${batch.length ? `Thẻ học sinh: ${batch.length} • Đã gọi: ${done}/${total}` : 'Tất cả thẻ học sinh đã hoàn thành!'}</span>
            <label class="toggle-pill" style="font-size:0.78rem;color:#FFF3BF;">
              <input type="checkbox" id="ufo-show-names" ${showFront ? 'checked' : ''}> Hiện sẵn tên trên thẻ
            </label>
          </div>

          <div class="ufo-ship-layer" id="ufo-ship">
            <img class="ufo-body" src="assets/images/games/ufo/props/ufo-main-hd.png" alt="UFO">
            <img class="ufo-tractor-beam" src="assets/images/games/ufo/props/beam-cone-1.png" alt="">
          </div>

          <div class="ufo-cards-grid">
            ${this._waveSlots.map((sl, i) => `
              <button class="ufo-card-slot ${showFront ? 'is-flipped' : ''}" data-idx="${i}" title="Nhấn để UFO hút thẻ học sinh #${i + 1}">
                <div class="ufo-card-inner">
                  <div class="ufo-face ufo-face-back">
                    <img class="card-frame" src="${sl.backSrc}" alt="Thẻ bí mật ${i + 1}">
                    <div class="ufo-card-back-badge">
                      <div class="card-qmark">?</div>
                      <div class="card-tag">THẺ ${i + 1}</div>
                    </div>
                  </div>
                  <div class="ufo-face ufo-face-front">
                    <img class="card-frame" src="${sl.frontSrc}" alt="Thẻ học sinh ${i + 1}">
                    <div class="ufo-card-name-area" style="font-size:${calcNameFontSize(sl.studentName)};">
                      ${ns.UI.esc(sl.studentName)}
                    </div>
                  </div>
                </div>
              </button>`).join('')}
          </div>
        </div>`;

      const toggle = this._stage.querySelector('#ufo-show-names');
      if (toggle) {
        toggle.onchange = () => {
          ns.State.data.settings.ufoShowNamesInitially = toggle.checked;
          ns.State.save();
          this._stage.querySelectorAll('.ufo-card-slot').forEach((card, i) => {
            if (this._waveSlots[i].status === 'active') {
              card.classList.toggle('is-flipped', toggle.checked);
            }
          });
        };
      }

      this._stage.querySelectorAll('.ufo-card-slot').forEach(card => {
        card.onclick = () => this._triggerSlot(+card.dataset.idx);
      });
      this._ctx.onStateChange();
    },

    async _beamAndShowcase(slotEl, sl) {
      const arena = this._stage.querySelector('#ufo-arena');
      const ship = this._stage.querySelector('#ufo-ship');
      const ar = arena.getBoundingClientRect();
      const cr = slotEl.getBoundingClientRect();
      const cx = cr.left + cr.width / 2 - ar.left;

      // 1. Fly UFO directly above the card
      ship.style.left = Math.max(12, Math.min(88, (cx / ar.width) * 100)) + '%';
      await wait(480);

      // 2. Activate glowing tractor beam + SUCKING state on card
      ship.classList.add('is-beaming');
      slotEl.classList.add('state-sucking');
      ns.Audio.play('ufoBeam');
      await wait(520);

      // 3. Flip card to reveal dynamic student name in raised showcase!
      slotEl.classList.add('is-flipped');
      ns.Audio.play('cardFlip');
      await wait(240);

      const showcase = document.createElement('div');
      showcase.className = 'ufo-showcase-card';
      showcase.innerHTML = `
        <img class="card-frame" src="${sl.frontSrc}" style="width:100%;height:100%;object-fit:contain;" alt="">
        <div class="ufo-card-name-area" style="font-size:${calcShowcaseFontSize(sl.studentName)};inset:19% 14% 16% 14%;">
          ${ns.UI.esc(sl.studentName)}
        </div>`;
      document.body.appendChild(showcase);
      requestAnimationFrame(() => showcase.classList.add('show'));
      await wait(560);

      slotEl.classList.remove('state-sucking');
      ship.classList.remove('is-beaming');
      return showcase;
    },

    async _triggerSlot(idx) {
      if (this._busy) return;
      const sl = this._waveSlots[idx];
      if (!sl || sl.status !== 'active') return;
      const student = ns.State.getStudentById(sl.studentId);
      if (!student) return;
      const slotEl = this._stage.querySelector(`.ufo-card-slot[data-idx="${idx}"]`);
      const ship = this._stage.querySelector('#ufo-ship');
      const mode = this._ctx.mode;

      this._busy = true;
      this._ctx.setBusy(true);

      if (mode === 'call-name') {
        const showcase = await this._beamAndShowcase(slotEl, sl);
        await wait(500);
        showcase.remove();
        slotEl.classList.add('state-selected');
        sl.status = 'selected';
        ns.QuestionEngine.markStudentUsed('ufo', student.id, null);
        this._ctx.onStateChange();
        await ns.UI.showNameplate(student, ns.State.getAvatarForStudent(student.id));
      } else {
        const qRes = ns.QuestionEngine.getNextQuestion('ufo', mode);
        if (qRes.status !== 'ok') {
          this._busy = false;
          this._ctx.setBusy(false);
          await this._ctx.handleQuestionExhausted();
          return;
        }
        const showcase = await this._beamAndShowcase(slotEl, sl);
        await wait(300);
        showcase.style.top = '18%';
        showcase.style.transform = 'translate(-50%, -50%) scale(0.62)';
        await wait(120);

        const ans = await ns.UI.showQuestionPanel(student, ns.State.getAvatarForStudent(student.id), mode, qRes.question);
        if (ans.lock) {
          ns.QuestionEngine.markQuestionUsed('ufo', qRes.question.id);
          if (ans.outcome === 'correct') {
            ns.UI.fireworks(false);
            showcase.style.top = '50%';
            showcase.style.transform = 'translate(-50%, -50%) scale(1.06)';
            await wait(850);
            showcase.remove();
            slotEl.classList.add('state-selected');
            sl.status = 'selected';
            ns.QuestionEngine.markStudentUsed('ufo', student.id, true);
          } else {
            // Pull student card playfully into UFO hatch!
            ship.style.left = '50%';
            ship.classList.add('is-beaming');
            ns.Audio.play('ufoAbduct');
            showcase.classList.add('abduct-up');
            await wait(800);
            showcase.remove();
            ship.classList.remove('is-beaming');
            slotEl.classList.add('state-locked');
            sl.status = 'locked';
            ns.QuestionEngine.markStudentUsed('ufo', student.id, false);
          }
          this._ctx.onStateChange();
        } else {
          // Retry in essay mode: cleanly put card back
          showcase.remove();
          if (!ns.State.data.settings.ufoShowNamesInitially) {
            slotEl.classList.remove('is-flipped');
          }
        }
      }

      this._busy = false;
      this._ctx.setBusy(false);

      const remaining = ns.State.getRemainingStudents('ufo');
      if (!remaining.length) {
        this._ctx.onAllFinished();
      } else if (!this._waveSlots.some(s => s.status === 'active')) {
        await wait(350);
        ns.UI.toast('Bộ thẻ học sinh tiếp theo đã sẵn sàng!', 'success');
        this._buildWave();
      }
    },

    pickRandom() {
      if (this._busy) return;
      const actives = this._waveSlots.map((s, i) => s.status === 'active' ? i : -1).filter(i => i >= 0);
      if (!actives.length) return;
      this._busy = true;
      this._ctx.setBusy(true);
      let ticks = 0, prev = -1;
      const maxTicks = Math.min(10, actives.length * 2 + 2);
      const timer = setInterval(() => {
        if (prev >= 0) {
          const pel = this._stage.querySelector(`.ufo-card-slot[data-idx="${prev}"]`);
          if (pel) pel.style.filter = '';
        }
        const pick = actives[Math.floor(Math.random() * actives.length)];
        const cel = this._stage.querySelector(`.ufo-card-slot[data-idx="${pick}"]`);
        if (cel) cel.style.filter = 'drop-shadow(0 0 24px #22D3EE) brightness(1.22)';
        prev = pick;
        ns.Audio.play('shuffleTick');
        ticks++;
        if (ticks >= maxTicks) {
          clearInterval(timer);
          if (prev >= 0) {
            const pel = this._stage.querySelector(`.ufo-card-slot[data-idx="${prev}"]`);
            if (pel) pel.style.filter = '';
          }
          this._busy = false;
          this._triggerSlot(pick);
        }
      }, 105);
    },

    destroy() {
      this._busy = false;
      document.querySelectorAll('.ufo-showcase-card').forEach(el => el.remove());
    }
  };
})(window.VQTT);

/* =========================================================
   GAME 1: CẦU GỖ ĐỊNH MỆNH
   Chibi characters stand on separate wooden bridge planks
   ========================================================= */
window.VQTT = window.VQTT || {};
window.VQTT.Games = window.VQTT.Games || {};

(function (ns) {
  const MAX_PER_WAVE = 10;
  const INTACT_PLANKS = [
    'assets/images/games/cau-go/props/plank-intact-1.png',
    'assets/images/games/cau-go/props/plank-intact-2.png',
    'assets/images/games/cau-go/props/plank-intact-3.png',
    'assets/images/games/cau-go/props/plank-intact-4.png'
  ];
  const CRACKED_PLANKS = [
    'assets/images/games/cau-go/props/plank-cracked-1.png',
    'assets/images/games/cau-go/props/plank-cracked-2.png',
    'assets/images/games/cau-go/props/plank-cracked-3.png'
  ];
  const CHIPS_IMG = 'assets/images/games/cau-go/props/wood-chips.png';

  function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

  ns.Games['cau-go'] = {
    id: 'cau-go',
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
      const remaining = ns.State.getRemainingStudents('cau-go');
      const total = ns.State.data.students.length;
      const doneCount = total - remaining.length;
      const batch = remaining.slice(0, MAX_PER_WAVE);

      this._waveSlots = batch.map((st, i) => ({
        slotId: 'cg_' + i,
        studentId: st.id,
        charSrc: ns.State.getAvatarForStudent(st.id),
        plankSrc: INTACT_PLANKS[i % INTACT_PLANKS.length],
        crackedSrc: CRACKED_PLANKS[i % CRACKED_PLANKS.length],
        status: 'active' // active | broken | safe
      }));

      const waveText = remaining.length > MAX_PER_WAVE
        ? `Đợt hiện tại: ${batch.length} học sinh • Tổng còn lại: ${remaining.length}/${total}`
        : `Đang có ${batch.length} nhân vật trên cầu • Đã hoàn thành: ${doneCount}/${total}`;

      this._stage.innerHTML = `
        <div class="arena arena-cau-go">
          <div class="wave-banner">${batch.length ? waveText : 'Tất cả học sinh đã hoàn thành cầu gỗ!'}</div>
          <div class="cg-abyss-fog"></div>
          <img class="cg-cliff-left" src="assets/images/games/cau-go/props/cliff-left.png" alt="">
          <img class="cg-cliff-right" src="assets/images/games/cau-go/props/cliff-right.png" alt="">
          <div class="cg-bridge-wrap">
            <div class="cg-rope"></div>
            <div class="cg-planks-row" id="cg-row">
              ${this._waveSlots.map((sl, i) => `
                <button class="target-slot cg-slot" data-idx="${i}" title="Nhấn để chọn nhân vật #${i + 1}">
                  <div class="cg-char-wrap" style="animation-delay:${-(i * 0.35)}s">
                    <img src="${sl.charSrc}" alt="Nhân vật ${i + 1}">
                  </div>
                  <img class="cg-plank" src="${sl.plankSrc}" alt="Ván gỗ">
                  <span class="target-num">${i + 1}</span>
                </button>`).join('')}
            </div>
          </div>
        </div>`;

      this._stage.querySelectorAll('.cg-slot').forEach(btn => {
        btn.onclick = () => this._triggerSlot(+btn.dataset.idx);
      });
      this._ctx.onStateChange();
    },

    _breakPlankAnim(slotEl, sl) {
      return new Promise(async resolve => {
        const plank = slotEl.querySelector('.cg-plank');
        slotEl.classList.add('is-cracking');
        ns.Audio.play('woodCrack');
        await wait(420);
        if (plank) plank.src = sl.crackedSrc;
        await wait(240);
        // Wood chips burst
        const chips = document.createElement('img');
        chips.src = CHIPS_IMG;
        chips.className = 'cg-chips-burst';
        slotEl.appendChild(chips);
        slotEl.classList.remove('is-cracking');
        slotEl.classList.add('is-falling');
        ns.Audio.play('fallWhistle');
        await wait(950);
        chips.remove();
        slotEl.classList.remove('is-falling');
        slotEl.classList.add('is-broken', 'is-locked');
        resolve();
      });
    },

    async _triggerSlot(idx) {
      if (this._busy) return;
      const sl = this._waveSlots[idx];
      if (!sl || sl.status !== 'active') return;
      const student = ns.State.getStudentById(sl.studentId);
      if (!student) return;
      const slotEl = this._stage.querySelector(`.cg-slot[data-idx="${idx}"]`);
      const mode = this._ctx.mode;

      this._busy = true;
      this._ctx.setBusy(true);

      if (mode === 'call-name') {
        await this._breakPlankAnim(slotEl, sl);
        sl.status = 'broken';
        ns.QuestionEngine.markStudentUsed('cau-go', student.id, null);
        this._ctx.onStateChange();
        await ns.UI.showNameplate(student, sl.charSrc);
      } else {
        const qRes = ns.QuestionEngine.getNextQuestion('cau-go', mode);
        if (qRes.status !== 'ok') {
          this._busy = false;
          this._ctx.setBusy(false);
          await this._ctx.handleQuestionExhausted();
          return;
        }
        // Spotlight wobble
        slotEl.classList.add('is-cracking');
        ns.Audio.play('click');
        await wait(320);
        slotEl.classList.remove('is-cracking');

        const ans = await ns.UI.showQuestionPanel(student, sl.charSrc, mode, qRes.question);
        if (ans.lock) {
          ns.QuestionEngine.markQuestionUsed('cau-go', qRes.question.id);
          if (ans.outcome === 'correct') {
            slotEl.classList.add('is-celebrate');
            ns.UI.fireworks(false);
            await wait(1150);
            slotEl.classList.remove('is-celebrate');
            slotEl.classList.add('is-done-safe');
            const badge = slotEl.querySelector('.target-num');
            if (badge) badge.textContent = '✓';
            sl.status = 'safe';
            ns.QuestionEngine.markStudentUsed('cau-go', student.id, true);
          } else {
            await this._breakPlankAnim(slotEl, sl);
            sl.status = 'broken';
            ns.QuestionEngine.markStudentUsed('cau-go', student.id, false);
          }
          this._ctx.onStateChange();
        }
      }

      this._busy = false;
      this._ctx.setBusy(false);

      // Advance wave or finish
      const anyActive = this._waveSlots.some(s => s.status === 'active');
      const remaining = ns.State.getRemainingStudents('cau-go');
      if (!remaining.length) {
        this._ctx.onAllFinished();
      } else if (!anyActive) {
        await wait(350);
        ns.UI.toast('Đợt tiếp theo lên cầu gỗ!', 'success');
        this._buildWave();
      }
    },

    pickRandom() {
      if (this._busy) return;
      const actives = this._waveSlots
        .map((s, i) => s.status === 'active' ? i : -1)
        .filter(i => i >= 0);
      if (!actives.length) return;
      this._busy = true;
      this._ctx.setBusy(true);
      let ticks = 0;
      let prev = -1;
      const maxTicks = Math.min(10, actives.length * 2 + 2);
      const timer = setInterval(() => {
        if (prev >= 0) {
          const pel = this._stage.querySelector(`.cg-slot[data-idx="${prev}"]`);
          if (pel) pel.style.filter = '';
        }
        const pick = actives[ticks % actives.length === 0 ? Math.floor(Math.random() * actives.length) : Math.floor(Math.random() * actives.length)];
        const cel = this._stage.querySelector(`.cg-slot[data-idx="${pick}"]`);
        if (cel) cel.style.filter = 'drop-shadow(0 0 22px #FFE066) brightness(1.18)';
        prev = pick;
        ns.Audio.play('shuffleTick');
        ticks++;
        if (ticks >= maxTicks) {
          clearInterval(timer);
          if (prev >= 0) {
            const pel = this._stage.querySelector(`.cg-slot[data-idx="${prev}"]`);
            if (pel) pel.style.filter = '';
          }
          this._busy = false;
          this._triggerSlot(pick);
        }
      }, 110);
    },

    destroy() {
      this._busy = false;
    }
  };
})(window.VQTT);

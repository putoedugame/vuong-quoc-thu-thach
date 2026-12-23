/* =========================================================
   GAME 2: BẮN GÀ SIÊU TỐC
   Horizontal spaceship shooting vertical lasers at flying chickens
   ========================================================= */
window.VQTT = window.VQTT || {};
window.VQTT.Games = window.VQTT.Games || {};

(function (ns) {
  const MAX_PER_WAVE = 12;
  const CHICKENS = Array.from({ length: 12 }, (_, i) =>
    `assets/images/games/ban-ga/chickens/ga_${String(i + 1).padStart(2, '0')}.png`
  );
  const SHIELDED = Array.from({ length: 6 }, (_, i) =>
    `assets/images/games/ban-ga/shielded/ga_khien_${String(i + 1).padStart(2, '0')}.png`
  );

  function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

  ns.Games['ban-ga'] = {
    id: 'ban-ga',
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
      const remaining = ns.State.getRemainingStudents('ban-ga');
      const total = ns.State.data.students.length;
      const done = total - remaining.length;
      const batch = remaining.slice(0, MAX_PER_WAVE);

      this._waveSlots = batch.map((st, i) => ({
        studentId: st.id,
        chickenSrc: CHICKENS[i % CHICKENS.length],
        shieldSrc: SHIELDED[i % SHIELDED.length],
        status: 'active'
      }));

      this._stage.innerHTML = `
        <div class="arena arena-ban-ga" id="bg-arena">
          <div class="wave-banner">${batch.length ? `Đàn gà hiện tại: ${batch.length} • Đã gọi: ${done}/${total}` : 'Đã hoàn thành tất cả học sinh!'}</div>
          <img class="bg-cloud" src="assets/images/games/ban-ga/props/cloud-1.png" style="top:12%;width:150px;animation-delay:-4s;" alt="">
          <img class="bg-cloud" src="assets/images/games/ban-ga/props/cloud-2.png" style="top:28%;width:180px;animation-delay:-15s;animation-duration:36s;" alt="">
          <img class="bg-cloud" src="assets/images/games/ban-ga/props/cloud-3.png" style="top:56%;width:120px;animation-delay:-22s;animation-duration:31s;" alt="">

          <div class="bg-flock">
            ${this._waveSlots.map((sl, i) => `
              <button class="target-slot bg-chicken" data-idx="${i}" style="animation-delay:${-(i * 0.32)}s" title="Nhấn để bắn chú gà #${i + 1}">
                <img class="ck-img" src="${sl.chickenSrc}" alt="Chú gà ${i + 1}">
                <span class="target-num">${i + 1}</span>
              </button>`).join('')}
          </div>

          <div class="bg-spaceship-lane">
            <div class="bg-ship" id="bg-ship">
              <img src="assets/images/games/ban-ga/props/spaceship-cyan.png" alt="Phi thuyền">
            </div>
          </div>
        </div>`;

      const arena = this._stage.querySelector('#bg-arena');
      const ship = this._stage.querySelector('#bg-ship');
      arena.onmousemove = (e) => {
        if (this._busy) return;
        const r = arena.getBoundingClientRect();
        const pct = Math.max(8, Math.min(92, ((e.clientX - r.left) / r.width) * 100));
        ship.style.left = pct + '%';
      };

      this._stage.querySelectorAll('.bg-chicken').forEach(btn => {
        btn.onclick = () => this._triggerSlot(+btn.dataset.idx);
      });
      this._ctx.onStateChange();
    },

    async _fireLaserAt(slotEl) {
      const arena = this._stage.querySelector('#bg-arena');
      const ship = this._stage.querySelector('#bg-ship');
      const ar = arena.getBoundingClientRect();
      const tr = slotEl.getBoundingClientRect();
      const tx = tr.left + tr.width / 2 - ar.left;
      const ty = tr.top + tr.height / 2 - ar.top;

      ship.style.left = Math.max(7, Math.min(93, (tx / ar.width) * 100)) + '%';
      await wait(340);

      ship.classList.add('is-recoil');
      ns.Audio.play('laser');

      const beam = document.createElement('img');
      beam.src = 'assets/images/games/ban-ga/props/laser-beam-vertical.png';
      beam.className = 'bg-laser-beam';
      const beamBottom = ar.height - 96;
      beam.style.left = tx + 'px';
      beam.style.top = ty + 'px';
      beam.style.height = Math.max(40, beamBottom - ty) + 'px';
      arena.appendChild(beam);

      const boom = document.createElement('img');
      boom.src = 'assets/images/games/ban-ga/props/explosion-orange.png';
      boom.className = 'bg-boom';
      boom.style.left = tx + 'px';
      boom.style.top = ty + 'px';
      arena.appendChild(boom);

      slotEl.classList.add('is-hit');
      ns.Audio.play('chickenCluck');
      await wait(430);
      ship.classList.remove('is-recoil');
      slotEl.classList.remove('is-hit');
      beam.remove();
      boom.remove();
    },

    async _triggerSlot(idx) {
      if (this._busy) return;
      const sl = this._waveSlots[idx];
      if (!sl || sl.status !== 'active') return;
      const student = ns.State.getStudentById(sl.studentId);
      if (!student) return;
      const slotEl = this._stage.querySelector(`.bg-chicken[data-idx="${idx}"]`);
      const mode = this._ctx.mode;

      this._busy = true;
      this._ctx.setBusy(true);

      await this._fireLaserAt(slotEl);

      if (mode === 'call-name') {
        slotEl.classList.add('is-falling');
        await wait(780);
        slotEl.classList.add('is-locked');
        sl.status = 'done';
        ns.QuestionEngine.markStudentUsed('ban-ga', student.id, null);
        this._ctx.onStateChange();
        await ns.UI.showNameplate(student, sl.chickenSrc);
      } else {
        const qRes = ns.QuestionEngine.getNextQuestion('ban-ga', mode);
        if (qRes.status !== 'ok') {
          this._busy = false;
          this._ctx.setBusy(false);
          await this._ctx.handleQuestionExhausted();
          return;
        }
        const ans = await ns.UI.showQuestionPanel(student, sl.chickenSrc, mode, qRes.question);
        if (ans.lock) {
          ns.QuestionEngine.markQuestionUsed('ban-ga', qRes.question.id);
          if (ans.outcome === 'correct') {
            ns.UI.fireworks(false);
            slotEl.classList.add('is-falling');
            await wait(850);
            slotEl.classList.add('is-locked');
            sl.status = 'done';
            ns.QuestionEngine.markStudentUsed('ban-ga', student.id, true);
          } else {
            // Chicken raises funny glowing energy shield!
            const img = slotEl.querySelector('.ck-img');
            if (img) img.src = sl.shieldSrc;
            const sh = document.createElement('img');
            sh.src = 'assets/images/games/ban-ga/props/shield-bubble-blue.png';
            sh.className = 'bg-shield-ring';
            slotEl.appendChild(sh);
            slotEl.classList.add('is-shielded');
            ns.Audio.play('shieldBounce');
            await wait(1150);
            sh.remove();
            slotEl.classList.remove('is-shielded');
            slotEl.classList.add('is-locked');
            sl.status = 'shielded';
            ns.QuestionEngine.markStudentUsed('ban-ga', student.id, false);
          }
          this._ctx.onStateChange();
        }
      }

      this._busy = false;
      this._ctx.setBusy(false);

      const remaining = ns.State.getRemainingStudents('ban-ga');
      if (!remaining.length) {
        this._ctx.onAllFinished();
      } else if (!this._waveSlots.some(s => s.status === 'active')) {
        await wait(350);
        ns.UI.toast('Đàn gà mới đã xuất hiện!', 'success');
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
          const pel = this._stage.querySelector(`.bg-chicken[data-idx="${prev}"]`);
          if (pel) pel.style.filter = '';
        }
        const pick = actives[Math.floor(Math.random() * actives.length)];
        const cel = this._stage.querySelector(`.bg-chicken[data-idx="${pick}"]`);
        if (cel) cel.style.filter = 'drop-shadow(0 0 22px #FFE066) brightness(1.22)';
        prev = pick;
        ns.Audio.play('shuffleTick');
        ticks++;
        if (ticks >= maxTicks) {
          clearInterval(timer);
          if (prev >= 0) {
            const pel = this._stage.querySelector(`.bg-chicken[data-idx="${prev}"]`);
            if (pel) pel.style.filter = '';
          }
          this._busy = false;
          this._triggerSlot(pick);
        }
      }, 105);
    },

    destroy() { this._busy = false; }
  };
})(window.VQTT);

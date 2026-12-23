/* =========================================================
   GAME 4: HỐ ĐEN VŨ TRỤ
   Orbiting 3D cartoon planets swirling around a black hole
   ========================================================= */
window.VQTT = window.VQTT || {};
window.VQTT.Games = window.VQTT.Games || {};

(function (ns) {
  const MAX_PER_WAVE = 12;
  const PLANETS = Array.from({ length: 12 }, (_, i) =>
    `assets/images/games/ho-den/planets/hanh_tinh_${String(i + 1).padStart(2, '0')}.png`
  );

  function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

  ns.Games['ho-den'] = {
    id: 'ho-den',
    _busy: false,
    _waveSlots: [],
    _stage: null,
    _ctx: null,
    _raf: null,
    _angle: 0,
    _paused: false,

    mount(stageEl, ctx) {
      this._stage = stageEl;
      this._ctx = ctx;
      this._busy = false;
      this._paused = false;
      this._buildWave();
    },

    _buildWave() {
      if (this._raf) cancelAnimationFrame(this._raf);
      const remaining = ns.State.getRemainingStudents('ho-den');
      const total = ns.State.data.students.length;
      const done = total - remaining.length;
      const batch = remaining.slice(0, MAX_PER_WAVE);

      this._waveSlots = batch.map((st, i) => ({
        studentId: st.id,
        imgSrc: PLANETS[i % PLANETS.length],
        ring: i % 2 === 0 ? 1 : 0, // two graceful concentric elliptical orbits
        baseAngle: (Math.PI * 2 * i) / Math.max(1, batch.length),
        status: 'active'
      }));

      this._stage.innerHTML = `
        <div class="arena arena-ho-den">
          <div class="wave-banner">${batch.length ? `Hành tinh trên quỹ đạo: ${batch.length} • Đã gọi: ${done}/${total}` : 'Đã khám phá hết các hành tinh!'}</div>
          <div class="hd-space-stage" id="hd-space">
            <div class="hd-orbit-ring" style="width:76%;height:72%;"></div>
            <div class="hd-orbit-ring" style="width:52%;height:48%;"></div>
            <div class="hd-blackhole" id="hd-bh">
              <img class="hd-blackhole-aura" src="assets/images/effects/cosmic-portal.png" alt="">
              <img class="hd-blackhole-core" src="assets/images/games/ho-den/sprites/blackhole-vortex-1.png" alt="Hố đen">
            </div>
            ${this._waveSlots.map((sl, i) => `
              <button class="target-slot hd-planet" data-idx="${i}" title="Nhấn để chọn hành tinh #${i + 1}">
                <img src="${sl.imgSrc}" alt="Hành tinh ${i + 1}">
                <span class="target-num">${i + 1}</span>
              </button>`).join('')}
          </div>
        </div>`;

      this._stage.querySelectorAll('.hd-planet').forEach(btn => {
        btn.onclick = () => this._triggerSlot(+btn.dataset.idx);
      });
      this._ctx.onStateChange();
      this._startOrbitLoop();
    },

    _startOrbitLoop() {
      const tick = () => {
        const space = this._stage.querySelector('#hd-space');
        if (!space) return;
        const arena = this._stage.querySelector('.arena-ho-den');
        const modalOpen = document.querySelector('#modal-root .modal-backdrop') !== null;
        if (!this._paused && !modalOpen && !(arena && arena.classList.contains('is-paused'))) {
          this._angle += 0.0028;
        }
        const n = this._waveSlots.length;
        this._waveSlots.forEach((sl, i) => {
          if (sl.status === 'sucked') return;
          const el = this._stage.querySelector(`.hd-planet[data-idx="${i}"]`);
          if (!el || el.classList.contains('is-sucked')) return;
          const rx = n <= 6 ? 32 : (sl.ring === 0 ? 26 : 38);
          const ry = n <= 6 ? 30 : (sl.ring === 0 ? 24 : 36);
          const speedMult = sl.ring === 0 ? 1.15 : 0.85;
          const a = sl.baseAngle + this._angle * speedMult;
          const x = 50 + Math.cos(a) * rx;
          const y = 52 + Math.sin(a) * ry;
          el.style.left = x + '%';
          el.style.top = y + '%';
        });
        this._raf = requestAnimationFrame(tick);
      };
      this._raf = requestAnimationFrame(tick);
    },

    async _suckPlanet(slotEl) {
      const bh = this._stage.querySelector('#hd-bh');
      bh.classList.add('is-pulling');
      ns.Audio.play('blackholePull');
      slotEl.classList.add('is-sucked');
      await wait(960);
      bh.classList.remove('is-pulling');
      slotEl.classList.add('is-locked');
    },

    async _triggerSlot(idx) {
      if (this._busy) return;
      const sl = this._waveSlots[idx];
      if (!sl || sl.status !== 'active') return;
      const student = ns.State.getStudentById(sl.studentId);
      if (!student) return;
      const slotEl = this._stage.querySelector(`.hd-planet[data-idx="${idx}"]`);
      const mode = this._ctx.mode;

      this._busy = true;
      this._paused = true;
      this._ctx.setBusy(true);

      if (mode === 'call-name') {
        await this._suckPlanet(slotEl);
        sl.status = 'sucked';
        ns.QuestionEngine.markStudentUsed('ho-den', student.id, null);
        this._ctx.onStateChange();
        await ns.UI.showNameplate(student, sl.imgSrc);
      } else {
        const qRes = ns.QuestionEngine.getNextQuestion('ho-den', mode);
        if (qRes.status !== 'ok') {
          this._busy = false;
          this._paused = false;
          this._ctx.setBusy(false);
          await this._ctx.handleQuestionExhausted();
          return;
        }
        ns.Audio.play('click');
        const ans = await ns.UI.showQuestionPanel(student, sl.imgSrc, mode, qRes.question);
        if (ans.lock) {
          ns.QuestionEngine.markQuestionUsed('ho-den', qRes.question.id);
          if (ans.outcome === 'correct') {
            ns.Audio.play('planetSparkle');
            ns.UI.fireworks(false);
            slotEl.classList.add('is-celebrate');
            await wait(1150);
            slotEl.classList.remove('is-celebrate');
            slotEl.classList.add('is-done-safe');
            const badge = slotEl.querySelector('.target-num');
            if (badge) badge.textContent = '✓';
            sl.status = 'safe';
            ns.QuestionEngine.markStudentUsed('ho-den', student.id, true);
          } else {
            await this._suckPlanet(slotEl);
            sl.status = 'sucked';
            ns.QuestionEngine.markStudentUsed('ho-den', student.id, false);
          }
          this._ctx.onStateChange();
        }
      }

      this._busy = false;
      this._paused = false;
      this._ctx.setBusy(false);

      const remaining = ns.State.getRemainingStudents('ho-den');
      if (!remaining.length) {
        this._ctx.onAllFinished();
      } else if (!this._waveSlots.some(s => s.status === 'active')) {
        await wait(350);
        ns.UI.toast('Hệ hành tinh mới đã xuất hiện!', 'success');
        this._buildWave();
      }
    },

    pickRandom() {
      if (this._busy) return;
      const actives = this._waveSlots.map((s, i) => s.status === 'active' ? i : -1).filter(i => i >= 0);
      if (!actives.length) return;
      this._busy = true;
      this._paused = true;
      this._ctx.setBusy(true);
      let ticks = 0, prev = -1;
      const maxTicks = Math.min(10, actives.length * 2 + 2);
      const timer = setInterval(() => {
        if (prev >= 0) {
          const pel = this._stage.querySelector(`.hd-planet[data-idx="${prev}"]`);
          if (pel) pel.style.filter = '';
        }
        const pick = actives[Math.floor(Math.random() * actives.length)];
        const cel = this._stage.querySelector(`.hd-planet[data-idx="${pick}"]`);
        if (cel) cel.style.filter = 'drop-shadow(0 0 26px #FFE066) brightness(1.3)';
        prev = pick;
        ns.Audio.play('shuffleTick');
        ticks++;
        if (ticks >= maxTicks) {
          clearInterval(timer);
          if (prev >= 0) {
            const pel = this._stage.querySelector(`.hd-planet[data-idx="${prev}"]`);
            if (pel) pel.style.filter = '';
          }
          this._busy = false;
          this._triggerSlot(pick);
        }
      }, 105);
    },

    destroy() {
      this._busy = false;
      if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
    }
  };
})(window.VQTT);

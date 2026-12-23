/* =========================================================
   GAME 3: TIÊU DIỆT VIRUS
   Cartoon lab spray bottle dissolves cute colorful viruses
   ========================================================= */
window.VQTT = window.VQTT || {};
window.VQTT.Games = window.VQTT.Games || {};

(function (ns) {
  const MAX_PER_WAVE = 15;
  const VIRUSES = Array.from({ length: 15 }, (_, i) =>
    `assets/images/games/virus/monsters/virus_${String(i + 1).padStart(2, '0')}.png`
  );

  const SPRAY_SVG = `
    <svg viewBox="0 0 120 140" width="110" height="128" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="spBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#67E8F9"/><stop offset="100%" stop-color="#0284C7"/>
        </linearGradient>
        <linearGradient id="spHead" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFE066"/><stop offset="100%" stop-color="#F59E0B"/>
        </linearGradient>
      </defs>
      <path d="M52 24 H84 Q92 24 92 34 V40 H44 V32 Q44 24 52 24Z" fill="url(#spHead)" stroke="#FFF" stroke-width="3"/>
      <rect x="46" y="38" width="28" height="16" rx="5" fill="#1E3A8A" stroke="#93C5FD" stroke-width="2"/>
      <path d="M74 42 L98 54 L90 60 L72 48 Z" fill="#FDE047" stroke="#FFF" stroke-width="2"/>
      <rect x="48" y="18" width="14" height="10" rx="3" fill="#22D3EE" stroke="#FFF" stroke-width="2"/>
      <path d="M36 62 Q36 52 60 52 Q84 52 84 62 L92 116 Q92 132 60 132 Q28 132 28 116 Z" fill="url(#spBody)" stroke="#FFF" stroke-width="3.5"/>
      <circle cx="60" cy="94" r="17" fill="#FFFFFF" fill-opacity="0.92"/>
      <path d="M60 83 L66 94 L60 105 L54 94 Z" fill="#0D9488"/>
      <circle cx="48" cy="70" r="5" fill="#FFFFFF" fill-opacity="0.55"/>
    </svg>`;

  function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

  ns.Games['virus'] = {
    id: 'virus',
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
      const remaining = ns.State.getRemainingStudents('virus');
      const total = ns.State.data.students.length;
      const done = total - remaining.length;
      const batch = remaining.slice(0, MAX_PER_WAVE);

      this._waveSlots = batch.map((st, i) => ({
        studentId: st.id,
        imgSrc: VIRUSES[i % VIRUSES.length],
        status: 'active'
      }));

      this._stage.innerHTML = `
        <div class="arena arena-virus" id="vr-arena">
          <div class="wave-banner">${batch.length ? `Virus đáng yêu trong phòng lab: ${batch.length} • Đã gọi: ${done}/${total}` : 'Phòng thí nghiệm đã sạch bong!'}</div>
          <div class="vr-field">
            ${this._waveSlots.map((sl, i) => `
              <button class="target-slot vr-monster" data-idx="${i}" style="animation-delay:${-(i * 0.28)}s" title="Nhấn để xịt bong bóng virus #${i + 1}">
                <img src="${sl.imgSrc}" alt="Virus ${i + 1}">
                <span class="target-num">${i + 1}</span>
              </button>`).join('')}
          </div>
          <div class="vr-spray-holder" id="vr-spray">${SPRAY_SVG}</div>
        </div>`;

      const arena = this._stage.querySelector('#vr-arena');
      const spray = this._stage.querySelector('#vr-spray');
      arena.onmousemove = (e) => {
        if (this._busy) return;
        const r = arena.getBoundingClientRect();
        spray.style.left = Math.max(8, Math.min(92, ((e.clientX - r.left) / r.width) * 100)) + '%';
      };

      this._stage.querySelectorAll('.vr-monster').forEach(btn => {
        btn.onclick = () => this._triggerSlot(+btn.dataset.idx);
      });
      this._ctx.onStateChange();
    },

    async _sprayAt(slotEl) {
      const arena = this._stage.querySelector('#vr-arena');
      const spray = this._stage.querySelector('#vr-spray');
      const ar = arena.getBoundingClientRect();
      const tr = slotEl.getBoundingClientRect();
      const tx = tr.left + tr.width / 2 - ar.left;
      const ty = tr.top + tr.height / 2 - ar.top;

      spray.style.left = Math.max(8, Math.min(92, (tx / ar.width) * 100)) + '%';
      await wait(320);

      spray.classList.add('is-spraying');
      ns.Audio.play('sprayMist');

      const mist = document.createElement('div');
      mist.className = 'vr-mist-cone';
      mist.style.left = tx + 'px';
      mist.style.top = ty + 'px';
      arena.appendChild(mist);

      ns.UI.bubbleBurst(tr.left + tr.width / 2, tr.top + tr.height / 2);
      await wait(480);
      spray.classList.remove('is-spraying');
      mist.remove();
    },

    async _triggerSlot(idx) {
      if (this._busy) return;
      const sl = this._waveSlots[idx];
      if (!sl || sl.status !== 'active') return;
      const student = ns.State.getStudentById(sl.studentId);
      if (!student) return;
      const slotEl = this._stage.querySelector(`.vr-monster[data-idx="${idx}"]`);
      const mode = this._ctx.mode;

      this._busy = true;
      this._ctx.setBusy(true);

      if (mode === 'call-name') {
        await this._sprayAt(slotEl);
        ns.Audio.play('bubblePop');
        slotEl.classList.add('is-dissolve');
        await wait(780);
        slotEl.classList.add('is-locked');
        sl.status = 'done';
        ns.QuestionEngine.markStudentUsed('virus', student.id, null);
        this._ctx.onStateChange();
        await ns.UI.showNameplate(student, sl.imgSrc);
      } else {
        const qRes = ns.QuestionEngine.getNextQuestion('virus', mode);
        if (qRes.status !== 'ok') {
          this._busy = false;
          this._ctx.setBusy(false);
          await this._ctx.handleQuestionExhausted();
          return;
        }
        ns.Audio.play('click');
        const ans = await ns.UI.showQuestionPanel(student, sl.imgSrc, mode, qRes.question);
        if (ans.lock) {
          ns.QuestionEngine.markQuestionUsed('virus', qRes.question.id);
          if (ans.outcome === 'correct') {
            await this._sprayAt(slotEl);
            ns.Audio.play('bubblePop');
            ns.UI.fireworks(false);
            slotEl.classList.add('is-dissolve');
            await wait(820);
            slotEl.classList.add('is-locked');
            sl.status = 'done';
            ns.QuestionEngine.markStudentUsed('virus', student.id, true);
          } else {
            // Funny puffed grumpy virus (cute, never scary!)
            slotEl.classList.add('is-angry');
            ns.Audio.play('virusGrumble');
            await wait(1200);
            slotEl.classList.remove('is-angry');
            slotEl.classList.add('is-locked');
            sl.status = 'angry';
            ns.QuestionEngine.markStudentUsed('virus', student.id, false);
          }
          this._ctx.onStateChange();
        }
      }

      this._busy = false;
      this._ctx.setBusy(false);

      const remaining = ns.State.getRemainingStudents('virus');
      if (!remaining.length) {
        this._ctx.onAllFinished();
      } else if (!this._waveSlots.some(s => s.status === 'active')) {
        await wait(350);
        ns.UI.toast('Đợt virus mới đã bay tới!', 'success');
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
          const pel = this._stage.querySelector(`.vr-monster[data-idx="${prev}"]`);
          if (pel) pel.style.filter = '';
        }
        const pick = actives[Math.floor(Math.random() * actives.length)];
        const cel = this._stage.querySelector(`.vr-monster[data-idx="${pick}"]`);
        if (cel) cel.style.filter = 'drop-shadow(0 0 22px #2DD4BF) brightness(1.22)';
        prev = pick;
        ns.Audio.play('shuffleTick');
        ticks++;
        if (ticks >= maxTicks) {
          clearInterval(timer);
          if (prev >= 0) {
            const pel = this._stage.querySelector(`.vr-monster[data-idx="${prev}"]`);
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

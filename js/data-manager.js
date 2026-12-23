/* =========================================================
   VQTT - Student & Question CRUD + Validation
   ========================================================= */
window.VQTT = window.VQTT || {};

(function (ns) {
  function cleanStr(s) {
    return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  }

  const DataManager = {
    cleanStr,

    addStudent(name, group) {
      const n = cleanStr(name);
      if (!n) return { ok: false, error: 'Tên học sinh không được để trống.' };
      const st = { id: ns.State.uid('st'), name: n, group: cleanStr(group) || '' };
      ns.State.data.students.push(st);
      ns.State.data.dirty = true;
      return { ok: true, item: st };
    },

    addStudentsBulk(rawText) {
      const lines = String(rawText || '').split(/\r?\n/).map(l => cleanStr(l.replace(/^\d+[\.)\-\s]+/, ''))).filter(Boolean);
      if (!lines.length) return { ok: false, error: 'Chưa có tên học sinh nào để thêm.' };
      lines.forEach(n => {
        ns.State.data.students.push({ id: ns.State.uid('st'), name: n, group: '' });
      });
      ns.State.data.dirty = true;
      return { ok: true, count: lines.length };
    },

    updateStudent(id, name, group) {
      const n = cleanStr(name);
      if (!n) return { ok: false, error: 'Tên học sinh không được để trống.' };
      const st = ns.State.data.students.find(x => x.id === id);
      if (!st) return { ok: false, error: 'Không tìm thấy học sinh.' };
      st.name = n;
      st.group = cleanStr(group);
      ns.State.data.dirty = true;
      return { ok: true, item: st };
    },

    deleteStudent(id) {
      ns.State.data.students = ns.State.data.students.filter(x => x.id !== id);
      Object.values(ns.State.data.sessions).forEach(se => {
        se.usedStudentIds = se.usedStudentIds.filter(sid => sid !== id);
      });
      ns.State.data.dirty = true;
    },

    clearAllStudents() {
      ns.State.data.students = [];
      ns.State.resetAllSessions();
      ns.State.data.dirty = true;
    },

    addQuizQuestion(payload) {
      const text = cleanStr(payload.text);
      const A = cleanStr(payload.A);
      const B = cleanStr(payload.B);
      const C = cleanStr(payload.C);
      const D = cleanStr(payload.D);
      const ans = cleanStr(payload.correctAnswer).toUpperCase();
      if (!text) return { ok: false, error: 'Vui lòng nhập nội dung câu hỏi.' };
      if (!A || !B || !C || !D) return { ok: false, error: 'Vui lòng nhập đủ 4 phương án A, B, C, D.' };
      if (!['A', 'B', 'C', 'D'].includes(ans)) return { ok: false, error: 'Đáp án đúng phải là A, B, C hoặc D.' };
      const q = {
        id: ns.State.uid('q'),
        type: 'quiz',
        text,
        options: { A, B, C, D },
        correctAnswer: ans,
        explanation: cleanStr(payload.explanation)
      };
      ns.State.data.questions.quiz.push(q);
      ns.State.data.dirty = true;
      return { ok: true, item: q };
    },

    updateQuizQuestion(id, payload) {
      const q = ns.State.data.questions.quiz.find(x => x.id === id);
      if (!q) return { ok: false, error: 'Không tìm thấy câu hỏi.' };
      const text = cleanStr(payload.text);
      const A = cleanStr(payload.A);
      const B = cleanStr(payload.B);
      const C = cleanStr(payload.C);
      const D = cleanStr(payload.D);
      const ans = cleanStr(payload.correctAnswer).toUpperCase();
      if (!text) return { ok: false, error: 'Nội dung câu hỏi không được để trống.' };
      if (!A || !B || !C || !D) return { ok: false, error: 'Vui lòng nhập đủ 4 phương án A, B, C, D.' };
      if (!['A', 'B', 'C', 'D'].includes(ans)) return { ok: false, error: 'Đáp án đúng phải là A, B, C hoặc D.' };
      q.text = text;
      q.options = { A, B, C, D };
      q.correctAnswer = ans;
      q.explanation = cleanStr(payload.explanation);
      ns.State.data.dirty = true;
      return { ok: true, item: q };
    },

    addEssayQuestion(payload) {
      const text = cleanStr(payload.text);
      if (!text) return { ok: false, error: 'Vui lòng nhập nội dung câu hỏi tự luận.' };
      const e = {
        id: ns.State.uid('e'),
        type: 'essay',
        text,
        hint: cleanStr(payload.hint)
      };
      ns.State.data.questions.essay.push(e);
      ns.State.data.dirty = true;
      return { ok: true, item: e };
    },

    updateEssayQuestion(id, payload) {
      const e = ns.State.data.questions.essay.find(x => x.id === id);
      if (!e) return { ok: false, error: 'Không tìm thấy câu hỏi.' };
      const text = cleanStr(payload.text);
      if (!text) return { ok: false, error: 'Nội dung câu hỏi tự luận không được để trống.' };
      e.text = text;
      e.hint = cleanStr(payload.hint);
      ns.State.data.dirty = true;
      return { ok: true, item: e };
    },

    deleteQuestion(type, id) {
      if (type === 'quiz') {
        ns.State.data.questions.quiz = ns.State.data.questions.quiz.filter(q => q.id !== id);
      } else {
        ns.State.data.questions.essay = ns.State.data.questions.essay.filter(q => q.id !== id);
      }
      Object.values(ns.State.data.sessions).forEach(se => {
        se.usedQuestionIds = se.usedQuestionIds.filter(qid => qid !== id);
      });
      ns.State.data.dirty = true;
    },

    clearQuestions(type) {
      if (type === 'quiz') ns.State.data.questions.quiz = [];
      else ns.State.data.questions.essay = [];
      ns.State.data.dirty = true;
    },

    validateBeforePlay(mode) {
      const d = ns.State.data;
      if (!d.students.length) {
        return { ok: false, message: 'Chưa có học sinh nào! Hãy thêm ít nhất 1 học sinh hoặc tải file Excel/Word.' };
      }
      if (mode === 'quiz' && !d.questions.quiz.length) {
        return { ok: false, message: 'Chế độ Trắc nghiệm cần ít nhất 1 câu hỏi A/B/C/D.' };
      }
      if (mode === 'essay' && !d.questions.essay.length) {
        return { ok: false, message: 'Chế độ Tự luận cần ít nhất 1 câu hỏi tự luận.' };
      }
      return { ok: true };
    },

    loadDefaultSample() {
      const fresh = ns.State.createDefaultData();
      ns.State.data.students = fresh.students;
      ns.State.data.questions = fresh.questions;
      ns.State.data.datasetName = fresh.datasetName;
      ns.State.resetAllSessions();
      ns.State.save();
    }
  };

  ns.DataManager = DataManager;
})(window.VQTT);

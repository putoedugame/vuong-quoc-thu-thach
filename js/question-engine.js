/* =========================================================
   VQTT - Question & Turn Selection Engine
   Prevents duplicates per round; handles shuffle & repeat
   ========================================================= */
window.VQTT = window.VQTT || {};

(function (ns) {
  const QuestionEngine = {
    pickRandomStudent(gameId, poolIds) {
      const session = ns.State.getSession(gameId);
      const used = new Set(session.usedStudentIds);
      let candidates = ns.State.data.students.filter(st => !used.has(st.id));
      if (Array.isArray(poolIds) && poolIds.length) {
        const allowed = new Set(poolIds);
        const filtered = candidates.filter(st => allowed.has(st.id));
        if (filtered.length) candidates = filtered;
      }
      if (!candidates.length) return null;
      return candidates[Math.floor(Math.random() * candidates.length)];
    },

    getNextQuestion(gameId, mode) {
      const qType = mode === 'essay' ? 'essay' : 'quiz';
      const bank = ns.State.data.questions[qType] || [];
      if (!bank.length) return { status: 'empty', question: null };

      const session = ns.State.getSession(gameId);
      const used = new Set(session.usedQuestionIds);
      let remaining = bank.filter(q => !used.has(q.id));

      if (!remaining.length) {
        if (ns.State.data.settings.allowRepeatQuestions) {
          // Reset only used question IDs for this type
          const idsOfType = new Set(bank.map(q => q.id));
          session.usedQuestionIds = session.usedQuestionIds.filter(id => !idsOfType.has(id));
          remaining = bank.slice();
        } else {
          return { status: 'exhausted', question: null };
        }
      }

      const pick = ns.State.data.settings.shuffleQuestions
        ? remaining[Math.floor(Math.random() * remaining.length)]
        : remaining[0];

      return { status: 'ok', question: pick };
    },

    markQuestionUsed(gameId, questionId) {
      if (!questionId) return;
      const s = ns.State.getSession(gameId);
      if (!s.usedQuestionIds.includes(questionId)) s.usedQuestionIds.push(questionId);
      ns.State.save();
    },

    markStudentUsed(gameId, studentId, isCorrect) {
      if (!studentId) return;
      const s = ns.State.getSession(gameId);
      if (!s.usedStudentIds.includes(studentId)) s.usedStudentIds.push(studentId);
      if (isCorrect === true) s.correctCount++;
      if (isCorrect === false) s.wrongCount++;
      ns.State.save();
    },

    resetQuestionRound(gameId, mode) {
      const qType = mode === 'essay' ? 'essay' : 'quiz';
      const bank = ns.State.data.questions[qType] || [];
      const idsOfType = new Set(bank.map(q => q.id));
      const s = ns.State.getSession(gameId);
      s.usedQuestionIds = s.usedQuestionIds.filter(id => !idsOfType.has(id));
      ns.State.save();
    }
  };

  ns.QuestionEngine = QuestionEngine;
})(window.VQTT);

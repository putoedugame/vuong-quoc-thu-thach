/* =========================================================
   VQTT - Central Application State & Constants
   ========================================================= */
window.VQTT = window.VQTT || {};

(function (ns) {
  const STORAGE_KEY = 'vqtt_app_state_v1';

  const GAMES = [
    {
      id: 'cau-go',
      name: 'CẦU GỖ ĐỊNH MỆNH',
      zone: 'Cầu gỗ bắc qua vực sâu',
      thumb: 'assets/images/backgrounds/thumb-cau-go.jpg',
      accent: '#D97706'
    },
    {
      id: 'ban-ga',
      name: 'BẮN GÀ SIÊU TỐC',
      zone: 'Bầu trời nông trại ngoài không gian',
      thumb: 'assets/images/backgrounds/thumb-ban-ga.jpg',
      accent: '#0284C7'
    },
    {
      id: 'virus',
      name: 'TIÊU DIỆT VIRUS',
      zone: 'Phòng thí nghiệm kỳ thú',
      thumb: 'assets/images/backgrounds/thumb-virus.jpg',
      accent: '#0D9488'
    },
    {
      id: 'ho-den',
      name: 'HỐ ĐEN VŨ TRỤ',
      zone: 'Thiên hà và hố đen',
      thumb: 'assets/images/backgrounds/thumb-ho-den.jpg',
      accent: '#7C3AED'
    },
    {
      id: 'ufo',
      name: 'UFO TRUY TÌM BÍ ẨN',
      zone: 'Bầu trời UFO bí ẩn',
      thumb: 'assets/images/backgrounds/thumb-ufo.jpg',
      accent: '#2563EB'
    }
  ];

  const MODES = {
    'call-name': {
      id: 'call-name',
      label: 'GỌI TÊN HỌC SINH',
      short: 'Gọi tên',
      pillClass: 'pill-call-name',
      icon: '🙋',
      desc: 'Chọn ngẫu nhiên hoặc nhấn trực tiếp vào mục tiêu để gọi học sinh tham gia hoạt động.'
    },
    'quiz': {
      id: 'quiz',
      label: 'TRẮC NGHIỆM',
      short: 'Trắc nghiệm',
      pillClass: 'pill-quiz',
      icon: '📘',
      desc: 'Học sinh trả lời câu hỏi trắc nghiệm gồm 4 phương án A, B, C, D với hiệu ứng sinh động.'
    },
    'essay': {
      id: 'essay',
      label: 'TỰ LUẬN',
      short: 'Tự luận',
      pillClass: 'pill-essay',
      icon: '💬',
      desc: 'Hiển thị câu hỏi mở kèm gợi ý cho giáo viên. Giáo viên nghe và xác nhận Đúng / Chưa đúng.'
    }
  };

  const CHIBI_LIST = [
    'assets/images/games/cau-go/characters/01_hiep_si_nhi.png',
    'assets/images/games/cau-go/characters/02_phap_su_nhi.png',
    'assets/images/games/cau-go/characters/03_nha_tham_hiem.png',
    'assets/images/games/cau-go/characters/04_cong_chua_phieu_luu.png',
    'assets/images/games/cau-go/characters/05_hoang_tu_nhi.png',
    'assets/images/games/cau-go/characters/06_be_dau_bep.png',
    'assets/images/games/cau-go/characters/07_co_be_tho_may.png',
    'assets/images/games/cau-go/characters/08_chu_lun_rung_xanh.png',
    'assets/images/games/cau-go/characters/09_cau_be_cao_boi.png',
    'assets/images/games/cau-go/characters/10_co_be_cung_thu.png',
    'assets/images/games/cau-go/characters/11_chu_yeu_tinh.png',
    'assets/images/games/cau-go/characters/12_chien_binh_rong_con.png'
  ];

  function createEmptySession(gameId) {
    return {
      game: gameId || null,
      usedStudentIds: [],
      usedQuestionIds: [],
      lockedTargetIds: [],
      safeTargetIds: [],
      correctCount: 0,
      wrongCount: 0,
      waveIndex: 0
    };
  }

  function createDefaultData() {
    return {
      datasetName: 'Lớp 4A – Dữ liệu mẫu',
      mode: 'quiz',
      students: [
        { id: 'st_001', name: 'Nguyễn Minh An', group: 'Tổ 1' },
        { id: 'st_002', name: 'Trần Gia Bảo', group: 'Tổ 1' },
        { id: 'st_003', name: 'Lê Hoàng Chi', group: 'Tổ 1' },
        { id: 'st_004', name: 'Phạm Đức Dũng', group: 'Tổ 1' },
        { id: 'st_005', name: 'Vũ Hải Đăng', group: 'Tổ 2' },
        { id: 'st_006', name: 'Đặng Khánh Hà', group: 'Tổ 2' },
        { id: 'st_007', name: 'Bùi Gia Huy', group: 'Tổ 2' },
        { id: 'st_008', name: 'Đỗ Ngọc Lan', group: 'Tổ 2' },
        { id: 'st_009', name: 'Hồ Tuấn Kiệt', group: 'Tổ 3' },
        { id: 'st_010', name: 'Ngô Thảo Linh', group: 'Tổ 3' },
        { id: 'st_011', name: 'Dương Quốc Minh', group: 'Tổ 3' },
        { id: 'st_012', name: 'Lý Bảo Ngọc', group: 'Tổ 3' }
      ],
      questions: {
        quiz: [
          {
            id: 'q_001', type: 'quiz',
            text: 'Kết quả của phép tính 245 + 155 là bao nhiêu?',
            options: { A: '390', B: '400', C: '410', D: '380' },
            correctAnswer: 'B',
            explanation: '245 + 155 = 400.'
          },
          {
            id: 'q_002', type: 'quiz',
            text: 'Hành tinh nào nằm gần Mặt Trời nhất trong Hệ Mặt Trời?',
            options: { A: 'Sao Kim', B: 'Sao Hỏa', C: 'Sao Thủy', D: 'Trái Đất' },
            correctAnswer: 'C',
            explanation: 'Sao Thủy là hành tinh gần Mặt Trời nhất.'
          },
          {
            id: 'q_003', type: 'quiz',
            text: 'Từ nào sau đây là từ láy?',
            options: { A: 'nhà cửa', B: 'lung linh', C: 'bàn ghế', D: 'sách vở' },
            correctAnswer: 'B',
            explanation: '“lung linh” là từ láy âm đầu l-.'
          },
          {
            id: 'q_004', type: 'quiz',
            text: 'Thủ đô của Việt Nam là thành phố nào?',
            options: { A: 'TP. Hồ Chí Minh', B: 'Đà Nẵng', C: 'Huế', D: 'Hà Nội' },
            correctAnswer: 'D',
            explanation: 'Hà Nội là thủ đô của nước Việt Nam.'
          },
          {
            id: 'q_005', type: 'quiz',
            text: 'Một hình chữ nhật dài 8 cm, rộng 5 cm. Chu vi của hình đó là:',
            options: { A: '26 cm', B: '40 cm', C: '13 cm', D: '20 cm' },
            correctAnswer: 'A',
            explanation: 'Chu vi = (8 + 5) × 2 = 26 cm.'
          },
          {
            id: 'q_006', type: 'quiz',
            text: 'Nước lỏng chuyển thành hơi nước gọi là hiện tượng gì?',
            options: { A: 'Đông đặc', B: 'Nóng chảy', C: 'Ngưng tụ', D: 'Bay hơi' },
            correctAnswer: 'D',
            explanation: 'Đó là hiện tượng bay hơi.'
          },
          {
            id: 'q_007', type: 'quiz',
            text: 'Số liền sau của số 999 là số nào?',
            options: { A: '998', B: '1000', C: '1001', D: '990' },
            correctAnswer: 'B',
            explanation: '999 + 1 = 1000.'
          },
          {
            id: 'q_008', type: 'quiz',
            text: 'Bộ phận nào của cây xanh chủ yếu thực hiện quá trình quang hợp?',
            options: { A: 'Rễ cây', B: 'Thân cây', C: 'Lá cây', D: 'Hoa' },
            correctAnswer: 'C',
            explanation: 'Lá cây chứa chất diệp lục giúp quang hợp.'
          },
          {
            id: 'q_009', type: 'quiz',
            text: 'Kết quả của phép chia 84 : 4 là bao nhiêu?',
            options: { A: '20', B: '21', C: '22', D: '24' },
            correctAnswer: 'B',
            explanation: '84 : 4 = 21.'
          },
          {
            id: 'q_010', type: 'quiz',
            text: 'Trong câu “Chú mèo đang ngủ say”, từ nào chỉ hoạt động/trạng thái?',
            options: { A: 'Chú mèo', B: 'đang', C: 'ngủ', D: 'say' },
            correctAnswer: 'C',
            explanation: 'Từ “ngủ” là động từ chỉ trạng thái.'
          },
          {
            id: 'q_011', type: 'quiz',
            text: 'Một tuần lễ có tất cả bao nhiêu giờ?',
            options: { A: '148 giờ', B: '168 giờ', C: '156 giờ', D: '172 giờ' },
            correctAnswer: 'B',
            explanation: '7 × 24 = 168 giờ.'
          },
          {
            id: 'q_012', type: 'quiz',
            text: 'Số góc vuông có trong một hình vuông là:',
            options: { A: '2 góc', B: '3 góc', C: '4 góc', D: '5 góc' },
            correctAnswer: 'C',
            explanation: 'Hình vuông có 4 góc vuông.'
          }
        ],
        essay: [
          {
            id: 'e_001', type: 'essay',
            text: 'Kể tên 3 việc em có thể làm mỗi ngày để giữ gìn trường lớp xanh – sạch – đẹp.',
            hint: 'Vứt rác đúng nơi quy định, tiết kiệm điện nước, chăm sóc cây xanh.'
          },
          {
            id: 'e_002', type: 'essay',
            text: 'Nêu 2 lợi ích của việc đọc sách mỗi ngày đối với học sinh tiểu học.',
            hint: 'Mở rộng vốn từ vựng, rèn tư duy sáng tạo và biết thêm nhiều kiến thức.'
          },
          {
            id: 'e_003', type: 'essay',
            text: 'Đặt một câu có sử dụng hình ảnh so sánh để tả bầu trời buổi sáng.',
            hint: 'Ví dụ: Bầu trời buổi sáng trong xanh như tấm lụa khổng lồ.'
          },
          {
            id: 'e_004', type: 'essay',
            text: 'Có 36 quyển vở chia đều cho 4 bạn. Mỗi bạn nhận được bao nhiêu quyển? Em hãy giải thích cách làm.',
            hint: '36 : 4 = 9 quyển vở.'
          },
          {
            id: 'e_005', type: 'essay',
            text: 'Vì sao chúng ta cần rửa tay bằng xà phòng trước khi ăn?',
            hint: 'Loại bỏ bụi bẩn, vi khuẩn có hại để phòng tránh bệnh tật.'
          },
          {
            id: 'e_006', type: 'essay',
            text: 'Giới thiệu ngắn gọn về một danh lam thắng cảnh Việt Nam mà em yêu thích.',
            hint: 'Gợi ý: Vịnh Hạ Long, Phố cổ Hội An, Tràng An, Hồ Hoàn Kiếm...'
          }
        ]
      },
      sessions: {
        'cau-go': createEmptySession('cau-go'),
        'ban-ga': createEmptySession('ban-ga'),
        'virus': createEmptySession('virus'),
        'ho-den': createEmptySession('ho-den'),
        'ufo': createEmptySession('ufo')
      },
      currentGame: null,
      settings: {
        music: true,
        soundEffects: true,
        shuffleQuestions: true,
        allowRepeatQuestions: false,
        ufoShowNamesInitially: false,
        timerSeconds: 0
      },
      dirty: false
    };
  }

  const State = {
    STORAGE_KEY,
    GAMES,
    MODES,
    CHIBI_LIST,
    data: createDefaultData(),
    hasSavedSession: false,

    createEmptySession,
    createDefaultData,

    uid(prefix) {
      return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    },

    getSession(gameId) {
      const id = gameId || this.data.currentGame;
      if (!id) return createEmptySession(null);
      if (!this.data.sessions[id]) this.data.sessions[id] = createEmptySession(id);
      return this.data.sessions[id];
    },

    resetSession(gameId) {
      const id = gameId || this.data.currentGame;
      if (!id) return;
      this.data.sessions[id] = createEmptySession(id);
      this.save();
    },

    resetAllSessions() {
      GAMES.forEach(g => {
        this.data.sessions[g.id] = createEmptySession(g.id);
      });
      this.save();
    },

    getRemainingStudents(gameId) {
      const s = this.getSession(gameId);
      const used = new Set(s.usedStudentIds);
      return this.data.students.filter(st => !used.has(st.id));
    },

    getStudentById(id) {
      return this.data.students.find(st => st.id === id) || null;
    },

    getAvatarForStudent(studentId) {
      const idx = this.data.students.findIndex(st => st.id === studentId);
      const i = idx >= 0 ? idx % CHIBI_LIST.length : Math.floor(Math.random() * CHIBI_LIST.length);
      return CHIBI_LIST[i];
    },

    save() {
      try {
        this.data.dirty = false;
        this.data.savedAt = new Date().toISOString();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
        return true;
      } catch (err) {
        console.warn('Không thể lưu localStorage:', err);
        return false;
      }
    },

    peekSaved() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.students)) return null;
        const hasProgress = parsed.sessions && Object.values(parsed.sessions).some(
          se => se && Array.isArray(se.usedStudentIds) && se.usedStudentIds.length > 0
        );
        return { parsed, hasProgress };
      } catch (e) {
        return null;
      }
    },

    loadFromObject(obj) {
      const def = createDefaultData();
      this.data = Object.assign(def, obj);
      if (!this.data.questions) this.data.questions = def.questions;
      if (!Array.isArray(this.data.questions.quiz)) this.data.questions.quiz = [];
      if (!Array.isArray(this.data.questions.essay)) this.data.questions.essay = [];
      if (!this.data.settings) this.data.settings = def.settings;
      else this.data.settings = Object.assign(def.settings, this.data.settings);
      if (!this.data.sessions) this.data.sessions = def.sessions;
      GAMES.forEach(g => {
        if (!this.data.sessions[g.id]) this.data.sessions[g.id] = createEmptySession(g.id);
      });
      this.data.dirty = false;
    }
  };

  ns.State = State;
})(window.VQTT);

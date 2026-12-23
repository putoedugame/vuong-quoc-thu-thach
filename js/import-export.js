/* =========================================================
   VQTT - 100% Offline Import/Export Engine
   Supports: .xlsx (pure ZIP+XML), .docx (pure ZIP+XML),
             .csv, .txt, and .json backup/restore!
   ========================================================= */
window.VQTT = window.VQTT || {};

(function (ns) {
  function normKey(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]/g, '');
  }

  // ---- Pure Browser ZIP Reader (supports method 0 STORED & 8 DEFLATE via DecompressionStream) ----
  async function inflateRaw(uint8) {
    if (typeof DecompressionStream !== 'undefined') {
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(uint8);
      writer.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      return new Uint8Array(buf);
    }
    throw new Error('Trình duyệt của bạn quá cũ nên chưa hỗ trợ giải nén file Excel/Word trực tiếp. Hãy dùng Chrome/Edge mới hoặc xuất file sang .CSV/.TXT.');
  }

  async function unzipEntries(arrayBuffer) {
    const view = new DataView(arrayBuffer);
    const bytes = new Uint8Array(arrayBuffer);
    const dec = new TextDecoder('utf-8');
    // Find End of Central Directory (signature 0x06054b50)
    let eocd = -1;
    const minPos = Math.max(0, bytes.length - 65558);
    for (let i = bytes.length - 22; i >= minPos; i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd === -1) throw new Error('Tệp không đúng định dạng .xlsx / .docx hợp lệ (không phải tệp ZIP).');

    const totalEntries = view.getUint16(eocd + 10, true);
    let cdOffset = view.getUint32(eocd + 16, true);
    const files = {};

    for (let e = 0; e < totalEntries; e++) {
      if (view.getUint32(cdOffset, true) !== 0x02014b50) break;
      const method = view.getUint16(cdOffset + 10, true);
      const compSize = view.getUint32(cdOffset + 20, true);
      const nameLen = view.getUint16(cdOffset + 28, true);
      const extraLen = view.getUint16(cdOffset + 30, true);
      const commentLen = view.getUint16(cdOffset + 32, true);
      const localHeaderOffset = view.getUint32(cdOffset + 42, true);
      const name = dec.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
      cdOffset += 46 + nameLen + extraLen + commentLen;

      if (name.endsWith('/')) continue;
      // Read local file header to get data offset
      const lhNameLen = view.getUint16(localHeaderOffset + 26, true);
      const lhExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
      const compData = bytes.subarray(dataStart, dataStart + compSize);

      files[name] = async () => {
        if (method === 0) return dec.decode(compData);
        if (method === 8) return dec.decode(await inflateRaw(compData));
        throw new Error('Phương thức nén không hỗ trợ trong tệp: ' + name);
      };
    }
    return files;
  }

  function colToIdx(colRef) {
    const letters = (colRef || '').replace(/[^A-Z]/gi, '').toUpperCase();
    let idx = 0;
    for (let i = 0; i < letters.length; i++) {
      idx = idx * 26 + (letters.charCodeAt(i) - 64);
    }
    return Math.max(0, idx - 1);
  }

  function parseXml(xmlText) {
    return new DOMParser().parseFromString(xmlText, 'application/xml');
  }

  // ---- Parse .XLSX ----
  async function parseXlsx(file) {
    const ab = await file.arrayBuffer();
    const entries = await unzipEntries(ab);
    if (!entries['xl/workbook.xml']) throw new Error('Tệp Excel thiếu xl/workbook.xml.');

    // Shared Strings
    const sharedStrings = [];
    if (entries['xl/sharedStrings.xml']) {
      const ssXml = parseXml(await entries['xl/sharedStrings.xml']());
      const siNodes = ssXml.getElementsByTagName('si');
      for (let i = 0; i < siNodes.length; i++) {
        const tNodes = siNodes[i].getElementsByTagName('t');
        let str = '';
        for (let j = 0; j < tNodes.length; j++) str += tNodes[j].textContent || '';
        sharedStrings.push(str);
      }
    }

    // Rels mapping rId -> path
    const relMap = {};
    if (entries['xl/_rels/workbook.xml.rels']) {
      const relXml = parseXml(await entries['xl/_rels/workbook.xml.rels']());
      const rels = relXml.getElementsByTagName('Relationship');
      for (let i = 0; i < rels.length; i++) {
        const id = rels[i].getAttribute('Id');
        let target = rels[i].getAttribute('Target') || '';
        target = target.replace(/^\/+/, '');
        if (!target.startsWith('xl/')) target = 'xl/' + target;
        relMap[id] = target;
      }
    }

    const wbXml = parseXml(await entries['xl/workbook.xml']());
    const sheetNodes = wbXml.getElementsByTagName('sheet');
    const sheets = {};
    for (let i = 0; i < sheetNodes.length; i++) {
      const name = sheetNodes[i].getAttribute('name') || ('Sheet' + (i + 1));
      const rid = sheetNodes[i].getAttribute('r:id') || sheetNodes[i].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      const path = relMap[rid] || ('xl/worksheets/sheet' + (i + 1) + '.xml');
      if (!entries[path]) continue;
      const wsXml = parseXml(await entries[path]());
      const rowNodes = wsXml.getElementsByTagName('row');
      const rows = [];
      for (let r = 0; r < rowNodes.length; r++) {
        const cNodes = rowNodes[r].getElementsByTagName('c');
        const rowArr = [];
        for (let c = 0; c < cNodes.length; c++) {
          const cell = cNodes[c];
          const ref = cell.getAttribute('r') || '';
          const ci = ref ? colToIdx(ref) : c;
          const t = cell.getAttribute('t') || '';
          let val = '';
          if (t === 's') {
            const vNode = cell.getElementsByTagName('v')[0];
            if (vNode) val = sharedStrings[parseInt(vNode.textContent, 10)] || '';
          } else if (t === 'inlineStr') {
            const tNodes = cell.getElementsByTagName('t');
            for (let k = 0; k < tNodes.length; k++) val += tNodes[k].textContent || '';
          } else {
            const vNode = cell.getElementsByTagName('v')[0];
            if (vNode) val = vNode.textContent || '';
          }
          rowArr[ci] = ns.DataManager.cleanStr(val);
        }
        if (rowArr.some(x => x)) rows.push(rowArr);
      }
      sheets[name] = rows;
    }

    return extractFromSheets(sheets);
  }

  function findCol(headers, candidates) {
    const norms = headers.map(normKey);
    for (const cand of candidates) {
      const idx = norms.findIndex(h => h === cand || h.includes(cand));
      if (idx !== -1) return idx;
    }
    return -1;
  }

  function extractFromSheets(sheets) {
    const result = { students: [], quiz: [], essay: [], notes: [] };
    const names = Object.keys(sheets);

    names.forEach(sName => {
      const key = normKey(sName);
      const rows = sheets[sName];
      if (!rows || !rows.length) return;
      const headers = rows[0].map(x => x || '');

      if (key.includes('huongdan') || key.includes('guide')) return;

      if (key.includes('hocsinh') || key.includes('student') || key.includes('danhsach')) {
        const nameCol = findCol(headers, ['tenhocsinh', 'hoten', 'ten', 'name']);
        const groupCol = findCol(headers, ['nhom', 'to', 'lop', 'group']);
        const start = nameCol !== -1 ? 1 : 0;
        const cName = nameCol !== -1 ? nameCol : (rows[0].length > 1 && /^\d+$/.test(rows[1]?.[0] || '') ? 1 : 0);
        for (let i = start; i < rows.length; i++) {
          const r = rows[i];
          const n = r[cName] || '';
          const g = groupCol !== -1 ? (r[groupCol] || '') : '';
          result.students.push({
            name: n,
            group: g,
            error: n ? '' : 'Thiếu tên học sinh'
          });
        }
      } else if (key.includes('tracnghiem') || key.includes('quiz') || key.includes('cauhoi')) {
        const qCol = findCol(headers, ['cauhoi', 'noidung', 'question']);
        const aCol = findCol(headers, ['a', 'phuongana', 'dapana']);
        const bCol = findCol(headers, ['b', 'phuonganb', 'dapanb']);
        const cCol = findCol(headers, ['c', 'phuonganc', 'dapanc']);
        const dCol = findCol(headers, ['d', 'phuongand', 'dapand']);
        const ansCol = findCol(headers, ['dapandung', 'dapan', 'answer', 'correct']);
        const expCol = findCol(headers, ['giaithich', 'explain', 'ghichu']);
        const hasHdr = qCol !== -1 || ansCol !== -1;
        for (let i = hasHdr ? 1 : 0; i < rows.length; i++) {
          const r = rows[i];
          const text = r[qCol !== -1 ? qCol : 0] || '';
          const A = r[aCol !== -1 ? aCol : 1] || '';
          const B = r[bCol !== -1 ? bCol : 2] || '';
          const C = r[cCol !== -1 ? cCol : 3] || '';
          const D = r[dCol !== -1 ? dCol : 4] || '';
          const rawAns = String(r[ansCol !== -1 ? ansCol : 5] || '').toUpperCase().trim();
          const ans = rawAns.charAt(0);
          const exp = expCol !== -1 ? (r[expCol] || '') : '';
          const errs = [];
          if (!text) errs.push('Thiếu câu hỏi');
          if (!A || !B || !C || !D) errs.push('Thiếu phương án A/B/C/D');
          if (!['A', 'B', 'C', 'D'].includes(ans)) errs.push('Đáp án phải là A/B/C/D');
          result.quiz.push({ text, A, B, C, D, correctAnswer: ans, explanation: exp, error: errs.join('; ') });
        }
      } else if (key.includes('tuluan') || key.includes('essay')) {
        const qCol = findCol(headers, ['cauhoi', 'noidung', 'question']);
        const hCol = findCol(headers, ['goiy', 'dapanthamkhao', 'hint', 'dapan']);
        const hasHdr = qCol !== -1;
        for (let i = hasHdr ? 1 : 0; i < rows.length; i++) {
          const r = rows[i];
          const text = r[qCol !== -1 ? qCol : 0] || '';
          const hint = hCol !== -1 ? (r[hCol] || '') : '';
          result.essay.push({ text, hint, error: text ? '' : 'Thiếu câu hỏi tự luận' });
        }
      }
    });

    // Fallback: if workbook had arbitrary single sheet name, infer by columns
    if (!result.students.length && !result.quiz.length && !result.essay.length && names.length) {
      const firstRows = sheets[names[0]];
      const hdr = (firstRows[0] || []).map(x => normKey(x));
      if (hdr.some(h => h.includes('cauhoi') || h === 'a')) {
        const fake = {}; fake['TRAC_NGHIEM'] = firstRows;
        return extractFromSheets(fake);
      } else {
        const fake = {}; fake['HOC_SINH'] = firstRows;
        return extractFromSheets(fake);
      }
    }
    return result;
  }

  // ---- Parse .CSV ----
  async function parseCsv(file) {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(l => l.trim().length);
    const sep = text.includes(';') && !text.includes(',') ? ';' : ',';
    const rows = lines.map(line => {
      const out = []; let cur = ''; let inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') { inQ = !inQ; continue; }
        if (ch === sep && !inQ) { out.push(ns.DataManager.cleanStr(cur)); cur = ''; }
        else cur += ch;
      }
      out.push(ns.DataManager.cleanStr(cur));
      return out;
    });
    const fake = {};
    const hdr = (rows[0] || []).map(normKey);
    if (hdr.some(h => h.includes('cauhoi'))) {
      fake[hdr.some(h => h === 'a' || h.includes('dapan')) ? 'TRAC_NGHIEM' : 'TU_LUAN'] = rows;
    } else {
      fake['HOC_SINH'] = rows;
    }
    return extractFromSheets(fake);
  }

  // ---- Parse .DOCX / .TXT ----
  async function parseDocx(file) {
    const ab = await file.arrayBuffer();
    const entries = await unzipEntries(ab);
    if (!entries['word/document.xml']) throw new Error('Tệp Word thiếu word/document.xml.');
    const xml = parseXml(await entries['word/document.xml']());
    const pNodes = xml.getElementsByTagName('w:p');
    const lines = [];
    for (let i = 0; i < pNodes.length; i++) {
      const tNodes = pNodes[i].getElementsByTagName('w:t');
      let line = '';
      for (let j = 0; j < tNodes.length; j++) line += tNodes[j].textContent || '';
      line = ns.DataManager.cleanStr(line);
      if (line) lines.push(line);
    }
    return parsePlainTextLines(lines);
  }

  function parsePlainTextLines(lines) {
    const result = { students: [], quiz: [], essay: [], notes: [] };
    let section = ns.State.data.mode === 'essay' ? 'essay' : (ns.State.data.mode === 'quiz' ? 'auto' : 'students');
    let curQ = null;

    function flushCurQ() {
      if (!curQ) return;
      if (curQ.type === 'quiz') {
        const errs = [];
        if (!curQ.text) errs.push('Thiếu câu hỏi');
        if (!curQ.A || !curQ.B || !curQ.C || !curQ.D) errs.push('Thiếu phương án A/B/C/D');
        if (!['A', 'B', 'C', 'D'].includes(curQ.correctAnswer)) errs.push('Thiếu/sai đáp án đúng');
        result.quiz.push({
          text: curQ.text, A: curQ.A || '', B: curQ.B || '', C: curQ.C || '', D: curQ.D || '',
          correctAnswer: curQ.correctAnswer || '', explanation: curQ.explanation || '', error: errs.join('; ')
        });
      } else if (curQ.type === 'essay') {
        result.essay.push({ text: curQ.text, hint: curQ.hint || '', error: curQ.text ? '' : 'Thiếu câu hỏi tự luận' });
      }
      curQ = null;
    }

    lines.forEach(line => {
      const n = normKey(line);
      if (line.startsWith('#') || n.includes('danhsachhocsinh') || n.includes('cauhoitracnghiem') || n.includes('cauhoituluan')) {
        flushCurQ();
        if (n.includes('hocsinh')) section = 'students';
        else if (n.includes('tracnghiem')) section = 'quiz';
        else if (n.includes('tuluan')) section = 'essay';
        return;
      }
      if (/^(dữ liệu mẫu|tệp mẫu)/i.test(line)) return;

      if (section === 'students') {
        const cleaned = ns.DataManager.cleanStr(line.replace(/^\d+[\.\)\-\s]+/, ''));
        if (cleaned) result.students.push({ name: cleaned, group: '', error: '' });
        return;
      }

      const qMatch = line.match(/^(?:Câu\s*\d+\s*[:\.\)]|\d+[\.\)])\s*(.+)$/i);
      const optMatch = line.match(/^([ABCD])[\.\)\:]\s*(.+)$/i);
      const ansMatch = line.match(/^(?:Đáp án|ĐA|Answer)\s*(?:đúng)?\s*[:\-]?\s*([ABCD])/i);
      const expMatch = line.match(/^(?:Giải thích|GT)\s*[:\-]\s*(.+)$/i);
      const hintMatch = line.match(/^(?:Gợi ý|Đáp án tham khảo)\s*[:\-]\s*(.+)$/i);

      if (optMatch && curQ) {
        curQ.type = 'quiz';
        curQ[optMatch[1].toUpperCase()] = ns.DataManager.cleanStr(optMatch[2]);
      } else if (ansMatch && curQ) {
        curQ.type = 'quiz';
        curQ.correctAnswer = ansMatch[1].toUpperCase();
      } else if (expMatch && curQ) {
        curQ.explanation = ns.DataManager.cleanStr(expMatch[1]);
      } else if (hintMatch && curQ) {
        curQ.type = 'essay';
        curQ.hint = ns.DataManager.cleanStr(hintMatch[1]);
      } else if (qMatch) {
        flushCurQ();
        curQ = { type: section === 'essay' ? 'essay' : 'quiz', text: ns.DataManager.cleanStr(qMatch[1]) };
      } else if (section === 'auto') {
        // Might be student name line
        result.students.push({ name: line, group: '', error: '' });
      }
    });
    flushCurQ();
    return result;
  }

  // ---- JSON Backup / Restore ----
  function exportJson() {
    const payload = JSON.stringify(ns.State.data, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `vuong-quoc-thu-thach-backup-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function importJson(file) {
    const txt = await file.text();
    const obj = JSON.parse(txt);
    if (!obj || !Array.isArray(obj.students)) {
      throw new Error('Tệp JSON không đúng cấu trúc sao lưu của Vương Quốc Thử Thách.');
    }
    ns.State.loadFromObject(obj);
    ns.State.save();
  }

  const ImportExport = {
    async readFile(file) {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      if (ext === 'xlsx') return await parseXlsx(file);
      if (ext === 'xls') throw new Error('Định dạng .xls cũ không hỗ trợ trực tiếp offline. Vui lòng mở bằng Excel rồi “Lưu dưới dạng .xlsx” và tải lại.');
      if (ext === 'csv') return await parseCsv(file);
      if (ext === 'docx') return await parseDocx(file);
      if (ext === 'doc') throw new Error('Định dạng .doc cũ không hỗ trợ trực tiếp offline. Vui lòng mở bằng Word rồi “Lưu dưới dạng .docx” và tải lại.');
      if (ext === 'txt') {
        const text = await file.text();
        return parsePlainTextLines(text.split(/\r?\n/).map(l => l.trim()).filter(Boolean));
      }
      throw new Error('Chỉ hỗ trợ các định dạng .xlsx, .docx, .csv, .txt.');
    },
    exportJson,
    importJson
  };

  ns.ImportExport = ImportExport;
})(window.VQTT);

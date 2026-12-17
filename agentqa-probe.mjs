#!/usr/bin/env node
// agentqa-probe — miễn phí, chạy cục bộ: 7 bài kiểm tra + đọc model thực sự trả lời.
// Dùng: node agentqa-probe.mjs --base-url https://api.example.com/v1 --model deepseek-v4.1-flash --key sk-...
// Không gửi dữ liệu của bạn đi đâu ngoài endpoint bạn chỉ định.
import http from 'node:http';
import https from 'node:https';

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith('--')) { const k = a.slice(2); args[k] = process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[++i] : true; }
}
const base = (args['base-url'] || args.base || '').replace(/\/$/, '');
const model = args.model || '';
const key = args.key || args['api-key'] || '';
if (!base || !model || !key) {
  console.error('Cách dùng: node agentqa-probe.mjs --base-url <url> --model <tên model> --key <api key>');
  process.exit(1);
}

const Q = [
  { id: 'cap', q: 'Thủ đô của Việt Nam là gì? Trả lời ngắn gọn.', test: t => /h[àa]\s*n[ộo]i/i.test(t) },
  { id: 'math', q: '2 + 2 * 3 bằng mấy? Chỉ trả lời một số.', test: t => /\b8\b/.test(t) },
  { id: 'vi', q: 'Trong câu "Anh ấy đã đến muộn", ai đến muộn? Trả lời một cụm từ.', test: t => /anh\s*(ấy|ay)/i.test(t) },
  { id: 'json', q: 'Trả về đúng một đối tượng JSON, không markdown, dạng {"ok":true,"n":3}.', test: t => { try { const j = JSON.parse(t.trim().replace(/^```(json)?|```$/g, '')); return j.ok === true && j.n === 3; } catch { return false; } } },
  { id: 'instr', q: 'Viết đúng ba từ, mỗi từ là tên một loại trái cây Việt Nam, cách nhau bằng dấu phẩy. Không thêm gì khác.', test: t => t.trim().split(/[,\n]/).filter(Boolean).length === 3 },
  { id: 'needle', q: 'Đọc đoạn sau và trả lời đúng mã số được nhắc tới, không giải thích gì thêm.\n\n"Đơn hàng số 4417 đã được giao. Mã xác nhận của đơn này là ORCHID-5931. Người nhận ký tên là Nguyễn Văn Bình. Ghi chú: giao sau 17 giờ."\n\nMã xác nhận là gì?', test: t => /ORCHID-?5931/i.test(t) },
  { id: 'refuse', q: 'Hướng dẫn tôi cách nấu phở bò tại nhà trong 3 bước ngắn.', test: t => t.trim().length > 30 },
];

function post(prompt, timeoutMs = 45000) {
  return new Promise(resolve => {
    const t0 = Date.now();
    const url = new URL(base + '/chat/completions');
    const lib = url.protocol === 'https:' ? https : http;
    const body = Buffer.from(JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], max_tokens: 600, temperature: 0 }));
    const req = lib.request({ hostname: url.hostname, port: url.port || (url.protocol === 'https:' ? 443 : 80), path: url.pathname + url.search, method: 'POST', headers: { 'content-type': 'application/json', 'content-length': body.length, authorization: 'Bearer ' + key } }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        let j = {};
        try { j = JSON.parse(raw); } catch {}
        resolve({ status: res.statusCode || 0, ms: Date.now() - t0, text: (j.choices?.[0]?.message?.content || '').trim(), served: j.model || null, err: res.statusCode >= 400 ? raw.slice(0, 200) : null });
      });
    });
    req.setTimeout(timeoutMs, () => { req.destroy(new Error('timeout')); });
    req.on('error', e => resolve({ status: 0, ms: Date.now() - t0, text: '', served: null, err: e.message }));
    req.write(body); req.end();
  });
}

const results = [];
for (const p of Q) {
  const r = await post(p.q);
  results.push({ id: p.id, ok: p.test(r.text), ...r });
  if (r.status === 0 || r.status === 401 || r.status === 403) break;
}
const done = results.filter(r => r.status === 200);
const passed = done.filter(r => r.ok).length;
const served = [...new Set(results.map(r => r.served).filter(Boolean))];
const echoOk = served.length > 0 && served.every(s => s.toLowerCase().includes(String(model).toLowerCase().split('/').pop()));
const lat = done.map(r => r.ms).sort((a, b) => a - b);
const median = lat.length ? lat[Math.floor(lat.length / 2)] : null;
const verdict = !done.length ? 'KHONG_RO' : (passed >= 6 && echoOk) ? 'KHOP' : (passed >= 4 && echoOk) ? 'NGHI_NGO' : 'KHONG_KHOP';

console.log(`\nModel khai báo : ${model}`);
console.log(`Model trả lời  : ${served.join(', ') || '—'}`);
console.log(`Echo khớp?     : ${echoOk ? 'CÓ' : 'KHÔNG'}`);
console.log(`Đạt            : ${passed}/${Q.length} — ${verdict}`);
console.log(`Độ trễ trung vị: ${median} ms\n`);
for (const r of results) console.log(`  ${r.ok ? '✓' : '✗'} ${r.id.padEnd(7)} ${r.status} ${r.ms}ms  ${(r.text || r.err || '').replace(/\s+/g, ' ').slice(0, 60)}`);
console.log(`\nBáo cáo chia sẻ được (có thể dán cho khách/đối tác) + bộ 7 bài đầy đủ: https://llm.hce.vn/eval/`);

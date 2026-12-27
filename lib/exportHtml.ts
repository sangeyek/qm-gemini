import type { QimenChart, PalaceInfo } from './qimen/types';
import { GONGGE_GRID } from './qimen/yinpan';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  hidden?: boolean;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatMarkdownText(rawText: string): string {
  const lines = rawText.split('\n');
  const result: string[] = [];
  let inConclusion = false;
  let conclusionBuf: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = escapeHtml(rawLine.trim());

    if (!line) {
      if (inConclusion) {
        result.push(`<div class="highlight-conclusion">${conclusionBuf.join('<br>')}</div>`);
        conclusionBuf = [];
        inConclusion = false;
      }
      continue;
    }

    const headerMatch = line.match(/^(\*\*)?【(.+?)】(\*\*)?$/);
    if (headerMatch) {
      if (inConclusion) {
        result.push(`<div class="highlight-conclusion">${conclusionBuf.join('<br>')}</div>`);
        conclusionBuf = [];
        inConclusion = false;
      }
      const title = headerMatch[2];
      if (title.includes('一句话结论')) {
        inConclusion = true;
        conclusionBuf.push(`<strong>【${title}】</strong>`);
      } else {
        result.push(`<h3>【${title}】</h3>`);
      }
      continue;
    }

    let formatted = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    if (inConclusion) {
      conclusionBuf.push(formatted);
      continue;
    }

    if (formatted.startsWith('◎')) {
      result.push(`<p class="point-item point-focus">${formatted}</p>`);
    } else if (formatted.startsWith('⚠')) {
      result.push(`<p class="point-item point-warn">${formatted}</p>`);
    } else if (formatted.startsWith('→')) {
      result.push(`<p class="point-item point-action">${formatted}</p>`);
    } else {
      result.push(`<p>${formatted}</p>`);
    }
  }

  if (inConclusion && conclusionBuf.length > 0) {
    result.push(`<div class="highlight-conclusion">${conclusionBuf.join('<br>')}</div>`);
  }

  return result.join('\n');
}

function cleanUserContent(raw: string): string {
  if (raw.startsWith('求测问题：【')) {
    const match = raw.match(/求测问题：【(.*?)】/);
    if (match && match[1]) {
      return `占问事项：${match[1]}`;
    }
  }
  if (raw.includes('【全案推演】')) return '【全案总览】请大师为我进行阴盘奇门全案深度推演。';
  if (raw.includes('【推算应期】')) return '【推算应期】请大师专门推算此事的准确应期与转折时间节点。';
  if (raw.includes('【破局良策】')) return '【化解破局】请针对盘面中的四害，为我指点化解趋吉之法。';
  return raw;
}

export function generateQimenHtmlReport(chart: QimenChart, messages: Message[]): string {
  const { input, timeInfo, yinYang, ju, xunshou, xunkong, zhifuXing, zhishiMen, palaces } = chart;
  const userName = input.name || '求测人';
  const exportDate = new Date().toLocaleString('zh-CN', { hour12: false });

  // 3×3 九宫格生成
  const gridHtmlRows: string[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const gw = GONGGE_GRID[r][c];
      const p = palaces[gw];
      if (!p) continue;

      const harmsHtml: string[] = [];
      if (p.jixing.length > 0) harmsHtml.push(`<span class="badge badge-harm">刑(${p.jixing.join('')})</span>`);
      if (p.rumu.length > 0) harmsHtml.push(`<span class="badge badge-harm">墓(${p.rumu.join('')})</span>`);
      if (p.isMenpo) harmsHtml.push(`<span class="badge badge-harm">迫</span>`);

      gridHtmlRows.push(`
        <div class="palace-cell ${gw === 5 ? 'center-palace' : ''}">
          <div class="palace-head">
            <span class="palace-title">${p.gua}${p.gw}宫 ${p.dizhi.length ? `[${p.dizhi.join('')}]` : ''}</span>
            <div class="palace-marks">
              ${p.isKongwang ? '<span class="mark mark-kong">空</span>' : ''}
              ${p.isMaxing ? '<span class="mark mark-ma">马</span>' : ''}
            </div>
          </div>
          
          <div class="palace-content">
            <div class="palace-row">
              <span class="symbol-shen">${p.bashen || '—'}</span>
              <span class="symbol-xing">${p.jiuxing || '—'}</span>
            </div>
            <div class="palace-row">
              <span class="symbol-men">${p.bamen || '—'}</span>
              <div class="gan-pair">
                <span class="gan-tian">${p.tianpan1 || ''}${p.tianpan2 ? `/${p.tianpan2}` : ''}</span>
                <span class="gan-di">${p.dipan1 || ''}${p.dipan2 ? `/${p.dipan2}` : ''}</span>
              </div>
            </div>
            ${p.yingan1 ? `
              <div class="palace-subrow">
                <span class="label-an">暗干:</span>
                <span class="val-an">${p.yingan1}${p.yingan2 ? `/${p.yingan2}` : ''}</span>
              </div>
            ` : ''}
          </div>

          ${harmsHtml.length > 0 ? `
            <div class="palace-harms">
              ${harmsHtml.join(' ')}
            </div>
          ` : ''}
        </div>
      `);
    }
  }

  // 问答流（完整保留提问与解读）
  const visibleMessages = messages.filter(m => m.content && m.content.trim() !== '');
  let messagesHtml = '';
  if (visibleMessages.length === 0) {
    messagesHtml = `
      <div style="text-align: center; color: var(--text-light); padding: 30px; font-size: 13px;">
        暂未生成解读问答记录。可在网页端向 AI 奇门大师提问后再次导出。
      </div>
    `;
  } else {
    messagesHtml = visibleMessages.map((msg) => {
      const isUser = msg.role === 'user';
      if (isUser) {
        return `
          <div class="chat-row chat-right">
            <div class="bubble-wrap bubble-user-wrap">
              <span class="chat-name">${escapeHtml(userName)}</span>
              <div class="chat-bubble chat-bubble-user">
                ${escapeHtml(cleanUserContent(msg.content))}
              </div>
            </div>
            <div class="chat-avatar chat-avatar-user">👤</div>
          </div>
        `;
      }
      let feedbackHtml = '';
      if ((msg as any).feedback === 'accurate') {
        feedbackHtml = `
          <div class="chat-feedback feedback-accurate">
            <span>👍 求测人反馈：断语准确</span>
          </div>
        `;
      } else if ((msg as any).feedback === 'inaccurate') {
        feedbackHtml = `
          <div class="chat-feedback feedback-inaccurate">
            <span>👎 求测人反馈：断语不准 / 有偏差</span>
          </div>
        `;
      }

      return `
        <div class="chat-row chat-left">
          <div class="chat-avatar chat-avatar-master">☯</div>
          <div class="bubble-wrap bubble-master-wrap">
            <span class="chat-name">赛博奇门国手</span>
            <div class="chat-bubble chat-bubble-master">
              ${formatMarkdownText(msg.content)}
              ${feedbackHtml}
            </div>
          </div>
        </div>
      `;
    }).join('\n');
  }

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>阴盘奇门遁甲全案推演报告 - ${escapeHtml(userName)}</title>
  <style>
    :root {
      --bg: #fcfbf8;
      --bg-card: #ffffff;
      --bg-subtle: #f6f3eb;
      --border: #e6dfd3;
      --border-dark: #cfc5b4;
      --text-main: #242220;
      --text-muted: #6d665e;
      --text-light: #9c9387;
      
      --accent: #8b3a2b;
      --accent-bg: #fbf0ee;
      --quan: #0958d9;
      --lu: #237804;
      --ji: #cf1322;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg);
      color: var(--text-main);
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", serif, sans-serif;
      line-height: 1.6;
      padding: 24px 16px 60px;
    }
    .report-container { max-width: 960px; margin: 0 auto; }

    .report-header {
      text-align: center;
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 2px solid var(--border);
    }
    .report-badge {
      display: inline-block;
      font-size: 11px;
      letter-spacing: 0.3em;
      text-transform: uppercase;
      color: var(--accent);
      background: var(--accent-bg);
      padding: 3px 12px;
      border-radius: 20px;
      margin-bottom: 8px;
      font-weight: 600;
    }
    .report-title {
      font-size: 24px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #1a1918;
    }
    .report-meta {
      font-size: 12px;
      color: var(--text-light);
      margin-top: 6px;
    }

    .no-print-bar {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 16px;
    }
    .btn {
      font-size: 13px;
      padding: 6px 14px;
      border-radius: 6px;
      cursor: pointer;
      border: 1px solid var(--border-dark);
      background: #fff;
      color: var(--text-main);
    }
    .btn:hover { background: var(--bg-subtle); border-color: var(--accent); }

    .section-card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 20px;
      margin-bottom: 24px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.02);
    }
    .section-title {
      font-size: 16px;
      font-weight: 700;
      color: var(--accent);
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 16px;
      padding-bottom: 8px;
      border-bottom: 1px dashed var(--border);
    }
    .section-title::before {
      content: "";
      width: 4px;
      height: 16px;
      background: var(--accent);
      border-radius: 2px;
    }

    .info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 12px 20px;
    }
    .info-item { display: flex; flex-direction: column; gap: 2px; }
    .info-label { font-size: 11px; color: var(--text-light); }
    .info-val { font-size: 14px; font-weight: 600; color: var(--text-main); }
    .info-val.tag { color: var(--accent); }

    /* 3x3 奇门九宫格 */
    .qimen-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      grid-gap: 12px;
    }
    .palace-cell {
      background: #ffffff;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 12px;
      min-height: 140px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: 0 1px 3px rgba(0,0,0,0.03);
    }
    .palace-cell.center-palace {
      background: #faf8f5;
      border: 1px dashed var(--border-dark);
    }
    .palace-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #f0eae1;
      padding-bottom: 4px;
      margin-bottom: 8px;
    }
    .palace-title {
      font-size: 13px;
      font-weight: 700;
      color: var(--accent);
    }
    .palace-marks {
      display: flex;
      gap: 4px;
    }
    .mark {
      font-size: 10px;
      font-weight: 700;
      padding: 1px 4px;
      border-radius: 3px;
    }
    .mark-kong { color: #d48806; background: #fffbe6; border: 1px solid #ffe58f; }
    .mark-ma { color: #0958d9; background: #e6f4ff; border: 1px solid #91caff; }

    .palace-content {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .palace-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .symbol-shen {
      font-size: 13px;
      font-weight: 600;
      color: #722ed1;
    }
    .symbol-xing {
      font-size: 13px;
      font-weight: 600;
      color: #135200;
    }
    .symbol-men {
      font-size: 14px;
      font-weight: 700;
      color: var(--accent);
    }
    .gan-pair {
      display: flex;
      gap: 4px;
      font-weight: 700;
      font-size: 14px;
    }
    .gan-tian { color: #cf1322; }
    .gan-di { color: #595959; }

    .palace-subrow {
      font-size: 11px;
      color: var(--text-light);
      display: flex;
      gap: 4px;
    }
    .val-an { font-weight: 600; color: #262626; }

    .palace-harms {
      margin-top: 8px;
      padding-top: 6px;
      border-top: 1px dotted #f0eae1;
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .badge-harm {
      font-size: 10px;
      color: #cf1322;
      background: #fff1f0;
      border: 1px solid #ffa39e;
      padding: 1px 4px;
      border-radius: 3px;
      font-weight: 600;
    }

    .conversation-stream {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .chat-row {
      display: flex;
      align-items: flex-start;
      gap: 12px;
    }
    .chat-left {
      justify-content: flex-start;
    }
    .chat-right {
      justify-content: flex-end;
    }
    .chat-avatar {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 15px;
      flex-shrink: 0;
    }
    .chat-avatar-master {
      background: var(--accent);
      color: #fff;
      box-shadow: 0 2px 6px rgba(139,58,43,0.25);
    }
    .chat-avatar-user {
      background: #f0eae1;
      color: #6d665e;
      border: 1px solid var(--border-dark);
    }
    .bubble-wrap {
      display: flex;
      flex-direction: column;
      max-width: 82%;
    }
    .bubble-master-wrap {
      align-items: flex-start;
    }
    .bubble-user-wrap {
      align-items: flex-end;
    }
    .chat-name {
      font-size: 11px;
      color: var(--text-light);
      margin-bottom: 4px;
      letter-spacing: 0.04em;
    }
    .chat-bubble {
      font-size: 13.5px;
      line-height: 1.75;
      padding: 12px 16px;
      word-break: break-word;
    }
    .chat-bubble-master {
      background: #ffffff;
      border: 1px solid var(--border);
      border-radius: 4px 16px 16px 16px;
      color: var(--text-main);
      box-shadow: 0 2px 6px rgba(0,0,0,0.02);
    }
    .chat-bubble-user {
      background: var(--accent-bg);
      border: 1px solid rgba(139, 58, 43, 0.25);
      border-radius: 16px 4px 16px 16px;
      color: var(--text-main);
      box-shadow: 0 1px 3px rgba(0,0,0,0.02);
    }
    .chat-feedback {
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px dashed var(--border);
      font-size: 11px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .feedback-accurate {
      color: #389e0d;
    }
    .feedback-inaccurate {
      color: #cf1322;
    }
    .chat-bubble h3 {
      font-size: 14px;
      font-weight: 700;
      color: var(--accent);
      margin: 12px 0 6px;
      padding-bottom: 4px;
      border-bottom: 1px dashed var(--border);
    }
    .chat-bubble h3:first-child { margin-top: 0; }
    .chat-bubble p { margin-bottom: 8px; }
    .highlight-conclusion {
      background: #fffbf0;
      border-left: 3px solid #d48806;
      padding: 8px 12px;
      margin-bottom: 12px;
      border-radius: 0 4px 4px 0;
      font-weight: 600;
    }

    @media print {
      body { background: #fff; padding: 0; }
      .no-print-bar { display: none !important; }
      .section-card { box-shadow: none; border: 1px solid #ccc; page-break-inside: avoid; }
      .qimen-grid { page-break-inside: avoid; }
      .message-item { page-break-inside: avoid; margin-bottom: 16px; }
    }
  </style>
</head>
<body>

  <div class="report-container">
    <div class="no-print-bar">
      <button class="btn" onclick="window.print()">🖨️ 保存为 PDF / 打印</button>
    </div>

    <header class="report-header">
      <span class="report-badge">YIN PAN QI MEN DUN JIA</span>
      <h1 class="report-title">阴盘奇门遁甲排盘与全案解局档案</h1>
      <div class="report-meta">
        求测人: ${escapeHtml(userName)} &nbsp;|&nbsp; 导出时间: ${escapeHtml(exportDate)} &nbsp;|&nbsp; 解局秘法: 阴盘奇门数理模型 · Gemini Flash
      </div>
    </header>

    <section class="section-card">
      <div class="section-title">求测人与起局信息</div>
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">求测姓名 / 代称</span>
          <span class="info-val">${escapeHtml(userName)} (${input.gender})</span>
        </div>
        <div class="info-item">
          <span class="info-label">测算方式</span>
          <span class="info-val tag">远空测</span>
        </div>
        <div class="info-item">
          <span class="info-label">核心求测问题</span>
          <span class="info-val">${escapeHtml(input.question)}</span>
        </div>
        <div class="info-item">
          <span class="info-label">公历起盘时间</span>
          <span class="info-val">${timeInfo.year}年${timeInfo.month}月${timeInfo.day}日 ${timeInfo.hour}:00</span>
        </div>
        <div class="info-item">
          <span class="info-label">农历干支四柱</span>
          <span class="info-val">${timeInfo.ganZhiYear}年 ${timeInfo.ganZhiMonth}月 ${timeInfo.ganZhiDay}日 ${timeInfo.ganZhiHour}</span>
        </div>
        <div class="info-item">
          <span class="info-label">局数与时辰</span>
          <span class="info-val tag">${yinYang}遁 ${ju} 局</span>
        </div>
        <div class="info-item">
          <span class="info-label">值符与值使</span>
          <span class="info-val">${zhifuXing} · ${zhishiMen} (旬首:${xunshou} 旬空:${xunkong})</span>
        </div>
      </div>
    </section>

    <section class="section-card">
      <div class="section-title">阴盘奇门洛书九宫神盘</div>
      <div class="qimen-grid">
        ${gridHtmlRows.join('\n')}
      </div>
    </section>

    <section class="section-card">
      <div class="section-title">全案深度推演与大师答疑录</div>
      <div class="conversation-stream">
        ${messagesHtml}
      </div>
    </section>

    <footer style="text-align: center; margin-top: 36px; color: var(--text-light); font-size: 11px;">
      <div>阴盘奇门遁甲全案推演 · 由 Gemini AI 结合正统阴盘奇门秘法推导</div>
      <div style="margin-top: 4px;">本文件为纯本地离线单文件 HTML，可永久保存于手机或电脑本地随时查阅。</div>
    </footer>
  </div>

</body>
</html>
  `;
}

function formatTimestampForFilename(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day}-${hours}${minutes}${seconds}`;
}

export function downloadQimenHtmlReport(chart: QimenChart, messages: Message[]): void {
  const htmlContent = generateQimenHtmlReport(chart, messages);
  const userName = chart.input.name || '求测人';
  const fileName = `阴盘奇门推演档案_${userName}_${formatTimestampForFilename()}.html`;

  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

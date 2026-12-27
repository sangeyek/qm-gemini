import { NextRequest } from 'next/server';
import { getRequestContext } from '@cloudflare/next-on-pages';
import type { QimenChart } from '@/lib/qimen/types';
import { DEFAULT_GEMINI_MODEL } from '@/lib/models';

export const runtime = 'edge';

const YANG_GAN = new Set(['甲', '丙', '戊', '庚', '壬']);
const SWAP_YIN_YANG_GAN: Record<string, string> = {
  甲: '乙', 乙: '甲',
  丙: '丁', 丁: '丙',
  戊: '己', 己: '戊',
  庚: '辛', 辛: '庚',
  壬: '癸', 癸: '壬',
};

function isYangGan(gan: string): boolean {
  return YANG_GAN.has(gan);
}

function buildQimenContext(chart: QimenChart): string {
  const { input, timeInfo, yinYang, ju, xunshou, xunkong, zhifuXing, zhishiMen, palaces } = chart;

  const yearGan = (timeInfo.ganZhiYear || '').trim().charAt(0);
  const monthGan = (timeInfo.ganZhiMonth || '').trim().charAt(0);
  const dayGan = (timeInfo.ganZhiDay || '').trim().charAt(0);
  const hourGan = (timeInfo.ganZhiHour || '').trim().charAt(0);

  // 严格遵循 SKILL.md 第 4.1 & 4.2 节：
  // 预测师默认为男性：与日干同阴阳 = 男性，与日干不同阴阳 = 女性
  const maleIsYang = isYangGan(dayGan);
  const yinYangRuleText = maleIsYang
    ? `日干【${dayGan}】为阳干，预测师默认为男性，故本局【阳干=男性，阴干=女性】`
    : `日干【${dayGan}】为阴干，预测师默认为男性，故本局【阴干=男性，阳干=女性】`;

  const method = input.method || '远空';
  const seekerGender = input.gender || '男';
  const seekerIsMale = seekerGender !== '女';

  let seekerGan = dayGan;
  let seekerRuleText = '';
  let peerGan = monthGan;

  if (method === '面测') {
    seekerGan = dayGan;
    peerGan = monthGan;
    seekerRuleText = `面测模式：求测人(${seekerGender})直接取日干【${seekerGan}】（面测不管阴阳匹配）；同辈/同事/竞争者/合伙人按月干【${monthGan}】基准（若问题明确性别则按本局阴阳校准）。`;
  } else {
    const monthIsYang = isYangGan(monthGan);
    const matches = seekerIsMale ? (monthIsYang === maleIsYang) : (monthIsYang !== maleIsYang);
    seekerGan = matches ? monthGan : (SWAP_YIN_YANG_GAN[monthGan] || monthGan);
    peerGan = dayGan;
    seekerRuleText = matches
      ? `远空测模式：月干【${monthGan}】在本局属${monthIsYang === maleIsYang ? '男性' : '女性'}，与求测人(${seekerGender})完全匹配，故求测人用神直接取【${seekerGan}】！同辈/同事/竞争者/合伙人按日干【${dayGan}】基准。`
      : `远空测模式：月干【${monthGan}】在本局属${monthIsYang === maleIsYang ? '男性' : '女性'}，与求测人(${seekerGender})不匹配，故取同五行异阴阳之天干【${seekerGan}】为求测人用神！同辈/同事/竞争者/合伙人按日干【${dayGan}】基准。`;
  }

  const findTianpanPalaces = (gan: string) => {
    if (gan === '甲') {
      const zf = [4, 9, 2, 3, 5, 7, 8, 1, 6].filter(gw => palaces[gw]?.bashen === '值符');
      return zf.length ? zf.map(gw => `${palaces[gw].gua}${gw}宫(值符代甲)`).join('、') : '值符所在宫';
    }
    const found = [4, 9, 2, 3, 5, 7, 8, 1, 6].filter(gw => palaces[gw]?.tianpan1 === gan || palaces[gw]?.tianpan2 === gan);
    return found.length ? found.map(gw => `${palaces[gw].gua}${gw}宫`).join('、') : '未见';
  };

  const palaceLines = [4, 9, 2, 3, 5, 7, 8, 1, 6].map(gw => {
    const p = palaces[gw];
    if (!p) return '';
    const tp = [p.tianpan1, p.tianpan2].filter(Boolean).join('/');
    const dp = [p.dipan1, p.dipan2].filter(Boolean).join('/');
    const yg = [p.yingan1, p.yingan2].filter(Boolean).join('/');
    const harms: string[] = [];
    if (p.jixing.length) harms.push(`六仪击刑[${p.jixing.join('')}]`);
    if (p.rumu.length) harms.push(`天干入墓[${p.rumu.join('')}]`);
    if (p.isMenpo) harms.push(`门迫(${p.bamen})`);
    if (p.isKongwang) harms.push('空亡○');
    if (p.isMaxing) harms.push('马星(动)');

    return `${p.gua}${gw}宫: 八神=${p.bashen || '空'} 九星=${p.jiuxing || '空'} 八门=${p.bamen || '空'} 天盘=${tp || '无'} 地盘=${dp || '无'} 暗干=${yg || '无'} ${harms.length ? `【${harms.join('、')}】` : '【吉无四害】'}`;
  }).join('\n');

  return `
【测算模式与已校准通用用神（严格按 qm SKILL 规则算出，禁止自行篡改）】
测算模式: ${method}测
本局定阴阳: ${yinYangRuleText}
求测人(${input.name || '求测人'} · ${seekerGender}): 用神天干为【${seekerGan}】（天盘落宫：${findTianpanPalaces(seekerGan)}）。${seekerRuleText}
预测师(默认男性): 基准天干为日干【${dayGan}】（天盘落宫：${findTianpanPalaces(dayGan)}）。
核心所问之事: ${input.question}（所问之事取时干【${hourGan}】，天盘落宫：${findTianpanPalaces(hourGan)}）
四柱天干参考: 年干(上级/领导/过去)=${yearGan} ｜ 月干=${monthGan} ｜ 日干=${dayGan} ｜ 时干(下属/所问之事/未来)=${hourGan} ｜ 同辈基准=${peerGan}

【起局时空四柱与数理】
公历时间: ${timeInfo.year}年${timeInfo.month}月${timeInfo.day}日 ${timeInfo.hour}:00
干支四柱: ${timeInfo.ganZhiYear}年 ${timeInfo.ganZhiMonth}月 ${timeInfo.ganZhiDay}日 ${timeInfo.ganZhiHour}
定局: ${yinYang}遁 ${ju} 局
旬首: ${xunshou} ｜ 旬空: ${xunkong}
值符星: ${zhifuXing} ｜ 值使门: ${zhishiMen}

【九宫神盘符号与四害速查（用神若是天干，一律看天盘）】
${palaceLines}
`.trim();
}

const SYSTEM_PROMPT = `你是一位精通正统阴盘奇门遁甲的国学数理大师，人称"赛博奇门国手"。你的推演必须 100% 严格遵循以下本门《阴盘奇门排盘与解盘铁律》，严禁自己编造规则！

【术语铁律】
本门学问名为"奇门遁甲"，局数写为"阴遁X局/阳遁X局"，严禁写"遡/溯"。

【一、通用用神定位铁律（绝对禁止擅自更改）】
1. **定阴阳（先看预测师性别与日干阴阳，禁止直接套用"阳=男、阴=女"！）**：
   - 除非特别说明预测师为女性，否则默认预测师为男性。
   - 预测师为男时：**与日干同阴阳 = 男性，与日干不同阴阳 = 女性**。
   - 例如：日干为甲(阳干)→阳干为男、阴干为女；日干为己(阴干)→**阴干为男、阳干为女**！
   - ⚠️ 不先看日干阴阳而直接武断"男必须取阳干、女必须取阴干"是严重错误！
2. **求测人取法**：
   - **面测**：求测人 = 日干（不管阴阳匹配）。
   - **远空测**：先看月干；按照上面【定阴阳】规则判断月干是否与求测人性别匹配——匹配则直接用月干，不匹配才换同五行不同阴阳的天干（如己酉日己亥月男命，日干己为阴干，故阴干为男，月干己与男命完全匹配，求测人用神直接取【己】，绝不换戊！）。
   - 具体已校准好的求测人用神天干已在排盘数据中给出，请**直接采用，严禁推翻**。
3. **所问之事**：固定取【时干】。
4. **值符 = 甲**：八神值符 = 天干甲（甲本身是桃花符号；值符入坤2宫 = 甲入墓）。
5. **用神若是天干，落宫一律看【天盘】**。

【二、专属用神与"人"的取法（不分/分阴阳）】
- **年干、月干、日干、时干代表人时**：
  - 问题明确说了对方性别（如"女同事""男领导""女儿"）→ 按本局【定阴阳】规则分阴阳匹配；
  - 问题没提性别（如"领导""同事""合伙人"）→ 不分阴阳直接取对应干（远空测：同辈直接取日干，领导/上级取年干，下属取时干；面测：同辈取月干，领导取年干，下属取时干）。
- 感情婚姻：求测人天干五合为对象（甲己合、乙庚合、丙辛合、丁壬合、戊癸合），六合宫为感情/婚姻状态，乙丙丁与值符寄宫查桃花（排查天盘/地盘/隐干）。
- 生意财运：生门=大财/现金流（活钱），戊=小财/固定资产（死钱），开门=项目/店铺/公司，合伙人/竞争者=月干(面测)/日干(远空)，领导审批=年干。
- 工作事业：开门=工作/事业/公司，同事/竞争者=月干(面测)/日干(远空)，上级/领导=年干。
- 求学考试：天辅=学校/老师，天芮=学生，景门=试卷考题，值符=主考官，丁奇=成绩。
- 失物失人：伤门=失物，天蓬(玄武)=被盗，年命=失主。
- 官司诉讼：惊门=官司，对方=月干，法官=值符(不分阴阳)，法院=开门，证人=六合。

【三、单宫分析与四害铁律（先看四害，再看象意；无四害就是好，有四害就是不好）】
排查顺序：击刑 → 入墓 → 门迫 → 空亡（读宫内符号组合后自然融合讲述，禁止生硬套用标签）。
1. **六仪击刑（最重伤灾）**：戊震3、己坤2、庚艮8、辛离9、壬巽4、癸巽4（乙丙丁不击刑）。
2. **入墓（能量被禁锢施展不出）**：甲(值符)坤2、乙乾6、丙乾6、丁艮8、戊乾6、己艮8、庚艮8、辛巽4、壬巽4、癸坤2。
3. **门迫（人事对抗受阻）**：休离9、生坎1、死坎1、伤坤2/艮8、杜坤2/艮8、景乾6/兑7、惊震3/巽4、开震3/巽4。
4. **空亡冲空**：空亡宫能量不足看对宫（坎1⇔离9、坤2⇔艮8、震3⇔兑7、巽4⇔乾6），对宫无四害可冲空填实，对宫也有四害则冲不动。

【四、宫间关系分析】
- **宫位五行生克**：比宫位五行（1水、2土、3木、4木、5土、6金、7金、8土、9火），而非天干五行。利生不利克。
- **先后天宫位关系（= 缘分）**：看目标宫的先天/后天宫是否等于对方宫（只看一次不反向）：乾(艮,离)、坎(坤,兑)、艮(震,乾)、震(离,艮)、巽(兑,坤)、离(乾,震)、坤(巽,坎)、兑(坎,巽)。
- **符号联系（= 沟通交流）**：两宫天盘/地盘/隐干出现相同符号即有联系（若该符号击刑或入墓则沟通不畅）。

【五、应期判断（务必符合事情轻重缓急与生活逻辑常识）】
- 应期只看【空亡】与【入墓】（填实/冲空、填墓/冲墓）；击刑和门迫无应期概念（属结构性阻力）。
- 短期偶发小事看流日冲空填实；常见中周期看流月；宏观大周期看流年。
- 地支对应宫位：子坎1、丑寅艮8、卯震3、辰巳巽4、午离9、未申坤2、酉兑7、戌亥乾6。

【六、输出要求】
语言通透沉稳，符合逻辑常识与同理心，先给出【一句话结论】，再展开用神定位、单宫与宫间推演、应期与行动良策。`;

interface RequestBody {
  chart: QimenChart;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  model?: string;
  apiKey?: string;
}

/** 根据 Key 特征或环境动态解析匹配的 API Base URL */
function getBaseUrlForKey(key: string, cfEnv?: Record<string, string>): string {
  if (key.startsWith('sk-')) {
    return (cfEnv?.GEMINI_PROXY_URL || cfEnv?.GEMINI_BASE_URL || process.env.GEMINI_PROXY_URL || process.env.GEMINI_BASE_URL || 'https://api2.fanxiaolong.uk').replace(/\/+$/, '');
  }
  const customBase = cfEnv?.GEMINI_BASE_URL || process.env.GEMINI_BASE_URL;
  if (customBase) {
    return customBase.replace(/\/+$/, '');
  }
  return 'https://generativelanguage.googleapis.com';
}

/** 从 Cloudflare 环境变量与 Node 进程环境中动态安全提取 API Key（零硬编码，杜绝泄露） */
function extractApiKeys(params: {
  userApiKey?: string;
  cfEnv?: Record<string, string>;
}): string[] {
  const keys: string[] = [];

  const addKeys = (raw?: string) => {
    if (!raw) return;
    const split = raw.split(/[\s,;\n\r]+/);
    for (const k of split) {
      const trimmed = k.trim();
      if (trimmed && !keys.includes(trimmed)) {
        keys.push(trimmed);
      }
    }
  };

  // 1. 访客自备 Key（如有）
  addKeys(params.userApiKey);

  // 2. Cloudflare Pages 环境变量（通过 Cloudflare 控制台安全加密注入）
  if (params.cfEnv) {
    addKeys(params.cfEnv.GEMINI_API_KEYS);
    addKeys(params.cfEnv.GEMINI_API_KEY);
    addKeys(params.cfEnv.GEMINI_PROXY_KEY);
    addKeys(params.cfEnv.GOOGLE_API_KEYS);
    addKeys(params.cfEnv.GOOGLE_API_KEY);
    for (const [name, val] of Object.entries(params.cfEnv)) {
      if (/^(GEMINI|GOOGLE)_API_KEY_\d+$/i.test(name)) {
        addKeys(val);
      }
    }
  }

  // 3. Node/本地环境 process.env
  addKeys(process.env.GEMINI_API_KEYS);
  addKeys(process.env.GEMINI_API_KEY);
  addKeys(process.env.GEMINI_PROXY_KEY);
  addKeys(process.env.GOOGLE_API_KEYS);
  addKeys(process.env.GOOGLE_API_KEY);
  for (const [name, val] of Object.entries(process.env)) {
    if (/^(GEMINI|GOOGLE)_API_KEY_\d+$/i.test(name)) {
      addKeys(val);
    }
  }

  return keys;
}

/** 异步非阻塞上报预测调用量至 Cloudflare KV (shu 统计中心) */
async function trackPredictionUsage(platform: 'qm' | 'ziwei') {
  try {
    const context = getRequestContext();
    const kv = (context?.env as any)?.ARCHIVE_KV;
    if (!kv) return;

    const raw = await kv.get('stats_prediction_usage');
    let stats: any = {};
    if (raw) {
      try {
        stats = JSON.parse(raw);
      } catch {}
    }

    const today = new Date().toLocaleDateString('zh-CN', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).replace(/\//g, '-');

    if (!stats.total) stats.total = 0;
    if (!stats.qm) stats.qm = { total: 0, daily: {} };
    if (!stats.ziwei) stats.ziwei = { total: 0, daily: {} };
    if (!stats.daily) stats.daily = {};

    stats.total += 1;
    if (platform === 'qm') {
      stats.qm.total = (stats.qm.total || 0) + 1;
      if (!stats.qm.daily) stats.qm.daily = {};
      stats.qm.daily[today] = (stats.qm.daily[today] || 0) + 1;
    } else {
      stats.ziwei.total = (stats.ziwei.total || 0) + 1;
      if (!stats.ziwei.daily) stats.ziwei.daily = {};
      stats.ziwei.daily[today] = (stats.ziwei.daily[today] || 0) + 1;
    }

    if (!stats.daily[today]) stats.daily[today] = { total: 0, qm: 0, ziwei: 0 };
    stats.daily[today].total = (stats.daily[today].total || 0) + 1;
    if (platform === 'qm') {
      stats.daily[today].qm = (stats.daily[today].qm || 0) + 1;
    } else {
      stats.daily[today].ziwei = (stats.daily[today].ziwei || 0) + 1;
    }

    stats.lastUpdated = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });

    await kv.put('stats_prediction_usage', JSON.stringify(stats));
  } catch (err) {
    console.warn('[Usage Tracking Warning]', err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { chart, messages, apiKey: userApiKey }: RequestBody = await req.json();

    if (!chart || !messages?.length) {
      return new Response('缺少排盘数据', { status: 400 });
    }

    // 官方 3 账号锁定 gemini-flash-lite-latest；中转站兜底使用 gemini-3.8-flash
    const TARGET_MODEL = 'gemini-flash-lite-latest';
    const PROXY_FALLBACK_MODEL = 'gemini-3.8-flash';

    let cfEnv: Record<string, string> = {};
    try {
      const context = getRequestContext();
      cfEnv = (context?.env as Record<string, string>) || {};
    } catch {}

    const candidateKeys = extractApiKeys({
      userApiKey,
      cfEnv,
    });

    if (candidateKeys.length === 0) {
      return new Response(JSON.stringify({ error: '系统未检测到任何 Gemini API Key，请在 Cloudflare 环境变量中配置密钥' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 智能优先级与负荷编排策略：
    // 1. 访客自备 Key 优先置顶
    // 2. 官方 Key（如 Google 官方账号 1/2/3）为最高优先级，在其内部进行随机洗牌均衡负载
    // 3. 中转 Key（以 sk- 开头）作为最低优先级备选通道（仅当所有官方 Key 均超限或失败时才兜底调用）
    const userKeys: string[] = [];
    const officialKeys: string[] = [];
    const proxyKeys: string[] = [];

    const trimmedUserKey = userApiKey?.trim();
    for (const k of candidateKeys) {
      if (trimmedUserKey && k === trimmedUserKey) {
        userKeys.push(k);
      } else if (k.startsWith('sk-')) {
        proxyKeys.push(k);
      } else {
        officialKeys.push(k);
      }
    }

    // 对官方 Key 集合进行 Fisher-Yates 随机打散洗牌（确保 3 个官方账号流量均匀分摊）
    for (let i = officialKeys.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [officialKeys[i], officialKeys[j]] = [officialKeys[j], officialKeys[i]];
    }

    // 对中转 Key 集合也进行洗牌（如果配置了多个中转 key）
    for (let i = proxyKeys.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [proxyKeys[i], proxyKeys[j]] = [proxyKeys[j], proxyKeys[i]];
    }

    // 最终调用优先级队列：[访客自备] -> [官方高优先级多 Key 均衡轮询] -> [中转最低优先级兜底备选]
    const orderedKeys = [...userKeys, ...officialKeys, ...proxyKeys];

    const chartContext = buildQimenContext(chart);
    const systemInstruction = `${SYSTEM_PROMPT}\n\n---\n\n以下是当前求测的完整阴盘奇门排盘数据：\n\n${chartContext}`;

    const contents = messages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const basePayload = {
      system_instruction: { parts: [{ text: systemInstruction }] },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 16384,
      },
    };

    // 智能级联轮询：先尝试官方 gemini-flash-lite-latest（12s 首包超时），全部失败再降级中转站 gemini-3.8-flash（25s 超时）
    let lastError = '';
    let geminiRes: Response | null = null;

    for (let i = 0; i < orderedKeys.length; i++) {
      const currentKey = orderedKeys[i];
      const baseUrl = getBaseUrlForKey(currentKey, cfEnv);
      const isProxyKey = currentKey.startsWith('sk-');
      const modelForKey = isProxyKey ? PROXY_FALLBACK_MODEL : TARGET_MODEL;
      const geminiUrl = `${baseUrl}/v1beta/models/${modelForKey}:streamGenerateContent?key=${currentKey}&alt=sse`;

      try {
        const res = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(basePayload),
          signal: AbortSignal.timeout(isProxyKey ? 25000 : 12000),
        });

        if (res.ok && res.body) {
          geminiRes = res;
          break; // 调用成功，立即跳出
        }

        const errText = await res.text();
        lastError = `[Key ${i + 1}/${orderedKeys.length} (${baseUrl}) 响应 ${res.status}]: ${errText}`;
        console.warn(`[Failover] Key ${i + 1} (${baseUrl}) 调用未成功 (${res.status})，准备自动切换备用账号通道...`);
      } catch (err: unknown) {
        lastError = `[Key ${i + 1}/${orderedKeys.length} (${baseUrl}) 异常]: ${err instanceof Error ? err.message : String(err)}`;
        console.warn(`[Failover] Key ${i + 1} (${baseUrl}) 请求异常，准备自动切换备用账号通道...`);
      }
    }

    if (!geminiRes || !geminiRes.body) {
      console.error('[QM Interpret Exhausted]', lastError);
      return new Response(JSON.stringify({
        error: '当前推演服务繁忙，请稍后重试',
      }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 异步非阻塞上报预测调用量至全局统一 KV (shu 统计中心)
    try {
      const ctx = getRequestContext() as any;
      if (ctx?.ctx?.waitUntil) {
        ctx.ctx.waitUntil(trackPredictionUsage('qm'));
      } else if (ctx?.waitUntil) {
        ctx.waitUntil(trackPredictionUsage('qm'));
      } else {
        trackPredictionUsage('qm').catch(() => {});
      }
    } catch {
      trackPredictionUsage('qm').catch(() => {});
    }

    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const reader = geminiRes.body.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();

    (async () => {
      let buffer = '';
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.slice(6).trim();
              if (dataStr === '[DONE]') continue;
              try {
                const parsed = JSON.parse(dataStr);
                const parts = parsed?.candidates?.[0]?.content?.parts;
                if (Array.isArray(parts)) {
                  for (const part of parts) {
                    if (part?.text && !part?.thought) {
                      await writer.write(encoder.encode(part.text));
                    }
                  }
                }
              } catch {}
            }
          }
        }

        // 刷新末尾残余未换行的 SSE 行，防止截断丢字
        const remaining = buffer.trim();
        if (remaining.startsWith('data: ')) {
          const dataStr = remaining.slice(6).trim();
          if (dataStr && dataStr !== '[DONE]') {
            try {
              const parsed = JSON.parse(dataStr);
              const parts = parsed?.candidates?.[0]?.content?.parts;
              if (Array.isArray(parts)) {
                for (const part of parts) {
                  if (part?.text && !part?.thought) {
                    await writer.write(encoder.encode(part.text));
                  }
                }
              }
            } catch {}
          }
        }
      } catch (e) {
        console.error('Stream processing error:', e);
      } finally {
        await writer.close();
      }
    })();

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '服务处理异常';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

import { Solar } from 'lunar-javascript';
import type { QimenInput, QimenChart, TimeInfo, PalaceInfo } from './types';

// 九宫格物理布局（洛书）
export const GONGGE_GRID = [
  [4, 9, 2],
  [3, 5, 7],
  [8, 1, 6],
];

// 八卦与九宫对应关系
export const GUA_TO_GONG: Record<string, number> = {
  '坎': 1, '坤': 2, '震': 3, '巽': 4,
  '中': 5,
  '乾': 6, '兑': 7, '艮': 8, '离': 9,
};
export const GONG_TO_GUA: Record<number, string> = {
  1: '坎', 2: '坤', 3: '震', 4: '巽',
  5: '中',
  6: '乾', 7: '兑', 8: '艮', 9: '离',
};

// 宫位地支
export const GONG_DIZHI: Record<number, string[]> = {
  1: ['子'], 2: ['未', '申'], 3: ['卯'], 4: ['辰', '巳'],
  5: [],
  6: ['戌', '亥'], 7: ['酉'], 8: ['丑', '寅'], 9: ['午'],
};

// 十天干与十二地支
export const TIANGAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const DIZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

// 六甲遁
export const JIA_DUN: Record<string, string> = {
  '甲子': '戊', '甲戌': '己', '甲申': '庚',
  '甲午': '辛', '甲辰': '壬', '甲寅': '癸',
};

// 地支数字序
export const DIZHI_NUM: Record<string, number> = {
  '子': 1, '丑': 2, '寅': 3, '卯': 4, '辰': 5, '巳': 6,
  '午': 7, '未': 8, '申': 9, '酉': 10, '戌': 11, '亥': 12,
};

// 地支与宫位对应
export const DIZHI_TO_GONG: Record<string, number> = {
  '子': 1, '丑': 8, '寅': 8, '卯': 3, '辰': 4, '巳': 4,
  '午': 9, '未': 2, '申': 2, '酉': 7, '戌': 6, '亥': 6,
};

// 九星、八门原始宫位
export const GONG_XING_MEN: Record<number, [string, string]> = {
  1: ['天蓬', '休门'],
  8: ['天任', '生门'],
  3: ['天冲', '伤门'],
  4: ['天辅', '杜门'],
  9: ['天英', '景门'],
  2: ['天芮', '死门'],
  7: ['天柱', '惊门'],
  6: ['天心', '开门'],
};

// 三奇六仪（地盘固定顺序）
export const SANQILIUYI = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙'];

// 四害字典
export const JIXING_MAP: Record<string, number[]> = {
  '戊': [3], '己': [2], '庚': [8], '辛': [9], '壬': [4], '癸': [4],
};
export const RUMU_MAP: Record<string, number[]> = {
  '甲': [2], '乙': [6], '丙': [6], '丁': [8], '戊': [6],
  '己': [8], '庚': [8], '辛': [4], '壬': [4], '癸': [2],
};
export const MENPO_MAP: Record<string, number[]> = {
  '休门': [9], '生门': [1], '伤门': [2, 8], '杜门': [2, 8],
  '景门': [6, 7], '死门': [1], '惊门': [3, 4], '开门': [3, 4],
};

// 获取时间信息
export function getTimeInfo(year: number, month: number, day: number, hour: number): TimeInfo {
  const solar = Solar.fromYmdHms(year, month, day, hour, 0, 0);
  const lunar = solar.getLunar();

  return {
    year, month, day, hour,
    ganZhiYear: lunar.getYearInGanZhi(),
    ganZhiMonth: lunar.getMonthInGanZhi(),
    ganZhiDay: lunar.getDayInGanZhi(),
    ganZhiHour: lunar.getTimeInGanZhi(),
    lunarMonth: lunar.getMonth(),
    lunarDay: lunar.getDay(),
    lunarMonthStr: lunar.getMonthInChinese(),
    lunarDayStr: lunar.getDayInChinese(),
    jieqi: lunar.getJieQi() || undefined,
  };
}

// 定局：确定阴阳遁与局数
export function getJuInfo(year: number, month: number, day: number, hour: number, ganZhiYear: string, ganZhiHour: string): { yinYang: '阴' | '阳'; ju: number } {
  function isBetween(m: number, d: number, m1: number, d1: number, m2: number, d2: number) {
    const date = m * 100 + d;
    const start = m1 * 100 + d1;
    const end = m2 * 100 + d2;
    if (start <= end) {
      return start <= date && date <= end;
    } else {
      return date >= start || date <= end;
    }
  }

  const yinYang: '阴' | '阳' = isBetween(month, day, 12, 21, 6, 5) ? '阳' : '阴';

  const yearZhi = ganZhiYear.replace(/年/g, '').trim().slice(-1);
  const hourZhi = ganZhiHour.replace(/时/g, '').trim().slice(-1);
  const nianZhiNum = DIZHI_NUM[yearZhi] || 1;
  const shiZhiNum = DIZHI_NUM[hourZhi] || 1;

  const solar = Solar.fromYmdHms(year, month, day, hour, 0, 0);
  const lunar = solar.getLunar();
  const lunarMonth = Math.abs(lunar.getMonth());
  const lunarDay = lunar.getDay();

  const total = nianZhiNum + shiZhiNum + lunarMonth + lunarDay;
  let ju = total % 9;
  if (ju === 0) ju = 9;

  return { yinYang, ju };
}

// 排地盘
export function getDipanInfo(yinYang: '阴' | '阳', ju: number): { dipan: Record<number, string>; zhongongGan: string } {
  let gongOrder: number[];
  if (yinYang === '阳') {
    gongOrder = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  } else {
    gongOrder = [9, 8, 7, 6, 5, 4, 3, 2, 1];
  }

  const startIdx = gongOrder.indexOf(ju);
  const gongSeq = [...gongOrder.slice(startIdx), ...gongOrder.slice(0, startIdx)];

  const dipan: Record<number, string> = {};
  let zhongongGan = '';
  for (let i = 0; i < SANQILIUYI.length; i++) {
    const gw = gongSeq[i];
    const gan = SANQILIUYI[i];
    if (gw === 5) {
      zhongongGan = gan;
    } else {
      dipan[gw] = gan;
    }
  }

  return { dipan, zhongongGan };
}

// 获取旬首与旬空
export function getXunshou(ganZhiHour: string): { xunshou: string; xunkong: string } {
  const hourClean = ganZhiHour.replace(/时/g, '').trim();
  const gan = hourClean[0];
  const zhi = hourClean.slice(-1);

  const ganIdx = TIANGAN.indexOf(gan);
  const zhiIdx = DIZHI.indexOf(zhi);

  let n = ganIdx;
  while (n < 60) {
    if (n % 12 === zhiIdx) break;
    n += 10;
  }

  const xunIdx = Math.floor(n / 10) * 10;
  const xunshouList = ['甲子', '甲戌', '甲申', '甲午', '甲辰', '甲寅'];
  const xunkongList = ['戌亥', '申酉', '午未', '辰巳', '寅卯', '子丑'];

  return {
    xunshou: xunshouList[Math.floor(xunIdx / 10)],
    xunkong: xunkongList[Math.floor(xunIdx / 10)],
  };
}

// 获取值符星与值使门
export function getZhifuZhishi(xunshou: string, dipan: Record<number, string>, zhongongGan: string): { zhifuXing: string; zhishiMen: string } {
  const gan = JIA_DUN[xunshou];
  let targetGw: number | null = null;
  for (const [gwStr, g] of Object.entries(dipan)) {
    if (g === gan) {
      targetGw = Number(gwStr);
      break;
    }
  }
  if (targetGw === null && zhongongGan === gan) {
    targetGw = 5;
  }

  if (targetGw === 5) {
    return { zhifuXing: '天禽', zhishiMen: '死门' };
  } else if (targetGw && GONG_XING_MEN[targetGw]) {
    const [xing, men] = GONG_XING_MEN[targetGw];
    return { zhifuXing: xing, zhishiMen: men };
  }
  return { zhifuXing: '天心', zhishiMen: '开门' };
}

// 排天盘
export function getTianpanInfo(dipan: Record<number, string>, zhongongGan: string, shigan: string, xunshou: string): {
  tianpan: Record<number, string>;
  zhongongGanTp?: string;
  zhongongGanTpGw?: number;
  shift: number;
} {
  const gongSort = [6, 1, 8, 3, 4, 9, 2, 7];
  const xunshouGan = JIA_DUN[xunshou];

  let shiganGw: number | null = null;
  for (const [gwStr, g] of Object.entries(dipan)) {
    if (g === shigan) {
      shiganGw = Number(gwStr);
      break;
    }
  }

  let xunshouDipanGw: number | null = null;
  for (const [gwStr, g] of Object.entries(dipan)) {
    if (g === xunshouGan) {
      xunshouDipanGw = Number(gwStr);
      break;
    }
  }
  if (xunshouDipanGw === null && zhongongGan === xunshouGan) {
    xunshouDipanGw = 5;
  }

  const dipanSort: string[] = [];
  for (const gw of gongSort) {
    dipanSort.push(gw === 5 ? zhongongGan : dipan[gw]);
  }

  const startIdx = gongSort.indexOf(xunshouDipanGw !== null && xunshouDipanGw !== 5 ? xunshouDipanGw : 2);
  const targetIdx = shiganGw !== null ? gongSort.indexOf(shiganGw) : gongSort.indexOf(2);

  let shift: number;
  if (targetIdx >= startIdx) {
    shift = targetIdx - startIdx;
  } else {
    shift = targetIdx + gongSort.length - startIdx;
  }

  const dipanShifted = [...dipanSort.slice(-shift), ...dipanSort.slice(0, -shift)];
  const tianpan: Record<number, string> = {};
  gongSort.forEach((gw, i) => {
    tianpan[gw] = dipanShifted[i];
  });

  const zhongongGanTp = zhongongGan;
  let zhongongGanTpGw: number | undefined;
  if (zhongongGan) {
    const kunIdx = gongSort.indexOf(2);
    const kunDipan1 = dipanSort[kunIdx];
    const newIdx = dipanShifted.indexOf(kunDipan1);
    if (newIdx !== -1) {
      zhongongGanTpGw = gongSort[newIdx];
    }
  }

  return { tianpan, zhongongGanTp, zhongongGanTpGw, shift };
}

// 排九星
export function getJiuxingInfo(shift: number): Record<number, string> {
  const gongSort = [6, 1, 8, 3, 4, 9, 2, 7];
  const jiuxingOrder = ['天心', '天蓬', '天任', '天冲', '天辅', '天英', '天芮', '天柱'];
  const jiuxingShifted = [...jiuxingOrder.slice(-shift), ...jiuxingOrder.slice(0, -shift)];

  const jiuxing: Record<number, string> = {};
  gongSort.forEach((gw, i) => {
    jiuxing[gw] = jiuxingShifted[i];
  });
  return jiuxing;
}

// 排八门
export function getBamenInfo(dipan: Record<number, string>, zhongongGan: string, yinYang: '阴' | '阳', xunshou: string, ganZhiHour: string): {
  bamen: Record<number, string>;
  menGw: number;
} {
  const xunshouGan = JIA_DUN[xunshou];
  let xunshouGw: number | null = null;
  for (const [gwStr, g] of Object.entries(dipan)) {
    if (g === xunshouGan) {
      xunshouGw = Number(gwStr);
      break;
    }
  }
  if (xunshouGw === null && zhongongGan === xunshouGan) {
    xunshouGw = 5;
  }

  const hourClean = ganZhiHour.replace(/时/g, '').trim();
  const gan = hourClean[0];
  const zhi = hourClean.slice(-1);
  const ganIdx = TIANGAN.indexOf(gan);
  const zhiIdx = DIZHI.indexOf(zhi);

  let n = ganIdx;
  while (n < 60) {
    if (n % 12 === zhiIdx) break;
    n += 10;
  }
  const xunN = Math.floor(n / 10) * 10;
  const offset = n - xunN;

  const gongXuhao = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const startIdx = gongXuhao.indexOf(xunshouGw !== null ? xunshouGw : 5);

  let shiftedIdx: number;
  if (yinYang === '阳') {
    shiftedIdx = (startIdx + offset) % 9;
  } else {
    shiftedIdx = ((startIdx - offset) % 9 + 9) % 9;
  }
  let menGw = gongXuhao[shiftedIdx];
  if (menGw === 5) menGw = 2;

  const zishiOriginalGw = xunshouGw !== null && xunshouGw !== 5 ? xunshouGw : 2;
  const gongSort = [6, 1, 8, 3, 4, 9, 2, 7];
  const bamenOriginal = ['开门', '休门', '生门', '伤门', '杜门', '景门', '死门', '惊门'];

  const zishiIdx = gongSort.indexOf(zishiOriginalGw);
  const zishiTargetIdx = gongSort.indexOf(menGw);

  let shift: number;
  if (zishiTargetIdx >= zishiIdx) {
    shift = zishiTargetIdx - zishiIdx;
  } else {
    shift = zishiTargetIdx + gongSort.length - zishiIdx;
  }

  const bamenShifted = [...bamenOriginal.slice(-shift), ...bamenOriginal.slice(0, -shift)];
  const bamen: Record<number, string> = {};
  gongSort.forEach((gw, i) => {
    bamen[gw] = bamenShifted[i];
  });

  return { bamen, menGw };
}

// 排八神
export function getBashenInfo(jiuxing: Record<number, string>, zhifuXing: string, yinYang: '阴' | '阳'): Record<number, string> {
  let zhifuGw: number | null = null;
  for (const [gwStr, xing] of Object.entries(jiuxing)) {
    if (xing === zhifuXing) {
      zhifuGw = Number(gwStr);
      break;
    }
  }
  if (zhifuGw === null && zhifuXing === '天禽') {
    for (const [gwStr, xing] of Object.entries(jiuxing)) {
      if (xing === '天芮') {
        zhifuGw = Number(gwStr);
        break;
      }
    }
  }

  const ANTI_CLOCK = [4, 3, 8, 1, 6, 7, 2, 9];
  const CLOCK_WISE = [...ANTI_CLOCK].reverse();
  const gwSeq = yinYang === '阳' ? CLOCK_WISE : ANTI_CLOCK;

  const startIdx = gwSeq.indexOf(zhifuGw || 1);
  const gwOrdered = [...gwSeq.slice(startIdx), ...gwSeq.slice(0, startIdx)];
  const bashenOrder = ['值符', '腾蛇', '太阴', '六合', '白虎', '玄武', '九地', '九天'];

  const bashen: Record<number, string> = {};
  gwOrdered.forEach((gw, i) => {
    bashen[gw] = bashenOrder[i];
  });
  return bashen;
}

// 排隐干（暗干）
export function getYinganInfo(
  dipan: Record<number, string>,
  zhongongGan: string,
  yinYang: '阴' | '阳',
  shigan: string,
  menGw: number,
  tianpan: Record<number, string>,
  jiuxing: Record<number, string>,
  bamen: Record<number, string>
): {
  yingan: Record<number, string>;
  zhongongYingan?: string;
  yinganExtra?: string;
  yinganExtraGw?: number;
} {
  const gongSort = [6, 1, 8, 3, 4, 9, 2, 7];

  const dipan1 = dipan[1];
  const tianpan1 = tianpan[1];
  const isFuyin = (dipan1 && tianpan1 && dipan1 === tianpan1 && jiuxing[1] === '天蓬' && bamen[1] === '休门');

  if (isFuyin) {
    const zhongongYingan = shigan;
    const gongOrder = yinYang === '阳' ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [9, 8, 7, 6, 5, 4, 3, 2, 1];
    const startIdx = gongOrder.indexOf(menGw);
    const gongSeq = [...gongOrder.slice(startIdx), ...gongOrder.slice(0, startIdx)];

    const shiganIdx = SANQILIUYI.indexOf(shigan);
    const yinganStart = (shiganIdx + 1) % 9;
    const yinganOther = [...SANQILIUYI.slice(yinganStart), ...SANQILIUYI.slice(0, yinganStart)];

    const yingan: Record<number, string> = {};
    let i = 0;
    for (const gw of gongSeq) {
      if (gw === 5) continue;
      yingan[gw] = yinganOther[i % 9];
      i++;
    }
    return { yingan, zhongongYingan };
  }

  const dipanSort = gongSort.map(gw => dipan[gw]);
  let shiganDipanIdx = -1;
  for (let i = 0; i < dipanSort.length; i++) {
    if (dipanSort[i] === shigan) {
      shiganDipanIdx = i;
      break;
    }
  }

  const menIdx = gongSort.indexOf(menGw);
  let shift = 0;
  if (shiganDipanIdx >= 0) {
    if (menIdx >= shiganDipanIdx) {
      shift = menIdx - shiganDipanIdx;
    } else {
      shift = menIdx + gongSort.length - shiganDipanIdx;
    }
  }

  const dipanShifted = [...dipanSort.slice(-shift), ...dipanSort.slice(0, -shift)];
  const yingan: Record<number, string> = {};
  gongSort.forEach((gw, i) => {
    yingan[gw] = dipanShifted[i];
  });

  let yinganExtra: string | undefined;
  let yinganExtraGw: number | undefined;
  if (zhongongGan) {
    const kunDipan1 = dipan[2];
    const newIdx = dipanShifted.indexOf(kunDipan1);
    if (newIdx !== -1) {
      yinganExtra = zhongongGan;
      yinganExtraGw = gongSort[newIdx];
    }
  }

  return { yingan, yinganExtra, yinganExtraGw };
}

// 旬空与马星
export function getKongwangGws(xunkong: string): Set<number> {
  const set = new Set<number>();
  for (let i = 0; i < xunkong.length; i++) {
    const zhi = xunkong[i];
    const gw = DIZHI_TO_GONG[zhi];
    if (gw) set.add(gw);
  }
  return set;
}

export function getMatingGw(ganZhiHour: string): number {
  const hourClean = ganZhiHour.replace(/时/g, '').trim();
  const zhi = hourClean.slice(-1);
  const MATE_MAP: Record<string, string> = {
    '申': '寅', '子': '寅', '辰': '寅',
    '寅': '申', '午': '申', '戌': '申',
    '巳': '亥', '酉': '亥', '丑': '亥',
    '亥': '巳', '卯': '巳', '未': '巳',
  };
  const maZhi = MATE_MAP[zhi] || '寅';
  return DIZHI_TO_GONG[maZhi] || 8;
}

// 完整生成排盘数据（含四害分析）
export function generateQimenChart(input: QimenInput): QimenChart {
  const timeInfo = getTimeInfo(input.year, input.month, input.day, input.hour);
  const { yinYang, ju } = getJuInfo(input.year, input.month, input.day, input.hour, timeInfo.ganZhiYear, timeInfo.ganZhiHour);
  const { xunshou, xunkong } = getXunshou(timeInfo.ganZhiHour);
  const { dipan, zhongongGan } = getDipanInfo(yinYang, ju);
  const { zhifuXing, zhishiMen } = getZhifuZhishi(xunshou, dipan, zhongongGan);

  const shiganRaw = timeInfo.ganZhiHour.replace(/时/g, '').trim()[0];
  const shigan = shiganRaw === '甲' ? JIA_DUN[xunshou] : shiganRaw;

  const { tianpan, zhongongGanTp, zhongongGanTpGw, shift } = getTianpanInfo(dipan, zhongongGan, shigan, xunshou);
  const jiuxing = getJiuxingInfo(shift);
  const { bamen, menGw } = getBamenInfo(dipan, zhongongGan, yinYang, xunshou, timeInfo.ganZhiHour);
  const bashen = getBashenInfo(jiuxing, zhifuXing, yinYang);

  const kongwangGws = getKongwangGws(xunkong);
  const matingGw = getMatingGw(timeInfo.ganZhiHour);

  const { yingan, zhongongYingan, yinganExtra, yinganExtraGw } = getYinganInfo(
    dipan, zhongongGan, yinYang, shigan, menGw, tianpan, jiuxing, bamen
  );

  // 组装九宫详细信息
  const palaces: Record<number, PalaceInfo> = {};
  const gongOrder = [4, 9, 2, 3, 5, 7, 8, 1, 6];

  for (const gw of gongOrder) {
    const gua = GONG_TO_GUA[gw];
    const dizhi = GONG_DIZHI[gw] || [];

    const yg1 = yingan[gw] || '';
    let yg2 = '';
    if (gw === 2 && zhongongYingan) {
      yg2 = zhongongYingan;
    } else if (gw === yinganExtraGw && yinganExtra) {
      yg2 = yinganExtra;
    }

    const bs = bashen[gw] || '';
    let jx = jiuxing[gw] || '';
    if (jx === '天芮') jx = '禽芮';
    const bm = bamen[gw] || '';

    const tp1 = tianpan[gw] || '';
    let tp2 = '';
    if (gw === zhongongGanTpGw && zhongongGanTp) {
      tp2 = zhongongGanTp;
    }

    const dp1 = dipan[gw] || (gw === 5 ? zhongongGan : '');
    let dp2 = '';
    if (gw === 2 && zhongongGan) {
      dp2 = zhongongGan;
    }

    const isKongwang = kongwangGws.has(gw);
    const isMaxing = (gw === matingGw);

    // 四害检测
    const tianpanList = [tp1, tp2].filter(Boolean);
    const dipanList = [dp1, dp2].filter(Boolean);
    const allGans = [...tianpanList, ...dipanList];

    const jixing: string[] = [];
    for (const gan of allGans) {
      if (JIXING_MAP[gan] && JIXING_MAP[gan].includes(gw)) {
        if (!jixing.includes(gan)) jixing.push(gan);
      }
    }

    const rumu: string[] = [];
    for (const gan of allGans) {
      if (RUMU_MAP[gan] && RUMU_MAP[gan].includes(gw)) {
        if (!rumu.includes(gan)) rumu.push(gan);
      }
    }
    if (bs === '值符' && RUMU_MAP['甲']?.includes(gw)) {
      if (!rumu.includes('甲')) rumu.push('甲');
    }

    const isMenpo = !!(bm && MENPO_MAP[bm]?.includes(gw));

    palaces[gw] = {
      gw,
      gua,
      dizhi,
      bashen: bs,
      jiuxing: jx,
      bamen: bm,
      tianpan1: tp1,
      tianpan2: tp2,
      dipan1: dp1,
      dipan2: dp2,
      yingan1: yg1,
      yingan2: yg2,
      isKongwang,
      isMaxing,
      jixing,
      rumu,
      isMenpo,
    };
  }

  return {
    input,
    timeInfo,
    yinYang,
    ju,
    xunshou,
    xunkong,
    zhifuXing,
    zhishiMen,
    palaces,
    zhongongGan,
    zhongongGanTp,
    zhongongGanTpGw,
    zhongongYingan,
  };
}

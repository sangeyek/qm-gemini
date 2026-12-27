export interface QimenInput {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute?: number;
  gender: '男' | '女';
  method: '面测' | '远空';
  question: string;
  category?: string;
  name?: string;
}

export interface TimeInfo {
  year: number;
  month: number;
  day: number;
  hour: number;
  ganZhiYear: string;
  ganZhiMonth: string;
  ganZhiDay: string;
  ganZhiHour: string;
  lunarMonth: number;
  lunarDay: number;
  lunarMonthStr: string;
  lunarDayStr: string;
  jieqi?: string;
}

export interface PalaceInfo {
  gw: number;         // 1..9
  gua: string;        // 坎, 坤, 震, 巽, 中, 乾, 兑, 艮, 离
  dizhi: string[];
  bashen: string;     // 八神
  jiuxing: string;    // 九星
  bamen: string;      // 八门
  tianpan1: string;   // 天盘1
  tianpan2: string;   // 天盘2 (中宫寄坤)
  dipan1: string;     // 地盘1
  dipan2: string;     // 地盘2 (中宫寄坤)
  yingan1: string;    // 隐干1 (暗干)
  yingan2: string;    // 隐干2
  isKongwang: boolean;// 空亡
  isMaxing: boolean;  // 马星
  jixing: string[];   // 击刑天干
  rumu: string[];     // 入墓天干
  isMenpo: boolean;   // 门迫
}

export interface QimenChart {
  input: QimenInput;
  timeInfo: TimeInfo;
  yinYang: '阴' | '阳';
  ju: number;
  xunshou: string;
  xunkong: string;
  zhifuXing: string;
  zhishiMen: string;
  palaces: Record<number, PalaceInfo>;
  zhongongGan: string;
  zhongongGanTp?: string;
  zhongongGanTpGw?: number;
  zhongongYingan?: string;
}

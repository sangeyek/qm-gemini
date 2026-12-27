'use client';
import type { QimenChart, PalaceInfo } from '@/lib/qimen/types';
import { GONGGE_GRID } from '@/lib/qimen/yinpan';

interface QimenBoardProps {
  chart: QimenChart;
  selectedGw?: number | null;
  onSelectPalace?: (palace: PalaceInfo) => void;
}

// 四害字典
const JIXING_MAP: Record<string, number[]> = {
  '戊': [3], '己': [2], '庚': [8], '辛': [9], '壬': [4], '癸': [4],
};
const RUMU_MAP: Record<string, number[]> = {
  '甲': [2], '乙': [6], '丙': [6], '丁': [8], '戊': [6],
  '己': [8], '庚': [8], '辛': [4], '壬': [4], '癸': [2],
};
const MENPO_MAP: Record<string, number[]> = {
  '休门': [9], '生门': [1], '伤门': [2, 8], '杜门': [2, 8],
  '景门': [6, 7], '死门': [1], '惊门': [3, 4], '开门': [3, 4],
};

function getStemHarms(stem: string | undefined, gw: number): string[] {
  if (!stem) return [];
  const harms: string[] = [];
  if (JIXING_MAP[stem]?.includes(gw)) harms.push('刑');
  if (RUMU_MAP[stem]?.includes(gw)) harms.push('墓');
  return harms;
}

function isDoorMenpo(door: string | undefined, gw: number): boolean {
  if (!door) return false;
  return MENPO_MAP[door]?.includes(gw) || false;
}

/** 天干五行色彩 (木绿、火红、土赭、金黄、水蓝) */
function getStemColor(stem?: string): string {
  if (!stem) return '#262626';
  if (stem.includes('甲') || stem.includes('乙')) return '#237804'; // 木 - 绿
  if (stem.includes('丙') || stem.includes('丁')) return '#cf1322'; // 火 - 红
  if (stem.includes('戊') || stem.includes('己')) return '#874d00'; // 土 - 赭黄
  if (stem.includes('庚') || stem.includes('辛')) return '#d48806'; // 金 - 金黄
  if (stem.includes('壬') || stem.includes('癸')) return '#096dd9'; // 水 - 蓝
  return '#262626';
}

/** 九星五行色彩 */
function getStarColor(star?: string): string {
  if (!star) return '#595959';
  if (star.includes('英')) return '#cf1322'; // 离九火 - 红
  if (star.includes('蓬')) return '#096dd9'; // 坎一水 - 蓝
  if (star.includes('冲') || star.includes('辅')) return '#237804'; // 震巽木 - 绿
  if (star.includes('柱') || star.includes('心')) return '#d48806'; // 乾兑金 - 金黄
  return '#874d00'; // 禽、芮、任 - 赭土
}

/** 八门五行色彩 */
function getDoorColor(door?: string): string {
  if (!door) return '#8b3a2b';
  if (door.includes('生') || door.includes('死')) return '#874d00'; // 土
  if (door.includes('伤') || door.includes('杜')) return '#237804'; // 木
  if (door.includes('景')) return '#cf1322'; // 火
  if (door.includes('休')) return '#096dd9'; // 水
  if (door.includes('开') || door.includes('惊')) return '#d48806'; // 金
  return '#8b3a2b';
}

export default function QimenBoard({ chart, selectedGw, onSelectPalace }: QimenBoardProps) {
  const { timeInfo, yinYang, ju, xunshou, xunkong, zhifuXing, zhishiMen, palaces } = chart;
  const hourText = timeInfo.ganZhiHour.endsWith('时') ? timeInfo.ganZhiHour : `${timeInfo.ganZhiHour}时`;

  const renderStemWithHarms = (stem: string | undefined, gw: number) => {
    if (!stem) return <div />;
    const harms = getStemHarms(stem, gw);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: '15px', fontWeight: 700, color: getStemColor(stem), lineHeight: 1.1 }}>
          {stem}
        </span>
        {harms.length > 0 && (
          <span style={{ fontSize: '9px', color: '#cf1322', fontWeight: 700, lineHeight: 1, marginTop: '2px' }}>
            {harms.join('')}
          </span>
        )}
      </div>
    );
  };

  const renderDoorWithMenpo = (door: string | undefined, gw: number) => {
    if (!door) return <div style={{ textAlign: 'center', fontSize: '14px', fontWeight: 700, color: '#8b3a2b' }}>—</div>;
    const menpo = isDoorMenpo(door, gw);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: '14px', fontWeight: 700, color: getDoorColor(door), lineHeight: 1.1, letterSpacing: '0.04em' }}>
          {door}
        </span>
        {menpo && (
          <span style={{ fontSize: '9px', color: '#cf1322', fontWeight: 700, lineHeight: 1, marginTop: '2px' }}>
            迫
          </span>
        )}
      </div>
    );
  };

  return (
    <div style={{ userSelect: 'none' }}>
      {/* 盘面大纲标签 */}
      <div style={{ textAlign: 'center', marginBottom: '14px' }}>
        <div style={{ fontSize: '10px', letterSpacing: '0.4em', color: '#8c8275', marginBottom: '3px' }}>
          YIN PAN QI MEN DUN JIA
        </div>
        <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#1a1918', margin: '0 0 6px' }}>
          {chart.input.name ? `${chart.input.name} · ` : ''}阴盘奇门神盘
        </h2>
        <div style={{ fontSize: '12px', color: '#6d665e', display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span><strong>{timeInfo.ganZhiYear}年 {timeInfo.ganZhiMonth}月 {timeInfo.ganZhiDay}日 {hourText}</strong></span>
          <span style={{ color: '#8b3a2b', fontWeight: 600 }}>{yinYang}遁 {ju} 局</span>
          <span>旬首: <strong>{xunshou}</strong></span>
          <span>空亡: <strong>{xunkong}</strong></span>
          <span>值符: <strong>{zhifuXing}</strong></span>
          <span>值使: <strong>{zhishiMen}</strong></span>
        </div>
      </div>

      {/* 3×3 奇门洛书九宫格 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gridTemplateRows: 'repeat(3, minmax(124px, auto))',
          gap: '6px',
          background: '#e6dfd3',
          padding: '6px',
          borderRadius: '10px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
        }}
      >
        {GONGGE_GRID.flat().map(gw => {
          const p = palaces[gw];
          if (!p) return null;
          const isSelected = selectedGw === gw;
          const isCenter = gw === 5;

          /* ── 中五宫 ── */
          if (isCenter) {
            return (
              <div
                key={gw}
                onClick={() => onSelectPalace?.(p)}
                style={{
                  background: isSelected ? '#fffdf7' : '#faf8f5',
                  borderRadius: '8px',
                  border: isSelected ? '2px solid #8b3a2b' : '1px solid #e2dacd',
                  padding: '12px 6px',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1.35fr 1fr',
                  gridTemplateRows: '1fr 1fr 1fr',
                  alignItems: 'center',
                  cursor: 'pointer',
                  position: 'relative',
                  boxShadow: isSelected ? '0 0 0 1px #8b3a2b' : 'none',
                  minHeight: '124px',
                }}
              >
                {/* 第1行：空 */}
                <div /><div /><div />

                {/* 第2行：中央太极 */}
                <div />
                <div style={{ textAlign: 'center', fontSize: '24px', opacity: 0.18, color: '#8b3a2b', lineHeight: 1 }}>
                  ☯
                </div>
                <div />

                {/* 第3行：右下天干 (如参考图的丙) */}
                <div /><div />
                <div style={{ textAlign: 'center' }}>
                  {renderStemWithHarms(p.dipan1 || p.tianpan1, gw)}
                </div>
              </div>
            );
          }

          /* ── 八宫（规整九宫布局，文字大小统一，垂直居中不偏顶） ── */
          return (
            <div
              key={gw}
              onClick={() => onSelectPalace?.(p)}
              style={{
                background: isSelected ? '#fffdfa' : '#ffffff',
                borderRadius: '8px',
                border: isSelected ? '2px solid #8b3a2b' : '1px solid #e2dacd',
                padding: '12px 6px',
                display: 'grid',
                gridTemplateColumns: '1fr 1.35fr 1fr',
                gridTemplateRows: '1fr 1fr 1fr',
                alignItems: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                position: 'relative',
                boxShadow: isSelected ? '0 0 0 1px #8b3a2b' : 'none',
                minHeight: '124px',
              }}
              onMouseEnter={e => {
                if (!isSelected) (e.currentTarget as HTMLElement).style.background = '#fcfbfa';
              }}
              onMouseLeave={e => {
                if (!isSelected) (e.currentTarget as HTMLElement).style.background = '#ffffff';
              }}
            >
              {/* ── 第1行：左上暗干 ｜ 中间八神 ｜ 右上马星/空亡 ── */}
              {/* 左上角：暗干 */}
              <div style={{ textAlign: 'center', fontSize: '15px', fontWeight: 700, color: '#262626', lineHeight: 1.1 }}>
                {p.yingan1 || ''}
              </div>

              {/* 中间上：八神 */}
              <div style={{ textAlign: 'center', fontSize: '14px', fontWeight: 700, color: '#b57d2a', letterSpacing: '0.04em', lineHeight: 1.1 }}>
                {p.bashen || '—'}
              </div>

              {/* 右上角：马星 与 空亡 */}
              <div style={{ textAlign: 'center', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '2px' }}>
                {p.isMaxing && (
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#0958d9' }}>马</span>
                )}
                {p.isKongwang && (
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#595959', lineHeight: 1 }}>○</span>
                )}
              </div>

              {/* ── 第2行：左中寄天盘干(带刑/墓) ｜ 中间九星 ｜ 右中天盘干(带刑/墓) ── */}
              {/* 左中：寄过来的天盘干 */}
              {renderStemWithHarms(p.tianpan2, gw)}

              {/* 中间：九星 */}
              <div style={{ textAlign: 'center', fontSize: '14px', fontWeight: 700, color: getStarColor(p.jiuxing), letterSpacing: '0.04em', lineHeight: 1.1 }}>
                {p.jiuxing || '—'}
              </div>

              {/* 右中：天盘干 */}
              {renderStemWithHarms(p.tianpan1, gw)}

              {/* ── 第3行：左下寄地盘干(带刑/墓) ｜ 中间八门(带迫) ｜ 右下地盘干(带刑/墓) ── */}
              {/* 左下：寄过来的地盘干 */}
              {renderStemWithHarms(p.dipan2, gw)}

              {/* 中间下：八门 */}
              {renderDoorWithMenpo(p.bamen, gw)}

              {/* 右下：地盘干 */}
              {renderStemWithHarms(p.dipan1, gw)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

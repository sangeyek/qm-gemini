'use client';
import type { QimenChart } from '@/lib/qimen/types';

interface TopBarProps {
  chart: QimenChart;
  onReset: () => void;
  onExport: () => void;
}

export default function TopBar({
  chart,
  onReset,
  onExport,
}: TopBarProps) {
  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'rgba(252, 251, 248, 0.94)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid #e6dfd3',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 12px',
        height: '50px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <button
          onClick={onReset}
          style={{
            background: 'none',
            border: '1px solid #d4cbbe',
            borderRadius: '20px',
            padding: '4px 10px',
            fontSize: '12px',
            color: '#6d665e',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          ← <span className="hidden sm:inline">重新起局</span><span className="sm:hidden">重起</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <span style={{ fontSize: '16px' }}>☯</span>
          <span style={{ fontSize: '13px', fontWeight: 700, color: '#1a1918', whiteSpace: 'nowrap' }}>
            阴盘奇门<span className="hidden sm:inline">遁甲</span>
          </span>
          <span
            style={{
              fontSize: '11px',
              padding: '1px 6px',
              borderRadius: '8px',
              background: '#fbf0ee',
              color: '#8b3a2b',
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}
          >
            {chart.yinYang}遁{chart.ju}局
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <button
          onClick={onExport}
          style={{
            padding: '4px 12px',
            borderRadius: '20px',
            border: '1px solid #d4cbbe',
            background: '#ffffff',
            color: '#554f47',
            fontSize: '12px',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          导出
        </button>
      </div>
    </header>
  );
}

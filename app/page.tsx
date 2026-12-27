'use client';
import { useState, useEffect } from 'react';
import QimenForm from '@/components/QimenForm';
import QimenBoard from '@/components/QimenBoard';
import InsightPanel from '@/components/InsightPanel';
import TopBar from '@/components/TopBar';
import { generateQimenChart } from '@/lib/qimen/yinpan';
import { downloadQimenHtmlReport } from '@/lib/exportHtml';
import type { QimenInput, QimenChart, PalaceInfo } from '@/lib/qimen/types';

export default function Home() {
  const [chart, setChart] = useState<QimenChart | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedPalace, setSelectedPalace] = useState<PalaceInfo | null>(null);
  const [insightMessages, setInsightMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string; hidden?: boolean }>>([]);
  const [mobileTab, setMobileTab] = useState<'board' | 'chat'>('board');

  // 页面加载时自动非阻塞上报访客访问记录
  useEffect(() => {
    fetch('/api/track-visit', { method: 'POST' }).catch(() => {});
  }, []);

  const handleStartChart = (input: QimenInput) => {
    setLoading(true);
    try {
      const generated = generateQimenChart(input);
      setChart(generated);
      setSelectedPalace(null);
      setMobileTab('board');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : '起盘异常');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setChart(null);
    setSelectedPalace(null);
    setInsightMessages([]);
    setMobileTab('board');
  };

  const handleExport = () => {
    if (!chart) return;
    downloadQimenHtmlReport(chart, insightMessages);
  };

  const assistantMessageCount = insightMessages.filter(m => m.role === 'assistant' && !m.hidden).length;

  return (
    <div style={{ minHeight: '100vh', background: '#fcfbf8' }}>
      {!chart ? (
        <QimenForm onSubmit={handleStartChart} loading={loading} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
          <TopBar
            chart={chart}
            onReset={handleReset}
            onExport={handleExport}
          />

          {/* 移动端专属分段切换条 (屏幕 < 768px 时显示) */}
          <div className="md:hidden flex items-center justify-center px-3 py-2 bg-[#f6f4ee] border-b border-[#e6dfd3] flex-shrink-0">
            <div className="flex bg-[#ebe7df] p-1 rounded-xl w-full max-w-[340px] shadow-inner">
              <button
                type="button"
                onClick={() => setMobileTab('board')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  mobileTab === 'board'
                    ? 'bg-white text-[#8b3a2b] shadow-sm'
                    : 'text-[#6d665e] hover:text-[#1a1918]'
                }`}
              >
                🧭 奇门神盘
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('chat')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  mobileTab === 'chat'
                    ? 'bg-white text-[#8b3a2b] shadow-sm'
                    : 'text-[#6d665e] hover:text-[#1a1918]'
                }`}
              >
                <span>💬 AI 问答推演</span>
                {assistantMessageCount > 0 && (
                  <span className="bg-[#8b3a2b] text-white text-[10px] px-1.5 py-0.2 rounded-full font-mono">
                    {assistantMessageCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* 主体响应式布局 */}
          <div
            className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-[minmax(420px,520px)_1fr]"
          >
            {/* 左栏：神盘舞台 (移动端受 mobileTab 控制，桌面端始终显示) */}
            <div
              className={`${
                mobileTab === 'board' ? 'flex flex-col' : 'hidden'
              } md:flex md:flex-col md:border-r border-[#e6dfd3] overflow-y-auto p-3 md:p-5 pb-24 md:pb-12 bg-white relative`}
            >
              <QimenBoard
                chart={chart}
                selectedGw={selectedPalace?.gw}
                onSelectPalace={(p) => {
                  setSelectedPalace(p);
                }}
              />

              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'center' }}>
                <button
                  onClick={handleReset}
                  style={{
                    fontSize: '12px',
                    color: '#8c8275',
                    background: 'none',
                    border: '1px solid #e6dfd3',
                    borderRadius: '20px',
                    padding: '6px 20px',
                    cursor: 'pointer',
                  }}
                >
                  重新起盘
                </button>
              </div>

              {/* 移动端悬浮直达按钮 */}
              <div className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-auto">
                <button
                  type="button"
                  onClick={() => setMobileTab('chat')}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full shadow-lg bg-[#8b3a2b] text-white text-xs font-semibold hover:bg-[#722e22] active:scale-95 transition-all whitespace-nowrap"
                >
                  <span>💬</span>
                  <span>
                    {selectedPalace && selectedPalace.gw !== 5
                      ? `查看【${selectedPalace.gua}${selectedPalace.gw}宫】象意推演`
                      : assistantMessageCount > 0
                      ? `查看 AI 深度推演 (${assistantMessageCount}条)`
                      : '进入 AI 深度问答推演'}
                  </span>
                  <span>→</span>
                </button>
              </div>
            </div>

            {/* 右栏：AI 推演对话 (移动端受 mobileTab 控制，桌面端始终显示) */}
            <div
              className={`${
                mobileTab === 'chat' ? 'flex flex-col' : 'hidden'
              } md:flex md:flex-col overflow-y-auto h-full bg-[#fcfbf8]`}
            >
              <InsightPanel
                chart={chart}
                selectedPalace={selectedPalace}
                onMessagesChange={setInsightMessages}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

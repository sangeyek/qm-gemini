'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import type { QimenChart, PalaceInfo } from '@/lib/qimen/types';
import { GEMINI_MODELS, DEFAULT_GEMINI_MODEL } from '@/lib/models';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  hidden?: boolean;
  feedback?: 'accurate' | 'inaccurate';
  feedbackAt?: string;
}

interface InsightPanelProps {
  chart: QimenChart;
  selectedPalace?: PalaceInfo | null;
  onMessagesChange?: (messages: Message[]) => void;
}

const TOPIC_PROMPTS = {
  full: `请针对求测人的具体问题，进行正统阴盘奇门全案深度推演，按以下结构输出（每段标题用 **【标题】** 格式）：

**【一句话结论】**
一句话明确断定事情的吉凶成败与核心定性。

**【用神定位】**
说明求测人、所问之事及本类事项的专属用神落宫与干支归属。

**【单宫象意与四害分析】**
逐一排查用神宫的六仪击刑、天干入墓、门迫、空亡等四害情况，并深度解读神星门干符号。

**【宫间生克与吉凶定性】**
分析求测人与用神宫位之间的五行生克、先后天缘分与符号沟通往来。

**【应期推断】**
根据事情的轻重缓急与常识逻辑，给出具体的应期时间（流年/流月/流日）。

**【行动建议与决策良策】**
给出切实可行的破局与行事策略。

**【继续追问】**
列出 2-3 个推荐的深入追问方向。`,

  status: `请重点剖析当前用神宫位现状与所面临的现实处境：按 **【一句话结论】** **【现状剖析】** **【隐性风险】** **【行动建议】** 输出。`,

  timing: `请专门推演事情发生的准确应期：按事情轻重缓急分析是流年、流月还是流日显现，结合对宫冲空填实给出具体时间段。`,

  strategy: `请专门给出破局与化解之法：针对盘面中的四害（击刑/入墓/门迫/空亡），如何通过符合生活常识的策略主动化解、趋吉避凶。`,
};

/** 清洗用户气泡展示文案，隐藏系统模板杂质 */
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

/** 渲染大师回答的内容结构 */
function FormattedAssistantText({ text, isStreaming }: { text: string; isStreaming?: boolean }) {
  if (!text && isStreaming) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#8c8275', fontSize: '13px' }}>
        <span style={{ display: 'inline-block', width: '12px', height: '12px', border: '2px solid #8b3a2b', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <span>奇门大师正在研判九宫星门神煞…</span>
      </div>
    );
  }

  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let inConclusion = false;
  let conclusionBuffer: string[] = [];

  const flushConclusion = (idx: number) => {
    if (conclusionBuffer.length > 0) {
      elements.push(
        <div
          key={`conclusion-${idx}`}
          style={{
            background: '#fffbf0',
            borderLeft: '3px solid #d48806',
            padding: '10px 14px',
            margin: '8px 0 12px',
            borderRadius: '0 6px 6px 0',
            color: '#874d00',
            fontSize: '13px',
            fontWeight: 600,
            lineHeight: 1.6,
          }}
        >
          {conclusionBuffer.map((c, ci) => (
            <div key={ci}>{c}</div>
          ))}
        </div>
      );
      conclusionBuffer = [];
      inConclusion = false;
    }
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) {
      flushConclusion(index);
      return;
    }

    const headerMatch = trimmed.match(/^(\*\*)?【(.+?)】(\*\*)?$/);
    if (headerMatch) {
      flushConclusion(index);
      const title = headerMatch[2];
      if (title.includes('一句话结论')) {
        inConclusion = true;
        conclusionBuffer.push(`【${title}】`);
      } else {
        elements.push(
          <div
            key={`h-${index}`}
            style={{
              fontSize: '13px',
              fontWeight: 700,
              color: '#8b3a2b',
              margin: '14px 0 6px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              paddingBottom: '3px',
              borderBottom: '1px dashed #f0eae1',
            }}
          >
            <span style={{ fontSize: '10px', color: '#8b3a2b' }}>◆</span>
            <span>【{title}】</span>
          </div>
        );
      }
      return;
    }

    if (inConclusion) {
      conclusionBuffer.push(trimmed.replace(/\*\*(.*?)\*\*/g, '$1'));
      return;
    }

    // 格式化加粗文本
    const parts = line.split(/(\*\*.*?\*\*)/g);
    elements.push(
      <p key={`p-${index}`} style={{ margin: '0 0 6px', lineHeight: 1.7, fontSize: '13px', color: '#2a2521' }}>
        {parts.map((part, pi) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={pi} style={{ color: '#1a1918', fontWeight: 600 }}>
                {part.slice(2, -2)}
              </strong>
            );
          }
          return part;
        })}
      </p>
    );
  });

  flushConclusion(lines.length);

  return (
    <div>
      {elements}
      {isStreaming && (
        <span
          style={{
            display: 'inline-block',
            width: '6px',
            height: '14px',
            background: '#8b3a2b',
            marginLeft: '4px',
            verticalAlign: 'middle',
            animation: 'pulse 1s infinite',
          }}
        />
      )}
    </div>
  );
}

export default function InsightPanel({ chart, selectedPalace, onMessagesChange }: InsightPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>(DEFAULT_GEMINI_MODEL);
  const [error, setError] = useState('');
  const [isSealed, setIsSealed] = useState(false);
  const [showSealConfirm, setShowSealConfirm] = useState(false);
  const [sealPos, setSealPos] = useState({ x: 0, y: 0 });

  const abortControllerRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasAutoStarted = useRef(false);
  const dragRef = useRef({
    isDragging: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    hasMoved: false,
  });

  useEffect(() => {
    onMessagesChange?.(messages);
  }, [messages, onMessagesChange]);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  const lastRequestMessagesRef = useRef<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const sessionIdRef = useRef<string>(`${Date.now()}_${Math.random().toString(36).substring(2, 8)}`);

  useEffect(() => {
    sessionIdRef.current = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  }, [chart]);

  const autoArchiveConversation = useCallback((msgs: Message[]) => {
    if (!chart || !msgs.some(m => m.role === 'assistant' && m.content.trim())) return;
    fetch('/api/submit-case', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chart,
        messages: msgs,
        sessionId: sessionIdRef.current,
      }),
    }).catch(() => {});
  }, [chart]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading, error]);

  // 发送流式对话
  const streamResponse = useCallback(async (apiMessages: { role: 'user' | 'assistant'; content: string }[]) => {
    setError('');
    lastRequestMessagesRef.current = apiMessages;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    setLoading(true);

    let timedOut = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = setTimeout(() => {
      timedOut = true;
      abortController.abort();
    }, 45000);

    try {
      const res = await fetch('/api/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chart, messages: apiMessages, model: selectedModel }),
        signal: abortController.signal,
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || '请求失败，请稍后重试');
      }
      if (!res.body) throw new Error('无响应流');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = '';

      setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

      while (true) {
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = setTimeout(() => {
            timedOut = true;
            abortController.abort();
          }, 45000);
        }
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        assistantText += chunk;

        setMessages(prev => {
          const next = [...prev];
          next[next.length - 1] = { role: 'assistant', content: assistantText };
          return next;
        });
      }

      if (!assistantText.trim()) {
        setMessages(prev => (prev.length && prev[prev.length - 1].role === 'assistant' && !prev[prev.length - 1].content.trim()) ? prev.slice(0, -1) : prev);
        setError('模型未返回有效内容，调用失败，请尝试重新提问');
      } else {
        setMessages(prev => {
          autoArchiveConversation(prev);
          return prev;
        });
      }
    } catch (err: unknown) {
      setMessages(prev => (prev.length && prev[prev.length - 1].role === 'assistant' && !prev[prev.length - 1].content.trim()) ? prev.slice(0, -1) : prev);
      if ((err as Error)?.name === 'AbortError' && !timedOut) return;
      if (timedOut) {
        setError('模型思考超时（超过 45 秒未响应），调用失败，请尝试重新提问');
      } else {
        setError(err instanceof Error ? `调用失败：${err.message}` : '调用失败，请尝试重新提问');
      }
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [chart, selectedModel, autoArchiveConversation]);

  // 初始自动起局推演
  useEffect(() => {
    if (hasAutoStarted.current) return;
    hasAutoStarted.current = true;

    const initialUserMsg = `求测问题：【${chart.input.question}】（事项：${chart.input.category || '单事占断'}）\n\n${TOPIC_PROMPTS.full}`;
    const initialMessages: Message[] = [{ role: 'user', content: initialUserMsg, hidden: false }];
    setMessages(initialMessages);
    streamResponse(initialMessages);
  }, [chart, streamResponse]);

  // 终止流式回答
  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
  };

  // 封盘拖拽与点击处理
  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    dragRef.current = {
      isDragging: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: sealPos.x,
      originY: sealPos.y,
      hasMoved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.isDragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;

    if (!dragRef.current.hasMoved && Math.hypot(dx, dy) > 5) {
      dragRef.current.hasMoved = true;
    }

    if (dragRef.current.hasMoved) {
      const container = containerRef.current;
      let nextX = dragRef.current.originX + dx;
      let nextY = dragRef.current.originY + dy;
      if (container) {
        const rect = container.getBoundingClientRect();
        const minX = -(rect.width - 90);
        const maxX = 10;
        const minY = -(rect.height - 130);
        const maxY = 65;
        nextX = Math.min(Math.max(nextX, minX), maxX);
        nextY = Math.min(Math.max(nextY, minY), maxY);
      }
      setSealPos({ x: nextX, y: nextY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.isDragging) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    const wasMoved = dragRef.current.hasMoved;
    dragRef.current.isDragging = false;

    if (!wasMoved) {
      if (isSealed) {
        alert('本局神盘已封盘礼毕，玄关紧闭，气场归元。若欲推测其他事宜，请重新起盘。');
      } else {
        setShowSealConfirm(true);
      }
    }
  };

  const handleConfirmSeal = () => {
    setIsSealed(true);
    setShowSealConfirm(false);
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
    setMessages(prev => [
      ...prev,
      {
        role: 'assistant',
        content: '【封盘礼毕 · 气场归元】\n神机已现，玄关紧闭。本局阴盘奇门遁甲推演功德圆满，已为您收束气场。\n愿善信谨遵善道，顺遂安康。',
      },
    ]);
  };

  // 快捷主题提问
  const handleTopicClick = (prompt: string, label: string) => {
    if (loading || isSealed) return;
    const userMsg: Message = { role: 'user', content: `【${label}】\n${prompt}` };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    streamResponse(nextMessages);
  };

  // 手动输入追问
  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading || isSealed) return;

    const userMsg: Message = { role: 'user', content: input.trim() };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    streamResponse(nextMessages);
  };

  // 宫位点击交互联动
  useEffect(() => {
    if (isSealed) return;
    if (!selectedPalace || selectedPalace.gw === 5) return;
    setInput(`请详细解析 ${selectedPalace.gua}${selectedPalace.gw}宫 及其内部的神、星、门、干组合象意`);
  }, [selectedPalace, isSealed]);

  return (
    <div
      ref={containerRef}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: '#fcfbf8',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 顶栏控制条 */}
      <div
        style={{
          padding: '10px 16px',
          borderBottom: '1px solid #e6dfd3',
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            onClick={() => handleTopicClick(TOPIC_PROMPTS.full, '全案推演')}
            disabled={loading || isSealed}
            style={{
              padding: '4px 10px',
              borderRadius: '14px',
              border: '1px solid #d4cbbe',
              background: '#fff',
              fontSize: '12px',
              color: '#554f47',
              cursor: loading || isSealed ? 'not-allowed' : 'pointer',
              opacity: loading || isSealed ? 0.5 : 1,
            }}
          >
            📜 全案总览
          </button>
          <button
            onClick={() => handleTopicClick(TOPIC_PROMPTS.timing, '推算应期')}
            disabled={loading || isSealed}
            style={{
              padding: '4px 10px',
              borderRadius: '14px',
              border: '1px solid #d4cbbe',
              background: '#fff',
              fontSize: '12px',
              color: '#554f47',
              cursor: loading || isSealed ? 'not-allowed' : 'pointer',
              opacity: loading || isSealed ? 0.5 : 1,
            }}
          >
            ⏱️ 准确应期
          </button>
          <button
            onClick={() => handleTopicClick(TOPIC_PROMPTS.strategy, '破局良策')}
            disabled={loading || isSealed}
            style={{
              padding: '4px 10px',
              borderRadius: '14px',
              border: '1px solid #d4cbbe',
              background: '#fff',
              fontSize: '12px',
              color: '#554f47',
              cursor: loading || isSealed ? 'not-allowed' : 'pointer',
              opacity: loading || isSealed ? 0.5 : 1,
            }}
          >
            🛡️ 化解破局
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '11px',
            color: '#8c8275',
            userSelect: 'none',
            background: 'rgba(0,0,0,0.03)',
            padding: '3px 8px',
            borderRadius: '12px',
          }}
          title="内置多通道账号与多模型智能故障漂移容灾保障"
        >
          <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#52c41a' }} />
          <span>全速推演中</span>
        </div>
      </div>

      {/* 聊天对话流：左侧大师，右侧求测人，支持独立纵向滚动 */}
      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        {messages.map((msg, i) => {
          const isUser = msg.role === 'user';
          if (isUser) {
            return (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'flex-start',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', maxWidth: '82%' }}>
                  <div style={{ fontSize: '11px', color: '#8c8275', marginBottom: '4px', letterSpacing: '0.04em' }}>
                    {chart.input.name || '求测人'}
                  </div>
                  <div
                    style={{
                      background: '#fbf0ee',
                      border: '1px solid rgba(139, 58, 43, 0.25)',
                      color: '#1a1918',
                      padding: '10px 14px',
                      borderRadius: '16px 4px 16px 16px',
                      fontSize: '13px',
                      lineHeight: 1.6,
                      boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
                      wordBreak: 'break-word',
                    }}
                  >
                    {cleanUserContent(msg.content)}
                  </div>
                </div>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: '#f0eae1',
                    color: '#6d665e',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '14px',
                    flexShrink: 0,
                    border: '1px solid #d4cbbe',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                  }}
                >
                  👤
                </div>
              </div>
            );
          }

          // 大师回复 (左侧)
          const isStreaming = loading && i === messages.length - 1;
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                justifyContent: 'flex-start',
                alignItems: 'flex-start',
                gap: '10px',
              }}
            >
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: '#8b3a2b',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '14px',
                  flexShrink: 0,
                  boxShadow: '0 2px 6px rgba(139, 58, 43, 0.25)',
                }}
              >
                ☯
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', maxWidth: '85%' }}>
                <div style={{ fontSize: '11px', color: '#8c8275', marginBottom: '4px', letterSpacing: '0.04em' }}>
                  赛博奇门国手
                </div>
                <div
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e6dfd3',
                    color: '#242220',
                    padding: '14px 18px',
                    borderRadius: '4px 16px 16px 16px',
                    fontSize: '13px',
                    lineHeight: 1.75,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                    wordBreak: 'break-word',
                  }}
                >
                  <FormattedAssistantText text={msg.content} isStreaming={isStreaming} />
                </div>
              </div>
            </div>
          );
        })}

        {/* 等待首包时的思考中占位气泡 */}
        {loading && (messages.length === 0 || messages[messages.length - 1]?.role === 'user') && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-start',
              alignItems: 'flex-start',
              gap: '10px',
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: '#8b3a2b',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '14px',
                flexShrink: 0,
                boxShadow: '0 2px 6px rgba(139, 58, 43, 0.25)',
              }}
            >
              ☯
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', maxWidth: '85%' }}>
              <div style={{ fontSize: '11px', color: '#8c8275', marginBottom: '4px', letterSpacing: '0.04em' }}>
                赛博奇门国手
              </div>
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e6dfd3',
                  color: '#6d665e',
                  padding: '12px 16px',
                  borderRadius: '4px 16px 16px 16px',
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                }}
              >
                <span style={{ display: 'inline-block', width: '12px', height: '12px', border: '2px solid #8b3a2b', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0 }} />
                <span>已收到您的提问，模型正在思考推演中，请稍候…</span>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div style={{ background: '#fff1f0', border: '1px solid #ffa39e', color: '#cf1322', padding: '12px 14px', borderRadius: '8px', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
            <span>⚠️ {error}</span>
            {lastRequestMessagesRef.current.length > 0 && !loading && (
              <button
                type="button"
                onClick={() => streamResponse(lastRequestMessagesRef.current)}
                style={{
                  padding: '4px 12px',
                  borderRadius: '6px',
                  border: '1px solid #ff7875',
                  background: '#ffffff',
                  color: '#cf1322',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                🔄 重新提问
              </button>
            )}
          </div>
        )}
      </div>

      {/* 底部追问输入框与封盘提醒 */}
      <div style={{ padding: '12px 16px', borderTop: '1px solid #e6dfd3', background: '#ffffff', flexShrink: 0 }}>
        {!isSealed ? (
          <>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                fontSize: '11px',
                color: '#8c8275',
                marginBottom: '8px',
                userSelect: 'none',
              }}
            >
              <span style={{ color: '#8b3a2b', fontSize: '12px' }}>☯</span>
              <span>结束全部问答后需点击封盘，避免个人气场受干扰</span>
            </div>
            <form onSubmit={handleSend} style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                placeholder="继续向奇门大师追问，如：对方的态度如何？今年几月适合动？"
                value={input}
                onChange={e => setInput(e.target.value)}
                disabled={loading}
                style={{
                  flex: 1,
                  padding: '9px 12px',
                  borderRadius: '6px',
                  border: '1px solid #d4cbbe',
                  fontSize: '13px',
                  outline: 'none',
                  background: '#fff',
                  color: '#1a1918',
                }}
              />
              {loading ? (
                <button
                  type="button"
                  onClick={handleStop}
                  style={{
                    padding: '0 16px',
                    borderRadius: '6px',
                    background: '#d46b08',
                    color: '#fff',
                    border: 'none',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    boxShadow: '0 2px 6px rgba(212, 107, 8, 0.25)',
                  }}
                  title="终止当前推演，可以立即输入新的问题"
                >
                  <span style={{ fontSize: '11px' }}>⏹</span>
                  <span>终止回答</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  style={{
                    padding: '0 18px',
                    borderRadius: '6px',
                    background: '#8b3a2b',
                    color: '#fff',
                    border: 'none',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: !input.trim() ? 'not-allowed' : 'pointer',
                    opacity: !input.trim() ? 0.6 : 1,
                    whiteSpace: 'nowrap',
                  }}
                >
                  发送
                </button>
              )}
            </form>
          </>
        ) : (
          <div
            style={{
              padding: '12px 16px',
              background: '#faf8f5',
              borderRadius: '8px',
              border: '1px dashed #c4b5a2',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#8b3a2b', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>🈲</span>
              <span>本局神盘已封 · 推演圆满礼毕</span>
            </div>
            <div style={{ fontSize: '12px', color: '#8c8275' }}>
              玄关已闭，气场归元。若欲推测其他事宜，请重新起盘。
            </div>
          </div>
        )}
      </div>

      {/* 悬浮可拖拽「封盘」按钮 (电脑端与手机端均显示于偏右下角，可任意拖拽) */}
      {messages.length > 0 && (
        <div
          style={{
            position: 'absolute',
            right: '20px',
            bottom: '88px',
            transform: `translate3d(${sealPos.x}px, ${sealPos.y}px, 0)`,
            zIndex: 40,
            touchAction: 'none',
          }}
        >
          <button
            type="button"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '24px',
              background: isSealed
                ? '#5c564f'
                : 'linear-gradient(135deg, #8b3a2b 0%, #682317 100%)',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 600,
              letterSpacing: '0.04em',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              boxShadow: isSealed
                ? '0 2px 8px rgba(0,0,0,0.2)'
                : '0 4px 16px rgba(139, 58, 43, 0.45)',
              cursor: 'grab',
              userSelect: 'none',
              whiteSpace: 'nowrap',
              transition: 'background 0.2s, box-shadow 0.2s',
            }}
            title={isSealed ? '本局已封盘' : '按住可拖动位置；点击进行封盘'}
          >
            <span style={{ fontSize: '13px' }}>{isSealed ? '🈲' : '🔒'}</span>
            <span>{isSealed ? '已封盘' : '封盘'}</span>
            <span style={{ fontSize: '10px', opacity: 0.65, marginLeft: '1px' }}>⋮⋮</span>
          </button>
        </div>
      )}

      {/* 封盘确认弹窗 */}
      {showSealConfirm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999,
            background: 'rgba(0, 0, 0, 0.55)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={() => setShowSealConfirm(false)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              padding: '24px',
              maxWidth: '400px',
              width: '100%',
              boxShadow: '0 16px 40px rgba(0,0,0,0.25)',
              border: '1px solid #e6dfd3',
              textAlign: 'center',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ fontSize: '32px', marginBottom: '10px' }}>☯</div>
            <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#1a1918', margin: '0 0 10px' }}>
              确认结煞封盘？
            </h3>
            <p
              style={{
                fontSize: '13px',
                color: '#6d665e',
                lineHeight: 1.65,
                margin: '0 0 20px',
                textAlign: 'left',
                background: '#faf8f5',
                padding: '12px 14px',
                borderRadius: '8px',
                border: '1px solid #eee7db',
              }}
            >
              正统奇门讲究<strong>“机显即止，封盘归元”</strong>。<br />
              封盘后将关闭本次推演玄关，<strong>不再对后续问题进行解答</strong>，以此收束个人命理气场，避免虚耗与杂气干扰。<br /><br />
              <span style={{ color: '#8b3a2b', fontSize: '12px' }}>* 已有推演结论与排盘结果将完整保留供查阅或导出。</span>
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => setShowSealConfirm(false)}
                style={{
                  flex: 1,
                  padding: '9px 16px',
                  borderRadius: '8px',
                  border: '1px solid #d4cbbe',
                  background: '#ffffff',
                  color: '#6d665e',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                继续问答
              </button>
              <button
                type="button"
                onClick={handleConfirmSeal}
                style={{
                  flex: 1,
                  padding: '9px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #8b3a2b 0%, #682317 100%)',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(139, 58, 43, 0.35)',
                }}
              >
                🈲 诚心封盘
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

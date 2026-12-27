'use client';
import { useState } from 'react';
import type { QimenInput } from '@/lib/qimen/types';

interface QimenFormProps {
  onSubmit: (input: QimenInput) => void;
  loading?: boolean;
}

export default function QimenForm({ onSubmit, loading }: QimenFormProps) {
  const now = new Date();
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'男' | '女'>('男');
  const [year, setYear] = useState(now.getFullYear().toString());
  const [month, setMonth] = useState((now.getMonth() + 1).toString());
  const [day, setDay] = useState(now.getDate().toString());
  const [hour, setHour] = useState(now.getHours().toString());
  const [question, setQuestion] = useState('');

  const handleSetCurrentTime = () => {
    const cur = new Date();
    setYear(cur.getFullYear().toString());
    setMonth((cur.getMonth() + 1).toString());
    setDay(cur.getDate().toString());
    setHour(cur.getHours().toString());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) {
      alert('请填入您想要占问的具体问题');
      return;
    }
    onSubmit({
      name: name.trim() || '求测人',
      gender,
      method: '远空',
      category: '',
      year: parseInt(year) || now.getFullYear(),
      month: parseInt(month) || (now.getMonth() + 1),
      day: parseInt(day) || now.getDate(),
      hour: parseInt(hour) || now.getHours(),
      question: question.trim(),
    });
  };

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto', padding: '36px 20px 60px' }}>
      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
        <div style={{ fontSize: '36px', marginBottom: '8px' }}>☯</div>
        <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#1a1918', margin: '0 0 6px', letterSpacing: '0.06em' }}>
          阴盘奇门遁甲 · 智能推演平台
        </h1>
        <p style={{ fontSize: '13px', color: '#8c8275', margin: 0 }}>
          当机立断 · 审视四害 · 取用有方 · 直断应期
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        style={{
          background: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e6dfd3',
          padding: '28px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.03)',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        {/* 求测人姓名与性别 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#554f47', marginBottom: '6px' }}>
              求测人称呼 (选填)
            </label>
            <input
              type="text"
              placeholder="如：张先生 / 某女士"
              value={name}
              onChange={e => setName(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '6px',
                border: '1px solid #d4cbbe',
                fontSize: '13px',
                boxSizing: 'border-box',
                outline: 'none',
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#554f47', marginBottom: '6px' }}>
              求测人性别
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              {(['男', '女'] as const).map(g => (
                <button
                  type="button"
                  key={g}
                  onClick={() => setGender(g)}
                  style={{
                    flex: 1,
                    padding: '8px',
                    borderRadius: '6px',
                    border: gender === g ? '1px solid #8b3a2b' : '1px solid #d4cbbe',
                    background: gender === g ? '#fbf0ee' : '#fff',
                    color: gender === g ? '#8b3a2b' : '#554f47',
                    fontWeight: gender === g ? 600 : 400,
                    cursor: 'pointer',
                    fontSize: '13px',
                  }}
                >
                  {g === '男' ? '乾造 (男)' : '坤造 (女)'}
                </button>
              ))}
            </div>
          </div>
        </div>



        {/* 起局时间选择 */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#554f47' }}>
              起局时间 (公历时辰)
            </label>
            <button
              type="button"
              onClick={handleSetCurrentTime}
              style={{
                background: 'none',
                border: 'none',
                color: '#8b3a2b',
                fontSize: '12px',
                cursor: 'pointer',
                fontWeight: 500,
                padding: 0,
              }}
            >
              ⏱️ 使用当前此刻时间
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
            <div>
              <input
                type="number"
                value={year}
                onChange={e => setYear(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d4cbbe', fontSize: '13px', textAlign: 'center', boxSizing: 'border-box' }}
              />
              <span style={{ fontSize: '10px', color: '#8c8275', textAlign: 'center', display: 'block', marginTop: '2px' }}>年</span>
            </div>
            <div>
              <input
                type="number"
                min="1"
                max="12"
                value={month}
                onChange={e => setMonth(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d4cbbe', fontSize: '13px', textAlign: 'center', boxSizing: 'border-box' }}
              />
              <span style={{ fontSize: '10px', color: '#8c8275', textAlign: 'center', display: 'block', marginTop: '2px' }}>月</span>
            </div>
            <div>
              <input
                type="number"
                min="1"
                max="31"
                value={day}
                onChange={e => setDay(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d4cbbe', fontSize: '13px', textAlign: 'center', boxSizing: 'border-box' }}
              />
              <span style={{ fontSize: '10px', color: '#8c8275', textAlign: 'center', display: 'block', marginTop: '2px' }}>日</span>
            </div>
            <div>
              <input
                type="number"
                min="0"
                max="23"
                value={hour}
                onChange={e => setHour(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d4cbbe', fontSize: '13px', textAlign: 'center', boxSizing: 'border-box' }}
              />
              <span style={{ fontSize: '10px', color: '#8c8275', textAlign: 'center', display: 'block', marginTop: '2px' }}>时 (0-23)</span>
            </div>
          </div>
        </div>

        {/* 占测问题 */}
        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#554f47', marginBottom: '6px' }}>
            占问具体问题 <span style={{ color: '#cf1322' }}>*</span>
          </label>
          <textarea
            rows={3}
            placeholder="例如：今年想跟朋友合伙开一家奶茶店，目前资金已到位，请问前景如何、合伙人是否靠谱、何时开业合适？"
            value={question}
            onChange={e => setQuestion(e.target.value)}
            required
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '6px',
              border: '1px solid #d4cbbe',
              fontSize: '13px',
              lineHeight: 1.6,
              resize: 'vertical',
              boxSizing: 'border-box',
              outline: 'none',
            }}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            marginTop: '8px',
            padding: '12px',
            borderRadius: '6px',
            background: '#8b3a2b',
            color: '#fff',
            border: 'none',
            fontSize: '15px',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
            letterSpacing: '0.04em',
          }}
        >
          {loading ? '数理排盘中...' : '☯ 启动阴盘奇门遁甲推演'}
        </button>
      </form>
    </div>
  );
}

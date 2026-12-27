export interface GeminiModelOption {
  id: string;
  name: string;
  description: string;
  recommended?: boolean;
}

export const GEMINI_MODELS: GeminiModelOption[] = [
  {
    id: 'gemini-flash-lite-latest',
    name: 'Gemini Flash-Lite Latest (推荐 · 官方主力)',
    description: '官方最新稳定版别名，首字秒出、输出完整不截断',
    recommended: true,
  },
  {
    id: 'gemini-3.8-flash',
    name: 'Gemini 3.8 Flash (中转兜底)',
    description: '数理逻辑强、适合复杂决策综合研判（中转备用通道）',
  },
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Gemini 3.5 Flash-Lite (轻量备选)',
    description: '响应极快、适合单事推演与对话问答',
  },
  {
    id: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen (高阶实验)',
    description: '新一代模型，高峰期易排队超时',
  },
];

export const DEFAULT_GEMINI_MODEL = 'gemini-flash-lite-latest';

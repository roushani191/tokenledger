export const tasks = ['Chat', 'Classification / extraction', 'Summarisation', 'Code generation', 'RAG / Q&A', 'Agentic / multi-step'] as const;
export const qualities = ['Cheapest that works', 'Good enough is fine', 'Must stay frontier'] as const;
export type Tier = 0 | 1 | 2 | 3;
type Tiers = [Tier,Tier,Tier,Tier,Tier,Tier];
export interface Model {
  provider: string;
  id: string;
  name: string;
  input: number;
  output: number;
  tiers: Tiers;
  source: string;
  context: number;
  maxOutput: number;
  batch?: number;
  cache?: {read: number; write?: number; minimum: number; storage?: number};
}
const wide: Tiers = [3,3,3,3,3,3];
const balanced: Tiers = [2,3,2,2,2,2];
const narrow: Tiers = [1,2,1,0,1,0];

const openai = 'https://developers.openai.com/api/docs/models/';
const claude = 'https://platform.claude.com/docs/en/about-claude/pricing';
const google = 'https://aistudio.google.com/docs/models/';
const mistral = 'https://docs.mistral.ai/inference/pricing';
const deepseek = 'https://api-docs.deepseek.com/quick_start/pricing/';
const groq = 'https://console.groq.com/docs/model/';
function model(provider: string, id: string, name: string, input: number, output: number,
  tiers: Tiers, source: string, context: number, maxOutput: number,
  batch?: number, cache?: Model['cache']): Model {
  return {provider, id, name, input, output, tiers, source, context, maxOutput, batch, cache};
}
// Product scope uses prompts up to 100k tokens to stay in published standard bands.
export const models: Model[] = [
  model('OpenAI','gpt-6.3-astra','GPT-6.3 Astra',8,40,wide,openai+'gpt-6.3-astra',272000,128000,.5,{read:.4,write:10,minimum:1024}),
  model('OpenAI','gpt-6.2-sol','GPT-6.2 Sol',2,10,balanced,openai+'gpt-6.2-sol',272000,128000,.5,{read:.1,write:2.5,minimum:1024}),
  model('OpenAI','gpt-6-luna','GPT-6 Luna',.1,.5,narrow,openai+'gpt-6-luna',272000,128000,.5,{read:.01,write:.125,minimum:1024}),
  model('Anthropic','claude-fable-5-2','Claude Fable 5.2',8,40,wide,claude,1000000,128000,.5,{read:.2,write:10,minimum:4096}),
  model('Anthropic','claude-sonnet-5-5','Claude Sonnet 5.5',2,10,balanced,claude,1000000,128000,.5,{read:.2,write:2.5,minimum:4096}),
  model('Anthropic','claude-haiku-5-5','Claude Haiku 5.5',.1,.5,narrow,claude,1000000,128000,.5,{read:.01,write:.125,minimum:4096}),
  model('Google','gemini-3.1-pro-preview','Gemini 3.1 Pro Preview',2,12,wide,google+'gemini-3.1-pro-preview',1048576,65536,.5,{read:.2,storage:4.5,minimum:4096}),
  model('Google','gemini-3-flash-preview','Gemini 3 Flash Preview',.5,3,balanced,google+'gemini-3-flash-preview',1048576,65536,.5,{read:.05,storage:1,minimum:4096}),
  model('Google','gemini-3.5-flash-lite','Gemini 3.5 Flash-Lite',.3,2.5,narrow,google+'gemini-3.5-flash-lite',1048576,65536,.5,{read:.03,storage:1,minimum:4096}),
  model('Mistral','mistral-large-4','Mistral Large 4',.7,2.1,[2,3,2,2,2,2],mistral,262144,16000,.5,{read:.07,minimum:4096}),
  model('Mistral','mistral-small-4','Mistral Small 4',.15,.6,[2,2,2,1,2,1],mistral,262144,16000,.5),
  model('Mistral','ministral-3b','Ministral 3 (3B)',.1,.1,[0,1,0,0,0,0],mistral,131072,8192,.5),
  model('DeepSeek','deepseek-v4-pro','DeepSeek V4 Pro',1.32,3.96,[3,3,3,3,3,3],deepseek,1000000,128000,undefined,{read:.044,minimum:4096}),
  model('DeepSeek','deepseek-flash','DeepSeek V4.1 Flash',.3,1.2,[2,2,2,2,2,2],deepseek,1000000,128000,undefined,{read:.006,minimum:4096}),
  model('Groq','openai/gpt-oss-120b','GPT-OSS 120B',.33,.71,[2,3,2,2,2,2],groq+'openai/gpt-oss-120b',131072,65536,.5,{read:.165,minimum:4096}),
  model('Groq','qwen/qwen3.8-27b','Qwen3.8 27B (Preview)',.8,4,[2,2,2,2,2,1],'https://console.groq.com/docs/models',131072,16384),
  model('Groq','openai/gpt-oss-20b','GPT-OSS 20B',.17,.36,[1,2,1,1,1,1],groq+'openai/gpt-oss-20b',131072,65536,.5,{read:.085,minimum:4096})
];
export const modelById = new Map(models.map(item => [item.id, item]));

# Model tiers

These are screening tiers for task fit. The matrix uses provider capability descriptions and judgment for adjacent tasks. It does not represent a direct benchmark of the same prompts across every model. Match the task with your own assessment set before moving traffic.

| Model | Chat | Classification / extraction | Summarisation | Code | RAG / Q&A | Agentic | Evidence |
|---|---|---|---|---|---|---|---|
| GPT-6.3 Astra | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier | [Provider documentation](https://developers.openai.com/api/docs/models/gpt-6.3-astra) |
| GPT-6.2 Sol | Balanced | Frontier | Balanced | Balanced | Balanced | Balanced | [Provider documentation](https://developers.openai.com/api/docs/models/gpt-6.2-sol) |
| GPT-6 Luna | Economy | Balanced | Economy | Outside scope | Economy | Outside scope | [Provider documentation](https://developers.openai.com/api/docs/models/gpt-6-luna) |
| Claude Fable 5.2 | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier | [Provider documentation](https://platform.claude.com/docs/en/about-claude/pricing) |
| Claude Sonnet 5.5 | Balanced | Frontier | Balanced | Balanced | Balanced | Balanced | [Provider documentation](https://platform.claude.com/docs/en/about-claude/pricing) |
| Claude Haiku 5.5 | Economy | Balanced | Economy | Outside scope | Economy | Outside scope | [Provider documentation](https://platform.claude.com/docs/en/about-claude/pricing) |
| Gemini 4 Carbon | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier | [Provider documentation](https://aistudio.google.com/docs/models/gemini-4-carbon) |
| Gemini 4 Hydrogen | Balanced | Frontier | Balanced | Balanced | Balanced | Balanced | [Provider documentation](https://aistudio.google.com/docs/models/gemini-4-hydrogen) |
| Gemini 3.5 Flash-Lite | Economy | Balanced | Economy | Outside scope | Economy | Outside scope | [Provider documentation](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) |
| Mistral Large 4 | Balanced | Frontier | Balanced | Balanced | Balanced | Balanced | [Provider documentation](https://docs.mistral.ai/inference/pricing) |
| Mistral Small 4 | Balanced | Balanced | Balanced | Economy | Balanced | Economy | [Provider documentation](https://docs.mistral.ai/inference/pricing) |
| Ministral 3 (3B) | Outside scope | Economy | Outside scope | Outside scope | Outside scope | Outside scope | [Provider documentation](https://docs.mistral.ai/inference/pricing) |
| DeepSeek V4 Pro | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier | [Provider documentation](https://api-docs.deepseek.com/quick_start/pricing/) |
| DeepSeek V4.1 Flash | Balanced | Balanced | Balanced | Balanced | Balanced | Balanced | [Provider documentation](https://api-docs.deepseek.com/quick_start/pricing/) |
| GPT-OSS 120B | Balanced | Frontier | Balanced | Balanced | Balanced | Balanced | [Provider documentation](https://console.groq.com/docs/model/openai/gpt-oss-120b) |
| Qwen3.8 27B (Preview) | Balanced | Balanced | Balanced | Balanced | Balanced | Economy | [Provider documentation](https://console.groq.com/docs/models) |
| GPT-OSS 20B | Economy | Balanced | Economy | Economy | Economy | Economy | [Provider documentation](https://console.groq.com/docs/model/openai/gpt-oss-20b) |

- Flagship general reasoning and coding support justify the frontier floor for complex tasks. Frontier placement on basic text workflows assumes the same model can handle simpler workloads.
- Everyday general-purpose models are balanced on most tasks. A frontier classification screening tier for selected general-purpose models assumes a constrained schema and short task, not parity on code or agent reliability.
- Efficient models emphasize structured, high-volume or short-text work. Economy is appropriate only for a deliberate low-cost evaluation. Outside scope means the engine will not offer that model for the task.
- Preview availability, retrieval quality and structured output reliability should be tested with the same data, prompts and failure criteria as the current model.

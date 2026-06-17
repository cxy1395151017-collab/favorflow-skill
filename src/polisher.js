const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_MODEL = "gpt-4.1-mini";

function getConfig() {
  return {
    apiKey: process.env.FAVORFLOW_LLM_API_KEY || process.env.OPENAI_API_KEY || "",
    baseUrl: process.env.FAVORFLOW_LLM_BASE_URL || DEFAULT_BASE_URL,
    model: process.env.FAVORFLOW_LLM_MODEL || DEFAULT_MODEL
  };
}

function isUnsafePolish(text) {
  if (!text || text.length > 180) return true;
  return /保持.+感觉|作为一个|以下是|可以这样|当然|话术|模板|不功利的感觉/i.test(text);
}

export function hasExternalPolisher() {
  return Boolean(getConfig().apiKey);
}

export async function polishWithExternalTool({ input, result }) {
  const config = getConfig();

  if (!config.apiKey) {
    return {
      ...result,
      output: {
        ...result.output,
        generation_tool: "local_chinese_template",
        generation_note: "未配置外部润色工具，使用本地中文社交模板。"
      }
    };
  }

  const prompt = [
    "你是中文社交语境润色器。只输出一条可以直接发给对方的微信式消息。",
    "要求：自然、像真人说话；不解释；不出现“话术/模板/保持某种感觉”；不提人情债；不超过 90 个汉字。",
    `关系类型：${input.relationship || "friend"}`,
    `人情事件：${input.event}`,
    `期望语气：${input.tone || "自然、真诚"}`,
    `当前草稿：${result.output.message}`
  ].join("\n");

  try {
    const response = await fetch(`${config.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.5,
        messages: [
          {
            role: "system",
            content: "你只负责把中文消息改得自然、克制、适合直接发给熟人或同事。"
          },
          { role: "user", content: prompt }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`external polisher failed: ${response.status}`);
    }

    const data = await response.json();
    const polished = data?.choices?.[0]?.message?.content?.trim().replace(/^["“]|["”]$/g, "");

    if (isUnsafePolish(polished)) {
      throw new Error("external polisher returned an unsafe message");
    }

    return {
      ...result,
      output: {
        ...result.output,
        message: polished,
        generation_tool: "external_llm_polisher",
        generation_note: `已通过外部润色工具优化中文表达：${config.model}`
      }
    };
  } catch (error) {
    return {
      ...result,
      output: {
        ...result.output,
        generation_tool: "local_chinese_template",
        generation_note: `外部润色工具不可用，已回退本地中文模板：${error.message}`
      }
    };
  }
}

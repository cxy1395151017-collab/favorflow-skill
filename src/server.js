import cors from "cors";
import express from "express";
import { examples, runFavorFlow } from "./engine.js";
import { hasExternalPolisher, polishWithExternalTool } from "./polisher.js";

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "256kb" }));
app.use(express.static("public"));

app.get("/health", (_req, res) => {
  res.json({ ok: true, skill: "favorflow.social_reciprocity" });
});

app.get("/skill/manifest", (_req, res) => {
  res.json({
    name: "FavorFlow",
    id: "favorflow.social_reciprocity",
    version: "0.1.0",
    description:
      "为社交 AI Agent 识别人情帮助、判断回应时机，并生成自然的关系回流动作。",
    input_schema: {
      person: "string，对方是谁",
      relationship: "friend | colleague | former colleague | partner | family | string，关系类型",
      event: "string required，人情事件",
      context: "string optional，补充上下文",
      last_contact_days: "number optional，距离上次联系的天数",
      tone: "string optional，期望语气"
    },
    output_schema: {
      analysis: "人情类型、情绪重量、回流需要、关系风险",
      timing: "建议时机、风险、原因",
      action: "动作类型、目标、需要避免的表达",
      output: "建议动作、可直接发送的话术、Agent 备注"
    },
    generation_tools: {
      local: "本地中文社交模板",
      external: "可选 OpenAI-compatible 大模型润色器",
      external_configured: hasExternalPolisher()
    }
  });
});

app.get("/examples", async (_req, res) => {
  const payload = await Promise.all(
    examples.map(async (input) => ({
      input,
      result: await polishWithExternalTool({ input, result: runFavorFlow(input) })
    }))
  );
  res.json(payload);
});

app.post("/skill/favorflow", async (req, res) => {
  try {
    const result = runFavorFlow(req.body);
    res.json(await polishWithExternalTool({ input: req.body, result }));
  } catch (error) {
    res.status(400).json({
      error: error.message,
      example: examples[0]
    });
  }
});

app.post("/skill/analyze-favor", (req, res) => {
  try {
    const result = runFavorFlow(req.body);
    res.json(result.analysis);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/skill/plan-reciprocity", (req, res) => {
  try {
    const result = runFavorFlow(req.body);
    res.json({
      timing: result.timing,
      action: result.action
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/skill/generate-message", async (req, res) => {
  try {
    const result = runFavorFlow(req.body);
    const polished = await polishWithExternalTool({ input: req.body, result });
    res.json(polished.output);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`FavorFlow Skill demo running at http://localhost:${port}`);
});

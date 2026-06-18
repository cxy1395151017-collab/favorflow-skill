# FavorFlow：面向 AI Agent 的人情回流 Skill

![FavorFlow 项目封面](assets/favorflow-cover-skill.png)

FavorFlow 是一个可复用的 AI Agent Skill。它能识别一次有意义的人情帮助，判断合适的回应时机，并生成一条自然、不功利、可以直接发送的关系回流动作。

它不是支付工具、分账工具、CRM，也不是普通的“帮我写一句谢谢”提示词。FavorFlow 关注的是一个很细但很真实的社交问题：人们常常记得别人帮过自己，却会因为不知道什么时候回应、怎么回应才不尴尬，而把这件事一直拖下去。

## 为什么这个 Skill 有价值

AI 让内容生成变得非常便宜，但真正稀缺的是社交判断力。一个有用的社交 Agent 不应该只会发消息，它还应该理解关系姿态、回应时机、情绪重量，以及怎样行动才不会把关系变成交易。

FavorFlow 会把一个模糊的人类念头：

> 昨天 Leo 帮我改了简历，我是不是应该认真说点什么？

转化成一个具体行动：

> 刚刚又想到你上次帮我那件事，后来越想越觉得挺关键的。真的谢谢你。下次你有任何东西需要我帮忙看，别客气，直接甩给我。

## 快思考 / 慢思考设计

FavorFlow 的设计参考了《思考，快与慢》中关于快思考和慢思考的区分。

- 快思考输入：用户只需要用自然语言随手记录一次人情事件。
- 慢思考处理：Skill 在后台完成人情分类、情绪重量估计、时机判断和回应策略选择。
- 快思考输出：用户拿到一条可以直接发送的具体话术，只需要轻微修改。

这个 Skill 会刻意避免“你欠 Leo 73 分”这种量化表达，因为把关系债务数字化，会让原本温暖的人际互动变得冷冰冰、很像算账。

## Skill 接口

### 接口地址

```http
POST /skill/favorflow
```

### 输入示例

```json
{
  "person": "Leo",
  "relationship": "friend",
  "event": "昨天 Leo 帮我改了简历，还陪我聊了一个多小时。",
  "last_contact_days": 1,
  "tone": "自然、轻松、不功利"
}
```

### 输出示例

```json
{
  "skill": "favorflow.social_reciprocity",
  "analysis": {
    "favor_type": "career_support",
    "emotional_weight": "high",
    "reciprocity_need": "high",
    "relationship_risk": "low"
  },
  "timing": {
    "timing": "good_now",
    "risk": "low",
    "reason": "这次帮助仍然足够近，现在提起会比较自然。"
  },
  "action": {
    "action_type": "thank_and_offer_help",
    "goal": "把感谢转化成一次自然的关系回流动作。"
  },
  "output": {
    "suggested_action": "thank_and_offer_help",
    "message": "刚刚又想到你上次帮我那件事，后来越想越觉得挺关键的。真的谢谢你。下次你有任何东西需要我帮忙看，别客气，直接甩给我。"
  }
}
```

说明：JSON 字段名和枚举值保留英文，方便其他 Agent 和开发者稳定调用；产品说明、解释文字和演示页面使用中文表达。

## 可复用的子能力

- `Favor Capture`：识别人情类型和情绪重量。
- `Timing Judge`：判断现在回应，还是先轻柔地重新连接。
- `Reciprocity Planner`：选择合适的关系回流动作。
- `Message Generator`：生成可以直接发送的自然话术。

这些能力可以被社交 Agent、个人助理 Agent、社群运营 Agent、求职 Agent、私域人脉 Agent、关系维护工具复用。

## 本地运行

```bash
npm install
npm start
```

然后打开：

```text
http://localhost:3000
```

运行测试：

```bash
npm test
```

## 可选：接入外部中文润色工具

FavorFlow 默认使用本地中文社交模板，比赛现场即使没有网络或密钥也能稳定演示。

如果你希望最终话术更像真人中文表达，可以配置 OpenAI-compatible 大模型接口：

```bash
export FAVORFLOW_LLM_API_KEY="你的 API Key"
export FAVORFLOW_LLM_MODEL="gpt-4.1-mini"
export FAVORFLOW_LLM_BASE_URL="https://api.openai.com/v1"
npm start
```

配置后，`POST /skill/favorflow` 会先完成人情识别、时机判断和动作规划，再调用外部润色工具优化最终中文消息。如果外部工具失败，会自动回退到本地中文模板。

## 接口路由

- `GET /health`
- `GET /skill/manifest`
- `GET /examples`
- `POST /skill/favorflow`
- `POST /skill/analyze-favor`
- `POST /skill/plan-reciprocity`
- `POST /skill/generate-message`

## 隐私与安全

FavorFlow 可以在不持久化保存任何用户数据的情况下运行。它不需要钱包地址、通讯录权限、聊天记录或第三方 API。推荐的生产模式是临时处理：接收一次人情事件，返回一个动作，然后丢弃原始文本。

这个 Skill 会避免：

- 债务化表达
- 公开关系评分
- 操纵性说服
- 默认保存敏感关系内容
- 冷冰冰的交易式话术

## 比赛定位

FavorFlow 是一个面向下一代社交 AI Agent 的高复用 Skill。它的核心贡献不是单纯生成文案，而是完成“社交判断压缩”：把一段复杂、暧昧、容易拖延的人际关系判断，压缩成一个安全、自然、可执行的动作。

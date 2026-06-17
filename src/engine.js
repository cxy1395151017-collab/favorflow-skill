const FAVOR_TYPES = [
  {
    id: "career_support",
    keywords: [
      "review my resume",
      "resume",
      "cv",
      "interview",
      "job",
      "referral",
      "内推",
      "改了简历",
      "看简历",
      "简历",
      "面试",
      "工作",
      "职业"
    ],
    label: "职业支持"
  },
  {
    id: "emotional_support",
    keywords: ["talk", "comfort", "listen", "陪", "聊", "安慰", "低谷", "情绪", "难过"],
    label: "情绪支持"
  },
  {
    id: "practical_help",
    keywords: ["move", "drive", "borrow", "fix", "搬家", "开车", "借", "修", "帮忙"],
    label: "实际帮助"
  },
  {
    id: "creative_feedback",
    keywords: ["review", "feedback", "draft", "proposal", "看稿", "改稿", "方案", "建议", "反馈"],
    label: "创意反馈"
  },
  {
    id: "opportunity_sharing",
    keywords: ["introduced", "connect", "opportunity", "介绍", "资源", "机会", "认识"],
    label: "机会分享"
  }
];

const RELATIONSHIP_TONE = {
  friend: {
    warmth: "warm",
    directness: "casual",
    opener: "刚刚又想到"
  },
  colleague: {
    warmth: "respectful",
    directness: "clear",
    opener: "我后来又想了下"
  },
  "former colleague": {
    warmth: "warm but measured",
    directness: "low-pressure",
    opener: "这两天我还在想"
  },
  partner: {
    warmth: "professional",
    directness: "specific",
    opener: "复盘了一下"
  },
  family: {
    warmth: "close",
    directness: "natural",
    opener: "我突然想到"
  }
};

function normalizeText(value = "") {
  return String(value).trim().toLowerCase();
}

function daysSince(value) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, value);

  const text = normalizeText(value);
  const numeric = text.match(/(\d+)/);
  if (!numeric) return null;

  const count = Number(numeric[1]);
  if (text.includes("hour") || text.includes("小时")) return 0;
  if (text.includes("week") || text.includes("周")) return count * 7;
  if (text.includes("month") || text.includes("月")) return count * 30;
  return count;
}

function detectFavorType(event) {
  const text = normalizeText(event);
  let best = FAVOR_TYPES[0];
  let bestScore = 0;

  for (const type of FAVOR_TYPES) {
    const score = type.keywords.reduce((sum, keyword) => {
      return sum + (text.includes(keyword.toLowerCase()) ? 1 : 0);
    }, 0);

    if (score > bestScore) {
      best = type;
      bestScore = score;
    }
  }

  return bestScore > 0 ? best : { id: "general_kindness", label: "普通善意" };
}

function estimateWeight(event, context = "") {
  const text = `${normalizeText(event)} ${normalizeText(context)}`;
  let score = 1;

  if (/(hour|小时|long|很久|陪|urgent|急|关键|important|critical|低谷)/.test(text)) score += 1;
  if (/(job|工作|resume|简历|interview|面试|referral|内推|proposal|方案|deadline|截止)/.test(text)) score += 1;
  if (/(again|多次|一直|反复|several|many)/.test(text)) score += 1;

  if (score >= 3) return "high";
  if (score >= 2) return "medium";
  return "low";
}

function timingJudge({ favorWeight, lastContactDays }) {
  if (lastContactDays === null) {
    return {
      timing: "good_now",
      risk: "low",
      reason: "没有近期联系信号，现在给出温暖回应比继续等待更安全。"
    };
  }

  if (lastContactDays <= 7) {
    return {
      timing: "good_now",
      risk: "low",
      reason: "这次帮助仍然足够近，现在提起会比较自然。"
    };
  }

  if (lastContactDays <= 30) {
    return {
      timing: favorWeight === "high" ? "good_now" : "soft_reconnect_first",
      risk: "medium",
      reason: "关系还没有完全变冷，但话术需要降低压力。"
    };
  }

  return {
    timing: "soft_reconnect_first",
    risk: "medium",
    reason: "间隔较久后直接感谢可能显得突兀，适合先自然地重新连接。"
  };
}

function planAction({ favorType, relationship, favorWeight, timing }) {
  if (favorType.id === "emotional_support") {
    return {
      action_type: "warm_acknowledgement",
      goal: "让对方感到被记得，同时避免把关心变成交易。",
      avoid: ["交易感", "过度解释", "顺势请求新的帮助"]
    };
  }

  if (timing === "soft_reconnect_first") {
    return {
      action_type: "soft_reconnect",
      goal: "先轻柔地重新打开关系，再承接过去那次帮助。",
      avoid: ["突然提债", "正式还账框架", "给对方压力"]
    };
  }

  if (relationship === "colleague" || relationship === "partner" || relationship === "former colleague") {
    return {
      action_type: "specific_thanks_and_future_offer",
      goal: "具体说明对方帮助的价值，并以职业、自然的方式承诺未来帮忙。",
      avoid: ["情绪过重", "感谢太泛", "听起来像交换"]
    };
  }

  return {
    action_type: favorWeight === "high" ? "thank_and_offer_help" : "light_gratitude",
    goal: "把感谢转化成一次自然的关系回流动作。",
    avoid: ["提到欠债", "使用分数", "让关系显得像算计"]
  };
}

function extractShortEvent(event) {
  const clean = String(event || "").replace(/\s+/g, " ").trim();
  if (clean.length <= 42) return clean;
  return `${clean.slice(0, 39)}...`;
}

function describeFavorForMessage(favorType) {
  const descriptions = {
    career_support: "帮我梳理简历和求职思路",
    emotional_support: "陪我聊、接住我情绪",
    practical_help: "抽时间帮我处理那件麻烦事",
    creative_feedback: "认真给我反馈和建议",
    opportunity_sharing: "帮我介绍机会、提醒我准备方向",
    general_kindness: "认真帮我那一次"
  };

  return descriptions[favorType.id] || descriptions.general_kindness;
}

function generateMessage({ person, relationship, favorType, favorWeight, timing }) {
  const name = person || "你";

  if (timing === "soft_reconnect_first") {
    if (favorType.id === "opportunity_sharing") {
      return `${name}，这两天整理后面的安排时，又想到你之前帮我介绍机会那次。还是想认真跟你说声谢谢，当时你提醒我的那些点确实帮我少走了不少弯路。`;
    }

    return `${name}，这两天突然又想到你之前帮我那次。虽然隔了一阵子，但还是想认真跟你说声谢谢。当时那件事对我挺重要的。`;
  }

  if (favorType.id === "emotional_support") {
    return "那天真的谢谢你陪我聊那么久。你当时没有急着劝我，只是很认真地听我说，这一点对我挺重要的。以后你也有需要人听的时候，别自己扛，来找我。";
  }

  if (favorType.id === "career_support") {
    if (relationship === "friend" || relationship === "family") {
      return "昨天谢谢你陪我看简历，那几个建议我已经改进去了，清楚很多。之后你要是也有材料想让我帮忙看，直接发我就行。";
    }

    return "昨天谢谢你帮我看简历，你提的几个点很具体，我后面改起来清楚多了。之后你这边有材料需要我帮忙看，也可以直接发我。";
  }

  if (favorType.id === "opportunity_sharing") {
    return "你上次帮我介绍机会那件事，我后来越想越觉得挺关键的。谢谢你愿意把这个资源想到我。之后你这边有需要我帮忙的地方，也直接跟我说。";
  }

  if (favorType.id === "creative_feedback") {
    return "上次谢谢你认真给我看那版内容。你提的几个点我后来都改进去了，确实比原来清楚很多。之后你有东西需要我帮忙看，也直接发我。";
  }

  if (favorType.id === "practical_help") {
    return "上次那件事真的谢谢你专门抽时间帮我处理。要不是你搭把手，我自己会麻烦很多。之后你有需要我帮忙的地方，直接跟我说。";
  }

  if (favorWeight === "high") {
    return "上次那件事真的谢谢你。我后来想了想，当时对我其实挺关键的。之后你有任何需要我搭把手的地方，直接跟我说。";
  }

  return "刚才想到你上次帮我的事，还是想跟你说声谢谢。之后有需要我帮忙的地方，直接跟我说就行。";
}

export function runFavorFlow(input = {}) {
  const {
    person = "",
    relationship = "friend",
    event = "",
    context = "",
    last_contact_days,
    last_contact,
    tone = ""
  } = input;

  if (!String(event).trim()) {
    throw new Error("event is required");
  }

  const favorType = detectFavorType(event);
  const favorWeight = estimateWeight(event, context);
  const lastContactDays = daysSince(last_contact_days ?? last_contact);
  const timing = timingJudge({ favorWeight, lastContactDays });
  const action = planAction({
    favorType,
    relationship,
    favorWeight,
    timing: timing.timing
  });
  const message = generateMessage({
    person,
    relationship,
    favorType,
    favorWeight,
    timing: timing.timing
  });

  return {
    skill: "favorflow.social_reciprocity",
    version: "0.1.0",
    input_summary: {
      person,
      relationship,
      event: extractShortEvent(event),
      last_contact_days: lastContactDays
    },
    analysis: {
      favor_type: favorType.id,
      favor_label: favorType.label,
      emotional_weight: favorWeight,
      reciprocity_need: favorWeight === "high" ? "high" : "medium",
      relationship_risk: timing.risk
    },
    timing,
    action,
    output: {
      suggested_action: action.action_type,
      message,
      agent_note: "返回一个具体社交动作。避免分数、债务语言和交易式框架。"
    }
  };
}

export const examples = [
  {
    person: "Leo",
    relationship: "friend",
    event: "昨天 Leo 帮我改了简历，还陪我聊了一个多小时。",
    last_contact_days: 1,
    tone: "自然、轻松、不功利"
  },
  {
    person: "Mia",
    relationship: "former colleague",
    event: "Mia 上个月帮我介绍了一个工作机会，还提醒我怎么准备面试。",
    last_contact_days: 18,
    tone: "克制、职业、真诚"
  },
  {
    person: "阿杰",
    relationship: "friend",
    event: "阿杰在我低谷的时候陪我聊了很久，安慰了我。",
    last_contact_days: 4,
    tone: "温暖但不要太沉重"
  }
];

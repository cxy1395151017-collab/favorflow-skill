const form = document.querySelector("#favor-form");
const actionTitle = document.querySelector("#action-title");
const message = document.querySelector("#message");
const favorType = document.querySelector("#favor-type");
const favorWeight = document.querySelector("#favor-weight");
const timing = document.querySelector("#timing");
const risk = document.querySelector("#risk");
const apiBase = window.location.protocol === "file:" ? "http://localhost:3000" : "";

const actionLabels = {
  thank_and_offer_help: "感谢并主动回馈",
  light_gratitude: "轻量感谢",
  soft_reconnect: "轻柔重新连接",
  specific_thanks_and_future_offer: "具体感谢并承诺未来帮忙",
  warm_acknowledgement: "温暖确认"
};

const weightLabels = {
  high: "高",
  medium: "中",
  low: "低"
};

const timingLabels = {
  good_now: "现在适合",
  soft_reconnect_first: "先轻柔重连"
};

const riskLabels = {
  low: "低",
  medium: "中",
  high: "高"
};

function setInsightLoading(text) {
  favorType.textContent = text;
  favorWeight.textContent = text;
  timing.textContent = text;
  risk.textContent = text;
}

async function runSkill(event) {
  event.preventDefault();

  const formData = new FormData(form);
  const payload = {
    person: formData.get("person"),
    relationship: formData.get("relationship"),
    event: formData.get("event"),
    last_contact_days: Number(formData.get("last_contact_days")),
    tone: formData.get("tone")
  };

  actionTitle.textContent = "正在运行...";
  message.textContent = "FavorFlow 正在判断回应时机、关系姿态和合适语气。";
  setInsightLoading("判断中");

  const response = await fetch(`${apiBase}/skill/favorflow`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const result = await response.json();

  if (!response.ok) {
    actionTitle.textContent = "输入有误";
    message.textContent = result.error || "暂时无法运行 Skill。";
    setInsightLoading("-");
    return;
  }

  actionTitle.textContent =
    actionLabels[result.output.suggested_action] || result.output.suggested_action.replaceAll("_", " ");
  message.textContent = result.output.message;
  favorType.textContent = result.analysis.favor_label || result.analysis.favor_type;
  favorWeight.textContent = weightLabels[result.analysis.emotional_weight] || result.analysis.emotional_weight;
  timing.textContent = timingLabels[result.timing.timing] || result.timing.timing;
  risk.textContent = riskLabels[result.analysis.relationship_risk] || result.analysis.relationship_risk;
}

form.addEventListener("submit", runSkill);
form.requestSubmit();

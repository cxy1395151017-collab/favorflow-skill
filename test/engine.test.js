import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runFavorFlow } from "../src/engine.js";

describe("FavorFlow Skill", () => {
  it("detects career support and produces a concrete social action", () => {
    const result = runFavorFlow({
      person: "Leo",
      relationship: "friend",
      event: "昨天 Leo 帮我改了简历，还陪我聊了一个多小时。",
      last_contact_days: 1
    });

    assert.equal(result.analysis.favor_type, "career_support");
    assert.equal(result.timing.timing, "good_now");
    assert.match(result.output.message, /谢谢|直接/);
  });

  it("uses a softer reconnect when the relationship has gone cold", () => {
    const result = runFavorFlow({
      person: "Mia",
      relationship: "former colleague",
      event: "Mia 帮我介绍了一个工作机会。",
      last_contact_days: 45
    });

    assert.equal(result.timing.timing, "soft_reconnect_first");
    assert.equal(result.action.action_type, "soft_reconnect");
  });

  it("treats emotional support differently from transactional help", () => {
    const result = runFavorFlow({
      person: "阿杰",
      relationship: "friend",
      event: "阿杰在我低谷的时候陪我聊了很久，安慰了我。",
      last_contact_days: 4
    });

    assert.equal(result.analysis.favor_type, "emotional_support");
    assert.equal(result.action.action_type, "warm_acknowledgement");
    assert.match(result.output.message, /陪我聊|听你说话/);
  });

  it("does not paste the raw favor event into professional messages", () => {
    const event = "昨天 Leo 帮我改了简历，还陪我聊了一个多小时。";
    const result = runFavorFlow({
      person: "Leo",
      relationship: "colleague",
      event,
      last_contact_days: 1
    });

    assert.doesNotMatch(result.output.message, /“昨天 Leo/);
    assert.match(result.output.message, /帮我看简历|材料需要我帮忙看/);
  });

  it("uses tone as guidance without appending it to the final message", () => {
    const result = runFavorFlow({
      person: "Leo",
      relationship: "colleague",
      event: "昨天 Leo 帮我改了简历，还陪我聊了一个多小时。",
      last_contact_days: 1,
      tone: "自然、轻松、不功利"
    });

    assert.doesNotMatch(result.output.message, /保持自然/);
    assert.doesNotMatch(result.output.message, /不功利的感觉/);
  });

  it("requires an event", () => {
    assert.throws(() => runFavorFlow({ person: "Leo" }), /event is required/);
  });
});

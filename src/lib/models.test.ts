import { describe, expect, it } from "vitest";
import {
  DEFAULT_MODEL_ID,
  MODEL_LABELS,
  isKnownModel,
  modelLabel,
  normalizeCustomModels,
  resolveDefaultModel,
} from "./models";
import { isPresetModel, modelApiName } from "./types";

describe("模型 id", () => {
  it("预设 id 认得出来，自定义 id 不是预设", () => {
    expect(isPresetModel("flare")).toBe(true);
    expect(isPresetModel("gpt-image-1")).toBe(false);
  });

  it("请求体里的模型名：预设映射到官方名字，自定义原样发送", () => {
    expect(modelApiName("flare")).toBe("gpt-image-2.5-flare");
    expect(modelApiName("gpt26")).toBe("gpt-image-2.6");
    expect(modelApiName("gpt-image-1")).toBe("gpt-image-1");
  });
});

describe("modelLabel", () => {
  it("预设用品牌名", () => {
    expect(modelLabel("sunburst")).toBe(MODEL_LABELS.sunburst);
  });

  it("自定义用显示名，没填就用 ID", () => {
    const models = [
      { id: "gpt-image-1", name: "我的模型" },
      { id: "my-model", name: "  " },
    ];
    expect(modelLabel("gpt-image-1", models)).toBe("我的模型");
    expect(modelLabel("my-model", models)).toBe("my-model");
  });

  it("已经不在列表里的模型显示 ID", () => {
    expect(modelLabel("deleted-model", [])).toBe("deleted-model");
  });
});

describe("isKnownModel", () => {
  it("预设与自定义列表里的模型都算已知", () => {
    const models = [{ id: "gpt-image-1", name: "" }];
    expect(isKnownModel("flare", models)).toBe(true);
    expect(isKnownModel("gpt-image-1", models)).toBe(true);
    expect(isKnownModel("unknown", models)).toBe(false);
    expect(isKnownModel(42, models)).toBe(false);
  });
});

describe("normalizeCustomModels", () => {
  it("丢掉空 ID、与预设同名的条目和重复 ID，并去掉首尾空格", () => {
    expect(
      normalizeCustomModels([
        { id: "  gpt-image-1  ", name: "  我的模型 " },
        { id: "", name: "空" },
        { id: "   ", name: "空白" },
        { id: "flare", name: "抢预设的名字" },
        { id: "gpt-image-1", name: "重复" },
        { id: 123, name: "类型不对" },
        null,
      ]),
    ).toEqual([{ id: "gpt-image-1", name: "我的模型" }]);
  });

  it("不是数组时返回空列表", () => {
    expect(normalizeCustomModels(undefined)).toEqual([]);
    expect(normalizeCustomModels("gpt-image-1")).toEqual([]);
  });

  it("名字缺省时补空字符串", () => {
    expect(normalizeCustomModels([{ id: "a" }])).toEqual([
      { id: "a", name: "" },
    ]);
  });
});

describe("resolveDefaultModel", () => {
  it("预设与自定义列表里的模型都保留", () => {
    const models = [{ id: "gpt-image-1", name: "" }];
    expect(resolveDefaultModel("gpt26", models)).toBe("gpt26");
    expect(resolveDefaultModel("gpt-image-1", models)).toBe("gpt-image-1");
  });

  it("失效或缺省时回退产品默认值", () => {
    expect(resolveDefaultModel("removed-model", [])).toBe(DEFAULT_MODEL_ID);
    expect(resolveDefaultModel(undefined, [])).toBe(DEFAULT_MODEL_ID);
  });
});

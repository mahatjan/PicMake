import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@heroui/react", () => ({ toast: vi.fn() }));
vi.mock("../api/client", () => ({ testConnection: vi.fn() }));
const saveApiProfiles = vi.fn();
vi.mock("../store/settings", () => ({
  useSettings: {
    getState: () => ({
      saveApiProfiles,
      defaultModel: "flare",
      defaultOutputFormat: "png",
      customModels: [],
    }),
  },
}));

import { toast } from "@heroui/react";
import { testConnection as requestModels } from "../api/client";
import { ApiError } from "../lib/types";
import { initialWorkspace, useWorkspace } from "../store/workspace";
import { openSettings, patchForm } from "../store/workspace/actions";
import { saveSettings, testConnection } from "./settings";

beforeEach(() => {
  useWorkspace.setState(initialWorkspace(), true);
  vi.mocked(toast).mockClear();
  saveApiProfiles.mockReset().mockReturnValue(true);
  vi.mocked(requestModels).mockReset();
});

describe("saveSettings", () => {
  it("写入配置、关闭设置弹窗并提示", () => {
    openSettings();
    const draft = {
      apiProfiles: [
        { id: "a", name: "A", baseUrl: "http://x/v1", apiKey: "sk-1" },
      ],
      activeApiProfileId: "a",
    };
    saveSettings(draft, "video-token", false, "gpt26", "webp", [
      { id: "gpt-image-1", name: "我的模型" },
    ]);
    expect(saveApiProfiles).toHaveBeenCalledWith(
      draft,
      "video-token",
      false,
      "gpt26",
      "webp",
      [{ id: "gpt-image-1", name: "我的模型" }],
    );
    expect(useWorkspace.getState().draft.form.model).toBe("gpt26");
    expect(useWorkspace.getState().draft.form.fmt).toBe("webp");
    expect(useWorkspace.getState().view.settingsOpen).toBe(false);
    expect(toast).toHaveBeenCalledWith("设置已保存");
  });

  it("保存默认模型不覆盖用户已有草稿", () => {
    patchForm({ prompt: "正在写的描述", model: "sunburst" });
    const draft = useWorkspace.getState().draft;
    saveSettings(
      { apiProfiles: [], activeApiProfileId: "a" },
      "",
      true,
      "gpt26",
    );
    expect(useWorkspace.getState().draft).toBe(draft);
  });

  it("配置未保存时保持弹窗打开，不提示成功", () => {
    openSettings();
    saveApiProfiles.mockReturnValue(false);
    saveSettings({ apiProfiles: [], activeApiProfileId: "missing" }, "", true);
    expect(useWorkspace.getState().view.settingsOpen).toBe(true);
    expect(toast).not.toHaveBeenCalled();
  });
});

describe("testConnection", () => {
  it("成功：原样返回模型列表", async () => {
    const ok = { ok: true as const, models: ["m1"] };
    vi.mocked(requestModels).mockResolvedValue(ok);
    await expect(testConnection("u", "k")).resolves.toEqual(ok);
  });

  it("失败：只返回错误种类，不泄露原始错误", async () => {
    vi.mocked(requestModels).mockResolvedValue({
      ok: false,
      error: new ApiError("auth", "raw secret detail"),
    } as never);
    await expect(testConnection("u", "k")).resolves.toEqual({
      ok: false,
      kind: "auth",
    });
  });
});

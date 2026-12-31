/** 页面框架：Rassam 顶栏、历史抽屉与设置中心；本机存储用量在这里投影 */
import { useEffect, useState } from "react";
import { HomeHeader } from "../components/h5/HomeHeader";
import { HistoryDrawer } from "../components/overlays/HistoryDrawer";
import { TopNav } from "../components/TopNav";
import { leaveGifWorkspace } from "../flows/gif";
import { selectHistory, toggleStar } from "../flows/navigation";
import { useTheme } from "../hooks/useTheme";
import type { WorkspaceAssets } from "../hooks/useWorkspaceAssets";
import { canOpenGif, canOpenPlayground } from "../lib/workspace-rules";
import { useWorkspace } from "../store/workspace";
import { newGeneration } from "../flows/navigation";
import {
  closeDrawer,
  closePlayground,
  openDrawer,
  openGif,
  openPlayground,
  openSettings,
} from "../store/workspace/actions";
import { SettingsCenter } from "./SettingsCenter";

export function ChromeArea({ assets }: { assets: WorkspaceAssets }) {
  const { rows, display, thumbnailUrls } = assets;
  const drawerOpen = useWorkspace((s) => s.view.drawerOpen);
  const theme = useTheme();
  const playgroundOpen = useWorkspace((s) => s.view.playgroundOpen);
  const gifOpen = useWorkspace((s) => s.view.gifOpen);
  const drawing = useWorkspace((s) => s.drawing !== null);

  const [usageBytes, setUsageBytes] = useState<number | null>(null);
  useEffect(() => {
    void navigator.storage?.estimate?.().then((est) => {
      if (est?.usage != null) setUsageBytes(est.usage);
    });
  }, [rows.length]);
  const totalImages = rows.reduce((sum, row) => sum + row.imageIds.length, 0);

  return (
    <>
      <HomeHeader onHistory={openDrawer} onSettings={openSettings} />
      <TopNav
        theme={theme.resolved}
        onToggleTheme={theme.toggle}
        onNew={newGeneration}
        canNew
        onHistory={openDrawer}
        onSettings={openSettings}
        videoOpen={playgroundOpen}
        canOpenVideo={canOpenPlayground({ drawing })}
        onVideo={() => (playgroundOpen ? closePlayground() : openPlayground())}
        gifOpen={gifOpen}
        canOpenGif={canOpenGif({ drawing })}
        onGif={() => (gifOpen ? void leaveGifWorkspace() : openGif())}
      />

      <HistoryDrawer
        open={drawerOpen}
        rows={rows}
        thumbnailUrls={thumbnailUrls}
        currentId={display?.row.id ?? null}
        onSelect={(id) => {
          selectHistory(id);
          closeDrawer();
        }}
        onToggleStar={toggleStar}
        onClose={closeDrawer}
      />

      <SettingsCenter
        storage={{
          generations: rows.length,
          images: totalImages,
          usageBytes,
        }}
      />
    </>
  );
}

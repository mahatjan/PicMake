import { useEffect } from "react";

/** active 期间关闭或刷新页面时，让浏览器弹出原生的离开确认。
 *  active 由调用方按进行中操作或未保存内容决定，解除保护后移除监听。 */
export function useLeaveGuard(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // 部分浏览器要求设置 returnValue 才会弹出确认
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [active]);
}

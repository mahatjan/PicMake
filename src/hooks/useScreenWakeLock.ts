import { useEffect } from "react";

/** 仅在启用期间监听可见性并持有屏幕锁；隐藏、停用或卸载时释放。
 *  每段可见周期独立清理，迟到的申请结果也会释放，不影响下一段周期。 */
export function useScreenWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !window.isSecureContext || !("wakeLock" in navigator))
      return;

    const release = (lock: WakeLockSentinel) => {
      // 系统可能已撤销锁，释放失败不影响生成流程。
      void lock.release().catch(() => {});
    };
    let stop = () => {};

    const onVisibility = () => {
      stop();
      if (document.visibilityState !== "visible") return;

      let cancelled = false;
      let lock: WakeLockSentinel | null = null;
      stop = () => {
        cancelled = true;
        if (lock) {
          release(lock);
          lock = null;
        }
      };

      const acquire = async () => {
        try {
          const acquired = await navigator.wakeLock.request("screen");
          if (cancelled || document.visibilityState !== "visible") {
            release(acquired);
            return;
          }
          lock = acquired;
        } catch {
          // 浏览器策略、省电模式等可拒绝申请，静默继续生成。
        }
      };
      void acquire();
    };

    document.addEventListener("visibilitychange", onVisibility);
    onVisibility();
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      stop();
    };
  }, [enabled]);
}

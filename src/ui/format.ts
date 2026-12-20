export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function statusLabel(status: string): string {
  switch (status) {
    case "active":
      return "执行中";
    case "done":
      return "完成";
    case "waiting":
      return "等待";
    case "failed":
      return "失败";
    case "skipped":
      return "跳过";
    case "blocked":
      return "阻断";
    case "pending":
      return "未开始";
    default:
      return status;
  }
}

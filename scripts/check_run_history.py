# -*- coding: utf-8 -*-
"""檢查本機排程上傳的 data/run_history.csv，供 GitHub Actions「自動更新失敗警示」使用。

  python scripts/check_run_history.py result     最新一列不是 new_data / no_new_data → 失敗
  python scripts/check_run_history.py heartbeat  最新一列距今超過 8 天（排程沒跑或 push 失敗）→ 失敗
  python scripts/check_run_history.py all        兩項都檢查

退出碼 1 會讓 workflow 失敗，GitHub 依帳號通知設定寄信。只讀 repo 內檔案，不連工程會。
可加第二個引數指定檔案路徑（本機測試用）。
"""
from __future__ import annotations

import csv
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

DEFAULT_PATH = Path(__file__).resolve().parent.parent / "data" / "run_history.csv"
OK_RESULTS = {"new_data", "no_new_data"}
MAX_GAP = timedelta(days=8)
TW = timezone(timedelta(hours=8))


def _esc_data(s: str) -> str:
    return s.replace("%", "%25").replace("\r", "%0D").replace("\n", "%0A")


def _esc_prop(s: str) -> str:
    return _esc_data(s).replace(":", "%3A").replace(",", "%2C")


def emit(level: str, title: str, msg: str) -> None:
    """輸出 GitHub annotation（會顯示在執行結果與通知信），並寫入 job summary。"""
    print(f"::{level} title={_esc_prop(title)}::{_esc_data(msg)}")
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        icon = {"error": "❌", "notice": "✅"}.get(level, "")
        with open(summary, "a", encoding="utf-8") as f:
            f.write(f"### {icon} {title}\n\n{msg}\n\n")


def parse_utc(s: str) -> datetime:
    # 形如 2026-12-12T02:21:07.8418789Z（PowerShell 'o' 格式，7 位小數）；取到秒即可
    return datetime.strptime(s.strip()[:19], "%Y-%m-%dT%H:%M:%S").replace(tzinfo=timezone.utc)


def describe(row: dict) -> str:
    try:
        t = parse_utc(row["run_utc"]).astimezone(TW).strftime("%Y-%m-%d %H:%M")
    except (KeyError, ValueError):
        t = row.get("run_utc", "?")
    return (f"執行時間 {t}（台灣）、結果 {row.get('result', '?')}、fetch 退出碼 {row.get('fetch_exit', '?')}、"
            f"目前最新期別 {row.get('latest_period', '?')}")


def check_result(last: dict) -> bool:
    result = (last.get("result") or "").strip()
    if result in OK_RESULTS:
        emit("notice", "本次自動更新正常", describe(last))
        return True
    emit("error", f"自動更新失敗：{result or '（空白）'}",
         describe(last) + "。請到本機查看 run.log 的錯誤明細。")
    return False


def check_heartbeat(last: dict, now: datetime) -> bool:
    try:
        last_run = parse_utc(last["run_utc"])
    except (KeyError, ValueError):
        emit("error", "執行歷程時間無法解讀", f"最新一列 run_utc = {last.get('run_utc')!r}")
        return False
    gap = now - last_run
    days = gap.total_seconds() / 86400
    if gap <= MAX_GAP:
        emit("notice", "排程有在跑", f"距上次執行 {days:.1f} 天。" + describe(last))
        return True
    emit("error", f"排程已 {days:.0f} 天沒有執行紀錄",
         f"超過 {MAX_GAP.days} 天沒有新的執行紀錄：可能電腦沒開、工作排程器沒觸發，或 push 失敗。"
         f"最後一次：{describe(last)}。請到本機查看 run.log 與工作排程器 PCC_BulkMaterials。")
    return False


def main(argv: list[str]) -> int:
    mode = argv[1] if len(argv) > 1 else "all"
    if mode not in {"result", "heartbeat", "all"}:
        print(f"未知模式 {mode!r}（可用 result / heartbeat / all）", file=sys.stderr)
        return 2
    path = Path(argv[2]) if len(argv) > 2 else DEFAULT_PATH
    try:
        with open(path, encoding="utf-8-sig", newline="") as f:
            rows = [r for r in csv.DictReader(f) if any((v or "").strip() for v in r.values())]
    except OSError as e:
        emit("error", "讀不到執行歷程", f"{path.name}：{e}")
        return 1
    if not rows:
        emit("error", "執行歷程是空的", f"{path.name} 沒有任何執行紀錄")
        return 1
    last = rows[-1]
    ok = True
    if mode in {"result", "all"}:
        ok &= check_result(last)
    if mode in {"heartbeat", "all"}:
        ok &= check_heartbeat(last, datetime.now(timezone.utc))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))

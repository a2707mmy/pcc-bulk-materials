"""檢查 data/run_history.csv 的最新一列，供 GitHub Actions 失敗通知使用。

本機排程（run_pipeline.ps1）每次執行都會追加一列並推上 GitHub。此腳本在雲端檢查：
  1. 最新一列的 result 是否為失敗類（fetch_failed / consolidate_failed / fetch_unexpected_*）
  2. 最新一列距今是否超過 MAX_AGE_DAYS 天（排程沒跑、電腦沒開、push 失敗等）
任一成立即以退出碼 1 結束，讓工作流程失敗，GitHub 便會寄出失敗通知信。
只用標準函式庫，不連線任何外部主機。
"""
from __future__ import annotations

import csv
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HISTORY = ROOT / "data" / "run_history.csv"
MAX_AGE_DAYS = float(os.environ.get("MAX_AGE_DAYS", "8"))
FAIL_RESULTS = {"fetch_failed", "consolidate_failed"}


def parse_utc(s: str) -> datetime:
    # PowerShell 'o' 格式小數秒有 7 位，Python 只收 6 位，先截短
    s = s.strip().replace("Z", "+00:00")
    if "." in s:
        head, rest = s.split(".", 1)
        frac = "".join(ch for ch in rest if ch.isdigit())
        tz = rest[len(frac):]
        s = f"{head}.{frac[:6]}{tz}"
    dt = datetime.fromisoformat(s)
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def summary(lines: list[str]) -> None:
    path = os.environ.get("GITHUB_STEP_SUMMARY")
    if path:
        with open(path, "a", encoding="utf-8") as f:
            f.write("\n".join(lines) + "\n")


def main() -> int:
    if not HISTORY.exists():
        print(f"::error::找不到 {HISTORY.relative_to(ROOT)}")
        return 1
    with HISTORY.open(encoding="utf-8-sig", newline="") as f:
        rows = [r for r in csv.DictReader(f) if r.get("run_utc")]
    if not rows:
        print("::error::run_history.csv 沒有任何執行紀錄")
        return 1

    last = rows[-1]
    result = last["result"].strip()
    run_at = parse_utc(last["run_utc"])
    age_days = (datetime.now(timezone.utc) - run_at).total_seconds() / 86400

    # 連續失敗次數（從最新往回數）
    streak = 0
    for r in reversed(rows):
        res = r["result"].strip()
        if res in FAIL_RESULTS or res.startswith("fetch_unexpected"):
            streak += 1
        else:
            break

    problems = []
    if result in FAIL_RESULTS or result.startswith("fetch_unexpected"):
        problems.append(f"最新一次本機執行結果為 `{result}`（已連續 {streak} 次失敗）")
    if age_days > MAX_AGE_DAYS:
        problems.append(f"最新執行紀錄已是 {age_days:.1f} 天前，超過 {MAX_AGE_DAYS:g} 天，本機排程可能沒有執行或沒有推上 GitHub")

    info = (f"最新紀錄：{last['run_utc']}｜結果 {result}｜fetch 退出碼 {last.get('fetch_exit', '')}"
            f"｜最新期別 {last.get('latest_period', '')}｜總列數 {last.get('rows_total', '')}")
    print(info)
    if problems:
        for p in problems:
            print(f"::error::{p}")
        summary(["## ❌ 大宗資材自動下載異常", "", *[f"- {p}" for p in problems], "", info, "",
                 "請查看本機 `D:\\Power BI\\run.log` 的錯誤訊息。"])
        return 1
    summary(["## ✅ 大宗資材自動下載正常", "", info])
    print("正常")
    return 0


if __name__ == "__main__":
    sys.exit(main())

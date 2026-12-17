import json
tl=json.load(open('/tmp/claude-0/s/180382721158/scratchpad/tl.json'))
D='/home/user/pcc-bulk-materials/簡報素材/動畫簡報/'
def mmss(t): return f"{int(t//60)}:{t%60:04.1f}"
def srt(t): ms=int(round(t*1000)); return f"{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}"
scr={'s1':'開場標題與四個地點','s2':'流程架構圖分三段長出：到步驟 2 → 到步驟 4 → 步驟 5、寄信通知與「全程自動」',
's3':'左：工程會網站選單與查詢頁（框出六種材料）；右：真實鋼筋價格 PDF，框出北中南三區',
's4':'上：每週一、早上 8 點、電腦自動執行的圖示；下：run_pipeline.ps1 程式碼 A／B／C 與下載結果分流圖',
's5':'fetch_pdf.py 程式碼與 D／E／F／G 四個重點；右下：排程實際執行的紀錄',
's6':'鋼筋 PDF 六列標黃「規格 6 種」；右側總表實際 18 筆與「× 3 區 ＝ 18 筆」',
's7':'consolidate_pdf.py 程式碼與執行視窗；右側數字：15,316 筆／147 個月／6 種材料',
's8':'check_run_history.py 程式碼與執行視窗；右側：GitHub 執行紀錄、兩項檢查、通知信',
's9':'Power BI 報表（標出資料截至 民國 115/10），右側「每天 12:00」','s10':'效益：72 人時／年、0 元、90% 以上，以前與現在對照，結論「全程自動」'}
names={'s1':'開場','s2':'整個流程','s3':'資料來源','s4':'步驟 1　自動啟動','s5':'步驟 2　下載','s6':'步驟 3　整理（PDF）','s7':'步驟 3　整理（執行畫面）','s8':'步驟 4　上傳與檢查','s9':'步驟 5　Power BI','s10':'成果與效益'}
md=['# 大宗資材價格自動更新：動畫簡報配音稿','',
f'- 全長：約 {mmss(tl["total"])}（共 {len(tl["scenes"])} 段、{sum(len(s["lines"]) for s in tl["scenes"])} 句）',
'- 語速：每秒約 5 個字（全片約 1 分半，節奏比一般播報略快）。每句的時間是建議值，錄音時不必卡秒，句子之間留一點停頓即可。',
'- 錄音方式：建議**一句一個檔**（檔名用下表的編號，例如 `04-2.wav`），方便之後對齊畫面；整段一次錄完也可以。',
'- 數字唸法：15,316 唸「一萬五千三百一十六」；0.15 秒唸「零點一五秒」；民國年份照字面唸。',
'- 專有名詞：Power BI 唸「Power B I」；GitHub 不需要唸，稿中以「雲端」代稱。','']
cnt=0
for i,s in enumerate(tl['scenes'],1):
    md+= [f'## {i:02d}　{names[s["id"]]}　（{mmss(s["start"])} – {mmss(s["start"]+s["dur"])}）','',f'畫面：{scr[s["id"]]}','','| 編號 | 時間 | 配音內容 |','|---|---|---|']
    for j,l in enumerate(s['lines'],1):
        md.append(f'| {i:02d}-{j} | {mmss(l["start"])} | {l["txt"]} |')
    md.append('')
open(D+'配音稿.md','w').write('\n'.join(md))
out=[];k=0
for s in tl['scenes']:
    for l in s['lines']:
        k+=1; out+= [str(k),f'{srt(l["start"])} --> {srt(l["end"]+0.4)}',l['txt'],'']
open(D+'字幕.srt','w',encoding='utf-8-sig').write('\n'.join(out))
print(mmss(tl['total']),k)
# ---- 列印版（PDF 用） ----
import html as H
rows=[]
for i,s in enumerate(tl['scenes'],1):
    rows.append(f'<h2>{i:02d}　{names[s["id"]]}<small>{mmss(s["start"])} – {mmss(s["start"]+s["dur"])}</small></h2><p class="scr">畫面：{H.escape(scr[s["id"]])}</p><table>')
    for j,l in enumerate(s['lines'],1):
        rows.append(f'<tr><td class="no">{i:02d}-{j}</td><td class="tm">{mmss(l["start"])}</td><td>{H.escape(l["txt"])}</td></tr>')
    rows.append('</table>')
notes=''.join(f'<li>{H.escape(x[2:]).replace("**","")}</li>' for x in md[2:7])
page=f'''<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><title>配音稿</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;700&display=swap">
<style>@page{{size:A4;margin:16mm 16mm}}body{{font:15px/1.7 "Noto Sans TC",sans-serif;color:#101418;margin:0}}
h1{{font-size:24px;margin:0 0 8px}}ul{{margin:0 0 14px;padding-left:1.2em;color:#3f4851;font-size:13.5px}}
h2{{font-size:17px;margin:16px 0 2px;padding:4px 10px;background:#ffd84a;border-radius:6px;break-after:avoid}}h2 small{{float:right;font-weight:400;font-size:13px;margin-top:2px}}
.scr{{margin:2px 0 4px;color:#3f4851;font-size:13px}}table{{width:100%;border-collapse:collapse;break-inside:avoid}}td{{border-bottom:1px solid #d7dce1;padding:6px 6px;vertical-align:top}}
td.no{{width:52px;font-weight:700}}td.tm{{width:56px;color:#3f4851;font-variant-numeric:tabular-nums}}</style></head><body>
<h1>大宗資材價格自動更新：動畫簡報配音稿</h1><ul>{notes}</ul>{"".join(rows)}</body></html>'''
open(D+'配音稿_列印版.html','w').write(page)

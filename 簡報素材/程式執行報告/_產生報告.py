import sys
from PIL import Image
D=sys.argv[1]
def dims(n):
    im=Image.open(f'{D}/{n}.png'); return im.size
ROWS={'c1':22,'r1':16,'c2':24,'r2':5,'c3':27,'c4a':13,'c4b':4,'r0':13}
# 各截圖「第 0 行上方的行間空白」位置與行高（px，依 Windows 截圖實測）。
# 黃色範圍的上下邊界都落在行與行之間的空白處，不會壓到上一行或下一行的字：
#   VS Code（c*）：行高 20；每行的字在該行上方 17px 內，行與行之間空 3px → 邊界在 20×n
#   PowerShell 主控台（r*）：字元格高 16；格與格之間只空 1px → 邊界在 16×n
GEOM={'c1':(0,20),'c2':(0,20),'c3':(0,20),'c4a':(0,20),'c4b':(0,20),
      'r0':(0,16),'r1':(0,16),'r2':(0,16)}

def shot(n,marks,width):
    """marks: list of (row_index_0based, label, nrows_span[, col])
    col：相鄰列的標記往右錯開幾格（每格 26px），避免圓形標記疊在一起；預設 0。"""
    w,h=dims(n); off,lh=GEOM[n]
    out=f'<div class="shot" style="width:{width}mm"><img src="{n}.png" alt="">'
    for r,lab,span,*rest in marks:
        col=rest[0] if rest else 0
        top=(off+r*lh)/h*100; ht=lh*span/h*100
        # 上緣內縮 1px：相鄰兩個範圍之間留一條原本的背景當分隔（只少塗、不蓋字）
        out+=(f'<i class="band" style="top:calc({top:.3f}% + 1px);height:calc({ht:.3f}% - 1px);right:-{34+col*26}px"></i>'
              f'<b class="mk" style="top:calc({top+ht/2:.2f}% - 11px);right:-{30+col*26}px">{lab}</b>')
    return out+'</div>'

ICON_CODE='<svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 2h9l5 5v15H6z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 12h8M9 16h8M9 8h4" stroke="currentColor" stroke-width="2"/></svg>'
ICON_RUN='<svg viewBox="0 0 24 24" width="16" height="16"><rect x="2" y="4" width="20" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 9l3 3-3 3M11 15h6" fill="none" stroke="currentColor" stroke-width="2"/></svg>'

def card(kind,title,sub,body):
    ic=ICON_CODE if kind=='code' else ICON_RUN
    return f'<div class="card {kind}"><div class="bar">{ic}<b>{title}</b><span>{sub}</span></div>{body}</div>'

ARROW='<div class="arrow"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 3v15M5 12l7 7 7-7" fill="none" stroke="currentColor" stroke-width="3"/></svg>執行後，視窗顯示的結果</div>'

def li(lab,txt): return f'<li><b class="mk s">{lab}</b><span>{txt}</span></li>'

W=166
WP1=138  # 每頁圖片統一寬度（mm）

p1_left = card('code','程式碼：自動啟動的主流程','run_pipeline.ps1',
    shot('c4a',[(0,'A',1),(6,'B',7)],WP1)+'<div class="gap"></div>'+shot('c4b',[(0,'C',4)],WP1)) \
  + card('code','程式碼：下載價格表','fetch_pdf.py',
    shot('c3',[(2,'D',3),(7,'E',4),(20,'F',1),(24,'G',1)],WP1)) + ARROW + \
  card('run','執行結果','實際執行後的視窗',
    shot('r0',[(5,'G',1,0),(6,'A',1,1),(7,'B',1,2),(8,'C',5)],WP1))
p1_right = '<h3>① 自動啟動：每週一早上依序完成</h3><ul class="pts">' + \
  li('A','先去<mark>下載</mark>新的價格表。') + \
  li('B','依下載結果決定下一步：有新資料才整理；沒有新資料或失敗，就記下結果。') + \
  li('C','最後把資料和這次的紀錄<mark>上傳到雲端</mark>。') + '</ul>' + \
  '<h3>② 下載：一份一份取得，不重複、不中斷</h3><ul class="pts">' + \
  li('D','已經下載過的價格表直接略過。') + \
  li('E','某一份下載失敗，記下來後繼續下一份，不會整批中斷。') + \
  li('F','每下載一份先停 0.15 秒，避免造成政府網站負擔。') + \
  li('G','最後印出「完成：新增幾份、已存在幾份、失敗幾份」。') + '</ul>'

p2_left = card('code','程式碼：印出整理結果','consolidate_pdf.py，第 321–342 行',
    shot('c1',[(1,'1',3),(7,'2',1),(18,'3',1)],W)) + ARROW + \
  card('run','執行結果','實際執行後的視窗',
    shot('r1',[(1,'1',3),(6,'2',6),(15,'3',1)],W))
p2_right = '<h3>整理完成後，回報三件事</h3><ul class="pts">' + \
  li('1','<b>整理結果摘要</b>925 份價格表讀了 921 份，0 份出錯；共整理出 15,316 筆價格，涵蓋民國 103 年 1 月到 115 年 10 月，共 147 個月。') + \
  li('2','<b>每種材料各有幾筆</b>例如鋼筋 2,322 筆、預拌混凝土 4,944 筆。') + \
  li('3','<b>總表已存好</b>「已寫入」表示整理好的總表已經存檔，可以上傳。') + '</ul>' + \
  '<p class="note">另有 4 份民國 109 年的砂石價格表沒有讀到表格。</p>'

p3_left = card('code','程式碼：兩項自動檢查','check_run_history.py，第 57–80 行',
    shot('c2',[(3,'1',1),(19,'2',1)],W)) + ARROW + \
  card('run','執行結果','實際執行後的視窗', shot('r2',[(1,'1',2),(3,'2',2)],W))
p3_right = '<h3>雲端自動做兩項檢查</h3><ul class="pts">' + \
  li('1','<b>每次上傳後：這次更新成功了嗎？</b>成功就印出「<mark>本次自動更新正常</mark>」；失敗則改印錯誤，並寄信通知。') + \
  li('2','<b>每週二晚上：多久沒更新了？</b>不超過 8 天就印出「<mark>排程有在跑</mark>」，這次距上次更新 0.1 天；超過 8 天則寄信提醒。') + '</ul>' + \
  '<p class="note">兩項都通過：12 月 14 日那次更新正常，資料已更新到民國 115 年 10 月。</p>'

def page(num,ycls,title,sub,left,right):
    return f'''<section class="page"><h1><b class="n{ycls}">{num}</b>{title}</h1>{('<p class="sub">'+sub+'</p>') if sub else '<div style="height:6px"></div>'}
<div class="row"><div class="left">{left}</div><div class="right">{right}</div></div></section>'''

pages = page('1</b><b class="n">2','', '自動啟動與下載：電腦每週自己去工程會取得價格表','',p1_left,p1_right) + \
  page('3','','整理：把 925 份價格表變成一張總表','',p2_left,p2_right) + \
  page('4',' y','自動檢查：每次更新後，確認有沒有出問題','',p3_left,p3_right)

css='''
:root{color-scheme:light;--ink:#101418;--mute:#3f4851;--line:#cfd5db;--soft:#eef1f4;--key:#ffd84a;--term:#1e1e1e}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:#d9dee3;color:var(--ink);font:14px/1.6 "Noto Sans TC",system-ui,sans-serif}
.page{width:297mm;height:210mm;overflow:hidden;margin:12px auto;background:#fff;padding:10mm 13mm 8mm;display:flex;flex-direction:column;box-shadow:0 2px 10px #0002}
h1{font-size:23px;line-height:1.2;margin:0 0 3px;display:flex;align-items:center;gap:8px}
h1 b.n{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--ink);color:#fff;font-size:16px;flex:none}
h1 b.n.y{background:var(--key);color:var(--ink);outline:2px solid var(--ink)}
.sub{color:var(--mute);margin:0 0 7px;font-size:13.5px}
.row{display:flex;gap:8mm;flex:1;min-height:0}
.left{flex:none;width:186mm;display:flex;flex-direction:column;gap:0}
.right{flex:1;padding-top:2px}
.card{border:3px solid #6b7580;border-radius:8px;overflow:hidden;background:var(--term);margin-bottom:5px}
.card.run{border-color:var(--key);background:#0c0c0c}
.card .bar{display:flex;align-items:center;gap:7px;padding:4px 10px;font-size:12.5px;color:#fff;background:#6b7580}
.card.run .bar{background:var(--key);color:var(--ink)}
.card .bar span{opacity:.8;font-size:12px}
.card .bar svg{flex:none}
.card>.shot{margin:6px 0 6px 10px}
.shot{position:relative;margin:0 auto}
.shot img{display:block;width:100%}
.gap{height:2px}
.band{position:absolute;left:-6px;right:-34px;background:#4a3b0c;mix-blend-mode:lighten;border-left:4px solid var(--key)}
.mk{position:absolute;right:-30px;display:grid;place-items:center;min-width:22px;height:22px;padding:0 5px;border-radius:11px;background:var(--key);color:var(--ink);font-size:12.5px;font-weight:700;border:1.5px solid var(--ink)}
.mk.s{position:static;flex:none;margin-top:1px}
.arrow{display:flex;align-items:center;justify-content:center;gap:6px;font-weight:700;font-size:13px;margin:0 auto 5px;background:var(--key);border:1.5px solid var(--ink);border-radius:20px;padding:2px 14px;width:max-content}
h3{font-size:15.5px;margin:4px 0 6px}
ul.pts{list-style:none;padding:0;margin:0 0 10px;display:grid;gap:7px}
ul.pts li{display:flex;gap:8px;align-items:flex-start;font-size:13.5px;line-height:1.55}
ul.pts li b:not(.mk){display:block}
mark{background:var(--key);padding:0 3px;border-radius:2px}
.note{background:var(--soft);border-radius:6px;padding:8px 10px;font-size:13px}
.pending{display:flex;gap:8px;align-items:flex-start;border:2px dashed var(--mute);border-radius:8px;padding:8px 10px;font-size:13px;color:var(--mute)}
.pending b{display:block;color:var(--ink)}
@media print{body{background:#fff}.page{margin:0;box-shadow:none;page-break-after:always}}
@page{size:A4 landscape;margin:0}
'''
html=f'''<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>程式碼與執行畫面</title>
<meta name="claude:search" content="三頁橫式 A4 報告，並列大宗資材價格自動更新流程中各步驟的程式碼截圖與實際執行畫面。截圖放在有標題列的框中，程式碼在上、執行結果在下，以箭頭連接，黃色數字標記對應程式碼行與畫面輸出，右側用白話說明。">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;700&display=swap">
<style>{css}</style></head><body>
{pages}
</body></html>'''
open(f'{D}/index.html','w',encoding='utf-8').write(html)

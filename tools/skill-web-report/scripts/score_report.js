/*
 * 读取网页报告的服务端评分 XML（页面内执行）
 *
 * 用法：粘进 mcp__node_repl__js 的 tab.playwright.evaluate(async () => { ... })。
 * 依赖报告弹窗已打开（window.view.PaperContentXml 可用）。
 * 返回：总分、失分项（含 StdResult / RealResult）、全部字段摘要。
 */

const p = window.view.PaperContentXml();               // Upload\...\xxx.xml
const url = _websiteName + '/' + p.replace(/\\/g, '/') + '?t=' + Date.now();
const xml = await (await fetch(url)).text();
const doc = new DOMParser().parseFromString(xml, 'text/xml');
const txt = (node, sel) => node.querySelector(sel)?.textContent?.trim() || '';

const overall = {
  real: txt(doc.querySelector('Title'), 'RealScore'),
  total: txt(doc.querySelector('Title'), 'TotalScore'),
  full: txt(doc.querySelector('Title'), 'FullScore'),
};

const rows = [];
for (const para of doc.querySelectorAll('Para')) {
  const name = txt(para, ':scope > Name');
  if (!name) continue;
  const total = txt(para, ':scope > TotalScore');
  const real = txt(para, ':scope > RealScore');
  if (!total) continue;
  rows.push({
    name,
    total,
    real,
    std: txt(para, ':scope > StdResult'),
    mine: txt(para, ':scope > RealResult'),
    source: txt(para, ':scope > StdSource'),
  });
}

const lost = rows.filter(r => Number(r.real) < Number(r.total));
return { overall, lost, all: rows };

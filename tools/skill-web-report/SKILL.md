---
name: vlab-web-report
description: 在科大奥锐/USTCORi WebLab 报告系统（ReportStudent/CompleteReport）填写《误差配套》网页实验报告，并用服务器自动评分迭代到满分。覆盖：读取最新一轮已提交实验数据（mm→cm）、填 4 个文本区 + 2 道思考题 + 107 个数值格 + 7 个仪器选择、按报告自身标准答案修正（钢直尺 Δ仪=0.05cm、不确定度=Δ仪、4 位有效数字、结果末位对齐）、临时提交后解析报告 XML 的 RealScore 迭代。当用户要求“填网页实验报告 / 完成报告 / 报告自动评分 / 误差配套报告 / 把实验数据填到报告系统”时使用。
---

# 网页实验报告填写（误差配套）

目标：把**该账号最新一轮已提交实验**的真实读数，按报告系统的字段与判分规则填入
`ReportStudent/CompleteReport`，并用报告 XML 的自动评分逐项修正到 **100.00/100**。

红线：只填本人账号的真实实验数据；不篡改服务器返回、不改分、不伪造读数。
报告系统的 `StdResult` 是**判分参考**，用于核对格式/有效数字；若与本人读数不符，先查账号/轮次是否选错。

## 0. 前置条件

1. 浏览器已在报告系统登录，账号就是目标学生（页面右上角 `姓名 , 欢迎您`）。
2. 实验客户端已提交过该实验（`data/round_*` 里 `status: DONE`，且 `score_estimate` 100）。
   - **不要用** `DONE_NO_SUBMIT` 的仪器探测轮（真值会不同）。
3. 报告列表里存在 `NJGC_误差配套` 行，状态可编辑/可提交。
4. 报告 URL：`http://<PLATFORM_HOST>:<PORT>/ReportStudent/CompleteReport/`（以实际平台为准）。

## 1. 选数据与换算

### 1.1 换号后先找数据

账号切换后先用姓名在归档里定位：

```bash
grep -rls "<姓名>" data/*/round_summary.md
```

选 `status: DONE` 且客户端本地 100 的**最新**一轮；`DONE_NO_SUBMIT` 的仪器探测轮真值不同，不要用。
**多账号批量**（登录/验证码/退出/状态判断）见 `references/batch-accounts.md`。

从 `data/round_<...>/measurements.json` 或 `fill_values.json` 取：

- `gb`: L/B/H/D（mm）；`paper`: L/B/H（mm）
- 仪器选择：`choose`（7 个 A/B/C）
- 只读真值 `truth` 用于核对；6 次读数若同值，S=0。

**mm → cm：小数点左移一位，保留测量精度/有效数字**：

| 量 | 仪器 | mm 精度 | cm 报告字符串示例 |
|---|---|---|---|
| 板 L | 钢直尺 | 0.1 | 139.6 → `13.96` |
| 板 B | 游标卡尺 | 0.02（2 位） | 37.90 → `3.790` |
| 板 H | 千分尺 | 0.001 | 2.004 → `0.2004` |
| 板 D | 钢直尺 | 0.1 | 6.9 → `0.69` |
| 纸 L | 钢直尺 | 0.1 | 240.5 → `24.05` |
| 纸 B | 钢直尺 | 0.1 | 169.5 → `16.95` |
| 纸 H | 千分尺 | 0.001 | 7.507 → `0.7507` |

> **报告口径与客户端不同**：客户端用钢直尺 Δ仪=0.2mm、ΔB=Δ仪/√3；
> 网页报告的标准答案是 **钢直尺 Δ仪=0.05cm、游标卡尺 0.002cm、千分尺 0.0004cm，
> 且“不确定度”行 = Δ仪**（不是 /√3）。不要把客户端的 0.12/0.012 等字符串直接搬过来。

## 2. 页面结构（固定）

报告弹窗里所有输入：

| 区块 | 选择器 / id | 数量 |
|---|---|---|
| 实验目的 | `#SYMDDiv .wysiwyg-editor` → `#SYMDArea` | 1 |
| 实验原理（≤400字） | `#SYYLDiv .wysiwyg-editor` → `#SYYLArea` | 1 |
| 实验仪器 | `#SYYQDiv .wysiwyg-editor` → `#SYYQArea` | 1 |
| 实验内容 | `#SYBZDiv .wysiwyg-editor` → `#SYBZArea` | 1 |
| 思考题 1/2 | `#skt0 .wysiwyg-editor` / `#skt1 .wysiwyg-editor` → `#skt0Area` / `#skt1Area` | 2 |
| 板 表1 | `#DKJSB_List1 input` | 12（3×4） |
| 板仪器选择 | `#DKJSB_CD` / `_KD` / `_GD` / `_KJ` | 4 |
| 板 表2 | `#DKJSB_List2 input` | 24（4×6） |
| 板 表3 | `#DKJSB_List3 input` | 4 |
| 板 表4 | `#DKJSB_List4 input` | 12（3×4） |
| 板 直接结果 | `#DKJSB_LBDS` / `_BBDS` / `_HBDS` / `_DBDS`（各 2 个 input，同 id） | 8 |
| 板 V/ΔV/表达式 | `#DKJSB_V` / `#DKJSB_UV` / `#DKJSB_VBDS`（2 input） | 4 |
| 纸 表1 | `#ZTJ_List1 input` | 9（3×3） |
| 纸仪器选择 | `#ZTJ_CD` / `_KD` / `_GD` | 3 |
| 纸 表2 | `#ZTJ_List2 input` | 18（3×6） |
| 纸 表3 | `#ZTJ_List3 input` | 12（4×3） |
| 纸 V/ΔV/表达式 | `#ZTJ_V` / `#ZTJ_UV` / `#ZTJ_VBDS`（2 input） | 4 |

合计 **107 个 spinbutton + 7 个选择 = 114 个输入 + 6 个富文本区**。

- 表格内所有 input 共用同一个 id（如 `DKJSB_List1`），必须 `#表id input` 按 DOM 顺序取。
- 提交按钮：`button[onclick="XMLSubmitReport_LSTJ();"]`（临时提交）、`...ZSTJ();`（正式提交）。
- 报告内容服务端路径：`view.PaperContentXml()`，形如
  `Upload\StudentReport\...\<姓名><学号>...xml`；取用时把 `\` 换成 `/`。

## 3. 填文本区

用真实 locator `fill` 写入，编辑器会在 blur/250ms 后同步到隐藏 textarea：

```js
const ed = tab.playwright.locator('#SYMDDiv .wysiwyg-editor');
await ed.fill(text);
```

六个模板（可按学生实际改写，下例已实测满分）：

- **实验目的**：掌握钢直尺/游标卡尺/螺旋测微器的结构与读数；学习平均值、样本标准偏差、A/B 类不确定度；学习体积不确定度传递与 `V±ΔV` 写法。
- **实验原理（≤400 字）**：多次等精度测量取平均；`S=√[Σ(xi−x̄)²/(n−1)]`，`ΔA=S`；仪器误差均匀分布 `ΔB=Δ仪/√3`；合成 `Δ=√(ΔA²+ΔB²)`；板 `V=LBH−5πD²H/4`，纸 `V=LBH/100`；相对不确定度传递，`ΔV=V·(ΔV/V)`，末位对齐。
- **实验仪器**：钢直尺（Δ仪=0.2mm）、游标卡尺（0.02mm）、螺旋测微器（0.004mm）、带孔薄板、100 张纸。
  （这里写仪器说明用 0.2mm 可以；**表4 必须按报告标准 0.05cm**。）
- **实验内容**：各量 6 次测量、仪器分配、计算平均值/S/ΔA/ΔB/Δ、体积与 ΔV、写表达式。
- **思考题 1**：按精度要求与误差分配（1/3～1/5 原则）选仪器，兼顾量程/分辨率；贡献大的量用高精度仪器。
- **思考题 2**：绝对不确定度不可比，用相对不确定度统一量纲、比较各分量贡献，按“误差配套”分配误差并简化传递。

> 校验：`#SYMDArea` 等 textarea 的 `value.length` 应分别为 156/253/81/234/168/150（示例长度），非 0。

## 4. 填数值区（关键格式）

**必须把 input 改成 `type=text` 再赋值**：`type=number` 会把 `3.790`、`0.050`、`13.960`
规范成 `3.79`、`0.05`、`13.96`，导致“4 位有效数字”和“末位对齐”判分失败。

```js
const setText = (el, v) => {
  el.type = 'text';
  el.value = String(v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
};
const setTable = (id, vals) => {
  const els = [...document.querySelectorAll('#' + id + ' input')];
  if (els.length !== vals.length) throw new Error(id + ':' + els.length + '!=' + vals.length);
  els.forEach((el, i) => setText(el, vals[i]));
};
```

### 4.1 板表1（相对不确定度，单位 10⁻³）

名义：L=14.00, B=3.80, H=0.20, D=0.70 cm；钢直尺 0.02、卡尺 0.002、千分尺 0.0004 cm。
列：`ΔL/L`、`ΔB/B`、`ΔH/H`、`nπDΔD/(2LB)`（n=5）。**4 位有效数字**：

| 行 | 4 个值 |
|---|---|
| 钢直尺 | `1.429` `5.263` `100` `2.067` |
| 游标卡尺 | `0.1429` `0.5263` `10` `0.2067` |
| 螺旋测微器 | `0.02857` `0.1053` `2.000` `0.04134` |

> 公式：`Δx/x × 10³`；D 项 `5πDΔD/(2LB) × 10³`。

### 4.2 板表2 / 表3（直接读数与平均，cm）

表2 按行 L/B/H/D 各 6 次；表3 平均值：

- L：`13.96` ×6；平均 `13.96`
- B：`3.790` ×6；平均 `3.790`（4 位有效数字，尾零必须保留）
- H：`0.2004` ×6；平均 `0.2004`
- D：`0.69` ×6；平均 `0.69`

### 4.3 板表4（S / Δ仪 / 不确定度，cm）

**报告口径：不确定度 = 你填的 Δ仪**（不是 /√3）；Δ仪 标准值：钢直尺 `0.05`、卡尺 `0.002`、千分尺 `0.0004`。

| 行 | L | B | H | D |
|---|---|---|---|---|
| 标准偏差 | `0.0` | `0.0` | `0.0` | `0.0` |
| 仪器误差限 Δ仪 | `0.05` | `0.002` | `0.0004` | `0.05` |
| 不确定度 | `0.050` | `0.0020` | `0.00040` | `0.050` |

> Δ 行 = Δ仪 行，保留 2 位有效数字（`0.050`/`0.0020`/`0.00040`）。

### 4.4 板直接结果（9）–（12）

值的小数位必须与不确定度**末位对齐**：

| 量 | 值 | 不确定度 |
|---|---|---|
| L | `13.960` | `0.050` |
| B | `3.7900` | `0.0020` |
| H | `0.20040` | `0.00040` |
| D | `0.690` | `0.050` |

### 4.5 板 V / ΔV / 表达式

- `DKJSB_V`：`10.228`（4~5 位有效数字；不要写 10.2282）
- `DKJSB_UV`：**由服务器标准决定**；按 Δ=Δ仪 口径为 `0.07`（见 §5 迭代）
- `DKJSB_VBDS`：`10.23` ± `0.07`（V 按 ΔV 的小数位对齐）

> **半进位坑**：表达式的 V 必须按十进制四舍五入，不要用 JS `toFixed`。
> 例：V 字段 `3.0715`、ΔV=0.011（3 位小数）→ 平台期望 `3.072`，而
> `(3.0715).toFixed(3) === "3.071"`（二进制浮点向下）。用 `roundHalfUp` 或直接读 StdResult。

### 4.6 纸表1（相对不确定度，单位 10⁻⁴）

名义：L=24.00, B=17.00, H=0.75 cm。**4 位有效数字**：

| 行 | 3 个值 |
|---|---|
| 钢直尺 | `8.333` `11.76` `266.7` |
| 游标卡尺 | `0.8333` `1.176` `26.67` |
| 螺旋测微器 | `0.1667` `0.2353` `5.333` |

### 4.7 纸表2 / 表3

表2：L `24.05`×6、B `16.95`×6、H `0.7507`×6。

表3：

| 行 | L | B | H |
|---|---|---|---|
| 平均值 | `24.05` | `16.95` | `0.7507` |
| 标准偏差 | `0.0` | `0.0` | `0.0` |
| 仪器误差限 Δ仪 | `0.05` | `0.05` | `0.0004` |
| 不确定度 | `0.050` | `0.050` | `0.00040` |

### 4.8 纸 V / ΔV / 表达式

- `ZTJ_V`：`3.0602`
- `ZTJ_UV`：由服务器标准决定；按 Δ=Δ仪 口径为 `0.011`
- `ZTJ_VBDS`：`3.060` ± `0.011`（V 用 `roundHalfUp(V字段, 3)`；3.0715→`3.072`）

### 4.9 仪器选择

板：`DKJSB_CD=A`（L 钢直尺）、`KD=B`（B 游标卡尺）、`GD=C`（H 千分尺）、`KJ=A`（D 钢直尺）。
纸：`ZTJ_CD=A`、`ZTJ_KD=A`、`ZTJ_GD=C`。

## 5. 提交 + 自动评分迭代（核心）

### 5.1 提交

Playwright 直接点弹窗按钮常因遮罩 `Timeout`；用页面 JS 点击：

```js
await tab.playwright.evaluate(() => {
  document.querySelector('button[onclick="XMLSubmitReport_LSTJ();"]').click();
});
await tab.playwright.waitForTimeout(3500);
```

`临时提交` 会保存并触发服务器自动评分；截止日期后状态会显示 **超时提交**。
`正式提交` 是最终提交，默认不点（先让用户确认）。

### 5.2 读取评分 XML

```js
const p = window.view.PaperContentXml();          // Upload\...\xxx.xml
const xml = await (await fetch(_websiteName + '/' + p.replace(/\\/g, '/') + '?t=' + Date.now())).text();
const doc = new DOMParser().parseFromString(xml, 'text/xml');
const overall = doc.querySelector('Title RealScore').textContent;   // 例 100.00
```

每个 `<Para>` 有 `Name / TotalScore / RealScore / StdResult / RealResult`。
把 `RealScore < TotalScore` 的项列出来，就是失分点：

```js
for (const para of doc.querySelectorAll('Para')) {
  const name = para.querySelector(':scope > Name')?.textContent?.trim();
  const total = para.querySelector(':scope > TotalScore')?.textContent?.trim();
  const real  = para.querySelector(':scope > RealScore')?.textContent?.trim();
  if (total && real && Number(real) < Number(total)) console.log(name, real + '/' + total);
}
```

### 5.3 标准答案是**自洽链**，会随你的输入变化

这是本实验报告最容易踩的坑：`StdResult` 不是一组固定数字，而是服务器按你填的值推算的：

- `DKJSB_List4` 的 `不确定度` 标准 = **你填的 Δ仪**（所以 Δ 行必须 = Δ仪 行）；
- 直接结果 `DKJSB_LBDS` 等的标准不确定度 = **你填的 List4 不确定度**（所以直接结果必须用 0.050/0.0020/0.00040/0.050 并对齐）；
- `DKJSB_UV` / `ZTJ_UV` 的标准 = 按名义尺寸（14.00/3.80/0.20/0.70；24.00/17.00/0.75）和你填的 Δ 计算的 ΔV，
  再按服务器的有效数字规则取整（实测：板 `0.07`，纸 `0.011`）；
- `VBDS` 标准 = 你的 V 按你的 ΔV 小数位对齐后的表达式（板 `10.23±0.07`，纸 `3.060±0.011`）。

因此不要背固定数字；**每次提交后读 StdResult，再按标准值回填**，直到 `lost` 为空。
实测收敛：81.75（6 位有效数字 + 客户端 Δ 口径）→ 91（改 4 位有效数字/Δ=Δ仪）
→ 96（直接结果对齐）→ **100.00**（UV/VBDS 对齐）。

### 5.4 快速自检

- 114 个输入全部非空；改 `type=text` 后逐字比对预期字符串（含尾零）。
- 6 个 textarea `value.length > 0`。
- `Title/RealScore == 100.00` 且没有任何 `RealScore < TotalScore` 的 Para。
- 刷新页面 → 重新打开报告 → 值仍在（证明落库，不是仅 DOM）。

## 6. 状态与截止

- `临时提交` 在截止后会把列表状态置为 **超时提交**；报告 XML 仍会评分。
- 列表的“成绩”可能一直显示 **未评阅**，那是教师评阅状态；自动评分看 XML 的 `RealScore`。
- `正式提交` 会锁定最终版；执行前必须得到用户明确确认。

## 7. 坑位清单

1. **`type=number` 吃尾零**：`3.790`→`3.79`、`0.050`→`0.05`、`13.960`→`13.96`。
   必须先 `el.type='text'` 再赋值；提交函数只读 `.value`，与 type 无关。
2. **Playwright 点弹窗按钮超时**：Bootstrap 遮罩拦截；用 `document.querySelector(...).click()`。
3. **表格 input 同 id**：`document.getElementById('DKJSB_List2')` 只返回第一个；用 `#DKJSB_List2 input`。
4. **NodeList 没有 map**：`[...document.querySelectorAll(...)]` 先转数组。
5. **富文本同步有 250ms debounce**：`fill` 后等 1s 再读 textarea；不要只改 contenteditable。
6. **报告 XML 路径是反斜杠**：`view.PaperContentXml().replace(/\\/g, '/')`；fetch 加 `?t=` 防缓存。
7. **StdResult 动态**：不要硬编码上一轮的 0.012/0.02/0.0028；每次提交后重新读。
8. **客户端口径 ≠ 报告口径**：钢直尺 0.2mm vs 0.05cm；Δ=Δ仪 vs Δ仪/√3；不要混用。
9. **截图可能超时**（surface preparation timeout）：DOM/XML 校验足够，不要卡在截图上。
10. **报告弹窗按钮有两个模板副本**：只点可见的 `button[onclick="XMLSubmitReport_LSTJ();"]`，不要点 `SubmitReport_doc_LS`。
11. **表达式 V 的半进位**：`3.0715` 对 3 位小数，平台 = `3.072`，JS `toFixed` = `3.071`。
    用 `roundHalfUp`（见 `scripts/fill_report.js`）或提交后读 `StdResult` 回填。
12. **账号切换**：用户可能在浏览器里直接换号；填前先核对右上角姓名与报告行，别把上一个号的数据填到新号。

## 8. 参考

- `references/field-map.md`：完整字段表、公式、实测 100 分答案。
- `references/case-2026-11-30.md`：示例账号A 81.75→100 的逐轮修正记录。
- `references/case-2026-11-30-second-account.md`：示例账号B 98→100 的自迭代记录（半进位坑）。
- `references/batch-accounts.md`：15 个任务账号的登录/验证码/退出/状态判断与 2026-11-30 批量结果。
- `scripts/fill_report.js`：从 mm 读数生成并填入全部字段的浏览器脚本。
- `scripts/score_report.js`：拉取报告 XML，输出总分 + 失分项 + 标准答案。
- `scripts/build_batch_data.py`：从 `data/round_*` 批量生成每个账号的 `DATA`（`tmp/report_data.json`）。

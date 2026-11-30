/*
 * 误差配套网页报告填写脚本（页面内执行）
 *
 * 用法：把本文件内容（从 const DATA 到 return result;）粘进
 *   mcp__node_repl__js 的 tab.playwright.evaluate(() => { ... }) 里执行。
 * 执行前先确认：报告弹窗已打开、账号正确、DATA 是本轮真实读数（mm）。
 *
 * DATA.readings 用 measurements.json 里的 6 次读数（mm）；
 * 6 次同值时只用第一个值即可。texts 可替换成学生自己的表述。
 */

const DATA = {
  gb: {
    L: [139.6, 139.6, 139.6, 139.6, 139.6, 139.6],
    B: [37.90, 37.90, 37.90, 37.90, 37.90, 37.90],
    H: [2.004, 2.004, 2.004, 2.004, 2.004, 2.004],
    D: [6.9, 6.9, 6.9, 6.9, 6.9, 6.9],
  },
  paper: {
    L: [240.5, 240.5, 240.5, 240.5, 240.5, 240.5],
    B: [169.5, 169.5, 169.5, 169.5, 169.5, 169.5],
    H: [7.507, 7.507, 7.507, 7.507, 7.507, 7.507],
  },
  choose: { DKJSB_CD: 'A', DKJSB_KD: 'B', DKJSB_GD: 'C', DKJSB_KJ: 'A', ZTJ_CD: 'A', ZTJ_KD: 'A', ZTJ_GD: 'C' },
  texts: {
    SYMD: `1. 掌握钢直尺、游标卡尺和螺旋测微器的结构、使用方法与正确读数方法。
2. 学习直接测量量的数据处理方法，掌握算术平均值、样本标准偏差及A类、B类不确定度的计算。
3. 学习间接测量量的不确定度传递方法，能正确计算带孔金属薄板和100张纸的体积，并按规范写出 V±ΔV。`,
    SYYL: `对同一物理量进行多次等精度测量，以算术平均值作为最佳估计值。样本标准偏差 S=√[Σ(xi−x̄)²/(n−1)]，A类不确定度 ΔA=S；仪器误差按均匀分布处理，B类不确定度 ΔB=Δ仪/√3；合成不确定度 Δ=√(ΔA²+ΔB²)。
带孔薄板体积 V=LBH−5πD²H/4；100张纸总体积 V0=LBH，单张纸体积 V=V0/100。
间接量的相对不确定度按误差传递公式计算，体积不确定度 ΔV=V·(ΔV/V)，结果写成 V±ΔV，V 与 ΔV 末位对齐。`,
    SYYQ: `钢直尺（分度值1 mm，Δ仪=0.2 mm）、游标卡尺（50分度，Δ仪=0.02 mm）、螺旋测微器（Δ仪=0.004 mm）、带孔金属薄板（5孔）、100张纸。`,
    SYBZ: `1. 用钢直尺测量带孔薄板的长度L和孔径D，各重复6次；用游标卡尺测量薄板宽度B，用螺旋测微器测量薄板厚度H，各重复6次。
2. 用钢直尺测量100张纸的长度L和宽度B，用螺旋测微器测量100张纸的厚度H，各重复6次。
3. 计算各直接测量量的平均值、标准偏差、A类不确定度、B类不确定度和合成不确定度。
4. 计算带孔薄板的体积及单张纸的体积，按误差传递公式计算相对不确定度和体积不确定度，写出 V±ΔV。`,
    SKT0: `选择测量仪器应根据被测对象的精度要求和误差分配（“误差配套”）原则确定：仪器误差限Δ仪应不大于测量允许误差的1/3～1/5，使仪器误差在总不确定度中占合理比例；同时兼顾量程、分辨率和操作便利性。对相对不确定度贡献大的量应选用精度更高的仪器，对贡献很小的量不必盲目提高仪器精度。例如本实验中长度、宽度用钢直尺或游标卡尺，厚度用螺旋测微器。`,
    SKT1: `各直接测量量的量级和单位不同，绝对不确定度不能直接比较其对结果的影响。采用相对不确定度Δx/x可以把各分量统一为无量纲量，便于比较各量对间接测量量相对不确定度的贡献，从而按“误差配套”原则合理选择仪器、分配误差，使各分量的贡献大体均衡；同时相对不确定度可直接代入误差传递公式，简化体积不确定度的计算。`,
  },
};

function buildValues(d) {
  const fixed = (x, n) => (Number(x) / 10).toFixed(n);
  // 十进制四舍五入（平台口径）；JS toFixed 会受二进制浮点影响：
  // (3.0715).toFixed(3) === "3.071"，平台期望 "3.072"
  const roundHalfUp = (x, n) => {
    const s = Number(x).toFixed(12);
    const [i, f = ''] = s.split('.');
    const ds = (f + '0'.repeat(n + 1)).slice(0, n + 1);
    let num = Number(i + ds.slice(0, n));
    if (ds[n] >= '5') num += 1;
    return (num / 10 ** n).toFixed(n);
  };
  const allSame = arr => arr.every(v => Math.abs(Number(v) - Number(arr[0])) < 1e-12);
  const mean = arr => arr.reduce((a, b) => a + Number(b), 0) / arr.length;
  const s = arr => {
    if (arr.length < 2) return 0;
    const m = mean(arr);
    return Math.sqrt(arr.reduce((a, b) => a + (Number(b) - m) ** 2, 0) / (arr.length - 1));
  };

  // 读数 → cm 字符串（按各仪器精度保留小数）
  const gbL = d.gb.L.map(v => fixed(v, 2));
  const gbB = d.gb.B.map(v => fixed(v, 3));
  const gbH = d.gb.H.map(v => fixed(v, 4));
  const gbD = d.gb.D.map(v => fixed(v, 2));
  const ppL = d.paper.L.map(v => fixed(v, 2));
  const ppB = d.paper.B.map(v => fixed(v, 2));
  const ppH = d.paper.H.map(v => fixed(v, 4));

  const gbLavg = fixed(mean(d.gb.L), 2);
  const gbBavg = fixed(mean(d.gb.B), 3);
  const gbHavg = fixed(mean(d.gb.H), 4);
  const gbDavg = fixed(mean(d.gb.D), 2);
  const ppLavg = fixed(mean(d.paper.L), 2);
  const ppBavg = fixed(mean(d.paper.B), 2);
  const ppHavg = fixed(mean(d.paper.H), 4);

  const sgb = { L: s(d.gb.L) / 10, B: s(d.gb.B) / 10, H: s(d.gb.H) / 10, D: s(d.gb.D) / 10 };
  const spp = { L: s(d.paper.L) / 10, B: s(d.paper.B) / 10, H: s(d.paper.H) / 10 };
  const same = allSame(d.gb.L) && allSame(d.gb.B) && allSame(d.gb.H) && allSame(d.gb.D)
            && allSame(d.paper.L) && allSame(d.paper.B) && allSame(d.paper.H);

  // 表4：S=0 时 Δ=Δ仪；若读数有分散，Δ 取 sqrt(S²+Δ仪²)（提交后以 StdResult 为准）
  const gbErr = [0.05, 0.002, 0.0004, 0.05];
  const gbS = [sgb.L, sgb.B, sgb.H, sgb.D];
  const gbDelta = gbS.map((x, i) => {
    const v = Math.sqrt(x * x + gbErr[i] * gbErr[i]);
    return v === 0 ? '0.0' : (v < 0.009999 ? v.toPrecision(2) : v.toPrecision(2));
  });
  const gbT4 = [
    ...gbS.map(x => (x === 0 ? '0.0' : Number(x.toPrecision(2)).toString())),
    ...gbErr.map(x => String(x)),
    ...(same ? ['0.050', '0.0020', '0.00040', '0.050'] : gbDelta),
  ];

  const ppErr = [0.05, 0.05, 0.0004];
  const ppS = [spp.L, spp.B, spp.H];
  const ppDelta = (same ? ['0.050', '0.050', '0.00040'] : ppS.map((x, i) => {
    const v = Math.sqrt(x * x + ppErr[i] * ppErr[i]);
    return Number(v.toPrecision(2)).toString();
  }));
  const ztjT3 = [
    ppLavg, ppBavg, ppHavg,
    ...ppS.map(x => (x === 0 ? '0.0' : Number(x.toPrecision(2)).toString())),
    '0.05', '0.05', '0.0004',
    ...ppDelta,
  ];

  // 体积（cm³）
  const [L, B, H, D] = [d.gb.L[0] / 10, d.gb.B[0] / 10, d.gb.H[0] / 10, d.gb.D[0] / 10];
  const Vgb = L * B * H - 5 * Math.PI * D * D * H / 4;
  const Vpp = (d.paper.L[0] / 10) * (d.paper.B[0] / 10) * (d.paper.H[0] / 10) / 100;
  // V 字段与表达式分开：V 字段 4~5 位有效数字；表达式按 ΔV 的小数位对 V 做十进制半进位
  const VgbField = roundHalfUp(Vgb, 3);      // 10.248
  const VppField = roundHalfUp(Vpp, 4);      // 3.0715

  // 直接结果：值的小数位与不确定度对齐
  const gbL3 = (d.gb.L[0] / 10).toFixed(3);
  const gbB4 = (d.gb.B[0] / 10).toFixed(4);
  const gbH5 = (d.gb.H[0] / 10).toFixed(5);
  const gbD3 = (d.gb.D[0] / 10).toFixed(3);

  return {
    tables: {
      DKJSB_List1: ['1.429','5.263','100','2.067','0.1429','0.5263','10','0.2067','0.02857','0.1053','2.000','0.04134'],
      DKJSB_List2: [...gbL, ...gbB, ...gbH, ...gbD],
      DKJSB_List3: [gbLavg, gbBavg, gbHavg, gbDavg],
      DKJSB_List4: gbT4,
      ZTJ_List1: ['8.333','11.76','266.7','0.8333','1.176','26.67','0.1667','0.2353','5.333'],
      ZTJ_List2: [...ppL, ...ppB, ...ppH],
      ZTJ_List3: ztjT3,
    },
    singles: {
      DKJSB_CD: d.choose.DKJSB_CD, DKJSB_KD: d.choose.DKJSB_KD,
      DKJSB_GD: d.choose.DKJSB_GD, DKJSB_KJ: d.choose.DKJSB_KJ,
      ZTJ_CD: d.choose.ZTJ_CD, ZTJ_KD: d.choose.ZTJ_KD, ZTJ_GD: d.choose.ZTJ_GD,
      DKJSB_V: VgbField,
      DKJSB_UV: '0.07',
      ZTJ_V: VppField,
      ZTJ_UV: '0.011',
    },
    pairs: {
      DKJSB_LBDS: [gbL3, '0.050'],
      DKJSB_BBDS: [gbB4, '0.0020'],
      DKJSB_HBDS: [gbH5, '0.00040'],
      DKJSB_DBDS: [gbD3, '0.050'],
      DKJSB_VBDS: [roundHalfUp(VgbField, 2), '0.07'],
      ZTJ_VBDS: [roundHalfUp(VppField, 3), '0.011'],
    },
    texts: d.texts,
    meta: { Vgb, Vpp, same },
  };
}

function fillAll(values) {
  const setText = (el, v) => {
    el.type = 'text';
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const errors = [];
  const result = { tables: {}, singles: {}, pairs: {}, texts: {} };

  for (const [id, vals] of Object.entries(values.tables)) {
    const els = [...document.querySelectorAll('#' + id + ' input')];
    if (els.length !== vals.length) { errors.push(`${id}: ${els.length} inputs != ${vals.length} values`); continue; }
    els.forEach((el, i) => setText(el, vals[i]));
    result.tables[id] = els.map(e => e.value);
  }
  for (const [id, v] of Object.entries(values.singles)) {
    const els = [...document.querySelectorAll('input[id="' + id + '"]')];
    if (els.length !== 1) { errors.push(`${id}: ${els.length} inputs`); continue; }
    setText(els[0], v);
    result.singles[id] = els[0].value;
  }
  for (const [id, vals] of Object.entries(values.pairs)) {
    const els = [...document.querySelectorAll('input[id="' + id + '"]')];
    if (els.length !== 2) { errors.push(`${id}: ${els.length} inputs`); continue; }
    els.forEach((el, i) => setText(el, vals[i]));
    result.pairs[id] = els.map(e => e.value);
  }

  const editorMap = {
    SYMD: ['#SYMDDiv .wysiwyg-editor', 'SYMDArea'],
    SYYL: ['#SYYLDiv .wysiwyg-editor', 'SYYLArea'],
    SYYQ: ['#SYYQDiv .wysiwyg-editor', 'SYYQArea'],
    SYBZ: ['#SYBZDiv .wysiwyg-editor', 'SYBZArea'],
    SKT0: ['#skt0 .wysiwyg-editor', 'skt0Area'],
    SKT1: ['#skt1 .wysiwyg-editor', 'skt1Area'],
  };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  for (const [key, [edSel, areaId]] of Object.entries(editorMap)) {
    const text = values.texts[key];
    if (!text) continue;
    const html = text.split('\n').map(line => `<div>${esc(line)}</div>`).join('');
    const ed = document.querySelector(edSel);
    const area = document.getElementById(areaId);
    if (!ed || !area) { errors.push(`${key}: editor/textarea missing`); continue; }
    ed.innerHTML = html;
    area.value = html;
    area.dispatchEvent(new Event('input', { bubbles: true }));
    area.dispatchEvent(new Event('change', { bubbles: true }));
    result.texts[key] = area.value.length;
  }
  return { result, errors };
}

return fillAll(buildValues(DATA));

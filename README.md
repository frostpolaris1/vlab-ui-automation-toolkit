# VLab UI 自动化工具链（学习留存版 · 非商用）

[![License: CC BY-NC 4.0](https://img.shields.io/badge/License-CC%20BY--NC%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc/4.0/)

一套面向老式 WPF 虚拟仿真实验客户端的小型、可复用 Windows UI 自动化工具链。
它通过**真实鼠标/键盘输入**（DPI 感知 SendInput）驱动界面，通过 **UI Automation
只读**读取状态，并使用固定的绝对窗口布局，使坐标稳定、可复现。

## 包含内容

- `tools/framework/` —— MAA 风格流水线引擎、控制器、识别、合规白名单、校准锚点与快速填表脚本。
- `tools/workflow/` —— 离线计算 / 字段映射 / 分数估算 / 本地考卷审计工具。
- `tools/skill/` —— 操作型 skill：SKILL.md、references（布局、坑位、交互物理）以及小型输入/UIA 二进制与源码。
- `tools/skill-web-report/` —— 网页报告填写 skill：字段地图、评分迭代，以及浏览器端填表/评分辅助脚本。
- `data/templates/` —— 输入/输出 JSON 模板。
- `docs/` —— 框架 / 运行手册 / 字段地图文档（已脱敏）。

## 不包含内容

- 不包含虚拟仿真实验客户端二进制、仪器 DLL、`.lab` 包、反编译的专有源码、考卷配置或加密密钥。
- 不包含个人数据、平台主机/IP、账号名、截图或日志。

## 一键运行

双击 `启动实验.cmd`（或桌面快捷方式）即可跑完整流程：
启动/复用客户端 → 固定窗口 → 读取真值 → 填 101 个字段 → 校验 → 提交 → 审计 →
导出 `data/round_*_oneclick/export/round_data.xlsx` 与 `report.html`。
`-DoctorOnly` 只检查环境；`-Force` 跳过重复提交确认。每轮还会写出 measurements.csv、
fill_values.csv 和 HTML 报告。

## 布局（固定绝对坐标）

| 窗口 | 位置 |
|---|---|
| 主窗 | (0, 0) |
| 数据表 | (1900, 0) |
| 大视图 | (1900, 1000) |

客户端窗口出现后，在 `tools/framework` 下运行 `python tools/pin_layout.py`，
然后使用 `tools/skill/references/absolute-layout.md` 中的绝对坐标表。

## 合规说明

本工具链只进行真实 UI 操作与官方按钮提交。内存检查（如使用）为只读，仅用于交叉校验。
不注入进程、不写内存、不修改客户端文件、不伪造数据、不重放协议消息。仅在课程/机构允许自动化时使用。

## 许可证

Copyright (c) 2026 vlab-ui-automation-toolkit contributors.
本作品采用 [Creative Commons Attribution-NonCommercial 4.0 International
License（CC BY-NC 4.0）](https://creativecommons.org/licenses/by-nc/4.0/) 授权。
允许在非商业目的下共享、改编并署名；禁止商业使用。详见 [LICENSE](LICENSE)。
虚拟仿真实验客户端、其 DLL、考卷配置、解密密钥与反编译源码不在本仓库中，
其权利归各自所有者。

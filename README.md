# 全球模型工作台（Windows / Mac）

> 最后核查：2026-11-26。安装包能下载，校验码和说明页一致。这次没有重新安装和调用模型，具体哪些模型能用，以你实际看到的为准。

> 全球模型工作台客户端免费下载，先看[使用说明](https://wutuobangai.top/global-workbench.html)；AI 接入到[国内站](https://wutuobangai.com)了解，模型调用按用量计费。

**填入本站 API Key，在已开通的模型之间切换。**

Claude Opus 5 / Sonnet 5、GPT-5.6 Sol / Terra / Luna、Grok 4.6、DeepSeek V4、通义千问 3.5、GLM-5.1、豆包 Seed 2.0、Kimi K2.5、MiniMax M2.7 —— 这些是内置列表中的示例。当前可用模型以联网获取的列表、密钥权限和余额为准；输入框上方可以切换。

> ### ⬇️ 下载（双击就装）
> **[Windows 版](https://cdn.wutuobangai.com/tools/global-workbench/global-model-workbench-windows-happyai-v0.1.1.zip)** · **[Mac 版（苹果芯片 / Intel 通用）](https://cdn.wutuobangai.com/tools/global-workbench/global-model-workbench-mac-happyai-v0.1.1.zip)** · [图文说明](https://wutuobangai.top/global-workbench.html?utm_source=github&utm_medium=readme&utm_campaign=global-workbench-v011) · [Releases](../../releases)
>
> **还没有 Key？** 去 [灵极国内站](https://wutuobangai.com/?utm_source=github&utm_medium=readme&utm_campaign=global-workbench-v011) → 工作台 → API → 新建 Key（ljk_ 开头）。按用量扣灵极币，实际计费以国内站当前说明为准。[充值灵极币](https://wutuobangai.com/subscribe.html?utm_source=github&utm_medium=readme&utm_campaign=global-workbench-v011)
>
> 想用官方 Claude / ChatGPT 会员：[Happy AI 正规充值](https://wutuobangai.top/?utm_source=github&utm_medium=readme&utm_campaign=global-workbench-v011)
>

> 仓库里的 `scripts/setup.sh` 是上游留下的开发脚本，已经停用（运行会提示并直接退出），不是本工作台的安装入口。普通用户请用上面的发布包。

## 三步用上
1. 下载解压，双击安装包（未签名：Windows 点「更多信息 → 仍要运行」；Mac 在「系统设置 → 隐私与安全性」点「仍要打开」）。
2. 去灵极国内站建一个 Key。
3. 打开工作台，在「一键填 Key」框里粘贴，保存，开聊；输入框上方点模型名一键切换。

## 说明
- 按用量扣灵极币，实际计费以国内站当前说明为准；Key 只存在你自己电脑上，别发给别人。
- 由 Happy AI 出品，基于开源项目 [NextChat](https://github.com/ChatGPTNextWeb/NextChat)（MIT）修改，原项目说明见 [docs/upstream](docs/upstream/README.md)，许可证见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)。

# Sillage Research

[English](README.md) · [Français](README.fr.md)

**收费界面组件库的免费开源替代品。** 一百个完整的 SaaS 网站、WebGL 网页、React 组件、特效、CSS 过渡、起步应用，以及供 AI 智能体使用的技能（skills）。全部可以复制：复制代码，或者复制为 Claude Code、Cursor、Codex 准备好的提示词，并自带 MCP 服务器。MIT 许可，没有付费版本。

所有内容都在网站上真实运行（英文和法文）：**[sillageresearch.com/en](https://sillageresearch.com/en/)**

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/pages-still.en.webp">
  <img src="docs/images/pages.en.webp" alt="目录中的十二个网页正在运行：电影镜头、气候观测站、手表、时装屋、汽车、音乐厂牌、展览、投资基金、合成器、建筑师住宅、无人机和数据故事">
</picture>

## 接入智能体

MCP 服务器把整个目录交给 Claude、ChatGPT、Codex 或 Cursor：按需求搜索，阅读说明，拿到代码。无需注册，无需密钥，只读。

```bash
claude mcp add --transport http sillage --scope user https://sillageresearch.com/en/mcp
```

在编辑器中一键添加：[<img src="https://cursor.com/deeplink/mcp-install-dark.svg" alt="添加到 Cursor" height="28">](https://cursor.com/install-mcp?name=sillage&config=eyJ1cmwiOiJodHRwczovL3NpbGxhZ2VyZXNlYXJjaC5jb20vZW4vbWNwIn0%3D) [<img src="https://img.shields.io/badge/VS_Code-Install_Server-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white" alt="安装到 VS Code" height="28">](https://vscode.dev/redirect/mcp/install?name=sillage&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fsillageresearch.com%2Fen%2Fmcp%22%7D)

插件包含同一个服务器，以及一份告诉智能体如何挑选和改造组件的技能。在 Claude Code 中：`/plugin install sillage --marketplace HediBannour/sillage-research`。在 Codex 中：先运行 `codex plugin marketplace add HediBannour/sillage-research`，再运行 `codex plugin add sillage@sillage`。

## 取用一个组件

网站上的每个组件都有自己的页面和可调参数，复制的内容就是屏幕上的当前设置。

1. **Copy Code**：单个 TSX（或 CSS）文件，除 React 和 Tailwind CSS v4 外没有其他依赖。
2. **Copy Prompt**：同一个文件，加上属性、所选设置，以及给智能体的说明。
3. **shadcn 命令行**：让多个组件共用同一套变量，或者安装整套应用：

```bash
npx shadcn@latest add HediBannour/sillage-research/en/border-beam
```

SaaS 网站也一样，例如 `en/saas-estacade`；完整网页例如 `en/page-watch-atelier`。

其中三个网站也是独立的模板仓库，文字集中在一个文件，颜色集中在另一个文件：[SaaS 落地页](https://github.com/HediBannour/saas-landing-page-template)、[AI 网站](https://github.com/HediBannour/ai-website-template)、[开发者工具网站](https://github.com/HediBannour/developer-tool-website-template)。

## 目录

[![目录中的一百个 SaaS 网站](apps/showcase/public/renders/en/wall-saas.webp)](packages/saas-sites/README.en.md)

| 类别 | 数量 | 内容 |
|---|---|---|
| [SaaS 网站](packages/saas-sites/README.en.md) | 100 | 一百个软件公司网站，从首屏到页脚 |
| [未来风格网页](packages/pages/README.en.md) | 24 | 完整的网页，每个都有自己的领域和艺术方向 |
| [网页区块](packages/ui/sections/README.en.md) | 14 | 会响应滚动、悬停和触摸的页面区块 |
| [行动号召](packages/ui/cta/README.en.md) | 6 | 从首屏到页面底部的行动号召 |
| [特效与 3D 着色器](packages/ui/effects/README.en.md) | 32 | 实时计算的光、材质和空间，离开视野时自动暂停 |
| [智能体界面](packages/ui/agent-ui/README.en.md) | 28 | 智能体在做什么、在请求什么、依据来自哪里 |
| [图表与数据](packages/ui/charts/README.en.md) | 22 | 黑色背景上清晰的数字，不依赖图表库 |
| [交互与基础组件](packages/ui/interactions/README.en.md) | 53 | 触摸、鼠标和键盘的日常操作 |
| [CSS 过渡](craft/transitions/README.en.md) | 33 | 纯 CSS，每个过渡一个文件 |
| [UI/UX 演示](packages/demos/README.en.md) | 30 | 可以亲手试用的界面手势，并说明好在哪里 |
| [SaaS 套件](packages/saas-kits/README.en.md) | 7 | 用这些组件搭建的完整应用 |
| [动效与渲染引擎](packages/motion-hub/README.en.md) | 14 | 值得了解的开源引擎，以及什么时候不该用 |
| [技能](en/skills/README.md) | 84 | 供智能体使用的工作方法，每个都附带评估用例 |

组件的说明和代码注释为英文或法文，暂时没有中文版。

## 在本地运行

```bash
pnpm install
pnpm dev:en
```

然后打开 <http://localhost:4175/en/>。需要 Node 22.18 或更高版本，以及 pnpm。

## 参与和联系

[CONTRIBUTING.md](CONTRIBUTING.md)（英文）说明了如何添加组件或技能，以及什么样的提交会被拒绝。问题和想法：[hello@sillageresearch.com](mailto:hello@sillageresearch.com)，或 X 上的 [@BannourHedi](https://x.com/BannourHedi)。

## 同一作者的项目

- [Movepedia](https://github.com/HediBannour/movepedia)：2000 多个 3D 健身动作，可免费用于你的应用。
- [CloneLab](https://github.com/HediBannour/clonelab)：输入一个 HAR 文件，得到 OpenAPI 规范、带类型的客户端和模拟服务器。

## 许可

[MIT](LICENSE)：可以使用、修改，也可以出售用它做出的产品。来自他人的部分列在 [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) 中。

每个 SaaS 网站都参考了所在领域的一个知名网站，并在页面上注明。它只借鉴三条设计原则，不包含对方的代码、文字、标志或图片。其中的名称、客户、价格和评价都是虚构的。提到的品牌属于各自的所有者，与本项目无关。

本页由 AI 翻译，如有出入，以[英文版](README.md)为准；欢迎指正。

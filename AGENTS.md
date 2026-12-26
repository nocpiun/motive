# Motive 仓库规范

## 每次读写代码前必须使用的技能

- 每次阅读、搜索、解释、审查或编写、修改 Motive 代码前，必须使用并严格遵守 [$motive-code-style](.agents/skills/motive-code-style/SKILL.md)。查看 diff、调试、测试、样式和配置同样适用，无需用户点名。若未自动加载，先按链接读取技能全文。
- 涉及 UI 时还必须阅读[组件范式与示例](.agents/skills/motive-code-style/references/ui.md)。Motive 使用 `jsx-dom` 创建真实 DOM，严禁用 React 范式编写组件。
- 代码须便于逐段阅读。长表达式、参数、配置和 JSX 主动拆行，按职责拆分过长的方法，避免把多个操作挤在一起。
- **禁止在用户没有明确要求时修改 lint 配置。** 修复 lint 时改代码，不允许通过忽略、禁用或降级规则规避错误和警告。

## 开发环境

- 使用根目录 `package.json` 的 `packageManager` 指定的 pnpm 版本。Node.js 版本以 `engines` 为准，CI 使用 Node.js 24。
- 在根目录运行 `pnpm install --frozen-lockfile` 安装全部工作区的依赖。使用 `pnpm dev` 启动主应用（5000），使用 `pnpm storybook` 调试通用组件（6006）。
- 工作区由 `pnpm-workspace.yaml` 定义。内部依赖使用 `workspace:*`，依赖变更时同步更新 `pnpm-lock.yaml`。不要提交 `node_modules/`、`build/` 或 `coverage/`。

## 命名与格式

- **源码文件名和目录名统一使用 kebab-case**，例如 `status-bar/`、`status-bar-button.tsx`、`button-group.test.ts` 和 `context-menu.css`。文档、配置、字体和图片等非源码文件名沿用各自的命名方式。
- 重命名时同步更新模块导入、资源路径、测试和文档链接。路径大小写必须与磁盘一致。
- 遵循 `.editorconfig`。使用 UTF-8，每级缩进使用两个空格。
- 使用 TypeScript 和 ES 模块。类型导入使用 `import type` 或行内 `type`。仅主应用使用 `@/` 指向 `apps/app/src/`。包内使用相对路径，跨工作区使用 `@motive/*` 声明的公共入口。
- `core` 与 `physics` 在 Node.js 下运行。`core` 和 `fonts` 不依赖其他内部包，`physics` 只依赖 `core`，`ui` 依赖 `core` 和 `fonts`，Storybook 只引用 `ui`。依赖方向须符合现有 `oxlint.config.ts`。
- 字体文件和字体声明统一放在 `packages/fonts/`。`@motive/ui/style.css` 已引入共享字体，正文使用 `var(--mt-fonts)`，等宽文本使用 `var(--mt-fonts-mono)`。画布从 `@motive/fonts` 导入 KaTeX 字体。
- TSX 使用 `jsx-dom`。样式使用 `.css` 文件，通过 PostCSS 和 `postcss-nested` 处理嵌套规则。
- 主应用文案使用现有国际化机制。增改翻译键时同步维护 `apps/app/src/locales/` 下的语言文件。通用组件通过参数接收文案。

## 验证

- 修改行为时，补充覆盖相关场景的 Vitest 测试。测试文件使用 `*.test.ts` 或 `*.test.tsx`。
- 代码变更后在根目录运行 `pnpm lint --deny-warnings`，解决全仓库所有 lint 错误和警告。运行 `pnpm test` 和 `pnpm build`。构建命令包含 TypeScript 类型检查。需要覆盖率时运行 `pnpm test:coverage`。
- 调整通用组件或示例时，运行 `pnpm build:storybook`。在 `apps/storybook/stories/` 中维护示例，切换示例和更新参数时释放组件与事件监听器。
- 涉及画布显示、指针交互或布局的行为变更时，在浏览器中验证对应操作。jsdom 测试无法验证实际绘制效果。
- 文档使用相对链接。记录可复现的事实、设计依据和验收条件，区分已有行为与计划中的改动。

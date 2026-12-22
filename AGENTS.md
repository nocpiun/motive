# Motive 仓库规范

## 开发环境

- 使用 npm 管理依赖，Node.js 版本以 `package.json` 的 `engines` 为准。CI 使用 Node.js 24。
- 新检出仓库后运行 `npm ci`。使用 `npm run dev` 启动 Vite 开发服务器，默认端口为 5000。
- 依赖变更时同步更新 `package-lock.json`。不要提交 `node_modules/`、`build/` 或 `coverage/`。

## 命名与格式

- **kebab-case 只适用于源码文件名**，例如 `gravity-force.ts`、`button-group.test.ts`、`context-menu.tsx` 和 `context-menu.css`。目录、文档、配置、字体和图片等沿用各自的命名方式。
- 重命名时同步更新模块导入、资源路径、测试和文档链接。路径大小写必须与磁盘一致。
- 遵循 `.editorconfig`。使用 UTF-8，Tab 缩进，显示宽度为 2。YAML 使用两个空格缩进。
- 使用 TypeScript 和 ES 模块。类型导入使用 `import type` 或行内 `type`。跨模块引用可通过 `@/` 指向 `src/`。
- TSX 使用 `jsx-dom`。样式使用 `.css` 文件，通过 PostCSS 和 `postcss-nested` 处理嵌套规则。
- 界面文案使用现有国际化机制。增改翻译键时同步维护 `src/locales/` 下的语言文件。

## 验证

- 修改行为时，补充覆盖相关场景的 Vitest 测试。测试文件使用 `*.test.ts` 或 `*.test.tsx`。
- 代码变更后运行 `npm run lint`、`npm test` 和 `npm run build`。构建命令包含 TypeScript 类型检查。需要覆盖率时运行 `npm run test:coverage`。
- 涉及画布显示、指针交互或布局的行为变更时，在浏览器中验证对应操作。jsdom 测试无法验证实际绘制效果。
- 文档使用相对链接。记录可复现的事实、设计依据和验收条件，区分已有行为与计划中的改动。

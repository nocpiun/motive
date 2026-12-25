# Motive UI 组件写法

## 组件接口与类声明

- 每个组件都必须先定义实例接口 `IFoo`，再声明 `class Foo` 并显式写出 `implements IFoo`。通用组件、主应用组件和模块内部的子组件都要遵守。泛型组件保留对应的类型参数，例如 `implements IForm<T>`。
- 模块依次放置相关类型、`FooOptions`、必要的 `defaultOptions`、`IFoo` 和实现类。`FooOptions` 描述构造时传入的配置。`IFoo` 继承相应的基类接口，声明组件对外提供的属性、方法和事件。普通组件沿用 `IComponent`，表单控件沿用 `IFormControl<V>`。
- 类声明从修饰符到左花括号 `{` 必须写在同一行。泛型参数、`extends` 和 `implements` 再长也不换行。以 [ButtonGroup](../../../../packages/ui/src/button/button-group.tsx) 为例，完整声明为 `export class ButtonGroup extends Component<HTMLDivElement, ButtonGroupOptions> implements IButtonGroup {`。
- 类中将事件源、状态和子控件字段分组，随后是构造、方法、访问器和必要的释放逻辑。相邻的 getter 和 setter 放在一起。

## 从真实 DOM 开始

`tsconfig.base.json` 的 `jsx: "react-jsx"` 选择 JSX 编译方式，`jsxImportSource: "jsx-dom"` 指定运行时。JSX 执行一次就创建节点。修改字段不会自动更新界面。

- 可复用组件用类封装，普通组件继承 `Component<E, O>`，表单控件沿用 `FormControl` 及其契约。以 `new Foo(target, options)` 创建，`target` 接收 `ComponentLike`。子组件同样用实例组合，禁止把 Motive 类写成 `<Button .../>`。
- 禁止 `React.FC`、`ReactNode`、Hooks、Context、`props.children` 插槽、ref 驱动的渲染和依赖 `key` 的列表更新。不要以 `function Foo(props)` 返回 JSX 树充当组件。纯静态片段可用普通小写 DOM 工厂，显式调用并返回实际节点。不得用改名掩盖状态管理或生命周期。
- 在构造函数中创建根节点并传给 `super(element, target, defaultOptions, options)`。基类负责挂载和合并选项。初始化后通过 `this._element`、`this._options` 和保存的子节点引用工作。调用方通过公开方法、属性和 `.element` 使用实例。
- JSX 仅构建原生元素。用 `className` 和明确的 DOM 类型。元素层级、多个子节点和长属性列表分行。短静态条件或初次构造的列表可直接生成节点。复杂循环和回调移出 JSX。保留 `createElement(tagName, target)` 和 Lucide 的 `createElement as createLucide` 各自的用途。
- 状态变化时只同步受影响的 `textContent`、原生属性、`classList`、`dataset` 和 ARIA 状态。保留节点身份、输入焦点和折叠状态。列表项移除时释放它拥有的资源。不要每次变更就重建整棵界面。

## 主应用 UI 的分区注释

本节仅适用于 `apps/app/src/ui/`，不适用于 `packages/ui/` 或 Storybook。

- 构造函数或方法中有多个职责明确的区段时，必须用单行注释标出每个区段，标题按实际职责命名。
- [Panel 构造函数](../../../../apps/app/src/ui/panel/panel.tsx)中的 `// UI` 和 `// Context Menu` 仅为示例。事件绑定、快捷键注册等逻辑若独立成段，也要分别标出，例如 `// Event Listeners`、`// Keyboard Shortcuts`。
- 标题独占一行，与本段代码同级缩进，前后各空一行。`//` 后留一个空格，使用简短的英文名词或名词短语，实词首字母大写，保留缩写的大小写，末尾不加标点。
- 同一区段内的小步骤用空行分隔。职责单一的短方法无需分区。普通说明注释紧贴所解释的代码。

## 事件与生命周期

- 在类内部持有 `_onDidChange` 等 `Emitter<T>`，通过公开 getter 返回 `.event`。使用者订阅 `onDidChange(listener)`，组件内部调用 `.fire(value)`。按钮点击沿用 `onClick`。不要把组件通信改成层层透传回调的 props。
- 区分用户输入、提交和程序赋值。现有表单控件的赋值、重置应静默，用户提交才按契约发出变更事件。检查禁用、只读、重复值和键盘路径。
- 用 `this._register(...)` 登记自己创建的子组件、事件源、订阅和 `listen(...)` 返回值。计时器、观察器、全局监听器和动态替换的子项要有明确清理路径。外部借用的节点和服务由原所有者释放。
- 基类清理足够时不重写 `dispose()`。需要重写时保证可重复调用，并确保调用 `super.dispose()`。依赖当前 DOM 的清理在基类移除节点前完成。跨页面浮层沿用当前 `Provider`、`registerProvider` 的管理方式。

## 示例

下面是包内组件的写法示例。调用方提供已翻译的按钮文案。计数变化只更新输出节点，按钮和订阅在构造时创建一次。

```tsx
import { Emitter, type Event } from "@motive/core";

import { Component, type ComponentLike, type IComponent } from "../ui";
import { Button } from "../button/button";

export interface CounterOptions {
  incrementLabel: string
}

interface ICounter extends IComponent<HTMLDivElement> {
  readonly value: number

  onDidChange: Event<number>
}

export class Counter extends Component<HTMLDivElement, CounterOptions> implements ICounter {
  private readonly _onDidChange = this._register(new Emitter<number>());

  private readonly _output = <output>0</output> as HTMLOutputElement;
  private _value = 0;

  public constructor(target: ComponentLike, options: CounterOptions) {
    super(
      <div className="counter"/> as HTMLDivElement,
      target,
      options
    );

    this._element.append(this._output);

    const button = this._register(new Button(this, {
      text: this._options.incrementLabel
    }));

    this._register(button.onClick(() => this._increment()));
  }

  private _increment(): void {
    this._value++;
    this._output.value = String(this._value);

    this._onDidChange.fire(this._value);
  }

  public get value() {
    return this._value;
  }

  public get onDidChange() {
    return this._onDidChange.event;
  }
}
```

## 样式与验证

- 同组件的样式放在相邻的 `.css`，使用 PostCSS 嵌套、组件根类和有语义的状态类。常规布局交给 CSS，运行时尺寸和坐标按需写入 DOM。先查现有控件与变量，避免另设配色、字号、圆角和视觉变体。
- `--mt-floating-list-*` 只用于 Context Menu 和 Select Menu。Tree 与面板行使用通用控件尺寸和圆角，禁止因尺寸较小就将圆角减半。工作区面板背景沿用 `--mt-panel-bg`。固定总高度有边框时检查 `box-sizing`，避免聚焦或切换状态造成偏移。
- 通用组件通过参数接收文案，主应用负责国际化。新公用组件从 `packages/ui/src/index.ts` 导出。用 Vitest 操作实际 DOM，验证事件次数、状态、可访问名称和销毁后的行为。用现有 Storybook 预览工具展示不同变体并释放资源。布局和绘制按仓库要求在浏览器中验证。

## 对照实现

| 原有模式 | 历史来源 | 现行实现 |
| --- | --- | --- |
| 实例挂载、释放和浮层管理 | `847c80a:src/ui/ui.ts`、`847c80a:src/ui/toast/toastProvider.ts` | [Component](../../../../packages/ui/src/ui.ts)、[Provider](../../../../packages/ui/src/provider.tsx) |
| 子组件和事件 | `6457761:src/ui/button/buttonGroup.tsx`、`6457761:src/ui/toggle/toggle.tsx` | [ButtonGroup](../../../../packages/ui/src/button/button-group.tsx)、[Toggle](../../../../packages/ui/src/toggle/toggle.tsx) |
| 动态表单和控件 | `279389d:src/ui/form/form.tsx`、`6457761:src/ui/form/control.ts` | [Form](../../../../packages/ui/src/form/form.tsx)、[FormControl](../../../../packages/ui/src/form/control.ts) |
| 组装和交互 | `4cb526a:src/ui/panel/panel.tsx`、`847c80a:src/ui/toast/toast.tsx` | [Panel](../../../../apps/app/src/ui/panel/panel.tsx)、[Toast](../../../../packages/ui/src/toast/toast.tsx) |

# antdv-next 1.7.1 → 1.9.0 升级审核

项目通过 `pnpm-lock.yaml` 将 antdv-next 从 1.7.1 升级至 1.9.0。以下按[官方更新日志](https://www.antdv-next.cn/components/changelog-cn#v1-9-0)梳理本项目的适配点和回归场景。

本次迁移涉及原生 Form、受控控件、日期清空按钮和组件弃用属性。SchemaForm 继续使用 TanStack Form，表格继续使用 VXE。

## 逐版核对

| 版本 | 上游变化 | 本项目处理 |
| --- | --- | --- |
| [1.8.0](https://www.antdv-next.cn/components/changelog-cn#v1-8-0) | Form 开始执行 `preserve`、`clearOnDestroy`。选择和日期控件合并 `allowClear` 配置。废弃 `labelAlign` 的左右值及 `suffixIcon` | 对照原生表单实验的卸载行为。业务表单未显式配置这两个销毁选项，未命中旧对齐和后缀写法。保留 Select 的按标签搜索封装，检查全局可清空、局部禁用和对象配置。 |
| [1.8.1](https://www.antdv-next.cn/components/changelog-cn#v1-8-1) | 日期和时间面板底部换成原生按钮，移除 `.ant-picker-now-btn`，旧 `components.button` 废弃 | 未找到旧选择器或按钮覆盖。复杂表单的定时发布使用 `show-time`，验证 Tab、此刻及确认不会误提交。 |
| [1.8.2](https://www.antdv-next.cn/components/changelog-cn#v1-8-2) | Watermark、QRCode、Upload 继承更多全局配置，水印移除事件和上传图标点击修正 | [App.vue](../src/App.vue) 未配置这三类全局默认值。检查全局水印显隐、二维码展示，以及文件类型限制与操作按钮单次触发。 |
| [1.8.3](https://www.antdv-next.cn/components/changelog-cn#v1-8-3) | Form 嵌套写值深合并，按父路径读取时考虑已注册字段。Select.Option 恢复渲染，受控 Upload 同步回调修正，静态弹层优先采用 `holderRender` | 核对通知筛选、二维码和漫游示例的子选项。检查上传进度及成功/失败状态。切换主题和语言后打开 message、notification、Modal.confirm。未使用旧 `badgeRef`。 |
| [1.8.4](https://www.antdv-next.cn/components/changelog-cn#v1-8-4) | 多选 DatePicker 关闭时才提交，若需即时反馈应监听 `calendarChange`。Menu、Select 等根节点开始应用父级 scoped 样式。Radio.Group、Checkbox.Group、Splitter 和 Upload 调整事件派发 | 项目动态日期范围使用 RangePicker，未发现依赖多选日期逐次提交的页面。检查侧栏折叠、图标分页、分割拖动、上传预览及表单选项组单次更新。 |
| [1.8.5](https://www.antdv-next.cn/components/changelog-cn#v1-8-5) | 修正日期与时间子路径导出、ColorPicker 预设与格式切换、Steps 的 change、全局图标前缀 | 当前动态导入可构建。设置抽屉与颜色示例需检查预设、切换格式和重置。分步表单由上一步、下一步按钮控制，未给 Steps 绑定 change。未配置自定义图标前缀。 |
| [1.8.6](https://www.antdv-next.cn/components/changelog-cn#v1-8-6) | RangePicker 输入后失焦提交，blur 去重。移除 Image 的 fallback 插槽，Emits 改类型别名。调整 Upload 单文件替换、Modal 取消和 Table 特殊列插槽 | 手输日期后按 Tab 或点击查询，检查提交区间、非法日期回退和清空。验证头像替换和取消确认框。未命中 Image 旧插槽及 Emits 声明合并。业务表格采用 VXE，Ant Table 的勾选列规则不适用。 |
| [1.8.7](https://www.antdv-next.cn/components/changelog-cn#v1-8-7) | TreeSelect 严格勾选保留半选值。Menu 减少重渲染，窄容器弹层重新定位，Slider 按 range 收窄类型 | 角色权限使用 `treeCheckable` 和 `SHOW_PARENT`，没有启用 `treeCheckStrictly`。保留现有 ID 数组，核对父子选择、清除、回填。检查语言切换后的菜单和窄屏弹层。 |
| [1.9.0](https://www.antdv-next.cn/components/changelog-cn#v1-9-0) | 原生 Form 程序赋值不再自动校验，写入事件参数改变。Slider、Cascader、TreeSelect、ColorPicker 严格跟随绑定值，多类控件先更新模型再触发 change。message 参数类型收紧 | 按下节区分原生 Form 与 SchemaForm。检查设置抽屉、角色权限、水印滑块以及开关是否及时回写。类型检查通过。未配置全局 Tag 关闭按钮，未使用 Ant Table 的 `showExpandAll`。 |

### 已包含在基线的两个版本

- [1.7.0](https://www.antdv-next.cn/components/changelog-cn#v1-7-0) 将 Alert 专用圆角改为 `containerBorderRadius`，移除 Slider 的 `afterChange`。项目未使用这两个旧入口。
- [1.7.1](https://www.antdv-next.cn/components/changelog-cn#v1-7-1) 调整分页焦点、清空按钮、动态 FormItem 注册及卸载清理。[图标选择器](../src/components/IconPicker/index.vue)使用自定义页码文本，可复测键盘翻页。这些变化在升级前的 1.7.1 中已生效。

## 适配说明

1. [原生 Form 实验](../src/labs/form-engine/experiments.ts) 分别用 `getFieldsValue()` 和 `getFieldsValue(true)` 检查已注册的字段和完整模型。字段卸载后，默认保留的值仍在完整模型中。显式关闭 `preserve` 会删除值，开启 `clearOnDestroy` 会在表单卸载时清空模型。
2. 异步校验仅对最新结果派发 `validate`。两项 `input-race` 实验在旧任务返回后检查通知次数与最终错误，覆盖旧失败和旧成功晚于新请求的情况。
3. **原生业务表单**。[复杂表单](../src/views/examples/scaffold/complex-form/index.vue) 在步骤切换和提交时显式调用 `validateFields`，用 `setFields` 写入服务端错误。1.9.0 保留显式传入的 `errors`，此处无需追加校验。回归时让项目名包含 `fail`，确认回到第一步并显示错误，再更正重试。若新增依赖程序写值后即时校验的逻辑，显式校验对应字段。读取完整 `fieldsChange` 结果用第二参数。
4. **SchemaForm 与 VXE**。[渲染层](../src/libs/form/core/render.ts) 使用 `onUpdate:${model}` 回写，模型映射见 [controls.ts](../src/libs/form/controls.ts)。[运行时](../src/libs/form/core/runtime.ts) 使用 TanStack Form，保留现有 `shouldValidate` 语义。[表格编辑器](../src/adapters/table-renderers.ts) 已按 `checked` 或 `value` 回写。权限页面的 `values-change` 来自 SchemaFormModal，无需套用原生 Form 的事件参数。
5. [全局包装器](../src/components/Global/defaultComponentProps.ts) 对 Select、DatePicker 和 RangePicker 同时识别 `allowClear` 和 `allow-clear`。局部显式传入 `false` 可禁用清空，传对象可定制按钮。全局包装器、SchemaForm 和 VXE 保留 `optionFilterProp`，默认按标签搜索。
6. **受控组件**。[设置抽屉](../src/components/Layout/SettingsDrawer.vue) 通过双向绑定和变更参数更新颜色，[水印](../src/views/examples/watermark/index.vue) 在 change 中更新 store，均符合新契约。检查拖动、重置及再次打开后的显示值。[角色权限树](../src/views/system/role/index.vue) 需验证提交的权限 ID 和重新打开后的勾选状态一致。[ProUpload](../src/components/Pro/ProUpload/index.vue) 和[上传示例](../src/views/examples/scaffold/upload-system/index.vue) 需覆盖失败重试、预览、删除和单文件替换。
7. Modal 用 `mask.closable` 控制遮罩关闭行为，用 `mask.enabled` 控制是否显示遮罩。Alert 的标题属性和插槽统一为 `title`。Divider 和 Space 使用 `orientation` 指定方向，Divider 的标题位置由 `titlePlacement` 设置。

## 版本与验证入口

项目与独立 Form、Table 的依赖说明均使用 antdv-next 1.9.0。图标库为 `@antdv-next/icons 1.1.2`，自动导入解析器为 `@antdv-next/auto-import-resolver 1.2.0`。

运行 `pnpm run check:ci` 检查应用。表单和表格实验的构建顺序、Chrome 100 路径及双账号命令见[专项脚本说明](../scripts/README.md)。原生 Form 实验单独记录跨字段自动联动、提交期间修改数据、并发 `validateOnly` 和仅读取警告四项能力差异。

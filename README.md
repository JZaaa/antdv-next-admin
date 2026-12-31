# Antdv Next Admin

一个基于 Vue 3.5、TypeScript 6、Vite 8 和 antdv-next 的现代化中后台前端脚手架，内置 RBAC 权限、动态路由、主题系统、国际化、Mock 数据、Pro 组件和常见业务示例。

[![Vue](https://img.shields.io/badge/Vue-3.5-brightgreen.svg)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-purple.svg)](https://vite.dev/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## 预览

在线体验: [https://jzaaa.github.io/antdv-next-admin](https://jzaaa.github.io/antdv-next-admin)

![系统截图](docs/images/screenshot.png)

默认账号:

```text
管理员: admin / 123456
普通用户: user / 123456
```

## 快速开始

使用 Node.js 22.13+ 和 pnpm。项目在 `package.json` 的 `packageManager` 字段中指定 pnpm 版本，依赖版本以 `pnpm-lock.yaml` 为准。

```bash
pnpm install --frozen-lockfile
pnpm run dev
```

开发服务默认运行在 `http://localhost:3000`。

开发模式下，动态图标分组与页面直接引入的图标统一复用 `@antdv-next/icons` 预构建总入口，避免同时预构建全量单图标入口而产生数百个模块请求。完整图标选择器仍可使用，生产环境继续按分组引入单图标。更新后如需强制刷新旧预构建缓存，可运行 `pnpm run dev --force`；该优化主要减少开发请求数，不代表图标资源体积同比减少。

常用验证命令:

```bash
pnpm run lint             # oxlint src mock
pnpm run format:check     # oxfmt --check src mock
pnpm run type-check       # 检查 Vue 应用和 Node 构建配置
pnpm run test:unit:run    # Vitest one-shot
pnpm run build            # 仅生产构建
pnpm run build:demo       # 在线 Demo 构建，启用浏览器端 Mock
pnpm run build:check      # 类型检查 + 生产构建
pnpm run build:demo:check # 类型检查 + 在线 Demo 构建
pnpm run preview          # 预览生产构建
pnpm run check:compat     # Chrome 100 配置与源码规则检查
pnpm run check:compat:dist # 检查构建后的静态 CSS（需先构建）
pnpm run check:ci         # 完整 CI 检查，含生产和 Demo 构建
```

发布或提交前建议执行:

```bash
pnpm run lint && pnpm run format:check && pnpm run type-check && pnpm run test:unit:run && pnpm run build:check
```

Chrome 100 防回归检查已接入 Build 和 Pages 工作流，使用 `pnpm install --frozen-lockfile` 安装依赖。完整检查可运行 `pnpm run check:ci`，最后生成 Demo 产物。规则范围、兼容例外和发布注意事项见 [Chrome 100 自动检查](docs/chrome-100-ci.md)。

## 部署路径与路由模式

在 `.env` 中配置默认部署路径和路由模式，也可在 `.env.development`、`.env.production` 或 `.env.demo` 中覆盖：

```dotenv
# 部署到域名根目录；子目录部署时改为 /admin/ 等路径，保留首尾斜杠
VITE_BASE=/
# 支持 history 和 hash，默认 history
VITE_ROUTER_HISTORY=history
```

例如部署到 `https://example.com/admin/`，配置 `VITE_BASE=/admin/`。使用 `history` 时，登录地址为 `/admin/login`，服务器需要将前端路由回退到 `/admin/index.html`；使用 `hash` 时，登录地址为 `/admin/#/login`，无需配置前端路由回退。

修改环境变量后需重启开发服务，或重新构建并部署。路由基路径和静态资源路径均跟随 Vite 最终解析的 `base`；构建命令中的 `--base` 仍可覆盖 `VITE_BASE`。`VITE_API_BASE_URL` 独立控制后端接口地址。

## 构建预压缩

在 `.env` 或对应环境文件中设置 `VITE_COMPRESS`，重新构建后生效：

| 配置 | 生成的额外文件 |
| --- | --- |
| `VITE_COMPRESS=false` 或留空 | 关闭预压缩（默认） |
| `VITE_COMPRESS=gzip` | `.gz` |
| `VITE_COMPRESS=brotli` | `.br` |
| `VITE_COMPRESS=gzip,brotli` | 同时生成 `.gz` 和 `.br` |

仅构建时执行，生产和 Demo 构建均支持。原文件始终保留；处理最终输出目录中的 HTML、JS、MJS、CSS、JSON、SVG、TXT、XML（包含 `public` 复制的文件），跳过小于 1 KB 或压缩后没有变小的文件。gzip 等级为 9，Brotli 等级为 6；配置中的算法可以用逗号分隔并带空格，重复项会去重，不支持的值会使构建报错。

预压缩将压缩计算提前到构建阶段，增加构建耗时和部署体积，减少服务器在线压缩的开销。服务器/CDN 必须支持按客户端的 `Accept-Encoding` 选择文件并返回正确的 `Content-Encoding`，资源引用仍使用原始 URL。

Nginx 已安装相应模块时，可在 `http`、`server` 或 `location` 中配置：

```nginx
gzip_static on; # 使用已有 .gz，需要 http_gzip_static 模块
gzip_vary on;   # 按 Accept-Encoding 区分缓存
# brotli_static on; # 使用已有 .br，仅在已加载 Brotli 静态模块时启用
```

`gzip on` 控制动态压缩，不会自动读取构建生成的 `.gz`；可按需与 `gzip_static` 配合使用。部署时需同步上传原文件及其压缩版本。若托管平台不识别这些文件，开启预压缩不会改善实际传输。Vite 日志里的 `gzip: xx kB` 只是体积报告，不能据此判断预压缩或线上压缩是否启用。

## 技术栈

- 核心框架: Vue 3.5、TypeScript 6、Vite 8、Pinia 3、Vue Router 5、vue-i18n 11
- UI 与图标: antdv-next、@antdv-next/icons、Iconify
- 样式体系: CSS Variables、Tailwind CSS 3.4、SCSS
- 数据与 Mock: Axios、vite-plugin-mock-dev-server、@faker-js/faker
- 编辑器: TipTap、Milkdown、CodeMirror
- 图表: ECharts、vue-echarts
- 工程化: vue-tsc、Vitest、oxlint、oxfmt

## 架构概览

核心执行链路:

```text
src/main.ts
  -> 注册 Pinia / Router / i18n / directives / 全局组件默认属性

src/router/routes.ts
  -> staticRoutes / basicRoutes / asyncRoutes

src/router/guards.ts
  -> 登录态校验 / 动态路由注入 / 字典预加载 / Tabs 初始化

src/stores/permission.ts
  -> 根据角色与权限过滤 asyncRoutes 并生成菜单

src/utils/request.ts
  -> Axios 封装 / Token 注入 / 401 refresh / 错误跳转
```

关键目录:

```text
src/api/                  # 业务 API 封装
src/assets/styles/        # 全局样式、主题变量、动画、Tailwind 入口
src/components/Layout/    # 后台主布局、菜单、顶部栏、Tabs、设置抽屉
src/components/Pro/       # 配置化 Pro 组件
src/components/Captcha/   # 滑块、旋转、拼图、点选验证码统一导出
src/composables/          # 权限、水印、全屏等组合式函数
src/constants/            # 权限码等常量
src/directives/           # 自定义指令，包括 v-permission
src/locales/              # zh-CN / en-US 国际化资源
src/router/               # 路由表、守卫、权限过滤工具
src/stores/               # 按领域拆分的 Pinia stores
src/types/                # API、路由、Pro 组件等共享类型
src/utils/                # 请求、存储、i18n、图标等工具
src/views/                # 页面与示例
mock/data/                # Mock 数据源
mock/handlers/            # Mock 接口处理器
tests/unit/               # Vitest 单元测试
tests/e2e/                # Playwright starter，依赖未安装
```

## 功能矩阵

| 能力      | 说明                                                                                                                 |
| --------- | -------------------------------------------------------------------------------------------------------------------- |
| 权限系统  | RBAC、动态路由、按钮权限、`v-permission` 指令、`usePermission()` 组合式函数、`PermissionButton` 组件                 |
| 路由系统  | 静态路由、基础登录路由、权限动态路由、404 动态路由恢复                                                               |
| 布局系统  | 垂直/水平布局、响应式侧边栏、面包屑、多标签页、右键菜单、全局搜索                                                    |
| 主题系统  | 亮色、暗色、跟随系统、6 种主题色、灰色模式、色弱模式、CSS Variables 驱动                                             |
| 国际化    | 支持 `zh-CN`、`en-US`，非默认语言按需异步加载                                                                        |
| Mock 数据 | 覆盖认证、用户、角色、权限、部门、字典、配置、文件、日志、Dashboard 等模块                                           |
| 内容编辑  | TipTap 富文本、Milkdown Markdown、CodeMirror 代码编辑器                                                              |
| 示例体系  | VXE Table、复杂表单、主从表、虚拟表格、JSON 输入、i18n 输入、高级筛选、导入导出、请求鉴权、RBAC、可观测性、测试示例等 |
| 工程质量  | strict TypeScript、Vitest、oxlint、oxfmt、vue-tsc、生产构建检查                                                      |

## Pro 组件

`src/components/Pro/` 提供以下配置化组件:

| 组件            | 定位                                                                           |
| --------------- | ------------------------------------------------------------------------------ |
| ProModal        | 增强弹窗，支持拖拽、全屏和表单集成                                             |
| ProDescriptions | 配置化描述列表                                                                 |
| ProDetail       | 详情页布局和 Tabs                                                              |
| ProChart        | ECharts 图表封装                                                               |
| ProStatCard     | 统计卡片                                                                       |
| ProStepForm     | 分步表单                                                                       |
| ProSplitLayout  | 分栏布局                                                                       |
| ProUpload       | 上传组件封装                                                                   |
| ProStatus       | dot/tag/badge 状态展示                                                         |
| ProCodeEditor   | CodeMirror 代码编辑器                                                          |

## 表单、表格与值展示

业务表单使用 [SchemaForm](src/libs/form/README.md)，通过 `@/adapters/form` 的 `useSchemaForm` 接入项目国际化，支持网格布局、校验、联动和自定义控件。通用表单弹窗使用 `src/components/SchemaFormModal/index.vue`，基于 ProModal 和 SchemaForm 组合实现。

业务表格使用 [VXE Table](src/libs/table/README.md)，通过 `@/adapters/table` 的 `useVxeGrid` 接入 SchemaForm、中英文和主题。搜索条件使用 `formOptions.schema`，列定义使用原生 VXE 的 `field`；默认查询结果结构为 `{ items, total }`。

下面的示例复用项目已有用户接口，将分页结果转换为表格查询结果：

```vue
<template>
  <Grid />
</template>

<script setup lang="ts">
import type { User } from '@/types/auth';

import { useVxeGrid } from '@/adapters/table';
import { getUserList } from '@/api/user';

interface UserSearch {
  username?: string;
}

const [Grid] = useVxeGrid<User, UserSearch>({
  formOptions: {
    schema: [{ fieldName: 'username', component: 'Input', label: '用户名' }],
  },
  gridOptions: {
    columns: [
      { field: 'username', title: '用户名', minWidth: 160 },
      { field: 'email', title: '邮箱', minWidth: 220 },
    ],
    rowConfig: { keyField: 'id' },
    pagerConfig: { pageSize: 20 },
    toolbarConfig: { refresh: true, search: true },
    proxyConfig: {
      ajax: {
        async query({ page }, search: UserSearch) {
          const response = await getUserList({
            current: page.currentPage,
            pageSize: page.pageSize,
            username: search.username?.trim() || undefined,
          });
          return { items: response.data.list, total: response.data.total };
        },
      },
    },
  },
});
</script>
```

表格默认配置位于 `src/adapters/table.ts`。完整示例入口为 `/examples/vxe-table`；高阶业务示例沿用 `/examples/pro-table-advanced` 地址，内部同样使用 VXE Table。

通用字段展示使用 [ValueDisplay](src/components/ValueDisplay/README.md)，支持日期、金额、状态、空值和复制。`ProDescriptions` 已复用该组件；VXE 列可配置 `cellRender: { name: 'CellValue', props: { type: 'money' } }`，也可通过单元格插槽使用。`CellValue` 的嵌套字段、复制与导出示例位于 `/examples/vxe-table`。

## 权限用法

权限码集中维护在 `src/constants/permissions.ts`，路由 `meta.requiredPermissions`、按钮权限和业务判断应优先复用常量，避免散落字符串。

模板指令:

```vue
<a-button v-permission="'user.create'">创建用户</a-button>
<a-button v-permission="['user.edit', 'user.delete']">操作</a-button>
<a-button v-permission.all="['user.edit', 'user.approve']">审批</a-button>
```

组合式函数:

```ts
const { can, canAll, hasRole } = usePermission();

if (can('user.create')) {
  // 有创建权限
}

if (canAll(['user.edit', 'user.approve'])) {
  // 同时拥有编辑和审批权限
}

if (hasRole('admin')) {
  // 管理员角色
}
```

组件方式:

```vue
<PermissionButton permission="user.create">
  <a-button>创建用户</a-button>
</PermissionButton>
```

## 路由标题

`meta.title` 默认原样显示：`{ title: 'abc' }` 显示 `abc`，即使存在同名翻译键也不会自动翻译。需要国际化时，从 `@/locales` 导入 `$t` 并显式写为 `{ title: $t('menu.dashboard') }`，该写法在配置求值时确定文案；若需随语言切换更新，使用 `{ get title() { return $t('menu.dashboard'); } }`（框架内置路由采用此写法）。菜单、面包屑、标签页和浏览器标题直接使用求值后的文案，后端下发的标题也按原文显示。

## 环境变量与后端接入

项目名称统一通过 `VITE_APP_TITLE` 配置，用于登录页（含移动端与页脚）、侧栏与横向布局、加载页及浏览器标题。修改 `.env*` 后需重启开发服务，生产环境需重新构建。

缓存通过 `VITE_APP_NAMESPACE` 隔离项目，并自动加入应用版本、运行模式及 `VITE_APP_CACHE_VERSION`。配置方式、升级行为和业务使用示例见 [缓存与多项目隔离](docs/cache-storage.md)。

认证协议在 `src/settings.ts` 的 `auth` 中配置，不参与缓存。支持 `enableRefreshToken` 切换单／双令牌，以及后端令牌字段、刷新请求和认证头映射，详见 [认证协议配置](docs/auth-configuration.md)。

开发环境默认启用 Vite Mock 服务:

```bash
VITE_USE_MOCK=true
VITE_API_BASE_URL=/api
```

真实生产构建默认关闭 Mock。发布真实项目时，请将 `.env.production` 中的 API 地址替换为你的后端服务:

```bash
VITE_USE_MOCK=false
VITE_DEMO_MODE=false
VITE_API_BASE_URL=https://your-api-domain.com/api
```

在线 Demo 使用独立的 `.env.demo`，通过浏览器端 Mock 支持 GitHub Pages 等纯静态托管:

```bash
VITE_USE_MOCK=true
VITE_DEMO_MODE=true
VITE_API_BASE_URL=/api
```

真实生产发布使用 `pnpm run build`；在线 Demo 发布使用 `pnpm run build:demo`。不要将 `.env.demo` 作为真实项目的生产配置。

接口响应建议遵循:

```ts
interface ApiResponse<T> {
  code: number;
  data: T;
  message: string;
}
```

`src/utils/request.ts` 的 Axios 响应拦截器会返回 `response.data`，并将 `{ code !== 200 }` 视为错误。业务 API 方法应按调用方实际消费的数据结构声明类型。

## Mock 数据

开发环境通过 `vite-plugin-mock-dev-server` 提供 `/api` 前缀的 Mock 接口。在线 Demo 模式由 `VITE_DEMO_MODE=true` 启用浏览器端 Mock，并兜底拦截未显式覆盖的 `/api/*` 请求，避免 GitHub Pages 等静态站点请求不存在的后端接口。

已覆盖模块:

- 认证: `/api/auth/login`、`/api/auth/logout`、`/api/auth/info`、`/api/auth/refresh`
- 用户: `/api/users`、`/api/users/:id`、`/api/users/batch`、`/api/users/change-password`
- 角色: `/api/roles`
- 权限: `/api/permissions`、`/api/permissions/tree`、`/api/permissions/user`
- 部门: `/api/dept/tree`、`/api/dept/list`、`/api/dept`
- 字典: `/api/dict/types`、`/api/dict/type/list`、`/api/dict/data/list`、`/api/dict/data/:typeCode`
- 配置: `/api/config/list`、`/api/config/key/:key`、`/api/config`
- 文件: `/api/file/list`、`/api/file/:id`、`/api/file/upload`
- 日志: `/api/log/operation/list`、`/api/log/login/list`
- Dashboard: `/api/dashboard/stats`、`/api/dashboard/sales-trend`、`/api/dashboard/user-distribution`、`/api/dashboard/activities`、`/api/dashboard/chart-data`

新增 Mock 接口时通常需要同时新增:

```text
mock/data/[entity].data.ts
mock/handlers/[entity].mock.ts
src/api/[entity].ts
src/types/[entity].ts
```

## 测试

单元测试使用 Vitest，配置在 `vitest.config.ts`:

```bash
pnpm run test:unit       # watch mode
pnpm run test:unit:run   # one-shot
```

当前单测覆盖认证与路由权限、VXE Table 查询代理与状态、表单行为、ValueDisplay 格式化与复制、关键词搜索等逻辑。

`tests/e2e/*.spec.ts` 是 Playwright starter，当前项目未安装 Playwright 依赖；如需启用 E2E，需要先补齐依赖、脚本和运行环境。

## 子路径部署

框架默认部署在根路径 "/"。部署到子路径（例如 "/bs/"）时，将 Vite 的 `base` 配置为该路径，或通过 `pnpm run build --base=/bs/` 在流水线构建时指定。使用以 "/" 开头、以 "/" 结尾的绝对路径前缀，确保 History 路由与嵌套路由刷新正确定位应用。

Vue 组件中的 Logo 通过 `APP_LOGO_URL` 读取 `import.meta.env.BASE_URL`。入口 `index.html` 的图片和 favicon 使用 `/logo.png`，由 Vite 的 HTML 资源处理自动添加部署前缀，不再手动拼接 `%BASE_URL%`，避免开发服务生成重复前缀。静态 `404.html` 的回跳地址由构建插件注入相同前缀。Vue 模板中的 public 资源引用仍需显式使用部署前缀。

`VITE_API_BASE_URL` 单独控制接口地址，不控制页面、Logo 或路由前缀。按网关实际配置设置，例如页面使用 "/bs/"，接口可以使用 "/bs/api" 或独立的代理前缀。内置开发 Mock 仍使用 "/api"。

服务器需将该前缀下的静态资源映射到构建产物，并将页面路由回退到该前缀的 `index.html`；API 代理应优先匹配。`404.html` 是静态托管的备用回跳页，不能替代 Nginx 的 History 路由配置。构建后修改容器环境变量不会改变已打包的页面前缀或接口地址。

## 开发约定

- TypeScript 开启 `strict`、`noUnusedLocals` 和 `noUnusedParameters`，不要用无意义的死参数或类型压制掩盖问题。
- 路径别名 `@/` 指向 `src/`。
- 可复用 Vue 组件使用 PascalCase 文件名；路由页面按目录组织，入口通常为 `index.vue`。
- Vue 组件使用 Composition API 和 `<script setup lang="ts">`。
- Pinia Store 使用 setup 语法，并按领域拆分。
- 主题相关样式优先使用 `src/assets/styles/variables.css` 中的 CSS Variables；SCSS 和 Tailwind 可用于局部样式与工具类。
- Antdv 组件通过 `unplugin-vue-components` 和 `AntdvNextResolver` 自动导入，但 `Select`、`DatePicker`、`DateRangePicker` 被排除，相关封装或使用需注意显式处理。
- 全局默认组件属性在 `src/components/Global/defaultComponentProps.ts` 注册，修改基础表单控件行为前应先检查这里。
- 登录态、语言、主题、Tabs 等状态会持久化到 localStorage；调试权限、路由或菜单问题时可清理本地存储后重新登录。
- 修改 `asyncRoutes`、权限码或角色权限后，建议退出登录或刷新会话再验证，避免旧的动态路由和 Tabs 缓存影响判断。

## 模块划分

- 组织管理: 部门、用户、角色、权限
- 系统管理: 配置、字典、文件、日志
- 示例中心: 快速开始、表单输入、内容编辑、基础交互、业务脚手架、安全工程、集成导航、异常页


## 致谢

- [Vue 3](https://vuejs.org/)
- [Vite](https://vite.dev/)
- [Ant Design Vue](https://antdv.com/)
- [Antdv Next](https://github.com/antdv-next/antdv-next)
- [vue-vben-admin](https://github.com/vbenjs/vue-vben-admin)
- [Ant Design Pro Vue](https://pro.antdv.com/)

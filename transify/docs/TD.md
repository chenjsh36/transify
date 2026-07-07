# Transify Codex Skill 技术方案

## 背景

`transify-vscode-extension` 里已经沉淀了多条有价值的 Transify 工作流：

- 从项目配置中发现 translator resources 和 UTM collections。
- 从 Transify resource API 和 UTM CDN 拉取翻译。
- 按 key 或翻译内容搜索。
- 新增或更新 Transify key。
- 生成 plural key 变体。
- 将新增或更新的 key 同步到 Google Sheets。
- 跨语言检查翻译完成状态。
- 维护本地 `.transify-v2` 翻译缓存。

这些能力当前被包在 VS Code 插件 UI 里。本文目标是把其中可复用的平台操作抽取成 Codex skill，让 Codex 可以直接调用，不依赖 VS Code command、webview 或插件 settings。

## 目标

创建一个 `transify-agent` Codex skill，让 Codex 可以通过自然语言完成 Transify 相关任务：

- 搜索项目中的翻译 key。
- 新增或更新翻译 key。
- 从 JSON 批量新增 key。
- 生成并新增 plural keys。
- 从本地仓库配置中发现 Transify resources。
- 拉取并缓存 resources 和 UTM collections 的翻译。
- 读取和更新翻译流程使用的 Google Sheets。
- 检查需求 key 的翻译完成状态。
- 输出缺失 key、缺失翻译、Sheet 同步结果等可行动报告。
- 首次需要实时查询但没有 Transify token 时，引导用户提供 token，并默认保存到全局配置，后续 workspace 可复用。

该 skill 应可跨项目使用，不绑定 `transify-vscode-extension` 仓库。

## 非目标

- 不迁移 VS Code sidebar UI。
- 不迁移 hover provider 行为。
- 不依赖 VS Code settings、`vscode.SecretStorage` 或 webview postMessage。
- 不要求安装原 VS Code 插件。
- 不实现完整 Transify 平台客户端，只覆盖当前高频工作流。
- 不在用户意图不明确时静默写入 Transify 或 Google Sheets。

## Skill 命名

确认使用目录名：

```text
transify-agent
```

原因：

- 比 `transify` 更明确地表达这是面向 Codex/Agent 的独立能力。
- 与原 VS Code 插件形成边界，避免误解为插件内部目录。
- 覆盖搜索、新增、同步、状态检查等多种工作流。

## 预期用户请求

以下请求应触发该 skill：

- “用 transify 查一下 `sl_product_name`。”
- “扫描这个仓库，告诉我它用了哪些 Transify resources。”
- “把这些 i18n keys 加到 resource 996。”
- “批量把这个 JSON 加到 Transify，并同步到当前 Jira 的 Sheet。”
- “检查 `SPSL-12345` 这个 Sheet 里哪些语言还没翻译。”
- “刷新当前项目的 Transify 本地缓存。”
- “找出这个代码库里 Transify 不存在的 i18n keys。”

## 建议 Skill 结构

```text
transify-agent/
├── SKILL.md
├── agents/
│   └── openai.yaml
├── scripts/
│   ├── transify_cli.mjs
│   └── lib/
│       ├── config_discovery.mjs
│       ├── transify_api.mjs
│       ├── utm_api.mjs
│       ├── google_sheets.mjs
│       ├── local_cache.mjs
│       ├── key_scan.mjs
│       └── report.mjs
└── references/
    ├── translator-config.md
    ├── transify-api.md
    ├── utm-migration.md
    ├── google-sheet-format.md
    └── credential-model.md
```

`SKILL.md` 保持精简。详细 API 契约、配置示例和 Sheet 列规则放到 `references/` 中。

## 能力设计

### 1. 配置发现

从目标仓库中发现 Transify 项目配置。

输入：

- `--cwd <repo>`
- 可选 `--resource-project-map <json-or-path>`

搜索模式：

- `**/config/.remote-config.json`
- `**/module.json`
- `**/localization/tsp/config.js`

忽略目录：

- `node_modules`
- `host`
- 生成产物目录

输出：

```json
{
  "configs": [
    {
      "path": "module-a/module.json",
      "resources": ["996"],
      "lazyResources": [],
      "collections": [],
      "lazyCollections": [],
      "utmCollections": ["1452"],
      "utmLazyCollections": []
    }
  ],
  "fallbackResources": ["996"]
}
```

规则：

- UTM 迁移期内，将 legacy `collections` 当作 UTM collection IDs 处理。
- 将 `resourceProjectMap` 的 keys 合并为兜底 resource 候选。
- 输出配置路径时保留相对目标仓库的路径。

### 2. 翻译拉取

拉取 resources 和 UTM collections 的翻译。

Resource API：

```text
GET https://transify.seagroup.com/api/resources/{resource}/languagestoken/{languageId}/export/json/?fallback=blank
Authorization: Token xxx
```

UTM CDN：

```text
GET https://deo.shopeemobile.com/shopee/stm-sg-live/tsp-default/nonlive/{lang}.col{collectionId}.json
```

输出：

```json
{
  "resource": {
    "996": {
      "key": "translation"
    }
  },
  "collection": {
    "1452": {
      "key": "translation"
    }
  },
  "warnings": []
}
```

规则：

- 当存在 Transify token 时，resource 查询默认走实时 API，以获取最新翻译，并在成功后更新 `.transify-v2` cache。
- 当不存在 Transify token 时，Codex 应先询问用户提供 token；如果用户暂不提供，再兜底读取本地 cache。
- 当实时 API 失败时，可以兜底读取 stale/fresh cache，但必须在 warning 中说明。
- 支持 `--cache-only`，用于用户明确只想离线查询缓存的场景。
- 对 UTM 中 object/plural 形态的翻译，优先取 `one` 作为字符串值。
- 单个 resource 拉取失败时继续拉取其他资源。
- 有部分可用数据时聚合 warnings，不直接让整个流程失败。

### 3. 搜索

在已加载翻译中按 key 或 content 搜索。

输入：

- `--query <text>`
- `--mode key|content|all`
- 可选 `--language <code>`
- 实时查询必须提供至少一个 target：`--resources <ids>` 或 `--collections <ids>`

说明：

- 查询某个 key 的最新翻译时，必要输入是 Transify token、resource/collection target 和 transify key。
- 如果项目配置能自动发现 target，可直接使用发现结果。
- 如果无法自动发现，且用户没有显式提供 target，Agent 必须先让用户补充 resource ID 或 collection ID，不应默默全量或空查询。
- 用户补充过的 target 应写入 target 候选缓存，后续缺少 target 时先展示候选列表供用户选择。

匹配优先级：

1. 完全匹配
2. 前缀匹配
3. 包含匹配

输出应包含：

- key
- content
- 来源类型：`resource` 或 `collection`
- 来源 ID
- 当存在 resource/project 映射时输出 Transify URL
- 匹配类型

查询 key 的默认工作流：

1. 运行 `show-config` 检查是否已有全局、workspace、环境变量或命令行 token。
2. 运行 `discover-config` 或读取 `show-config.targetCandidates` 检查是否已有 resource/collection target。
3. 如果缺 token，先向用户索取 Transify token，并说明会保存到 `~/.codex/transify-agent/config.json` 供后续复用。
4. 如果缺 target，向用户索取 resource ID 或 collection ID；如果已有 target 候选，列出候选让用户选择。
5. 用户补充 target 后，运行 `remember-target` 将 target 缓存到全局或 workspace 配置，再执行实时查询。
6. token 和 target 都具备后，实时查询默认语言 `def`，也就是 `references/languages.json` 中 `Default` 对应的 language id `63`，并更新 cache。
7. 用户暂不提供 token 时，使用 `--cache-only` 兜底读取本地 cache，并明确告诉用户结果可能不是最新。

Target 记忆策略：

- `remember-target` 支持缓存 `resource` 或 `collection` target。
- 推荐将跨 workspace 常用 target 保存到全局配置 `~/.codex/transify-agent/config.json`。
- 推荐将项目专属 target 保存到 workspace 配置 `<cwd>/.transify-agent/config.json`。
- target 候选只保存类型、ID、可选 label/project、最后使用时间，不保存 token。

### 4. 新增或更新 Keys

按 resource 新增或更新 Transify keys。

输入形态：

- 单个 key/content
- JSON object
- plural base key/content

Plural suffixes：

```text
__zero
__one
__two
__few
__many
__other
```

Resource API：

```text
POST https://transify.seagroup.com/api/resources/{resource}/languagestoken/import/json
Authorization: Token xxx
multipart file: transifyKeyMapStr.json
```

规则：

- 必须显式指定 resource ID。
- 写入远端数据的操作必须来自明确的用户意图。
- 校验 batch JSON 必须是 plain object，且 value 均为 string。
- 默认每次 batch 上限 50 个 keys，与插件行为一致。
- 当 cache 或 live data 可用时，报告已存在 keys。

### 5. Google Sheet 读取和更新

读取和更新翻译流程使用的 Google Sheets。

推荐凭证优先级：

1. `GOOGLE_APPLICATION_CREDENTIALS` 指向 service account JSON 路径。
2. `TRANSIFY_GOOGLE_CREDENTIALS_JSON` 提供原始 service account JSON。
3. 用户提供的 OAuth token 路径。
4. 如果没有凭证，只生成 rows/report，跳过写入。

必要权限：

- 使用 service account 时，需要将目标 spreadsheet 共享给 service account 邮箱。

预期行格式：

```text
Key | Resource URL | Content | Dev | Update Time | Action
```

读取状态输入：

- `spreadsheetId`
- `sheetTitle`
- 默认 range：`${sheetTitle}!A2:F`

追加写入输入：

- resource ID
- key map
- action：`add` 或 `update`
- developer name
- update time
- 可选从 Jira 分支推导出的 sheet title

规则：

- 用户未明确要求时，不创建或更新 Sheet。
- 目标 sheet 不存在时，仅在 sync workflow 中创建。
- 读取状态时按 key 去重，后出现的行覆盖先出现的行。
- 当存在 `resourceProjectMap` 时，用它生成 resource URL。

### 6. 翻译状态检查

检查 Google Sheet 中列出的 keys 的翻译完成状态。

流程：

1. 读取 Sheet rows。
2. 从每行解析 key 和 resource ID。
3. 解析目标语言列表。
4. 按语言拉取 resource translations。
5. 对每个 key 标记已翻译或缺失。
6. 汇总 fully translated、partially translated、untranslated keys。

输出：

```json
{
  "summary": {
    "totalKeys": 10,
    "fullyTranslatedKeys": 6,
    "partiallyTranslatedKeys": 3,
    "untranslatedKeys": 1
  },
  "items": [
    {
      "key": "sl_product_name",
      "resourceId": "996",
      "translatedCount": 3,
      "missingCount": 1,
      "missingLanguages": ["zh-CN"]
    }
  ]
}
```

规则：

- 限制并发拉取语言数，初始默认值为 4。
- 某个语言拉取失败时继续处理其他语言。
- 按 language/resource 输出 warning。

### 7. 本地缓存

维护一个不依赖 VS Code 的可移植本地缓存。

默认缓存目录：

```text
<target-repo>/.transify-v2/
```

目录结构：

```text
.transify-v2/
├── resources/
│   └── {resourceId}_{language}.json
├── collections/
│   └── {collectionId}_{language}.json
└── meta/
    ├── resources.json
    └── collections.json
```

规则：

- 默认 TTL 为 24 小时。
- TTL `0` 表示立即过期。
- 使用原子写入。
- 除非用户要求 force refresh，否则优先使用 fresh cache。
- remote fetch 失败时可将 stale cache 作为 fallback，但输出必须标记 stale。

### 8. 代码库 Key 扫描

扫描代码库中的 i18n keys，并与 Transify 数据对比。

初始范围：

- 提取符合常见 i18n key 模式的 quoted strings。
- 支持用户提供前缀过滤，例如 `sl_`。
- 与已拉取的 resource 和 collection maps 对比。

输出：

- 代码中存在且 Transify 中存在的 keys。
- 代码中存在但 Transify 中缺失的 keys。
- Transify 中存在但代码中未发现的 keys，可选。

该能力应保持保守，不删除或修改代码。

## CLI 设计

暴露单一脚本入口：

```bash
node scripts/transify_cli.mjs <command> [options]
```

Commands：

```text
discover-config
show-config
save-token
fetch
search
add-keys
read-sheet
append-sheet
check-status
refresh-cache
scan-code-keys
```

示例：

```bash
node scripts/transify_cli.mjs discover-config --cwd /path/to/repo
node scripts/transify_cli.mjs show-config --cwd /path/to/repo --format json
node scripts/transify_cli.mjs save-token --scope global --token "Token xxx"
node scripts/transify_cli.mjs search --cwd /path/to/repo --query sl_product_name --language def
node scripts/transify_cli.mjs add-keys --resource 996 --json ./keys.json
node scripts/transify_cli.mjs check-status --spreadsheet-id xxx --sheet-title SPSL-12345 --languages en,zh-CN,id
```

所有 command 都应支持 JSON 输出：

```bash
--format json
```

面向 Codex 直接总结时，可默认输出人类可读文本。

## 凭证模型

### Transify

优先级：

1. `TRANSIFY_TOKEN`
2. `--token`
3. `TRANSIFY_AGENT_CONFIG` 指向的配置文件
4. 当前 workspace 下的 `.transify-agent/config.json`
5. 全局配置 `~/.codex/transify-agent/config.json`
6. 用户在 prompt 中提供的 token，仅用于当前运行

预期格式：

```text
Token xxxxxx
```

禁止将 token 写入生成报告。

Token 记忆策略：

- 当用户为了实时查询提供 Transify token 时，默认保存到全局配置 `~/.codex/transify-agent/config.json`，避免切换 workspace 后重复输入。
- 如果用户明确只想本次使用，则只通过 `--token` 传入，不写入配置。
- `show-config` 只输出 token 是否已配置和来源，不输出 token 原文。
- `save-token` 写入全局或 workspace 配置时必须保留已有配置字段，不覆盖无关配置。

### 本地和全局配置

支持 workspace 级和全局级配置，避免用户切换 workspace 后重复配置。

推荐配置优先级：

1. 命令行参数和环境变量。
2. `TRANSIFY_AGENT_CONFIG` 指向的配置文件。
3. 当前 workspace 下的 `.transify-agent/config.json`。
4. 全局配置 `~/.codex/transify-agent/config.json`。

推荐配置结构：

```json
{
  "transifyToken": "Token xxxxxx",
  "resourceProjectMap": {
    "996": "11"
  },
  "targetCandidates": [
    {
      "type": "resource",
      "id": "996",
      "label": "Seller Listing",
      "project": "11",
      "lastUsedAt": "2026-07-01T00:00:00.000Z"
    }
  ],
  "spreadsheetId": "google-spreadsheet-id",
  "defaultLanguages": ["def", "en", "zh-CN", "id"]
}
```

安全规则：

- workspace 配置适合项目级 resource map、spreadsheetId、默认语言。
- 全局配置适合个人 token、Google credential 路径、通用默认项。
- 写入配置文件前应确认目标位置，避免把个人 token 写进项目仓库。

### Google Sheets

优先级：

1. `GOOGLE_APPLICATION_CREDENTIALS`
2. `TRANSIFY_GOOGLE_CREDENTIALS_JSON`
3. `TRANSIFY_GOOGLE_TOKEN_PATH`
4. `TRANSIFY_AGENT_CONFIG` 或 `~/.codex/transify-agent/config.json` 中的 Google 凭证路径

自动化场景优先使用 service account。

缺少凭证时：

- 读写类 command 应失败并输出清晰的凭证说明。
- 不依赖 Google API 的规划和报告类 command 应继续可用。

Sheet 创建策略：

- 当用户明确执行 sync/append workflow，且目标 sheet 不存在时，允许自动创建缺失 sheet。
- 自动创建前应在输出中说明 spreadsheetId、sheetTitle 和即将写入的 rows 数量。
- 只读 status check 不应创建 sheet。

## Skill Instructions 草稿

`SKILL.md` 应指导 Codex：

1. 识别用户意图：discover、search、add、sync、status、cache 或 scan。
2. 对 search/fetch/status 这类需要最新 Transify 数据的任务，先运行 `show-config` 判断是否已有 Transify token。
3. 已有 token 时直接实时查询；没有 token 时先询问用户提供 token，并默认保存到全局配置。
4. 用户暂不提供 token 时才兜底读取 cache，并明确说明结果可能不是最新。
5. 判断操作是只读还是写入远端数据。
6. 只读任务直接运行对应脚本；写入任务确认用户已明确要求写入，并识别目标 resource/sheet。
7. 优先使用 JSON script output，便于稳定解析。
8. 清晰总结结果和 warnings，禁止暴露 token 或原始 credential 内容。

## 实现计划

### Phase 1：只读核心能力

- 创建正式 skill scaffold，包含 `SKILL.md`、`agents/openai.yaml`、`scripts` 和 `references`。
- 实现配置发现。
- 实现 `show-config` 和 `save-token`。
- 实现 Transify resource fetch。
- 实现 UTM collection fetch。
- 实现 local cache read/write。
- 实现 search。

验证：

- 对当前仓库运行 config discovery。
- 使用 mock 或 fixture translations 测试 fetch。
- 搜索 fixture data。
- 验证无 token 时提示路径清晰，有 token 时优先实时查询。
- 验证 cache TTL 行为。

### Phase 2：写入 Transify Keys

- 实现 `add-keys`。
- 支持 single key、batch JSON 和 plural key generation。
- 增加 dry-run mode。
- 当 cache/live data 可用时增加 existing key detection。

验证：

- 单元测试 payload generation。
- 无网络 dry-run 测试。
- live test 仅使用测试 resource；如需使用生产 resource，必须由用户明确指定目标。

### Phase 3：Google Sheets

- 实现 service account auth。
- 实现 range 读取。
- 实现 append rows。
- 实现 sheet existence check 和可选创建。

验证：

- 用 fixture 测试 row parsing。
- live read/write 默认使用测试 spreadsheet；如需使用生产 spreadsheet，必须由用户明确指定目标。

### Phase 4：翻译状态检查

- 基于 sheet rows 实现 status check。
- 按并发限制拉取多语言。
- 输出 JSON 和 Markdown reports。

验证：

- 使用 fixture sheet rows 和 fixture translations。
- live status check 可直接执行只读检查；如涉及受限 spreadsheet，按凭证和访问权限处理。

### Phase 5：代码 Key 扫描

- 实现保守 key scanner。
- 对比代码 keys 和 Transify data。
- 增加 prefix 和 glob filters。

验证：

- 对当前仓库和一个目标业务仓库各运行一次。

## 验证策略

采用分层验证：

- 静态验证：对最终 skill folder 运行 `quick_validate.py`。
- 单元验证：对 fixtures 运行 script commands。
- Dry-run 验证：不联网，仅构造 payload。
- Live 验证：默认使用测试 resource/spreadsheet；如需写入生产目标，必须由用户明确指定目标。
- Forward testing：让独立 agent 在真实只读任务上使用该 skill。

## 风险和应对

| 风险 | 影响 | 应对 |
|---|---|---|
| Transify API 变化 | fetch/add 失败 | 在 `references/transify-api.md` 中维护 endpoint 文档；报告 status code 和 URL shape，但不暴露 token |
| 缺少 token 时误把 cache 当最新数据 | 用户看到过期翻译 | search/fetch 前先检查 token；无 token 时询问用户；cache fallback 必须标记非实时 |
| Google 凭证设置复杂 | Sheet 能力不易使用 | 优先 service account，并明确记录环境变量和全局配置路径 |
| 误写生产数据 | 写错 keys 或 Sheet rows | 要求明确写入意图；支持 dry-run；写入前总结目标 resource/sheet |
| UTM 迁移语义不清 | collection 翻译缺失 | 将 legacy `collections` 作为 UTM collections 处理；清晰报告 source type |
| 缓存过期 | 搜索或状态结果不准确 | 使用 TTL metadata、force refresh option、stale markers |
| Token 泄漏 | 安全风险 | 禁止打印 Authorization headers 或 credential JSON |

## 已确认决策

1. 最终 skill 名称使用 `transify-agent`。
2. 支持本地配置和全局配置。workspace 配置使用 `.transify-agent/config.json`，全局配置使用 `~/.codex/transify-agent/config.json`，并支持 `TRANSIFY_AGENT_CONFIG` 指定自定义路径。
3. Google Sheet 写入允许自动创建缺失 sheet，但只在用户明确执行 sync/append workflow 时创建。
4. status check 的 canonical language list 从现有插件复制初始版本，并在 `transify-agent` skill references 中单独维护；后续 skill 与插件代码完全独立，不再依赖插件实现。
5. “live mutation command” 指会真实修改远端数据的命令，例如写入 Transify key、append Google Sheet、创建 Sheet。策略是：用户已经明确要求执行写入时，不需要额外二次确认；但执行前必须识别并说明目标 resource/sheet，支持 dry-run 用于高风险场景。
6. 查询 key 翻译时，优先使用已保存 token 实时查询；没有 token 时询问用户，并默认保存到全局配置；用户不提供时才兜底读取本地 cache。

## 初始建议

先构建一个 `transify-agent` skill，而不是拆成多个小 skill。Skill body 保持精简，细节通过 references 渐进加载。将 scripts 作为稳定接口，让 Codex 可以直接调用平台能力，而不需要把大量实现细节加载进上下文。

建议从 Phase 1 开始。它能先提供搜索、配置发现和缓存等立即可用的只读价值，同时避免第一轮引入写入风险。

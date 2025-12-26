# Transify - Visual Studio Code Extension

> **Streamline your multilingual development workflow with powerful translation management directly in VS Code**

[![Version](https://img.shields.io/badge/version-0.2.3-blue.svg)](https://marketplace.visualstudio.com/items?itemName=litou.transify)
[![VS Code](https://img.shields.io/badge/VS%20Code-1.58%2B-blue.svg)](https://code.visualstudio.com/)

Transify is a comprehensive translation management extension for Visual Studio Code that empowers developers to efficiently query, create, and organize translations without leaving their IDE. Built specifically for Shopee's multilingual development workflow, it seamlessly integrates with the Transify platform and Google Sheets.

![Transify Extension](https://raw.githubusercontent.com/chenjsh36/files/main/vscode-ext-transify/docs/images/0.2.3/transify_plugin_cover.jpg)

---

## ✨ Key Features

### 🔍 **Intelligent Search**
- **Multi-criteria filtering**: Search by language, resource ID, key name, or content
- **Smart matching**: Case-insensitive search with intelligent result sorting (exact > prefix > contains)
- **Real-time highlighting**: Keyword highlighting with visual feedback
- **Match statistics**: Detailed statistics showing exact, prefix, and contains matches

### ➕ **Flexible Key Management**
- **Single Key Mode**: Add individual translation keys with key-value pairs
- **Batch Import**: Import up to 50 keys at once using JSON format with real-time validation
- **Plural Keys**: Automatically generate plural key variants with proper suffixes (`__zero`, `__one`, `__two`, `__few`, `__many`, `__other`)
- **Smart Updates**: Auto-detect existing keys for intelligent add/update operations

### 💡 **Code Hover Integration**
- **Inline translations**: Hover over translation keys in your code to see translations instantly
- **Quick navigation**: Click to open the key in Transify platform
- **Multi-language support**: View translations in different languages on hover

### 📊 **Google Sheets Integration**
- **Automatic sync**: Sync translation keys to Google Sheets after creation
- **Jira integration**: Auto-extract Jira ID from git branch for sheet organization
- **Smart navigation**: Direct links to Google Sheets with proper sheet navigation

### 🎯 **Multi-Project Support**
- **Project switching**: Seamlessly switch between multiple projects/modules
- **Resource mapping**: Configure resource-to-project mappings for correct URL generation
- **Auto-detection**: Automatically detect project configurations from workspace

### 🌍 **Multi-Language Support**
- **Language switching**: Switch between different languages on the fly
- **Language-specific search**: Filter and search translations by target language

---

## 🚀 Quick Start

### Installation

1. Open VS Code
2. Go to Extensions view (`Ctrl+Shift+X` or `Cmd+Shift+X`)
3. Search for "Transify"
4. Click **Install**

### Configuration

1. **Get your Transify Token**:
   - Visit [Transify Platform](https://transify.sea.com/me)
   - Generate your API token

2. **Configure in VS Code**:
   - Open Settings (`Ctrl+,` or `Cmd+,`)
   - Search for "Transify"
   - Set the following:
     - `transify.token`: Your Transify API token (required)
     - `transify.keyPrefix`: Default key prefix for your team (optional, e.g., `sl_`)
     - `transify.spreadsheetId`: Google Sheets ID for syncing (optional)
     - `transify.resourceProjectMap`: Map resource IDs to project names (optional)

For detailed installation and configuration instructions, see the [official documentation](https://confluence.shopee.io/display/SellerCenter/Transify+VSCode+Extension#heading-3InstallationConfiguration%E5%AE%89%E8%A3%85%E9%85%8D%E7%BD%AE).

---

## 📖 Usage Guide

### Searching Translations

1. Open the Transify sidebar (click the Transify icon in the Activity Bar)
2. Select your project and resource
3. Enter your search term in the search box
4. Filter by:
   - **Key**: Search by translation key name
   - **Content**: Search by translation content
   - **Resource**: Filter by specific resource ID

### Adding Translation Keys

#### Single Key
1. Click **Add Key** button in the sidebar
2. Select "Single Key" mode
3. Enter the key name and translation content
4. Click **Add Key** or **Update Key** (if key exists)

![Add Single Key](https://raw.githubusercontent.com/chenjsh36/files/main/vscode-ext-transify/docs/images/0.2.3/add_single_key.png)

#### Batch Import
1. Click **Add Key** button
2. Select "Batch Keys" mode
3. Paste your JSON in the format:
   ```json
   {
     "key1": "translation1",
     "key2": "translation2"
   }
   ```
4. The extension validates your JSON in real-time
5. Click **Add Keys** to import (up to 50 keys per batch)

![Add Batch Keys](https://raw.githubusercontent.com/chenjsh36/files/main/vscode-ext-transify/docs/images/0.2.3/add_batch_keys.png)

#### Plural Keys
1. Select "Plural Key" mode
2. Enter the base key name
3. Fill in translations for each plural form
4. The extension automatically generates keys with proper suffixes

### Using Hover Feature

Simply hover over any translation key in your code to see:
- The translation content
- The resource it belongs to
- A link to open it in Transify platform

![Hover to Show Translation](https://raw.githubusercontent.com/chenjsh36/files/main/vscode-ext-transify/docs/images/0.2.3/hover_to_show_translation.jpeg)

### Syncing to Google Sheets

1. Enable "Update Transify Keys to Google Sheet" checkbox when adding keys
2. The extension automatically:
   - Extracts Jira ID from your git branch
   - Creates or updates the corresponding Google Sheet
   - Generates direct links for easy access

---

## ⚙️ Extension Settings

| Setting | Type | Required | Description |
|---------|------|----------|-------------|
| `transify.token` | string | ✅ Yes | Your Transify API token (format: `Token xxxxxx`) |
| `transify.keyPrefix` | string | ❌ No | Default key prefix for auto-completion (e.g., `sl_`) |
| `transify.spreadsheetId` | string | ❌ No | Google Sheets ID for syncing translations |
| `transify.resourceProjectMap` | object | ❌ No | Map resource IDs to project names: `{"resourceId": "projectName"}` |

---

## 🎨 Screenshots

### Search Interface

#### Search by Key
![Search by Key](https://raw.githubusercontent.com/chenjsh36/files/main/vscode-ext-transify/docs/images/0.2.3/search_by_key.png)

#### Search by Translation Content
![Search by Translation](https://raw.githubusercontent.com/chenjsh36/files/main/vscode-ext-transify/docs/images/0.2.3/search_by_translation.png)

### Google Sheets Sync
![Google Sheets Sync](https://raw.githubusercontent.com/chenjsh36/files/main/vscode-ext-transify/docs/images/0.2.3/auto_async_to_goggle_sheet.jpeg)

---

## 📚 Documentation

- [Transify VSCode Extension Documentation](https://confluence.shopee.io/display/SellerCenter/Transify+VSCode+Extension)
- [Multilingual Development Efficiency Improvement](https://confluence.shopee.io/display/SellerCenter/%5BSPML-13749%5D+%5BFE%5D%5BTech%5D+Improve+the+efficiency+of+multilingual+development)

---

## 🛠️ Commands

| Command | Description |
|---------|-------------|
| `Transify: Add Keys` | Open the add translation keys panel |
| `Transify: Get Keys` | Refresh and load translation keys |
| `Transify: Config Google Credentials` | Configure Google API credentials |
| `Transify: Clear Google Credentials & Token` | Clear stored Google credentials |

---

## 🔧 Requirements

- **VS Code**: Version 1.58.0 or higher
- **Node.js**: Version 20.0.0 or higher
- **Transify Account**: Active account with API token

---

## 📝 Changelog

See [CHANGELOG.md](./CHANGELOG.md) for detailed version history and updates.

### Recent Updates (v0.2.3)
- ✅ Fixed white screen issue when clicking Add Key or Update Key buttons
- ✅ Improved form submission handling

---

## 🤝 Contributing

This extension is maintained by the Shopee development team. For issues, feature requests, or contributions, please refer to the internal documentation or contact the maintainers.

---

## 📄 License

See [LICENSE](./LICENSE) file for details.

---

---

# Transify - Visual Studio Code 扩展

> **在 VS Code 中高效管理多语言翻译，提升开发效率**

Transify 是一个功能强大的 Visual Studio Code 翻译管理扩展，让开发者无需离开 IDE 即可高效查询、创建和组织翻译内容。专为 Shopee 的多语言开发工作流打造，与 Transify 平台和 Google Sheets 无缝集成。

![Transify Extension](https://raw.githubusercontent.com/chenjsh36/files/main/vscode-ext-transify/docs/images/0.2.3/transify_plugin_cover.jpg)

---

## ✨ 核心功能

### 🔍 **智能搜索**
- **多条件筛选**：支持按语言、资源ID、键名或内容搜索
- **智能匹配**：不区分大小写的搜索，结果智能排序（精确匹配 > 前缀匹配 > 包含匹配）
- **实时高亮**：关键词高亮显示，提供视觉反馈
- **匹配统计**：显示精确、前缀和包含匹配的详细统计信息

### ➕ **灵活的键管理**
- **单个键模式**：添加单个翻译键值对
- **批量导入**：使用 JSON 格式一次性导入最多 50 个键，支持实时验证
- **复数键**：自动生成复数键变体，包含正确的后缀（`__zero`、`__one`、`__two`、`__few`、`__many`、`__other`）
- **智能更新**：自动检测已存在的键，智能执行添加或更新操作

### 💡 **代码悬停集成**
- **内联翻译**：在代码中悬停翻译键即可即时查看翻译内容
- **快速导航**：点击即可在 Transify 平台中打开该键
- **多语言支持**：在悬停时查看不同语言的翻译

### 📊 **Google Sheets 集成**
- **自动同步**：创建翻译键后自动同步到 Google Sheets
- **Jira 集成**：从 git 分支自动提取 Jira ID 用于表格组织
- **智能导航**：直接链接到 Google Sheets，支持正确的表格导航

### 🎯 **多项目支持**
- **项目切换**：在多个项目/模块之间无缝切换
- **资源映射**：配置资源到项目的映射，生成正确的 URL
- **自动检测**：从工作区自动检测项目配置

### 🌍 **多语言支持**
- **语言切换**：随时切换不同语言
- **按语言搜索**：按目标语言筛选和搜索翻译

---

## 🚀 快速开始

### 安装

1. 打开 VS Code
2. 进入扩展视图（`Ctrl+Shift+X` 或 `Cmd+Shift+X`）
3. 搜索 "Transify"
4. 点击 **安装**

### 配置

1. **获取 Transify Token**：
   - 访问 [Transify 平台](https://transify.sea.com/me)
   - 生成您的 API token

2. **在 VS Code 中配置**：
   - 打开设置（`Ctrl+,` 或 `Cmd+,`）
   - 搜索 "Transify"
   - 设置以下配置：
     - `transify.token`：您的 Transify API token（必填）
     - `transify.keyPrefix`：团队的默认键前缀（可选，例如：`sl_`）
     - `transify.spreadsheetId`：用于同步的 Google Sheets ID（可选）
     - `transify.resourceProjectMap`：将资源 ID 映射到项目名称（可选）

详细的安装和配置说明，请参阅[官方文档](https://confluence.shopee.io/display/SellerCenter/Transify+VSCode+Extension#heading-3InstallationConfiguration%E5%AE%89%E8%A3%85%E9%85%8D%E7%BD%AE)。

---

## 📖 使用指南

### 搜索翻译

1. 打开 Transify 侧边栏（点击活动栏中的 Transify 图标）
2. 选择您的项目和资源
3. 在搜索框中输入搜索词
4. 按以下方式筛选：
   - **键**：按翻译键名搜索
   - **内容**：按翻译内容搜索
   - **资源**：按特定资源 ID 筛选

### 添加翻译键

#### 单个键
1. 点击侧边栏中的 **Add Key** 按钮
2. 选择 "Single Key" 模式
3. 输入键名和翻译内容
4. 点击 **Add Key** 或 **Update Key**（如果键已存在）

![添加单个键](https://raw.githubusercontent.com/chenjsh36/files/main/vscode-ext-transify/docs/images/0.2.3/add_single_key.png)

#### 批量导入
1. 点击 **Add Key** 按钮
2. 选择 "Batch Keys" 模式
3. 粘贴 JSON 格式的数据：
   ```json
   {
     "key1": "translation1",
     "key2": "translation2"
   }
   ```
4. 扩展会实时验证您的 JSON
5. 点击 **Add Keys** 导入（每批最多 50 个键）

![批量添加键](https://raw.githubusercontent.com/chenjsh36/files/main/vscode-ext-transify/docs/images/0.2.3/add_batch_keys.png)

#### 复数键
1. 选择 "Plural Key" 模式
2. 输入基础键名
3. 填写每个复数形式的翻译
4. 扩展会自动生成带有正确后缀的键

### 使用悬停功能

只需在代码中悬停任何翻译键即可查看：
- 翻译内容
- 所属资源
- 在 Transify 平台中打开的链接

![悬停显示翻译](https://raw.githubusercontent.com/chenjsh36/files/main/vscode-ext-transify/docs/images/0.2.3/hover_to_show_translation.jpeg)

### 同步到 Google Sheets

1. 添加键时勾选 "Update Transify Keys to Google Sheet"
2. 扩展会自动：
   - 从 git 分支提取 Jira ID
   - 创建或更新相应的 Google Sheet
   - 生成直接链接以便访问

---

## ⚙️ 扩展设置

| 设置项 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| `transify.token` | string | ✅ 是 | 您的 Transify API token（格式：`Token xxxxxx`） |
| `transify.keyPrefix` | string | ❌ 否 | 自动补全的默认键前缀（例如：`sl_`） |
| `transify.spreadsheetId` | string | ❌ 否 | 用于同步翻译的 Google Sheets ID |
| `transify.resourceProjectMap` | object | ❌ 否 | 将资源 ID 映射到项目名称：`{"resourceId": "projectName"}` |

---

## 🎨 截图

### 搜索界面

#### 按键名搜索
![按键名搜索](https://raw.githubusercontent.com/chenjsh36/files/main/vscode-ext-transify/docs/images/0.2.3/search_by_key.png)

#### 按翻译内容搜索
![按翻译内容搜索](https://raw.githubusercontent.com/chenjsh36/files/main/vscode-ext-transify/docs/images/0.2.3/search_by_translation.png)

### Google Sheets 同步
![Google Sheets 同步](https://raw.githubusercontent.com/chenjsh36/files/main/vscode-ext-transify/docs/images/0.2.3/auto_async_to_goggle_sheet.jpeg)

---

## 📚 文档

- [Transify VSCode 扩展文档](https://confluence.shopee.io/display/SellerCenter/Transify+VSCode+Extension)
- [多语言开发效率提升](https://confluence.shopee.io/display/SellerCenter/%5BSPML-13749%5D+%5BFE%5D%5BTech%5D+Improve+the+efficiency+of+multilingual+development)

---

## 🛠️ 命令

| 命令 | 说明 |
|------|------|
| `Transify: Add Keys` | 打开添加翻译键面板 |
| `Transify: Get Keys` | 刷新并加载翻译键 |
| `Transify: Config Google Credentials` | 配置 Google API 凭据 |
| `Transify: Clear Google Credentials & Token` | 清除存储的 Google 凭据 |

---

## 🔧 系统要求

- **VS Code**：版本 1.58.0 或更高
- **Node.js**：版本 20.0.0 或更高
- **Transify 账户**：具有 API token 的有效账户

---

## 📝 更新日志

查看 [CHANGELOG.md](./CHANGELOG.md) 了解详细的版本历史和更新内容。

### 最近更新 (v0.2.3)
- ✅ 修复了点击 Add Key 或 Update Key 按钮时的白屏问题
- ✅ 改进了表单提交处理

---

## 🤝 贡献

本扩展由 Shopee 开发团队维护。如有问题、功能请求或贡献，请参阅内部文档或联系维护者。

---

## 📄 许可证

详情请参阅 [LICENSE](./LICENSE) 文件。

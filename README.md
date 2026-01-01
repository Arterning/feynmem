# FeynMem - 费曼学习记忆平台

基于费曼学习法和艾宾浩斯遗忘曲线的科学学习平台，帮助用户系统化学习和记忆知识点。

## 核心特性

### 1. 知识点拆解工具
- 支持多种格式上传：文字、图片、PDF、音视频、URL
- 结构化模板引导拆分核心概念、关键词、逻辑关系
- 知识点分类管理和难度标记

### 2. 费曼学习法
- 用户用自己的话复述知识点
- AI 简化度检测：分析语言复杂度，提示是否足够通俗
- 识别专业术语堆砌，引导用小白语言解释

### 3. 艾宾浩斯复习计划
- 自动生成 8 次复习计划：5分钟、30分钟、12小时、1天、2天、4天、7天、15天
- 复习提醒和进度追踪
- 复习效果评估和统计分析

## 技术栈

- **后端**: Go 1.23+
- **数据库**: PostgreSQL
- **前端**: HTML 模板 + jQuery + TailwindCSS
- **AI 服务**: 支持 Deepseek、OpenAI API、Claude（可配置）
- **ORM**: GORM

## 快速开始

### 1. 环境准备

确保已安装：
- Go 1.23+
- PostgreSQL 14+

### 2. 数据库设置

Windows PowerShell:
```powershell
# 使用 psql 连接到 PostgreSQL
psql -U postgres

# 创建数据库
CREATE DATABASE feynmem WITH ENCODING 'UTF8';

# 创建用户（可选）
CREATE USER feynmem WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE feynmem TO feynmem;

# 退出
\q
```

### 3. 配置环境变量

```bash
# 复制配置文件
cp .env.example .env
```

编辑 `.env` 文件，修改以下配置：

```env
# 数据库配置
DB_HOST=localhost
DB_PORT=5432
DB_USER=feynmem          # 或使用 postgres
DB_PASSWORD=your_password
DB_NAME=feynmem
DB_SSLMODE=disable

# Session 配置（重要：修改为随机字符串）
SESSION_SECRET=change-this-to-random-string

# AI 配置（暂时可以先不配置）
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=
```

### 4. 初始化数据库

Windows PowerShell:
```powershell
# 使用 SQL 脚本初始化（推荐）
psql -U feynmem -d feynmem -f migrations\001_init_schema.sql

# 如果使用 postgres 用户
psql -U postgres -d feynmem -f migrations\001_init_schema.sql
```

### 5. 安装依赖

```bash
go mod tidy
```

### 6. 运行项目

```bash
go run main.go
```

访问 http://localhost:8080/register 注册账户

## 当前功能

- [x] 用户注册和登录
- [x] Session 管理
- [x] 首页展示
- [ ] 知识点管理（待开发）
- [ ] 费曼复述（待开发）
- [ ] 复习计划（待开发）

## 项目结构

```
feynmem/
├── cmd/                    # 应用入口
├── config/                 # 配置管理
│   └── config.go
├── internal/              # 内部包
│   ├── database/          # 数据库连接
│   ├── models/            # 数据模型
│   ├── handlers/          # HTTP 处理器
│   ├── services/          # 业务逻辑
│   └── middleware/        # 中间件
├── migrations/            # 数据库迁移文件
│   └── 001_init_schema.sql
├── templates/             # HTML 模板
├── static/                # 静态资源
│   ├── css/
│   ├── js/
│   └── images/
├── uploads/               # 用户上传文件
├── docs/                  # 文档
│   └── database_design.md
├── .env.example           # 环境变量示例
├── go.mod
├── go.sum
└── README.md
```

## 数据库表结构

详细的数据库设计请查看 [docs/database_design.md](docs/database_design.md)

核心表：
- `users` - 用户表
- `knowledge_points` - 知识点表
- `knowledge_materials` - 知识点素材表
- `knowledge_concepts` - 知识点概念拆解表
- `feynman_explanations` - 费曼复述记录表
- `review_schedules` - 复习计划表（艾宾浩斯曲线）
- `review_records` - 复习记录表
- `system_configs` - 系统配置表

## AI 配置

平台支持多种 AI 服务提供商，通过环境变量配置：

### Deepseek (默认)
```env
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=your_key
DEEPSEEK_MODEL=deepseek-chat
```

### OpenAI
```env
AI_PROVIDER=openai
OPENAI_API_KEY=your_key
OPENAI_MODEL=gpt-4
```

### Claude
```env
AI_PROVIDER=claude
CLAUDE_API_KEY=your_key
CLAUDE_MODEL=claude-3-sonnet-20240229
```

## 开发计划

### 已完成
- [x] 数据库表结构设计
- [x] Go 数据模型定义
- [x] Gin 框架集成
- [x] 用户注册和登录功能
- [x] Session 管理
- [x] 登录页、注册页、首页界面
- [x] 知识点列表页
- [x] 添加/编辑知识点功能
- [x] 知识点详情页
- [x] 文件上传功能（图片、PDF、音视频、URL、文本）
- [x] 知识点拆解功能（核心概念、关键词、逻辑关系）
- [x] 费曼复述功能
- [x] AI 简化度检测（支持 Deepseek、OpenAI、Claude）
- [x] 复述历史记录

### 待开发
- [ ] 艾宾浩斯复习计划自动生成
- [ ] 复习提醒系统
- [ ] 复习效果评估和统计
- [ ] 学习数据可视化
- [ ] 移动端适配
- [ ] 语音录入复述功能
- [ ] 知识点搜索功能

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License

# 数据分析 Agent 服务端

基于 TypeScript、Express、LangChain 和 LangGraph 的电商数据分析服务，提供自然语言数据查询、流式回答、图表数据生成及业务知识库检索功能。

## 功能

- 查询 PostgreSQL 中的销售概览、月度趋势、商品类别、地区及客户评价数据。
- 使用 ChromaDB 检索业务文档，返回内容来源及可用的页码信息。
- 使用 PostgreSQL 保存 Agent 检查点，支持多轮对话与会话管理。
- 通过 SSE 输出分析状态、回答文本、知识来源和图表数据。
- 上传、索引、重新索引和删除知识库文档。

## 环境与配置

需要 Node.js、npm、PostgreSQL、ChromaDB，以及可调用阿里云百炼模型的 API Key。项目未在 `package.json` 中声明 Node.js 最低版本，请使用满足依赖要求的 Node.js 版本。

在 `server` 目录创建 `.env`：

```dotenv
OPENAI_API_KEY=your_dashscope_api_key
DB_HOST=localhost
DB_PORT=5432
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_NAME=your_database_name
```

`OPENAI_API_KEY` 应填写百炼 API Key。当前模型服务地址在源码中配置为 `https://dashscope.aliyuncs.com/compatible-mode/v1`，主分析模型为 `qwen-max`，向量模型为 `text-embedding-v4`。

ChromaDB 地址在 `src/rag/vectorStore.ts` 中固定为 `localhost:8001`，集合名为 `olist_business_knowledge`；HTTP 服务端口在 `src/index.ts` 中固定为 `3000`。这些配置目前不读取环境变量。

数据库需提前准备业务数据，以及 `conversations` 和 `knowledge_documents` 表。仓库当前未提供完整 SQL 初始化脚本；字段要求可查看 `src/database/conversations.ts`、`src/database/knowledgeDouments.ts`，业务表要求可查看 `src/analytics/`。启动时的 `checkpointer.setup()` 仅负责 LangGraph 检查点表，不会创建业务表和上述应用表。

## 启动

在项目根目录执行：

```sh
cd server
npm install
npm run dev
```

请从 `server` 目录启动，以正确加载 `.env` 并定位文件目录。启动前确保 PostgreSQL 可连接，并为知识库功能启动 ChromaDB。

健康检查：`GET http://localhost:3000/api/health`，正常返回 `{"status":"ok"}`。该接口仅表示 HTTP 服务已启动，不会逐项检查模型和向量数据库。

当前仅提供 `dev` 脚本，执行 `tsx src/index.ts`，不带自动监听重启；未配置 `build`、`start` 或 `test` 脚本。

## HTTP API

接口前缀：`http://localhost:3000`。除上传文件外，请求体使用 JSON。

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查 |
| POST | `/api/conversations` | 创建会话，返回 `conversation` |
| GET | `/api/conversations` | 获取会话列表 |
| PATCH | `/api/conversations/:conversationId` | 修改标题，请求体为 `{ "title": "新标题" }` |
| DELETE | `/api/conversations/:id` | 删除会话记录 |
| GET | `/api/conversations/:conversationId/messages` | 获取历史消息 |
| POST | `/api/chat` | 普通对话，返回 `{ "answer": ... }` |
| POST | `/api/chat/stream` | SSE 流式对话 |
| GET | `/api/knowledge/documents` | 获取文档列表及索引状态 |
| POST | `/api/knowledge/documents` | 上传文档并启动后台索引 |
| POST | `/api/knowledge/documents/:id/reindex` | 重新索引文档 |
| DELETE | `/api/knowledge/documents/:id` | 删除向量、本地文件及文档记录 |

先创建会话，再使用响应中的 `conversation.id` 发送对话请求：

```json
{
  "conversationId": "替换为创建会话返回的 UUID",
  "message": "请分析月度销售趋势"
}
```

流式接口使用 POST，客户端可通过 `fetch` 读取响应流。SSE 事件包括 `status`、`token`、`sources`、`chart_loading`、`chart`、`done` 和 `error`，例如：

```text
event: token
data: {"content":"分析结果"}

event: done
data: {}

```

图表和来源事件按实际工具结果发送，并非每次回答都会出现。

## 知识库

上传接口使用 `multipart/form-data`，文件字段名为 `file`。支持 `.md`、`.txt`、`.pdf`、`.docx`，单文件上限为 20 MB，文件存放于 `server/uploads/`。

上传成功返回 HTTP 201，但索引仍在后台执行。通过文档列表检查 `status`：`pending` → `processing` → `indexed`，失败时为 `failed`，原因记录在 `error_message` 中。索引中的文档不允许删除或重复索引；旧版文档可能需要先迁移 metadata，重新索引接口会对此返回 409。

## 目录结构

```text
src/
├── index.ts                    # HTTP 路由与 SSE
├── agent/                      # 分析 Agent 与图表决策
├── analytics/                  # SQL 统计查询
├── database/                   # 数据库连接、检查点、会话和文档记录
├── knowledge/                  # 上传、解析和索引流程
├── rag/                        # 文档加载、切分、向量化与检索
├── services/                   # 图表数据组装
├── tools/                      # Agent 工具定义
├── registerExistingDocuments.ts
├── migrateKnowledgeMetadata.ts
└── test*.ts                    # 手动验证脚本
```

`src/test*.ts` 为手动验证脚本，可按需使用 `npx tsx src/<脚本名>.ts` 执行；运行前检查脚本中的参数，部分脚本会访问数据库或调用模型服务。

## 常见问题

- 启动时数据库连接失败：检查 PostgreSQL 服务、`.env` 和数据库权限；服务会先初始化检查点再监听端口。
- 提示关系不存在：确认业务表、会话表和知识库文档表已创建，且连接到了正确的数据库。
- 模型认证失败：检查 `OPENAI_API_KEY` 是否为有效的百炼 API Key，以及模型访问权限。
- 知识库索引失败：检查 ChromaDB 的 `8001` 端口、向量模型访问权限和文档的 `error_message`。
- 对话返回 404：先通过创建会话接口取得有效会话 ID。

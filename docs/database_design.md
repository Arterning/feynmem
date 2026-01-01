# FeynMem 数据库设计

## 技术选型
- 数据库：PostgreSQL
- AI 服务：支持 Deepseek、OpenAI API、Claude（通过环境变量配置）
- ORM：建议使用 GORM

## 核心表结构

### 1. users - 用户表
```sql
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    nickname VARCHAR(50),
    avatar_url VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP,
    status SMALLINT NOT NULL DEFAULT 1 -- 1:正常 0:禁用
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
```

### 2. knowledge_points - 知识点表
```sql
CREATE TABLE knowledge_points (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50), -- 分类：编程、数学、语言等
    difficulty SMALLINT DEFAULT 1, -- 难度：1-5
    status SMALLINT NOT NULL DEFAULT 1, -- 1:学习中 2:已掌握 3:需加强 0:已归档
    original_content TEXT, -- 原始内容（如果是文字录入）
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    first_learned_at TIMESTAMP, -- 首次学习时间（用于计算艾宾浩斯曲线）

    -- 统计字段
    total_reviews INT DEFAULT 0, -- 总复习次数
    completed_reviews INT DEFAULT 0, -- 完成的复习次数

    CONSTRAINT fk_knowledge_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX idx_kp_user_id ON knowledge_points(user_id);
CREATE INDEX idx_kp_status ON knowledge_points(status);
CREATE INDEX idx_kp_category ON knowledge_points(category);
CREATE INDEX idx_kp_first_learned ON knowledge_points(first_learned_at);
```

### 3. knowledge_materials - 知识点素材表
```sql
CREATE TABLE knowledge_materials (
    id BIGSERIAL PRIMARY KEY,
    knowledge_point_id BIGINT NOT NULL REFERENCES knowledge_points(id) ON DELETE CASCADE,
    material_type VARCHAR(20) NOT NULL, -- text, image, pdf, audio, video, url
    file_path VARCHAR(500), -- 文件存储路径
    file_name VARCHAR(255), -- 原始文件名
    file_size BIGINT, -- 文件大小（字节）
    mime_type VARCHAR(100), -- MIME 类型
    url VARCHAR(500), -- 如果是 URL 类型
    content TEXT, -- 如果是文本类型，直接存储内容
    thumbnail_path VARCHAR(500), -- 缩略图路径（用于图片、视频、PDF）
    duration INT, -- 音视频时长（秒）
    metadata JSONB, -- 其他元数据（如 PDF 页数、图片尺寸等）
    order_num INT DEFAULT 0, -- 排序
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_material_kp FOREIGN KEY (knowledge_point_id) REFERENCES knowledge_points(id)
);

CREATE INDEX idx_km_kp_id ON knowledge_materials(knowledge_point_id);
CREATE INDEX idx_km_type ON knowledge_materials(material_type);
```

### 4. knowledge_concepts - 知识点概念拆解表
```sql
CREATE TABLE knowledge_concepts (
    id BIGSERIAL PRIMARY KEY,
    knowledge_point_id BIGINT NOT NULL REFERENCES knowledge_points(id) ON DELETE CASCADE,
    concept_type VARCHAR(20) NOT NULL, -- core_concept:核心概念 keyword:关键词 logic:逻辑关系
    content TEXT NOT NULL,
    order_num INT DEFAULT 0, -- 排序
    parent_id BIGINT, -- 父概念 ID（用于表示逻辑关系的层级）
    metadata JSONB, -- 额外信息，如关联关系、图形化数据等
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_concept_kp FOREIGN KEY (knowledge_point_id) REFERENCES knowledge_points(id),
    CONSTRAINT fk_concept_parent FOREIGN KEY (parent_id) REFERENCES knowledge_concepts(id) ON DELETE SET NULL
);

CREATE INDEX idx_kc_kp_id ON knowledge_concepts(knowledge_point_id);
CREATE INDEX idx_kc_type ON knowledge_concepts(concept_type);
CREATE INDEX idx_kc_parent ON knowledge_concepts(parent_id);
```

### 5. feynman_explanations - 费曼复述记录表
```sql
CREATE TABLE feynman_explanations (
    id BIGSERIAL PRIMARY KEY,
    knowledge_point_id BIGINT NOT NULL REFERENCES knowledge_points(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    explanation_text TEXT NOT NULL, -- 用户复述的内容
    audio_path VARCHAR(500), -- 如果是语音复述，存储音频路径

    -- AI 分析结果
    complexity_score DECIMAL(3,2), -- 复杂度评分 0-1，越低越通俗
    is_simple_enough BOOLEAN, -- 是否足够简单
    ai_feedback TEXT, -- AI 反馈建议
    technical_terms JSONB, -- 识别出的专业术语列表
    ai_provider VARCHAR(20), -- 使用的 AI 提供商：deepseek, openai, claude
    ai_model VARCHAR(50), -- 使用的具体模型

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_fe_kp FOREIGN KEY (knowledge_point_id) REFERENCES knowledge_points(id),
    CONSTRAINT fk_fe_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX idx_fe_kp_id ON feynman_explanations(knowledge_point_id);
CREATE INDEX idx_fe_user_id ON feynman_explanations(user_id);
CREATE INDEX idx_fe_created ON feynman_explanations(created_at);
```

### 6. review_schedules - 复习计划表（艾宾浩斯曲线）
```sql
CREATE TABLE review_schedules (
    id BIGSERIAL PRIMARY KEY,
    knowledge_point_id BIGINT NOT NULL REFERENCES knowledge_points(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    review_round SMALLINT NOT NULL, -- 复习轮次：1-8
    scheduled_at TIMESTAMP NOT NULL, -- 计划复习时间
    status SMALLINT NOT NULL DEFAULT 0, -- 0:待复习 1:已完成 2:已跳过 3:延期
    completed_at TIMESTAMP, -- 实际完成时间
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_rs_kp FOREIGN KEY (knowledge_point_id) REFERENCES knowledge_points(id),
    CONSTRAINT fk_rs_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT unique_review_round UNIQUE (knowledge_point_id, review_round)
);

CREATE INDEX idx_rs_kp_id ON review_schedules(knowledge_point_id);
CREATE INDEX idx_rs_user_id ON review_schedules(user_id);
CREATE INDEX idx_rs_scheduled ON review_schedules(scheduled_at);
CREATE INDEX idx_rs_status ON review_schedules(status);

COMMENT ON COLUMN review_schedules.review_round IS '1:5分钟 2:30分钟 3:12小时 4:1天 5:2天 6:4天 7:7天 8:15天';
```

### 7. review_records - 复习记录表
```sql
CREATE TABLE review_records (
    id BIGSERIAL PRIMARY KEY,
    review_schedule_id BIGINT NOT NULL REFERENCES review_schedules(id) ON DELETE CASCADE,
    knowledge_point_id BIGINT NOT NULL REFERENCES knowledge_points(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- 复习评估
    mastery_level SMALLINT, -- 掌握程度：1-5
    difficulty_rating SMALLINT, -- 难度评价：1-5
    time_spent INT, -- 花费时间（秒）
    notes TEXT, -- 复习笔记

    -- 复习方式
    review_method VARCHAR(20), -- view:查看 recite:背诵 test:测试 practice:练习

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_rr_schedule FOREIGN KEY (review_schedule_id) REFERENCES review_schedules(id),
    CONSTRAINT fk_rr_kp FOREIGN KEY (knowledge_point_id) REFERENCES knowledge_points(id),
    CONSTRAINT fk_rr_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX idx_rr_schedule_id ON review_records(review_schedule_id);
CREATE INDEX idx_rr_kp_id ON review_records(knowledge_point_id);
CREATE INDEX idx_rr_user_id ON review_records(user_id);
CREATE INDEX idx_rr_created ON review_records(created_at);
```

### 8. system_configs - 系统配置表
```sql
CREATE TABLE system_configs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE, -- NULL 表示全局配置
    config_key VARCHAR(100) NOT NULL,
    config_value TEXT NOT NULL,
    config_type VARCHAR(20) DEFAULT 'string', -- string, number, boolean, json
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT unique_user_config UNIQUE (user_id, config_key)
);

CREATE INDEX idx_sc_user_id ON system_configs(user_id);
CREATE INDEX idx_sc_key ON system_configs(config_key);

COMMENT ON TABLE system_configs IS '存储 AI 配置等系统参数';
COMMENT ON COLUMN system_configs.config_key IS '如: ai_provider, ai_model, ai_api_key, ebbinghaus_intervals 等';
```

## 艾宾浩斯复习间隔配置

建议在代码中定义常量或存储在配置表中：

```go
// 艾宾浩斯复习间隔（以分钟为单位）
var EbbinghausIntervals = []struct {
    Round    int
    Minutes  int
    Label    string
}{
    {1, 5, "5分钟后"},
    {2, 30, "30分钟后"},
    {3, 720, "12小时后"},      // 12 * 60
    {4, 1440, "1天后"},        // 24 * 60
    {5, 2880, "2天后"},        // 48 * 60
    {6, 5760, "4天后"},        // 96 * 60
    {7, 10080, "7天后"},       // 168 * 60
    {8, 21600, "15天后"},      // 360 * 60
}
```

## 数据库初始化说明

1. 创建数据库：`CREATE DATABASE feynmem WITH ENCODING 'UTF8';`
2. 启用必要的扩展（如需要）：`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`
3. 按顺序执行上述建表语句
4. 考虑添加触发器自动更新 `updated_at` 字段

## 后续扩展建议

1. **标签系统**：可以添加 `tags` 表和 `knowledge_point_tags` 关联表
2. **学习统计**：可以添加 `learning_statistics` 表记录每日学习数据
3. **成就系统**：可以添加 `achievements` 和 `user_achievements` 表
4. **分享功能**：可以添加 `shared_knowledge` 表支持知识点分享

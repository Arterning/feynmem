-- FeynMem 数据库初始化脚本
-- 使用 PostgreSQL

-- 1. users - 用户表
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    nickname VARCHAR(50),
    avatar_url VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP,
    status SMALLINT NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

COMMENT ON TABLE users IS '用户表';
COMMENT ON COLUMN users.status IS '1:正常 0:禁用';

-- 2. knowledge_points - 知识点表
CREATE TABLE IF NOT EXISTS knowledge_points (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50),
    difficulty SMALLINT DEFAULT 1,
    status SMALLINT NOT NULL DEFAULT 1,
    original_content TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    first_learned_at TIMESTAMP,
    total_reviews INT DEFAULT 0,
    completed_reviews INT DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_kp_user_id ON knowledge_points(user_id);
CREATE INDEX IF NOT EXISTS idx_kp_status ON knowledge_points(status);
CREATE INDEX IF NOT EXISTS idx_kp_category ON knowledge_points(category);
CREATE INDEX IF NOT EXISTS idx_kp_first_learned ON knowledge_points(first_learned_at);

COMMENT ON TABLE knowledge_points IS '知识点表';
COMMENT ON COLUMN knowledge_points.difficulty IS '难度：1-5';
COMMENT ON COLUMN knowledge_points.status IS '1:学习中 2:已掌握 3:需加强 0:已归档';

-- 3. knowledge_materials - 知识点素材表
CREATE TABLE IF NOT EXISTS knowledge_materials (
    id BIGSERIAL PRIMARY KEY,
    knowledge_point_id BIGINT NOT NULL REFERENCES knowledge_points(id) ON DELETE CASCADE,
    material_type VARCHAR(20) NOT NULL,
    file_path VARCHAR(500),
    file_name VARCHAR(255),
    file_size BIGINT,
    mime_type VARCHAR(100),
    url VARCHAR(500),
    content TEXT,
    thumbnail_path VARCHAR(500),
    duration INT,
    metadata JSONB,
    order_num INT DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_km_kp_id ON knowledge_materials(knowledge_point_id);
CREATE INDEX IF NOT EXISTS idx_km_type ON knowledge_materials(material_type);

COMMENT ON TABLE knowledge_materials IS '知识点素材表';
COMMENT ON COLUMN knowledge_materials.material_type IS 'text, image, pdf, audio, video, url';

-- 4. knowledge_concepts - 知识点概念拆解表
CREATE TABLE IF NOT EXISTS knowledge_concepts (
    id BIGSERIAL PRIMARY KEY,
    knowledge_point_id BIGINT NOT NULL REFERENCES knowledge_points(id) ON DELETE CASCADE,
    concept_type VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    order_num INT DEFAULT 0,
    parent_id BIGINT REFERENCES knowledge_concepts(id) ON DELETE SET NULL,
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_kc_kp_id ON knowledge_concepts(knowledge_point_id);
CREATE INDEX IF NOT EXISTS idx_kc_type ON knowledge_concepts(concept_type);
CREATE INDEX IF NOT EXISTS idx_kc_parent ON knowledge_concepts(parent_id);

COMMENT ON TABLE knowledge_concepts IS '知识点概念拆解表';
COMMENT ON COLUMN knowledge_concepts.concept_type IS 'core_concept:核心概念 keyword:关键词 logic:逻辑关系';

-- 5. feynman_explanations - 费曼复述记录表
CREATE TABLE IF NOT EXISTS feynman_explanations (
    id BIGSERIAL PRIMARY KEY,
    knowledge_point_id BIGINT NOT NULL REFERENCES knowledge_points(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    explanation_text TEXT NOT NULL,
    audio_path VARCHAR(500),
    complexity_score DECIMAL(3,2),
    is_simple_enough BOOLEAN,
    ai_feedback TEXT,
    technical_terms JSONB,
    ai_provider VARCHAR(20),
    ai_model VARCHAR(50),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_fe_kp_id ON feynman_explanations(knowledge_point_id);
CREATE INDEX IF NOT EXISTS idx_fe_user_id ON feynman_explanations(user_id);
CREATE INDEX IF NOT EXISTS idx_fe_created ON feynman_explanations(created_at);

COMMENT ON TABLE feynman_explanations IS '费曼复述记录表';
COMMENT ON COLUMN feynman_explanations.complexity_score IS '复杂度评分 0-1，越低越通俗';
COMMENT ON COLUMN feynman_explanations.ai_provider IS 'deepseek, openai, claude';

-- 6. review_schedules - 复习计划表
CREATE TABLE IF NOT EXISTS review_schedules (
    id BIGSERIAL PRIMARY KEY,
    knowledge_point_id BIGINT NOT NULL REFERENCES knowledge_points(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    review_round SMALLINT NOT NULL,
    scheduled_at TIMESTAMP NOT NULL,
    status SMALLINT NOT NULL DEFAULT 0,
    completed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_review_round UNIQUE (knowledge_point_id, review_round)
);

CREATE INDEX IF NOT EXISTS idx_rs_kp_id ON review_schedules(knowledge_point_id);
CREATE INDEX IF NOT EXISTS idx_rs_user_id ON review_schedules(user_id);
CREATE INDEX IF NOT EXISTS idx_rs_scheduled ON review_schedules(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_rs_status ON review_schedules(status);

COMMENT ON TABLE review_schedules IS '复习计划表（艾宾浩斯曲线）';
COMMENT ON COLUMN review_schedules.review_round IS '1:5分钟 2:30分钟 3:12小时 4:1天 5:2天 6:4天 7:7天 8:15天';
COMMENT ON COLUMN review_schedules.status IS '0:待复习 1:已完成 2:已跳过 3:延期';

-- 7. review_records - 复习记录表
CREATE TABLE IF NOT EXISTS review_records (
    id BIGSERIAL PRIMARY KEY,
    review_schedule_id BIGINT NOT NULL REFERENCES review_schedules(id) ON DELETE CASCADE,
    knowledge_point_id BIGINT NOT NULL REFERENCES knowledge_points(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mastery_level SMALLINT,
    difficulty_rating SMALLINT,
    time_spent INT,
    notes TEXT,
    review_method VARCHAR(20),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_rr_schedule_id ON review_records(review_schedule_id);
CREATE INDEX IF NOT EXISTS idx_rr_kp_id ON review_records(knowledge_point_id);
CREATE INDEX IF NOT EXISTS idx_rr_user_id ON review_records(user_id);
CREATE INDEX IF NOT EXISTS idx_rr_created ON review_records(created_at);

COMMENT ON TABLE review_records IS '复习记录表';
COMMENT ON COLUMN review_records.mastery_level IS '掌握程度：1-5';
COMMENT ON COLUMN review_records.difficulty_rating IS '难度评价：1-5';
COMMENT ON COLUMN review_records.review_method IS 'view:查看 recite:背诵 test:测试 practice:练习';

-- 8. system_configs - 系统配置表
CREATE TABLE IF NOT EXISTS system_configs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    config_key VARCHAR(100) NOT NULL,
    config_value TEXT NOT NULL,
    config_type VARCHAR(20) DEFAULT 'string',
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_user_config UNIQUE (user_id, config_key)
);

CREATE INDEX IF NOT EXISTS idx_sc_user_id ON system_configs(user_id);
CREATE INDEX IF NOT EXISTS idx_sc_key ON system_configs(config_key);

COMMENT ON TABLE system_configs IS '系统配置表';
COMMENT ON COLUMN system_configs.user_id IS 'NULL 表示全局配置';
COMMENT ON COLUMN system_configs.config_key IS 'ai_provider, ai_model, ai_api_key, ai_base_url 等';
COMMENT ON COLUMN system_configs.config_type IS 'string, number, boolean, json';

-- 创建 updated_at 自动更新触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 为需要的表添加触发器
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_knowledge_points_updated_at BEFORE UPDATE ON knowledge_points
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_knowledge_concepts_updated_at BEFORE UPDATE ON knowledge_concepts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_review_schedules_updated_at BEFORE UPDATE ON review_schedules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_system_configs_updated_at BEFORE UPDATE ON system_configs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

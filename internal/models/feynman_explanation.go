package models

import (
	"time"
)

type FeynmanExplanation struct {
	ID                int64     `gorm:"primaryKey;autoIncrement" json:"id"`
	KnowledgePointID  int64     `gorm:"not null;index" json:"knowledge_point_id"`
	UserID            int64     `gorm:"not null;index" json:"user_id"`
	ExplanationText   string    `gorm:"type:text;not null" json:"explanation_text"`
	AudioPath         string    `gorm:"type:varchar(500)" json:"audio_path"`

	// AI 分析结果
	ComplexityScore   *float64  `gorm:"type:decimal(3,2)" json:"complexity_score"` // 0-1
	IsSimpleEnough    *bool     `json:"is_simple_enough"`
	AIFeedback        string    `gorm:"type:text" json:"ai_feedback"`
	TechnicalTerms    JSONB     `gorm:"type:jsonb" json:"technical_terms"`
	AIProvider        string    `gorm:"type:varchar(20)" json:"ai_provider"` // deepseek, openai, claude
	AIModel           string    `gorm:"type:varchar(50)" json:"ai_model"`

	CreatedAt         time.Time `gorm:"not null;default:CURRENT_TIMESTAMP;index" json:"created_at"`

	// 关联
	KnowledgePoint KnowledgePoint `gorm:"foreignKey:KnowledgePointID" json:"-"`
	User           User           `gorm:"foreignKey:UserID" json:"-"`
}

func (FeynmanExplanation) TableName() string {
	return "feynman_explanations"
}

// AI 提供商常量
const (
	AIProviderDeepseek = "deepseek"
	AIProviderOpenAI   = "openai"
	AIProviderClaude   = "claude"
)

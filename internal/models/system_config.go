package models

import (
	"time"
)

type SystemConfig struct {
	ID          int64     `gorm:"primaryKey;autoIncrement" json:"id"`
	UserID      *int64    `gorm:"index" json:"user_id"` // NULL 表示全局配置
	ConfigKey   string    `gorm:"type:varchar(100);not null;index" json:"config_key"`
	ConfigValue string    `gorm:"type:text;not null" json:"config_value"`
	ConfigType  string    `gorm:"type:varchar(20);default:'string'" json:"config_type"` // string, number, boolean, json
	Description string    `gorm:"type:text" json:"description"`
	CreatedAt   time.Time `gorm:"not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt   time.Time `gorm:"not null;default:CURRENT_TIMESTAMP" json:"updated_at"`

	// 关联
	User *User `gorm:"foreignKey:UserID" json:"-"`
}

func (SystemConfig) TableName() string {
	return "system_configs"
}

// 配置键常量
const (
	ConfigKeyAIProvider = "ai_provider" // deepseek, openai, claude
	ConfigKeyAIModel    = "ai_model"
	ConfigKeyAIAPIKey   = "ai_api_key"
	ConfigKeyAIBaseURL  = "ai_base_url"
)

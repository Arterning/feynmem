package models

import (
	"database/sql/driver"
	"encoding/json"
	"time"
)

// JSONB 类型用于存储 PostgreSQL 的 JSONB 字段
type JSONB map[string]interface{}

func (j JSONB) Value() (driver.Value, error) {
	return json.Marshal(j)
}

func (j *JSONB) Scan(value interface{}) error {
	if value == nil {
		*j = make(JSONB)
		return nil
	}
	bytes, ok := value.([]byte)
	if !ok {
		return nil
	}
	return json.Unmarshal(bytes, j)
}

type KnowledgeMaterial struct {
	ID                int64     `gorm:"primaryKey;autoIncrement" json:"id"`
	KnowledgePointID  int64     `gorm:"not null;index" json:"knowledge_point_id"`
	MaterialType      string    `gorm:"type:varchar(20);not null;index" json:"material_type"` // text, image, pdf, audio, video, url
	FilePath          string    `gorm:"type:varchar(500)" json:"file_path"`
	FileName          string    `gorm:"type:varchar(255)" json:"file_name"`
	FileSize          int64     `json:"file_size"`
	MimeType          string    `gorm:"type:varchar(100)" json:"mime_type"`
	URL               string    `gorm:"type:varchar(500)" json:"url"`
	Content           string    `gorm:"type:text" json:"content"`
	ThumbnailPath     string    `gorm:"type:varchar(500)" json:"thumbnail_path"`
	Duration          int       `json:"duration"` // 秒
	Metadata          JSONB     `gorm:"type:jsonb" json:"metadata"`
	OrderNum          int       `gorm:"default:0" json:"order_num"`
	CreatedAt         time.Time `gorm:"not null;default:CURRENT_TIMESTAMP" json:"created_at"`

	// 关联
	KnowledgePoint KnowledgePoint `gorm:"foreignKey:KnowledgePointID" json:"-"`
}

func (KnowledgeMaterial) TableName() string {
	return "knowledge_materials"
}

// 素材类型常量
const (
	MaterialTypeText  = "text"
	MaterialTypeImage = "image"
	MaterialTypePDF   = "pdf"
	MaterialTypeAudio = "audio"
	MaterialTypeVideo = "video"
	MaterialTypeURL   = "url"
)

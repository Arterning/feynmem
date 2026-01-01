package models

import (
	"time"
)

type KnowledgeConcept struct {
	ID                int64     `gorm:"primaryKey;autoIncrement" json:"id"`
	KnowledgePointID  int64     `gorm:"not null;index" json:"knowledge_point_id"`
	ConceptType       string    `gorm:"type:varchar(20);not null;index" json:"concept_type"` // core_concept, keyword, logic
	Content           string    `gorm:"type:text;not null" json:"content"`
	OrderNum          int       `gorm:"default:0" json:"order_num"`
	ParentID          *int64    `gorm:"index" json:"parent_id"`
	Metadata          JSONB     `gorm:"type:jsonb" json:"metadata"`
	CreatedAt         time.Time `gorm:"not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt         time.Time `gorm:"not null;default:CURRENT_TIMESTAMP" json:"updated_at"`

	// 关联
	KnowledgePoint KnowledgePoint    `gorm:"foreignKey:KnowledgePointID" json:"-"`
	Parent         *KnowledgeConcept `gorm:"foreignKey:ParentID" json:"parent,omitempty"`
	Children       []KnowledgeConcept `gorm:"foreignKey:ParentID" json:"children,omitempty"`
}

func (KnowledgeConcept) TableName() string {
	return "knowledge_concepts"
}

// 概念类型常量
const (
	ConceptTypeCore    = "core_concept" // 核心概念
	ConceptTypeKeyword = "keyword"      // 关键词
	ConceptTypeLogic   = "logic"        // 逻辑关系
)

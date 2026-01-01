package models

import (
	"time"
)

type KnowledgePoint struct {
	ID               int64      `gorm:"primaryKey;autoIncrement" json:"id"`
	UserID           int64      `gorm:"not null;index" json:"user_id"`
	Title            string     `gorm:"type:varchar(255);not null" json:"title"`
	Description      string     `gorm:"type:text" json:"description"`
	Category         string     `gorm:"type:varchar(50);index" json:"category"`
	Difficulty       int16      `gorm:"default:1" json:"difficulty"` // 1-5
	Status           int16      `gorm:"not null;default:1;index" json:"status"` // 1:学习中 2:已掌握 3:需加强 0:已归档
	OriginalContent  string     `gorm:"type:text" json:"original_content"`
	CreatedAt        time.Time  `gorm:"not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt        time.Time  `gorm:"not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	FirstLearnedAt   *time.Time `gorm:"index" json:"first_learned_at"`
	TotalReviews     int        `gorm:"default:0" json:"total_reviews"`
	CompletedReviews int        `gorm:"default:0" json:"completed_reviews"`

	// 关联
	User                 User                   `gorm:"foreignKey:UserID" json:"-"`
	Materials            []KnowledgeMaterial    `gorm:"foreignKey:KnowledgePointID" json:"materials,omitempty"`
	Concepts             []KnowledgeConcept     `gorm:"foreignKey:KnowledgePointID" json:"concepts,omitempty"`
	FeynmanExplanations  []FeynmanExplanation   `gorm:"foreignKey:KnowledgePointID" json:"feynman_explanations,omitempty"`
	ReviewSchedules      []ReviewSchedule       `gorm:"foreignKey:KnowledgePointID" json:"review_schedules,omitempty"`
	ReviewRecords        []ReviewRecord         `gorm:"foreignKey:KnowledgePointID" json:"review_records,omitempty"`
}

func (KnowledgePoint) TableName() string {
	return "knowledge_points"
}

// 知识点状态常量
const (
	KnowledgeStatusArchived   = 0 // 已归档
	KnowledgeStatusLearning   = 1 // 学习中
	KnowledgeStatusMastered   = 2 // 已掌握
	KnowledgeStatusNeedReview = 3 // 需加强
)

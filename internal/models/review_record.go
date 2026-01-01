package models

import (
	"time"
)

type ReviewRecord struct {
	ID                int64     `gorm:"primaryKey;autoIncrement" json:"id"`
	ReviewScheduleID  int64     `gorm:"not null;index" json:"review_schedule_id"`
	KnowledgePointID  int64     `gorm:"not null;index" json:"knowledge_point_id"`
	UserID            int64     `gorm:"not null;index" json:"user_id"`

	// 复习评估
	MasteryLevel      *int16    `json:"mastery_level"`    // 1-5
	DifficultyRating  *int16    `json:"difficulty_rating"` // 1-5
	TimeSpent         int       `json:"time_spent"`       // 秒
	Notes             string    `gorm:"type:text" json:"notes"`

	// 复习方式
	ReviewMethod      string    `gorm:"type:varchar(20)" json:"review_method"` // view, recite, test, practice

	CreatedAt         time.Time `gorm:"not null;default:CURRENT_TIMESTAMP;index" json:"created_at"`

	// 关联
	ReviewSchedule ReviewSchedule `gorm:"foreignKey:ReviewScheduleID" json:"-"`
	KnowledgePoint KnowledgePoint `gorm:"foreignKey:KnowledgePointID" json:"-"`
	User           User           `gorm:"foreignKey:UserID" json:"-"`
}

func (ReviewRecord) TableName() string {
	return "review_records"
}

// 复习方式常量
const (
	ReviewMethodView     = "view"     // 查看
	ReviewMethodRecite   = "recite"   // 背诵
	ReviewMethodTest     = "test"     // 测试
	ReviewMethodPractice = "practice" // 练习
)

package models

import (
	"time"
)

type ReviewSchedule struct {
	ID                int64      `gorm:"primaryKey;autoIncrement" json:"id"`
	KnowledgePointID  int64      `gorm:"not null;index" json:"knowledge_point_id"`
	UserID            int64      `gorm:"not null;index" json:"user_id"`
	ReviewRound       int16      `gorm:"not null" json:"review_round"` // 1-8
	ScheduledAt       time.Time  `gorm:"not null;index" json:"scheduled_at"`
	Status            int16      `gorm:"not null;default:0;index" json:"status"` // 0:待复习 1:已完成 2:已跳过 3:延期
	CompletedAt       *time.Time `json:"completed_at"`
	CreatedAt         time.Time  `gorm:"not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt         time.Time  `gorm:"not null;default:CURRENT_TIMESTAMP" json:"updated_at"`

	// 关联
	KnowledgePoint *KnowledgePoint `gorm:"foreignKey:KnowledgePointID" json:"KnowledgePoint,omitempty"`
	User           *User           `gorm:"foreignKey:UserID" json:"-"`
	ReviewRecords  []ReviewRecord  `gorm:"foreignKey:ReviewScheduleID" json:"review_records,omitempty"`
}

func (ReviewSchedule) TableName() string {
	return "review_schedules"
}

// 复习状态常量
const (
	ReviewStatusPending   = 0 // 待复习
	ReviewStatusCompleted = 1 // 已完成
	ReviewStatusSkipped   = 2 // 已跳过
	ReviewStatusDelayed   = 3 // 延期
)

// 艾宾浩斯复习间隔配置（分钟）
type EbbinghausInterval struct {
	Round   int
	Minutes int
	Label   string
}

var EbbinghausIntervals = []EbbinghausInterval{
	{1, 5, "5分钟后"},
	{2, 30, "30分钟后"},
	{3, 720, "12小时后"},   // 12 * 60
	{4, 1440, "1天后"},     // 24 * 60
	{5, 2880, "2天后"},     // 48 * 60
	{6, 5760, "4天后"},     // 96 * 60
	{7, 10080, "7天后"},    // 168 * 60
	{8, 21600, "15天后"},   // 360 * 60
}

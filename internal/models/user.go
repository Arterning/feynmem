package models

import (
	"time"
)

type User struct {
	ID          int64      `gorm:"primaryKey;autoIncrement" json:"id"`
	Username    string     `gorm:"type:varchar(50);uniqueIndex;not null" json:"username"`
	Email       string     `gorm:"type:varchar(100);uniqueIndex;not null" json:"email"`
	PasswordHash string    `gorm:"type:varchar(255);not null" json:"-"`
	Nickname    string     `gorm:"type:varchar(50)" json:"nickname"`
	AvatarURL   string     `gorm:"type:varchar(255)" json:"avatar_url"`
	CreatedAt   time.Time  `gorm:"not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt   time.Time  `gorm:"not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	LastLoginAt *time.Time `json:"last_login_at"`
	Status      int16      `gorm:"not null;default:1" json:"status"` // 1:正常 0:禁用

	// 关联
	KnowledgePoints      []KnowledgePoint      `gorm:"foreignKey:UserID" json:"-"`
	FeynmanExplanations  []FeynmanExplanation  `gorm:"foreignKey:UserID" json:"-"`
	ReviewSchedules      []ReviewSchedule      `gorm:"foreignKey:UserID" json:"-"`
	ReviewRecords        []ReviewRecord        `gorm:"foreignKey:UserID" json:"-"`
}

func (User) TableName() string {
	return "users"
}

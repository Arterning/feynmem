package services

import (
	"time"

	"feynmem/internal/database"
	"feynmem/internal/models"
)

type ReviewService struct{}

func NewReviewService() *ReviewService {
	return &ReviewService{}
}

// CreateSchedulesForKnowledge 为知识点创建复习计划
func (s *ReviewService) CreateSchedulesForKnowledge(knowledgePointID, userID int64) error {
	db := database.DB

	now := time.Now()
	schedules := make([]models.ReviewSchedule, 0, len(models.EbbinghausIntervals))

	for _, interval := range models.EbbinghausIntervals {
		scheduledAt := now.Add(time.Duration(interval.Minutes) * time.Minute)

		schedule := models.ReviewSchedule{
			KnowledgePointID: knowledgePointID,
			UserID:           userID,
			ReviewRound:      int16(interval.Round),
			ScheduledAt:      scheduledAt,
			Status:           models.ReviewStatusPending,
		}
		schedules = append(schedules, schedule)
	}

	return db.Create(&schedules).Error
}

// GetSchedulesByKnowledge 获取知识点的所有复习计划
func (s *ReviewService) GetSchedulesByKnowledge(knowledgePointID, userID int64) ([]models.ReviewSchedule, error) {
	db := database.DB
	var schedules []models.ReviewSchedule

	err := db.Where("knowledge_point_id = ? AND user_id = ?", knowledgePointID, userID).
		Order("review_round ASC").
		Find(&schedules).Error

	return schedules, err
}

// GetUpcomingSchedules 获取用户即将到来的复习计划
func (s *ReviewService) GetUpcomingSchedules(userID int64, limit int) ([]models.ReviewSchedule, error) {
	db := database.DB
	var schedules []models.ReviewSchedule

	err := db.Preload("KnowledgePoint").
		Where("user_id = ? AND status = ? AND scheduled_at <= ?",
			userID, models.ReviewStatusPending, time.Now().Add(24*time.Hour)).
		Order("scheduled_at ASC").
		Limit(limit).
		Find(&schedules).Error

	return schedules, err
}

// GetDueSchedules 获取已到期的复习计划
func (s *ReviewService) GetDueSchedules(userID int64) ([]models.ReviewSchedule, error) {
	db := database.DB
	var schedules []models.ReviewSchedule

	err := db.Preload("KnowledgePoint").
		Where("user_id = ? AND status = ? AND scheduled_at <= ?",
			userID, models.ReviewStatusPending, time.Now()).
		Order("scheduled_at ASC").
		Find(&schedules).Error

	return schedules, err
}

// CompleteSchedule 完成复习计划
func (s *ReviewService) CompleteSchedule(scheduleID, userID int64) error {
	db := database.DB
	now := time.Now()

	return db.Model(&models.ReviewSchedule{}).
		Where("id = ? AND user_id = ?", scheduleID, userID).
		Updates(map[string]interface{}{
			"status":       models.ReviewStatusCompleted,
			"completed_at": &now,
		}).Error
}

// SkipSchedule 跳过复习计划
func (s *ReviewService) SkipSchedule(scheduleID, userID int64) error {
	db := database.DB

	return db.Model(&models.ReviewSchedule{}).
		Where("id = ? AND user_id = ?", scheduleID, userID).
		Update("status", models.ReviewStatusSkipped).Error
}

// DelaySchedule 延期复习计划
func (s *ReviewService) DelaySchedule(scheduleID, userID int64, delayMinutes int) error {
	db := database.DB

	var schedule models.ReviewSchedule
	if err := db.First(&schedule, "id = ? AND user_id = ?", scheduleID, userID).Error; err != nil {
		return err
	}

	newScheduledAt := schedule.ScheduledAt.Add(time.Duration(delayMinutes) * time.Minute)

	return db.Model(&schedule).
		Updates(map[string]interface{}{
			"scheduled_at": newScheduledAt,
			"status":       models.ReviewStatusDelayed,
		}).Error
}

// GetReviewStats 获取用户复习统计
func (s *ReviewService) GetReviewStats(userID int64) (map[string]interface{}, error) {
	db := database.DB

	stats := make(map[string]interface{})

	// 总计划数
	var total int64
	db.Model(&models.ReviewSchedule{}).
		Where("user_id = ?", userID).
		Count(&total)
	stats["total"] = total

	// 待复习
	var pending int64
	db.Model(&models.ReviewSchedule{}).
		Where("user_id = ? AND status = ?", userID, models.ReviewStatusPending).
		Count(&pending)
	stats["pending"] = pending

	// 已完成
	var completed int64
	db.Model(&models.ReviewSchedule{}).
		Where("user_id = ? AND status = ?", userID, models.ReviewStatusCompleted).
		Count(&completed)
	stats["completed"] = completed

	// 已到期（需要立即复习）
	var due int64
	db.Model(&models.ReviewSchedule{}).
		Where("user_id = ? AND status = ? AND scheduled_at <= ?",
			userID, models.ReviewStatusPending, time.Now()).
		Count(&due)
	stats["due"] = due

	return stats, nil
}

// DeleteSchedulesByKnowledge 删除知识点的所有复习计划
func (s *ReviewService) DeleteSchedulesByKnowledge(knowledgePointID, userID int64) error {
	db := database.DB
	return db.Where("knowledge_point_id = ? AND user_id = ?", knowledgePointID, userID).
		Delete(&models.ReviewSchedule{}).Error
}

package services

import (
	"errors"
	"time"

	"feynmem/internal/database"
	"feynmem/internal/models"

	"gorm.io/gorm"
)

type KnowledgeService struct{}

func NewKnowledgeService() *KnowledgeService {
	return &KnowledgeService{}
}

type CreateKnowledgeInput struct {
	Title           string `json:"title" binding:"required,min=1,max=255"`
	Description     string `json:"description"`
	Category        string `json:"category"`
	Difficulty      int16  `json:"difficulty"`
	OriginalContent string `json:"original_content"`
}

type UpdateKnowledgeInput struct {
	Title           string `json:"title" binding:"required,min=1,max=255"`
	Description     string `json:"description"`
	Category        string `json:"category"`
	Difficulty      int16  `json:"difficulty"`
	Status          int16  `json:"status"`
	OriginalContent string `json:"original_content"`
}

func (s *KnowledgeService) Create(userID int64, input *CreateKnowledgeInput) (*models.KnowledgePoint, error) {
	now := time.Now()
	kp := &models.KnowledgePoint{
		UserID:          userID,
		Title:           input.Title,
		Description:     input.Description,
		Category:        input.Category,
		Difficulty:      input.Difficulty,
		Status:          models.KnowledgeStatusLearning,
		OriginalContent: input.OriginalContent,
		FirstLearnedAt:  &now,
	}

	if kp.Difficulty < 1 || kp.Difficulty > 5 {
		kp.Difficulty = 1
	}

	if err := database.DB.Create(kp).Error; err != nil {
		return nil, err
	}

	// 自动创建复习计划
	reviewService := NewReviewService()
	if err := reviewService.CreateSchedulesForKnowledge(kp.ID, userID); err != nil {
		// 记录错误但不影响知识点创建
		// TODO: 可以添加日志记录
	}

	return kp, nil
}

func (s *KnowledgeService) Update(id, userID int64, input *UpdateKnowledgeInput) (*models.KnowledgePoint, error) {
	var kp models.KnowledgePoint

	if err := database.DB.Where("id = ? AND user_id = ?", id, userID).First(&kp).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("知识点不存在")
		}
		return nil, err
	}

	kp.Title = input.Title
	kp.Description = input.Description
	kp.Category = input.Category
	kp.Difficulty = input.Difficulty
	kp.Status = input.Status
	kp.OriginalContent = input.OriginalContent

	if err := database.DB.Save(&kp).Error; err != nil {
		return nil, err
	}

	return &kp, nil
}

func (s *KnowledgeService) GetByID(id, userID int64) (*models.KnowledgePoint, error) {
	var kp models.KnowledgePoint

	err := database.DB.
		Preload("Materials").
		Preload("Concepts").
		Where("id = ? AND user_id = ?", id, userID).
		First(&kp).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("知识点不存在")
		}
		return nil, err
	}

	return &kp, nil
}

func (s *KnowledgeService) List(userID int64, category string, status int16, page, pageSize int) ([]models.KnowledgePoint, int64, error) {
	var kps []models.KnowledgePoint
	var total int64

	query := database.DB.Model(&models.KnowledgePoint{}).Where("user_id = ?", userID)

	if category != "" {
		query = query.Where("category = ?", category)
	}

	if status >= 0 {
		query = query.Where("status = ?", status)
	}

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	offset := (page - 1) * pageSize
	err := query.
		Order("created_at DESC").
		Offset(offset).
		Limit(pageSize).
		Find(&kps).Error

	if err != nil {
		return nil, 0, err
	}

	return kps, total, nil
}

func (s *KnowledgeService) Delete(id, userID int64) error {
	result := database.DB.Where("id = ? AND user_id = ?", id, userID).Delete(&models.KnowledgePoint{})

	if result.Error != nil {
		return result.Error
	}

	if result.RowsAffected == 0 {
		return errors.New("知识点不存在")
	}

	// 删除相关的复习计划
	reviewService := NewReviewService()
	reviewService.DeleteSchedulesByKnowledge(id, userID)

	return nil
}

func (s *KnowledgeService) GetCategories(userID int64) ([]string, error) {
	var categories []string

	err := database.DB.Model(&models.KnowledgePoint{}).
		Where("user_id = ? AND category != ''", userID).
		Distinct("category").
		Pluck("category", &categories).Error

	if err != nil {
		return nil, err
	}

	return categories, nil
}

func (s *KnowledgeService) GetStats(userID int64) (map[string]int64, error) {
	stats := make(map[string]int64)

	var total, learning, mastered, needReview int64

	// 总数
	database.DB.Model(&models.KnowledgePoint{}).Where("user_id = ?", userID).Count(&total)
	stats["total"] = total

	// 学习中
	database.DB.Model(&models.KnowledgePoint{}).
		Where("user_id = ? AND status = ?", userID, models.KnowledgeStatusLearning).
		Count(&learning)
	stats["learning"] = learning

	// 已掌握
	database.DB.Model(&models.KnowledgePoint{}).
		Where("user_id = ? AND status = ?", userID, models.KnowledgeStatusMastered).
		Count(&mastered)
	stats["mastered"] = mastered

	// 需加强
	database.DB.Model(&models.KnowledgePoint{}).
		Where("user_id = ? AND status = ?", userID, models.KnowledgeStatusNeedReview).
		Count(&needReview)
	stats["need_review"] = needReview

	return stats, nil
}

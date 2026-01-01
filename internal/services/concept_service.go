package services

import (
	"errors"

	"feynmem/internal/database"
	"feynmem/internal/models"

	"gorm.io/gorm"
)

type ConceptService struct{}

func NewConceptService() *ConceptService {
	return &ConceptService{}
}

type CreateConceptInput struct {
	KnowledgePointID int64  `json:"knowledge_point_id" binding:"required"`
	ConceptType      string `json:"concept_type" binding:"required"`
	Content          string `json:"content" binding:"required"`
	ParentID         *int64 `json:"parent_id"`
	OrderNum         int    `json:"order_num"`
}

type UpdateConceptInput struct {
	ConceptType string `json:"concept_type" binding:"required"`
	Content     string `json:"content" binding:"required"`
	ParentID    *int64 `json:"parent_id"`
	OrderNum    int    `json:"order_num"`
}

func (s *ConceptService) Create(userID int64, input *CreateConceptInput) (*models.KnowledgeConcept, error) {
	// 验证知识点所属
	var kp models.KnowledgePoint
	if err := database.DB.Where("id = ? AND user_id = ?", input.KnowledgePointID, userID).First(&kp).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("知识点不存在")
		}
		return nil, err
	}

	concept := &models.KnowledgeConcept{
		KnowledgePointID: input.KnowledgePointID,
		ConceptType:      input.ConceptType,
		Content:          input.Content,
		ParentID:         input.ParentID,
		OrderNum:         input.OrderNum,
	}

	if err := database.DB.Create(concept).Error; err != nil {
		return nil, err
	}

	return concept, nil
}

func (s *ConceptService) Update(id, userID int64, input *UpdateConceptInput) (*models.KnowledgeConcept, error) {
	var concept models.KnowledgeConcept

	// 验证概念所属
	err := database.DB.
		Joins("JOIN knowledge_points ON knowledge_concepts.knowledge_point_id = knowledge_points.id").
		Where("knowledge_concepts.id = ? AND knowledge_points.user_id = ?", id, userID).
		First(&concept).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("概念不存在")
		}
		return nil, err
	}

	concept.ConceptType = input.ConceptType
	concept.Content = input.Content
	concept.ParentID = input.ParentID
	concept.OrderNum = input.OrderNum

	if err := database.DB.Save(&concept).Error; err != nil {
		return nil, err
	}

	return &concept, nil
}

func (s *ConceptService) Delete(id, userID int64) error {
	var concept models.KnowledgeConcept

	// 验证概念所属
	err := database.DB.
		Joins("JOIN knowledge_points ON knowledge_concepts.knowledge_point_id = knowledge_points.id").
		Where("knowledge_concepts.id = ? AND knowledge_points.user_id = ?", id, userID).
		First(&concept).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errors.New("概念不存在")
		}
		return err
	}

	if err := database.DB.Delete(&concept).Error; err != nil {
		return err
	}

	return nil
}

func (s *ConceptService) List(kpID, userID int64, conceptType string) ([]models.KnowledgeConcept, error) {
	// 验证知识点所属
	var kp models.KnowledgePoint
	if err := database.DB.Where("id = ? AND user_id = ?", kpID, userID).First(&kp).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("知识点不存在")
		}
		return nil, err
	}

	query := database.DB.Where("knowledge_point_id = ?", kpID)

	if conceptType != "" {
		query = query.Where("concept_type = ?", conceptType)
	}

	var concepts []models.KnowledgeConcept
	err := query.
		Order("order_num ASC, created_at ASC").
		Find(&concepts).Error

	if err != nil {
		return nil, err
	}

	return concepts, nil
}

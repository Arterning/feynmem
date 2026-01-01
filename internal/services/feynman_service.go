package services

import (
	"encoding/json"
	"errors"

	"feynmem/config"
	"feynmem/internal/database"
	"feynmem/internal/models"

	"gorm.io/gorm"
)

type FeynmanService struct {
	aiService *AIService
}

func NewFeynmanService(cfg *config.Config) *FeynmanService {
	return &FeynmanService{
		aiService: NewAIService(cfg),
	}
}

type CreateFeynmanInput struct {
	KnowledgePointID int64  `json:"knowledge_point_id" binding:"required"`
	ExplanationText  string `json:"explanation_text" binding:"required,min=10"`
}

type FeynmanAnalysisResult struct {
	Explanation     *models.FeynmanExplanation `json:"explanation"`
	ComplexityScore float64                    `json:"complexity_score"`
	IsSimpleEnough  bool                       `json:"is_simple_enough"`
	Feedback        string                     `json:"feedback"`
	TechnicalTerms  []string                   `json:"technical_terms"`
	Suggestions     []string                   `json:"suggestions"`
	PositiveAspects []string                   `json:"positive_aspects"`
}

func (s *FeynmanService) CreateAndAnalyze(userID int64, input *CreateFeynmanInput) (*FeynmanAnalysisResult, error) {
	// 获取知识点
	var kp models.KnowledgePoint
	if err := database.DB.Where("id = ? AND user_id = ?", input.KnowledgePointID, userID).First(&kp).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("知识点不存在")
		}
		return nil, err
	}

	// 获取原始内容用于对比
	originalContent := kp.OriginalContent
	if originalContent == "" {
		originalContent = kp.Title + "\n" + kp.Description
	}

	// 创建复述记录
	explanation := &models.FeynmanExplanation{
		KnowledgePointID: input.KnowledgePointID,
		UserID:           userID,
		ExplanationText:  input.ExplanationText,
	}

	// 调用 AI 进行分析
	analysis, err := s.aiService.AnalyzeSimplification(originalContent, input.ExplanationText)
	if err != nil {
		// 即使 AI 分析失败，也保存复述记录
		if err := database.DB.Create(explanation).Error; err != nil {
			return nil, err
		}

		return &FeynmanAnalysisResult{
			Explanation:     explanation,
			ComplexityScore: 0.5,
			IsSimpleEnough:  false,
			Feedback:        "AI 分析暂时不可用：" + err.Error(),
			TechnicalTerms:  []string{},
			Suggestions:     []string{},
			PositiveAspects: []string{},
		}, nil
	}

	// 保存分析结果
	explanation.ComplexityScore = &analysis.ComplexityScore
	explanation.IsSimpleEnough = &analysis.IsSimpleEnough
	explanation.AIFeedback = analysis.Feedback

	// 将术语列表转为 JSON
	if len(analysis.TechnicalTerms) > 0 {
		termsJSON, _ := json.Marshal(analysis.TechnicalTerms)
		explanation.TechnicalTerms = models.JSONB{}
		json.Unmarshal(termsJSON, &explanation.TechnicalTerms)
	}

	// TODO: 从配置中获取 AI 提供商和模型信息
	explanation.AIProvider = "deepseek" // 暂时硬编码，实际应从 config 获取
	explanation.AIModel = "deepseek-chat"

	if err := database.DB.Create(explanation).Error; err != nil {
		return nil, err
	}

	return &FeynmanAnalysisResult{
		Explanation:     explanation,
		ComplexityScore: analysis.ComplexityScore,
		IsSimpleEnough:  analysis.IsSimpleEnough,
		Feedback:        analysis.Feedback,
		TechnicalTerms:  analysis.TechnicalTerms,
		Suggestions:     analysis.Suggestions,
		PositiveAspects: analysis.PositiveAspects,
	}, nil
}

func (s *FeynmanService) GetByKnowledgePoint(kpID, userID int64) ([]models.FeynmanExplanation, error) {
	// 验证知识点所属
	var kp models.KnowledgePoint
	if err := database.DB.Where("id = ? AND user_id = ?", kpID, userID).First(&kp).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("知识点不存在")
		}
		return nil, err
	}

	var explanations []models.FeynmanExplanation
	err := database.DB.
		Where("knowledge_point_id = ?", kpID).
		Order("created_at DESC").
		Find(&explanations).Error

	if err != nil {
		return nil, err
	}

	return explanations, nil
}

func (s *FeynmanService) GetByID(id, userID int64) (*models.FeynmanExplanation, error) {
	var explanation models.FeynmanExplanation

	err := database.DB.
		Joins("JOIN knowledge_points ON feynman_explanations.knowledge_point_id = knowledge_points.id").
		Where("feynman_explanations.id = ? AND knowledge_points.user_id = ?", id, userID).
		First(&explanation).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("复述记录不存在")
		}
		return nil, err
	}

	return &explanation, nil
}

func (s *FeynmanService) Delete(id, userID int64) error {
	var explanation models.FeynmanExplanation

	err := database.DB.
		Joins("JOIN knowledge_points ON feynman_explanations.knowledge_point_id = knowledge_points.id").
		Where("feynman_explanations.id = ? AND knowledge_points.user_id = ?", id, userID).
		First(&explanation).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errors.New("复述记录不存在")
		}
		return err
	}

	if err := database.DB.Delete(&explanation).Error; err != nil {
		return err
	}

	return nil
}

func (s *FeynmanService) GetRecentExplanations(userID int64, limit int) ([]models.FeynmanExplanation, error) {
	var explanations []models.FeynmanExplanation

	err := database.DB.
		Joins("JOIN knowledge_points ON feynman_explanations.knowledge_point_id = knowledge_points.id").
		Where("knowledge_points.user_id = ?", userID).
		Preload("KnowledgePoint").
		Order("feynman_explanations.created_at DESC").
		Limit(limit).
		Find(&explanations).Error

	if err != nil {
		return nil, err
	}

	return explanations, nil
}

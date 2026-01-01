package handlers

import (
	"net/http"
	"strconv"

	"feynmem/config"
	"feynmem/internal/services"

	"github.com/gin-gonic/gin"
)

type FeynmanHandler struct {
	feynmanService   *services.FeynmanService
	knowledgeService *services.KnowledgeService
	cfg              *config.Config
}

func NewFeynmanHandler(cfg *config.Config) *FeynmanHandler {
	return &FeynmanHandler{
		feynmanService:   services.NewFeynmanService(cfg),
		knowledgeService: services.NewKnowledgeService(),
		cfg:              cfg,
	}
}

func (h *FeynmanHandler) getUserID(c *gin.Context) int64 {
	userID, _ := c.Get("user_id")
	return userID.(int64)
}

// CreateExplanation 创建复述并分析
func (h *FeynmanHandler) CreateExplanation(c *gin.Context) {
	userID := h.getUserID(c)

	var input services.CreateFeynmanInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "请填写完整的复述内容"})
		return
	}

	// 创建并分析
	result, err := h.feynmanService.CreateAndAnalyze(userID, &input)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success":          true,
		"explanation":      result.Explanation,
		"complexity_score": result.ComplexityScore,
		"is_simple_enough": result.IsSimpleEnough,
		"feedback":         result.Feedback,
		"technical_terms":  result.TechnicalTerms,
		"suggestions":      result.Suggestions,
		"positive_aspects": result.PositiveAspects,
	})
}

// DeleteExplanation 删除复述记录
func (h *FeynmanHandler) DeleteExplanation(c *gin.Context) {
	userID := h.getUserID(c)
	id, _ := strconv.ParseInt(c.Param("id"), 10, 64)

	if err := h.feynmanService.Delete(id, userID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}

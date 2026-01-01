package handlers

import (
	"net/http"
	"strconv"

	"feynmem/config"
	"feynmem/internal/services"

	"github.com/gin-contrib/sessions"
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

// ShowFeynmanPage 显示费曼复述页面
func (h *FeynmanHandler) ShowFeynmanPage(c *gin.Context) {
	userID := h.getUserID(c)
	session := sessions.Default(c)

	kpID, _ := strconv.ParseInt(c.Param("id"), 10, 64)

	// 获取知识点信息
	kp, err := h.knowledgeService.GetByID(kpID, userID)
	if err != nil {
		c.HTML(http.StatusNotFound, "error.html", gin.H{
			"Error": err.Error(),
		})
		return
	}

	// 获取历史复述记录
	explanations, _ := h.feynmanService.GetByKnowledgePoint(kpID, userID)

	c.HTML(http.StatusOK, "feynman_explain.html", gin.H{
		"Title":        "费曼复述 - " + kp.Title,
		"Nickname":     session.Get("nickname"),
		"Knowledge":    kp,
		"Explanations": explanations,
		"AIConfigured": h.cfg.AI.APIKey != "",
	})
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

// ShowExplanationDetail 显示复述详情
func (h *FeynmanHandler) ShowExplanationDetail(c *gin.Context) {
	userID := h.getUserID(c)
	session := sessions.Default(c)

	id, _ := strconv.ParseInt(c.Param("id"), 10, 64)

	explanation, err := h.feynmanService.GetByID(id, userID)
	if err != nil {
		c.HTML(http.StatusNotFound, "error.html", gin.H{
			"Error": err.Error(),
		})
		return
	}

	// 获取知识点信息
	kp, _ := h.knowledgeService.GetByID(explanation.KnowledgePointID, userID)

	c.HTML(http.StatusOK, "feynman_detail.html", gin.H{
		"Title":       "复述详情 - FeynMem",
		"Nickname":    session.Get("nickname"),
		"Explanation": explanation,
		"Knowledge":   kp,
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

// ShowHistoryPage 显示复述历史列表
func (h *FeynmanHandler) ShowHistoryPage(c *gin.Context) {
	userID := h.getUserID(c)
	session := sessions.Default(c)

	// 获取最近的复述记录
	explanations, err := h.feynmanService.GetRecentExplanations(userID, 50)
	if err != nil {
		c.HTML(http.StatusInternalServerError, "error.html", gin.H{
			"Error": err.Error(),
		})
		return
	}

	c.HTML(http.StatusOK, "feynman_history.html", gin.H{
		"Title":        "复述历史 - FeynMem",
		"Nickname":     session.Get("nickname"),
		"Explanations": explanations,
	})
}

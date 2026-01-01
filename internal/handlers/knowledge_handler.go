package handlers

import (
	"net/http"
	"strconv"

	"feynmem/internal/services"

	"github.com/gin-contrib/sessions"
	"github.com/gin-gonic/gin"
)

type KnowledgeHandler struct {
	knowledgeService *services.KnowledgeService
	materialService  *services.MaterialService
	conceptService   *services.ConceptService
}

func NewKnowledgeHandler() *KnowledgeHandler {
	return &KnowledgeHandler{
		knowledgeService: services.NewKnowledgeService(),
		materialService:  services.NewMaterialService(),
		conceptService:   services.NewConceptService(),
	}
}

func (h *KnowledgeHandler) getUserID(c *gin.Context) int64 {
	userID, _ := c.Get("user_id")
	return userID.(int64)
}

// ShowListPage 显示知识点列表页
func (h *KnowledgeHandler) ShowListPage(c *gin.Context) {
	userID := h.getUserID(c)
	session := sessions.Default(c)

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	category := c.Query("category")
	statusStr := c.Query("status")

	var status int16 = -1
	if statusStr != "" {
		s, _ := strconv.Atoi(statusStr)
		status = int16(s)
	}

	kps, total, err := h.knowledgeService.List(userID, category, status, page, 20)
	if err != nil {
		c.HTML(http.StatusInternalServerError, "error.html", gin.H{
			"Error": err.Error(),
		})
		return
	}

	categories, _ := h.knowledgeService.GetCategories(userID)
	stats, _ := h.knowledgeService.GetStats(userID)

	c.HTML(http.StatusOK, "base", gin.H{
		"Title":      "知识点管理 - FeynMem",
		"Nickname":   session.Get("nickname"),
		"Knowledge":  kps,
		"Total":      total,
		"Page":       page,
		"Categories": categories,
		"Stats":      stats,
		"Category":   category,
		"Status":     statusStr,
	})
}

// ShowCreatePage 显示添加知识点页面
func (h *KnowledgeHandler) ShowCreatePage(c *gin.Context) {
	session := sessions.Default(c)
	userID := h.getUserID(c)

	categories, _ := h.knowledgeService.GetCategories(userID)

	c.HTML(http.StatusOK, "base", gin.H{
		"Title":      "添加知识点 - FeynMem",
		"Nickname":   session.Get("nickname"),
		"Categories": categories,
	})
}

// Create 创建知识点
func (h *KnowledgeHandler) Create(c *gin.Context) {
	userID := h.getUserID(c)
	var input services.CreateKnowledgeInput

	if err := c.ShouldBind(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "请填写完整的信息"})
		return
	}

	kp, err := h.knowledgeService.Create(userID, &input)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "id": kp.ID})
}

// ShowDetailPage 显示知识点详情页
func (h *KnowledgeHandler) ShowDetailPage(c *gin.Context) {
	userID := h.getUserID(c)
	session := sessions.Default(c)

	id, _ := strconv.ParseInt(c.Param("id"), 10, 64)

	kp, err := h.knowledgeService.GetByID(id, userID)
	if err != nil {
		c.HTML(http.StatusNotFound, "error.html", gin.H{
			"Error": err.Error(),
		})
		return
	}

	c.HTML(http.StatusOK, "base", gin.H{
		"Title":     kp.Title + " - FeynMem",
		"Nickname":  session.Get("nickname"),
		"Knowledge": kp,
	})
}

// ShowEditPage 显示编辑知识点页面
func (h *KnowledgeHandler) ShowEditPage(c *gin.Context) {
	userID := h.getUserID(c)
	session := sessions.Default(c)

	id, _ := strconv.ParseInt(c.Param("id"), 10, 64)

	kp, err := h.knowledgeService.GetByID(id, userID)
	if err != nil {
		c.HTML(http.StatusNotFound, "error.html", gin.H{
			"Error": err.Error(),
		})
		return
	}

	categories, _ := h.knowledgeService.GetCategories(userID)

	c.HTML(http.StatusOK, "base", gin.H{
		"Title":      "编辑知识点 - FeynMem",
		"Nickname":   session.Get("nickname"),
		"Knowledge":  kp,
		"Categories": categories,
	})
}

// Update 更新知识点
func (h *KnowledgeHandler) Update(c *gin.Context) {
	userID := h.getUserID(c)
	id, _ := strconv.ParseInt(c.Param("id"), 10, 64)

	var input services.UpdateKnowledgeInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "请填写完整的信息"})
		return
	}

	kp, err := h.knowledgeService.Update(id, userID, &input)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "knowledge": kp})
}

// Delete 删除知识点
func (h *KnowledgeHandler) Delete(c *gin.Context) {
	userID := h.getUserID(c)
	id, _ := strconv.ParseInt(c.Param("id"), 10, 64)

	if err := h.knowledgeService.Delete(id, userID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}

// UploadMaterial 上传素材
func (h *KnowledgeHandler) UploadMaterial(c *gin.Context) {
	userID := h.getUserID(c)
	kpID, _ := strconv.ParseInt(c.Param("id"), 10, 64)

	materialType := c.PostForm("material_type")

	switch materialType {
	case "text":
		content := c.PostForm("content")
		material, err := h.materialService.CreateFromText(kpID, userID, content)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusOK, gin.H{"success": true, "material": material})

	case "url":
		url := c.PostForm("url")
		material, err := h.materialService.CreateFromURL(kpID, userID, url)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusOK, gin.H{"success": true, "material": material})

	default:
		// 文件上传
		file, err := c.FormFile("file")
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "请选择文件"})
			return
		}

		material, err := h.materialService.CreateFromFile(kpID, userID, file, materialType)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusOK, gin.H{"success": true, "material": material})
	}
}

// DeleteMaterial 删除素材
func (h *KnowledgeHandler) DeleteMaterial(c *gin.Context) {
	userID := h.getUserID(c)
	materialID, _ := strconv.ParseInt(c.Param("materialId"), 10, 64)

	if err := h.materialService.Delete(materialID, userID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}

// CreateConcept 创建概念
func (h *KnowledgeHandler) CreateConcept(c *gin.Context) {
	userID := h.getUserID(c)

	var input services.CreateConceptInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "请填写完整的信息"})
		return
	}

	concept, err := h.conceptService.Create(userID, &input)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "concept": concept})
}

// UpdateConcept 更新概念
func (h *KnowledgeHandler) UpdateConcept(c *gin.Context) {
	userID := h.getUserID(c)
	conceptID, _ := strconv.ParseInt(c.Param("conceptId"), 10, 64)

	var input services.UpdateConceptInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "请填写完整的信息"})
		return
	}

	concept, err := h.conceptService.Update(conceptID, userID, &input)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "concept": concept})
}

// DeleteConcept 删除概念
func (h *KnowledgeHandler) DeleteConcept(c *gin.Context) {
	userID := h.getUserID(c)
	conceptID, _ := strconv.ParseInt(c.Param("conceptId"), 10, 64)

	if err := h.conceptService.Delete(conceptID, userID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}

// JSON API 方法

// ListJSON 获取知识点列表（JSON）
func (h *KnowledgeHandler) ListJSON(c *gin.Context) {
	userID := h.getUserID(c)

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	category := c.Query("category")
	statusStr := c.Query("status")

	var status int16 = -1
	if statusStr != "" {
		s, _ := strconv.Atoi(statusStr)
		status = int16(s)
	}

	kps, total, err := h.knowledgeService.List(userID, category, status, page, 20)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"knowledge": kps,
		"total":     total,
		"page":      page,
	})
}

// GetJSON 获取单个知识点详情（JSON）
func (h *KnowledgeHandler) GetJSON(c *gin.Context) {
	userID := h.getUserID(c)
	id, _ := strconv.ParseInt(c.Param("id"), 10, 64)

	kp, err := h.knowledgeService.GetByID(id, userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "知识点不存在"})
		return
	}

	c.JSON(http.StatusOK, kp)
}

// GetStatsJSON 获取统计信息（JSON）
func (h *KnowledgeHandler) GetStatsJSON(c *gin.Context) {
	userID := h.getUserID(c)

	stats, err := h.knowledgeService.GetStats(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, stats)
}

// GetCategoriesJSON 获取分类列表（JSON）
func (h *KnowledgeHandler) GetCategoriesJSON(c *gin.Context) {
	userID := h.getUserID(c)

	categories, err := h.knowledgeService.GetCategories(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, categories)
}

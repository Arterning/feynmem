package handlers

import (
	"net/http"
	"strconv"

	"feynmem/internal/services"

	"github.com/gin-gonic/gin"
)

type ReviewHandler struct {
	reviewService *services.ReviewService
}

func NewReviewHandler() *ReviewHandler {
	return &ReviewHandler{
		reviewService: services.NewReviewService(),
	}
}

func (h *ReviewHandler) getUserID(c *gin.Context) int64 {
	userID, _ := c.Get("user_id")
	return userID.(int64)
}

// GetSchedulesByKnowledge 获取知识点的复习计划
func (h *ReviewHandler) GetSchedulesByKnowledge(c *gin.Context) {
	userID := h.getUserID(c)
	kpID, _ := strconv.ParseInt(c.Param("id"), 10, 64)

	schedules, err := h.reviewService.GetSchedulesByKnowledge(kpID, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"schedules": schedules})
}

// GetUpcomingSchedules 获取即将到来的复习计划
func (h *ReviewHandler) GetUpcomingSchedules(c *gin.Context) {
	userID := h.getUserID(c)
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))

	schedules, err := h.reviewService.GetUpcomingSchedules(userID, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"schedules": schedules})
}

// GetDueSchedules 获取已到期的复习计划
func (h *ReviewHandler) GetDueSchedules(c *gin.Context) {
	userID := h.getUserID(c)

	schedules, err := h.reviewService.GetDueSchedules(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"schedules": schedules})
}

// CompleteSchedule 完成复习
func (h *ReviewHandler) CompleteSchedule(c *gin.Context) {
	userID := h.getUserID(c)
	scheduleID, _ := strconv.ParseInt(c.Param("id"), 10, 64)

	if err := h.reviewService.CompleteSchedule(scheduleID, userID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}

// SkipSchedule 跳过复习
func (h *ReviewHandler) SkipSchedule(c *gin.Context) {
	userID := h.getUserID(c)
	scheduleID, _ := strconv.ParseInt(c.Param("id"), 10, 64)

	if err := h.reviewService.SkipSchedule(scheduleID, userID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}

// DelaySchedule 延期复习
func (h *ReviewHandler) DelaySchedule(c *gin.Context) {
	userID := h.getUserID(c)
	scheduleID, _ := strconv.ParseInt(c.Param("id"), 10, 64)

	var input struct {
		DelayMinutes int `json:"delay_minutes" binding:"required,min=1"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "请提供延期时长"})
		return
	}

	if err := h.reviewService.DelaySchedule(scheduleID, userID, input.DelayMinutes); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}

// GetReviewStats 获取复习统计
func (h *ReviewHandler) GetReviewStats(c *gin.Context) {
	userID := h.getUserID(c)

	stats, err := h.reviewService.GetReviewStats(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, stats)
}

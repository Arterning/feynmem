package routes

import (
	"strings"

	"feynmem/config"
	"feynmem/internal/handlers"
	"feynmem/internal/middleware"

	"github.com/gin-contrib/cors"
	"github.com/gin-contrib/sessions"
	"github.com/gin-contrib/sessions/cookie"
	"github.com/gin-gonic/gin"
)

func SetupRouter(cfg *config.Config) *gin.Engine {
	if cfg.Server.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.Default()

	// CORS 中间件
	r.Use(cors.New(cors.Config{
		AllowOriginFunc: func(origin string) bool {
			return strings.HasPrefix(origin, "http://localhost:") || strings.HasPrefix(origin, "http://127.0.0.1:")
		},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
	}))

	// Session 中间件
	store := cookie.NewStore([]byte(cfg.Session.Secret))
	r.Use(sessions.Sessions("feynmem_session", store))

	// 静态文件（用于上传的文件访问）
	r.Static("/uploads", cfg.Upload.Dir)

	// 初始化处理器
	authHandler := handlers.NewAuthHandler()
	knowledgeHandler := handlers.NewKnowledgeHandler()
	feynmanHandler := handlers.NewFeynmanHandler(cfg)
	reviewHandler := handlers.NewReviewHandler()

	// API 路由
	api := r.Group("/api")
	{
		// 认证 API（无需登录）
		auth := api.Group("/auth")
		{
			auth.POST("/register", authHandler.RegisterJSON)
			auth.POST("/login", authHandler.LoginJSON)
			auth.POST("/logout", authHandler.LogoutJSON)
			auth.GET("/me", middleware.AuthRequired(), authHandler.GetCurrentUserJSON)
		}

		// 需要认证的 API
		apiAuth := api.Use(middleware.AuthRequired())

		// 知识点 API
		apiAuth.GET("/knowledge", knowledgeHandler.ListJSON)
		apiAuth.GET("/knowledge/stats", knowledgeHandler.GetStatsJSON)
		apiAuth.GET("/knowledge/categories", knowledgeHandler.GetCategoriesJSON)
		apiAuth.GET("/knowledge/:id", knowledgeHandler.GetJSON)
		apiAuth.POST("/knowledge", knowledgeHandler.Create)
		apiAuth.PUT("/knowledge/:id", knowledgeHandler.Update)
		apiAuth.DELETE("/knowledge/:id", knowledgeHandler.Delete)

		// 素材管理
		apiAuth.POST("/knowledge/:id/materials", knowledgeHandler.UploadMaterial)
		apiAuth.DELETE("/materials/:materialId", knowledgeHandler.DeleteMaterial)

		// 概念管理
		apiAuth.POST("/concepts", knowledgeHandler.CreateConcept)
		apiAuth.PUT("/concepts/:conceptId", knowledgeHandler.UpdateConcept)
		apiAuth.DELETE("/concepts/:conceptId", knowledgeHandler.DeleteConcept)

		// 费曼复述 API
		apiAuth.POST("/feynman/explain", feynmanHandler.CreateExplanation)
		apiAuth.DELETE("/feynman/:id", feynmanHandler.DeleteExplanation)

		// 复习计划 API
		apiAuth.GET("/review/upcoming", reviewHandler.GetUpcomingSchedules)
		apiAuth.GET("/review/due", reviewHandler.GetDueSchedules)
		apiAuth.GET("/review/stats", reviewHandler.GetReviewStats)
		apiAuth.GET("/knowledge/:id/schedules", reviewHandler.GetSchedulesByKnowledge)
		apiAuth.POST("/review/:id/complete", reviewHandler.CompleteSchedule)
		apiAuth.POST("/review/:id/skip", reviewHandler.SkipSchedule)
		apiAuth.POST("/review/:id/delay", reviewHandler.DelaySchedule)
	}

	return r
}

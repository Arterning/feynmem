package database

import (
	"fmt"
	"log"

	"feynmem/config"
	// "feynmem/internal/models"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

var DB *gorm.DB

func Connect(cfg *config.Config) error {
	var err error

	// 设置 GORM 日志级别
	logLevel := logger.Info
	if cfg.Server.Env == "production" {
		logLevel = logger.Error
	}

	// 连接数据库
	DB, err = gorm.Open(postgres.Open(cfg.Database.DSN()), &gorm.Config{
		Logger: logger.Default.LogMode(logLevel),
	})

	if err != nil {
		return fmt.Errorf("数据库连接失败: %w", err)
	}

	log.Println("数据库连接成功")
	return nil
}

// AutoMigrate 自动迁移数据库表结构
func AutoMigrate() error {
	err := DB.AutoMigrate(
		// &models.User{},
		// &models.KnowledgePoint{},
		// &models.KnowledgeMaterial{},
		// &models.KnowledgeConcept{},
		// &models.FeynmanExplanation{},
		// &models.ReviewSchedule{},
		// &models.ReviewRecord{},
		// &models.SystemConfig{},
	)

	if err != nil {
		return fmt.Errorf("数据库迁移失败: %w", err)
	}

	log.Println("数据库表结构迁移成功")
	return nil
}

// Close 关闭数据库连接
func Close() error {
	sqlDB, err := DB.DB()
	if err != nil {
		return err
	}
	return sqlDB.Close()
}

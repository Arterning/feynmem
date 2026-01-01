package main

import (
	"fmt"
	"log"

	"feynmem/config"
	"feynmem/internal/database"
	"feynmem/internal/routes"
)

func main() {
	// 加载配置
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("配置加载失败: %v", err)
	}

	// 连接数据库
	if err := database.Connect(cfg); err != nil {
		log.Fatalf("数据库连接失败: %v", err)
	}
	defer database.Close()

	log.Println("数据库连接成功")
	log.Println("当前环境:", cfg.Server.Env)
	log.Println("AI 提供商:", cfg.AI.Provider)

	// 可选：自动迁移数据库表结构
	// 注意：首次使用建议使用 SQL 脚本，后续可以使用自动迁移
	// if err := database.AutoMigrate(); err != nil {
	// 	log.Fatalf("数据库迁移失败: %v", err)
	// }

	// 设置路由
	r := routes.SetupRouter(cfg)

	// 启动服务器
	addr := fmt.Sprintf(":%d", cfg.Server.Port)
	log.Printf("FeynMem 服务启动成功，访问 http://localhost%s\n", addr)

	if err := r.Run(addr); err != nil {
		log.Fatalf("服务器启动失败: %v", err)
	}
}

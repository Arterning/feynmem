package config

import (
	"fmt"
	"os"
	"strconv"

	"github.com/joho/godotenv"
)

type Config struct {
	Database DatabaseConfig
	Server   ServerConfig
	AI       AIConfig
	Upload   UploadConfig
	Session  SessionConfig
}

type DatabaseConfig struct {
	Host     string
	Port     int
	User     string
	Password string
	DBName   string
	SSLMode  string
}

type ServerConfig struct {
	Port int
	Env  string
}

type AIConfig struct {
	Provider string
	APIKey   string
	Model    string
	BaseURL  string
}

type UploadConfig struct {
	Dir         string
	MaxFileSize int64
}

type SessionConfig struct {
	Secret string
}

func Load() (*Config, error) {
	// 加载 .env 文件
	if err := godotenv.Load(); err != nil {
		// 如果 .env 文件不存在，不报错，继续使用环境变量
		fmt.Println("未找到 .env 文件，使用系统环境变量")
	}

	cfg := &Config{}

	// 数据库配置
	cfg.Database = DatabaseConfig{
		Host:     getEnv("DB_HOST", "localhost"),
		Port:     getEnvAsInt("DB_PORT", 5432),
		User:     getEnv("DB_USER", "feynmem"),
		Password: getEnv("DB_PASSWORD", ""),
		DBName:   getEnv("DB_NAME", "feynmem"),
		SSLMode:  getEnv("DB_SSLMODE", "disable"),
	}

	// 服务器配置
	cfg.Server = ServerConfig{
		Port: getEnvAsInt("SERVER_PORT", 8080),
		Env:  getEnv("SERVER_ENV", "development"),
	}

	// AI 配置
	provider := getEnv("AI_PROVIDER", "deepseek")
	cfg.AI = AIConfig{
		Provider: provider,
	}

	switch provider {
	case "deepseek":
		cfg.AI.APIKey = getEnv("DEEPSEEK_API_KEY", "")
		cfg.AI.Model = getEnv("DEEPSEEK_MODEL", "deepseek-chat")
		cfg.AI.BaseURL = getEnv("DEEPSEEK_BASE_URL", "https://api.deepseek.com/v1")
	case "openai":
		cfg.AI.APIKey = getEnv("OPENAI_API_KEY", "")
		cfg.AI.Model = getEnv("OPENAI_MODEL", "gpt-4")
		cfg.AI.BaseURL = getEnv("OPENAI_BASE_URL", "https://api.openai.com/v1")
	case "claude":
		cfg.AI.APIKey = getEnv("CLAUDE_API_KEY", "")
		cfg.AI.Model = getEnv("CLAUDE_MODEL", "claude-3-sonnet-20240229")
		cfg.AI.BaseURL = getEnv("CLAUDE_BASE_URL", "https://api.anthropic.com")
	}

	// 上传配置
	cfg.Upload = UploadConfig{
		Dir:         getEnv("UPLOAD_DIR", "./uploads"),
		MaxFileSize: getEnvAsInt64("MAX_UPLOAD_SIZE", 10485760), // 10MB
	}

	// Session 配置
	cfg.Session = SessionConfig{
		Secret: getEnv("SESSION_SECRET", "change-this-secret"),
	}

	return cfg, nil
}

func (c *DatabaseConfig) DSN() string {
	return fmt.Sprintf(
		"host=%s port=%d user=%s password=%s dbname=%s sslmode=%s",
		c.Host, c.Port, c.User, c.Password, c.DBName, c.SSLMode,
	)
}

func getEnv(key, defaultValue string) string {
	value := os.Getenv(key)
	if value == "" {
		return defaultValue
	}
	return value
}

func getEnvAsInt(key string, defaultValue int) int {
	valueStr := getEnv(key, "")
	if value, err := strconv.Atoi(valueStr); err == nil {
		return value
	}
	return defaultValue
}

func getEnvAsInt64(key string, defaultValue int64) int64 {
	valueStr := getEnv(key, "")
	if value, err := strconv.ParseInt(valueStr, 10, 64); err == nil {
		return value
	}
	return defaultValue
}

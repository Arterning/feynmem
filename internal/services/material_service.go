package services

import (
	"errors"
	"io"
	"mime/multipart"
	"os"
	"path/filepath"
	"time"

	"feynmem/internal/database"
	"feynmem/internal/models"

	"gorm.io/gorm"
)

type MaterialService struct{}

func NewMaterialService() *MaterialService {
	return &MaterialService{}
}

type CreateMaterialInput struct {
	KnowledgePointID int64  `json:"knowledge_point_id" binding:"required"`
	MaterialType     string `json:"material_type" binding:"required"`
	Content          string `json:"content"`
	URL              string `json:"url"`
	OrderNum         int    `json:"order_num"`
}

func (s *MaterialService) CreateFromFile(kpID, userID int64, file *multipart.FileHeader, materialType string) (*models.KnowledgeMaterial, error) {
	// 验证知识点所属
	var kp models.KnowledgePoint
	if err := database.DB.Where("id = ? AND user_id = ?", kpID, userID).First(&kp).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("知识点不存在")
		}
		return nil, err
	}

	// 根据 MIME 类型检测实际的素材类型
	mimeType := file.Header.Get("Content-Type")
	detectedType := detectMaterialType(mimeType, filepath.Ext(file.Filename))

	// 如果传入的 materialType 不是具体类型（如 "file"），则使用检测到的类型
	if materialType == "" || materialType == "file" {
		materialType = detectedType
	}

	// 生成文件名
	filename := time.Now().Format("20060102150405") + "_" + filepath.Base(file.Filename)

	// 创建上传目录
	uploadDir := filepath.Join("uploads", materialType, time.Now().Format("2006-01"))
	if err := os.MkdirAll(uploadDir, 0755); err != nil {
		return nil, err
	}

	// 保存文件
	filePath := filepath.Join(uploadDir, filename)
	src, err := file.Open()
	if err != nil {
		return nil, err
	}
	defer src.Close()

	dst, err := os.Create(filePath)
	if err != nil {
		return nil, err
	}
	defer dst.Close()

	if _, err = io.Copy(dst, src); err != nil {
		return nil, err
	}

	// 创建素材记录
	material := &models.KnowledgeMaterial{
		KnowledgePointID: kpID,
		MaterialType:     materialType,
		FilePath:         "/" + filepath.ToSlash(filePath), // 确保路径以 / 开头并使用正斜杠
		FileName:         file.Filename,
		FileSize:         file.Size,
		MimeType:         mimeType,
	}

	if err := database.DB.Create(material).Error; err != nil {
		// 删除已上传的文件
		os.Remove(filePath)
		return nil, err
	}

	return material, nil
}

// detectMaterialType 根据 MIME 类型和文件扩展名检测素材类型
func detectMaterialType(mimeType, ext string) string {
	// 首先根据 MIME 类型判断
	switch {
	case len(mimeType) > 0:
		if len(mimeType) >= 5 && mimeType[:5] == "image" {
			return models.MaterialTypeImage
		}
		if mimeType == "application/pdf" {
			return models.MaterialTypePDF
		}
		if len(mimeType) >= 5 && mimeType[:5] == "audio" {
			return models.MaterialTypeAudio
		}
		if len(mimeType) >= 5 && mimeType[:5] == "video" {
			return models.MaterialTypeVideo
		}
	}

	// 如果 MIME 类型判断失败，根据扩展名判断
	ext = filepath.Ext(ext)
	switch ext {
	case ".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp", ".svg":
		return models.MaterialTypeImage
	case ".pdf":
		return models.MaterialTypePDF
	case ".mp3", ".wav", ".ogg", ".m4a", ".flac":
		return models.MaterialTypeAudio
	case ".mp4", ".avi", ".mov", ".wmv", ".flv", ".webm":
		return models.MaterialTypeVideo
	default:
		return "file" // 其他类型
	}
}

func (s *MaterialService) CreateFromText(kpID, userID int64, content string) (*models.KnowledgeMaterial, error) {
	// 验证知识点所属
	var kp models.KnowledgePoint
	if err := database.DB.Where("id = ? AND user_id = ?", kpID, userID).First(&kp).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("知识点不存在")
		}
		return nil, err
	}

	material := &models.KnowledgeMaterial{
		KnowledgePointID: kpID,
		MaterialType:     models.MaterialTypeText,
		Content:          content,
	}

	if err := database.DB.Create(material).Error; err != nil {
		return nil, err
	}

	return material, nil
}

func (s *MaterialService) CreateFromURL(kpID, userID int64, url string) (*models.KnowledgeMaterial, error) {
	// 验证知识点所属
	var kp models.KnowledgePoint
	if err := database.DB.Where("id = ? AND user_id = ?", kpID, userID).First(&kp).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("知识点不存在")
		}
		return nil, err
	}

	material := &models.KnowledgeMaterial{
		KnowledgePointID: kpID,
		MaterialType:     models.MaterialTypeURL,
		URL:              url,
	}

	if err := database.DB.Create(material).Error; err != nil {
		return nil, err
	}

	return material, nil
}

func (s *MaterialService) Delete(id, userID int64) error {
	var material models.KnowledgeMaterial

	// 先获取素材信息
	err := database.DB.
		Joins("JOIN knowledge_points ON knowledge_materials.knowledge_point_id = knowledge_points.id").
		Where("knowledge_materials.id = ? AND knowledge_points.user_id = ?", id, userID).
		First(&material).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errors.New("素材不存在")
		}
		return err
	}

	// 删除文件
	if material.FilePath != "" {
		os.Remove(material.FilePath)
	}

	// 删除数据库记录
	if err := database.DB.Delete(&material).Error; err != nil {
		return err
	}

	return nil
}

func (s *MaterialService) List(kpID, userID int64) ([]models.KnowledgeMaterial, error) {
	// 验证知识点所属
	var kp models.KnowledgePoint
	if err := database.DB.Where("id = ? AND user_id = ?", kpID, userID).First(&kp).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("知识点不存在")
		}
		return nil, err
	}

	var materials []models.KnowledgeMaterial
	err := database.DB.
		Where("knowledge_point_id = ?", kpID).
		Order("order_num ASC, created_at ASC").
		Find(&materials).Error

	if err != nil {
		return nil, err
	}

	return materials, nil
}

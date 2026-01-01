package services

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strings"

	"feynmem/config"
)

type AIService struct {
	cfg *config.Config
}

func NewAIService(cfg *config.Config) *AIService {
	return &AIService{cfg: cfg}
}

type SimplificationAnalysis struct {
	ComplexityScore  float64  `json:"complexity_score"`  // 0-1, 越低越通俗
	IsSimpleEnough   bool     `json:"is_simple_enough"`  // 是否足够简单
	Feedback         string   `json:"feedback"`          // AI 反馈建议
	TechnicalTerms   []string `json:"technical_terms"`   // 识别出的专业术语
	Suggestions      []string `json:"suggestions"`       // 改进建议
	PositiveAspects  []string `json:"positive_aspects"`  // 做得好的地方
}

// AnalyzeSimplification 分析文本的简化程度
func (s *AIService) AnalyzeSimplification(originalContent, explanation string) (*SimplificationAnalysis, error) {
	if s.cfg.AI.APIKey == "" {
		return nil, errors.New("AI API Key 未配置")
	}

	prompt := s.buildAnalysisPrompt(originalContent, explanation)

	var response string
	var err error

	switch s.cfg.AI.Provider {
	case "deepseek":
		response, err = s.callDeepseek(prompt)
	case "openai":
		response, err = s.callOpenAI(prompt)
	case "claude":
		response, err = s.callClaude(prompt)
	default:
		return nil, fmt.Errorf("不支持的 AI 提供商: %s", s.cfg.AI.Provider)
	}

	if err != nil {
		return nil, err
	}

	// 解析 AI 响应
	analysis := s.parseAnalysisResponse(response)
	return analysis, nil
}

func (s *AIService) buildAnalysisPrompt(original, explanation string) string {
	return fmt.Sprintf(`你是一位教育专家，擅长评估学习者对知识的理解程度。请按照费曼学习法的原则，分析下面这段复述是否足够简单通俗。

**原始知识点内容：**
%s

**学习者的复述：**
%s

请从以下几个方面进行分析：

1. **复杂度评分**（0-1之间的小数，0表示非常通俗易懂，1表示非常复杂晦涩）
2. **是否足够简单**（true/false）- 判断是否能让完全不懂这个领域的人理解
3. **专业术语列表** - 列出复述中使用的专业术语
4. **改进建议** - 如何让复述更简单易懂（3-5条具体建议）
5. **做得好的地方** - 复述中值得肯定的方面（2-3条）

请以 JSON 格式返回分析结果，格式如下：
{
  "complexity_score": 0.3,
  "is_simple_enough": true,
  "technical_terms": ["术语1", "术语2"],
  "suggestions": ["建议1", "建议2", "建议3"],
  "positive_aspects": ["优点1", "优点2"],
  "feedback": "总体评价和核心建议"
}

只返回 JSON，不要包含任何其他文字。`, original, explanation)
}

func (s *AIService) callDeepseek(prompt string) (string, error) {
	reqBody := map[string]interface{}{
		"model": s.cfg.AI.Model,
		"messages": []map[string]string{
			{"role": "user", "content": prompt},
		},
		"temperature": 0.7,
	}

	return s.makeAPICall(s.cfg.AI.BaseURL+"/chat/completions", reqBody, "deepseek")
}

func (s *AIService) callOpenAI(prompt string) (string, error) {
	reqBody := map[string]interface{}{
		"model": s.cfg.AI.Model,
		"messages": []map[string]string{
			{"role": "user", "content": prompt},
		},
		"temperature": 0.7,
	}

	return s.makeAPICall(s.cfg.AI.BaseURL+"/chat/completions", reqBody, "openai")
}

func (s *AIService) callClaude(prompt string) (string, error) {
	reqBody := map[string]interface{}{
		"model": s.cfg.AI.Model,
		"messages": []map[string]string{
			{"role": "user", "content": prompt},
		},
		"max_tokens": 2048,
	}

	return s.makeAPICall(s.cfg.AI.BaseURL+"/v1/messages", reqBody, "claude")
}

func (s *AIService) makeAPICall(url string, body map[string]interface{}, provider string) (string, error) {
	jsonData, err := json.Marshal(body)
	if err != nil {
		return "", err
	}

	req, err := http.NewRequest("POST", url, bytes.NewBuffer(jsonData))
	if err != nil {
		return "", err
	}

	req.Header.Set("Content-Type", "application/json")

	if provider == "claude" {
		req.Header.Set("x-api-key", s.cfg.AI.APIKey)
		req.Header.Set("anthropic-version", "2023-06-01")
	} else {
		req.Header.Set("Authorization", "Bearer "+s.cfg.AI.APIKey)
	}

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	responseBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", err
	}

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("API 请求失败: %s - %s", resp.Status, string(responseBody))
	}

	var result map[string]interface{}
	if err := json.Unmarshal(responseBody, &result); err != nil {
		return "", err
	}

	// 提取响应内容
	var content string
	if provider == "claude" {
		if contentArray, ok := result["content"].([]interface{}); ok && len(contentArray) > 0 {
			if contentObj, ok := contentArray[0].(map[string]interface{}); ok {
				content = contentObj["text"].(string)
			}
		}
	} else {
		// OpenAI 和 Deepseek 格式
		if choices, ok := result["choices"].([]interface{}); ok && len(choices) > 0 {
			if choice, ok := choices[0].(map[string]interface{}); ok {
				if message, ok := choice["message"].(map[string]interface{}); ok {
					content = message["content"].(string)
				}
			}
		}
	}

	return content, nil
}

func (s *AIService) parseAnalysisResponse(response string) *SimplificationAnalysis {
	// 提取 JSON 部分
	jsonStr := s.extractJSON(response)

	var analysis SimplificationAnalysis

	// 尝试解析 JSON
	if err := json.Unmarshal([]byte(jsonStr), &analysis); err != nil {
		// 如果解析失败，返回默认分析
		return &SimplificationAnalysis{
			ComplexityScore: 0.5,
			IsSimpleEnough:  false,
			Feedback:        "AI 分析结果解析失败，请稍后重试",
			TechnicalTerms:  []string{},
			Suggestions:     []string{"请用更简单的语言重新解释"},
			PositiveAspects: []string{"已经开始尝试用自己的话复述"},
		}
	}

	// 确保字段不为空
	if analysis.TechnicalTerms == nil {
		analysis.TechnicalTerms = []string{}
	}
	if analysis.Suggestions == nil {
		analysis.Suggestions = []string{}
	}
	if analysis.PositiveAspects == nil {
		analysis.PositiveAspects = []string{}
	}

	return &analysis
}

func (s *AIService) extractJSON(text string) string {
	// 尝试提取 JSON 对象
	re := regexp.MustCompile(`\{[\s\S]*\}`)
	matches := re.FindString(text)
	if matches != "" {
		return matches
	}

	// 如果没找到，尝试清理文本
	text = strings.TrimSpace(text)
	if strings.HasPrefix(text, "```json") {
		text = strings.TrimPrefix(text, "```json")
		text = strings.TrimSuffix(text, "```")
		text = strings.TrimSpace(text)
	}

	return text
}

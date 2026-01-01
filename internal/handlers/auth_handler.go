package handlers

import (
	"net/http"

	"feynmem/internal/services"

	"github.com/gin-contrib/sessions"
	"github.com/gin-gonic/gin"
)

type AuthHandler struct {
	authService *services.AuthService
}

func NewAuthHandler() *AuthHandler {
	return &AuthHandler{
		authService: services.NewAuthService(),
	}
}

func (h *AuthHandler) ShowLoginPage(c *gin.Context) {
	c.HTML(http.StatusOK, "login.html", gin.H{
		"Title": "登录 - FeynMem",
	})
}

func (h *AuthHandler) ShowRegisterPage(c *gin.Context) {
	c.HTML(http.StatusOK, "register.html", gin.H{
		"Title": "注册 - FeynMem",
	})
}

func (h *AuthHandler) Login(c *gin.Context) {
	var input services.LoginInput

	if err := c.ShouldBind(&input); err != nil {
		c.HTML(http.StatusBadRequest, "login.html", gin.H{
			"Title": "登录 - FeynMem",
			"Error": "请填写完整的登录信息",
			"Email": input.Email,
		})
		return
	}

	user, err := h.authService.Login(&input)
	if err != nil {
		c.HTML(http.StatusUnauthorized, "login.html", gin.H{
			"Title": "登录 - FeynMem",
			"Error": err.Error(),
			"Email": input.Email,
		})
		return
	}

	session := sessions.Default(c)
	session.Set("user_id", user.ID)
	session.Set("username", user.Username)
	session.Set("nickname", user.Nickname)
	session.Save()

	c.Redirect(http.StatusFound, "/")
}

func (h *AuthHandler) Register(c *gin.Context) {
	var input services.RegisterInput

	if err := c.ShouldBind(&input); err != nil {
		c.HTML(http.StatusBadRequest, "register.html", gin.H{
			"Title":    "注册 - FeynMem",
			"Error":    "请填写完整的注册信息",
			"Username": input.Username,
			"Email":    input.Email,
			"Nickname": input.Nickname,
		})
		return
	}

	user, err := h.authService.Register(&input)
	if err != nil {
		c.HTML(http.StatusBadRequest, "register.html", gin.H{
			"Title":    "注册 - FeynMem",
			"Error":    err.Error(),
			"Username": input.Username,
			"Email":    input.Email,
			"Nickname": input.Nickname,
		})
		return
	}

	session := sessions.Default(c)
	session.Set("user_id", user.ID)
	session.Set("username", user.Username)
	session.Set("nickname", user.Nickname)
	session.Save()

	c.Redirect(http.StatusFound, "/")
}

func (h *AuthHandler) Logout(c *gin.Context) {
	session := sessions.Default(c)
	session.Clear()
	session.Save()

	c.Redirect(http.StatusFound, "/login")
}

package handlers

import (
	"net/http"

	"github.com/gin-contrib/sessions"
	"github.com/gin-gonic/gin"
)

type HomeHandler struct{}

func NewHomeHandler() *HomeHandler {
	return &HomeHandler{}
}

func (h *HomeHandler) ShowHomePage(c *gin.Context) {
	session := sessions.Default(c)
	nickname := session.Get("nickname")
	username := session.Get("username")

	c.HTML(http.StatusOK, "home.html", gin.H{
		"Title":    "首页 - FeynMem",
		"Nickname": nickname,
		"Username": username,
	})
}

package tasks

import (
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/gofiber/fiber/v2"
	"task-reminder/backend/internal/auth"
	"task-reminder/backend/internal/database"
)

func TestEditKeepsStatus(t *testing.T) {
	t.Setenv("ADMIN_PASSWORD", "a-strong-password")
	db, err := database.InitDB(filepath.Join(t.TempDir(), "t.sqlite"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })

	var userID string
	if err := db.QueryRow("SELECT id FROM users").Scan(&userID); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`INSERT INTO tasks (id, user_id, title, deadline_at, status, completed_at, created_at, updated_at)
		VALUES ('t1', ?, 'x', '', 'completed', 'done', '', '')`, userID); err != nil {
		t.Fatal(err)
	}

	app := fiber.New()
	app.Use(func(c *fiber.Ctx) error { c.Locals("user", &auth.User{ID: userID}); return c.Next() })
	app.Put("/tasks/:id", NewHandler(db, nil).Update)

	edit := func(extra string) (status string, completedAt *string) {
		req := httptest.NewRequest("PUT", "/tasks/t1", strings.NewReader(`{"title":"y","deadline_at":"2027-01-01T00:00"`+extra+`}`))
		req.Header.Set("Content-Type", "application/json")
		res, err := app.Test(req)
		if err != nil || res.StatusCode != 200 {
			t.Fatal(err, res)
		}
		if err := db.QueryRow("SELECT status, completed_at FROM tasks").Scan(&status, &completedAt); err != nil {
			t.Fatal(err)
		}
		return
	}

	if status, at := edit(""); status != "completed" || at == nil || *at != "done" {
		t.Fatal("edit changed a completed task:", status, at)
	}
	if status, at := edit(`,"status":"pending"`); status != "pending" || at != nil {
		t.Fatal("explicit status ignored:", status, at)
	}
}

package http

import (
	"fmt"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"task-reminder/backend/internal/auth"
	"task-reminder/backend/internal/database"
)

func TestAuthHardening(t *testing.T) {
	t.Setenv("ADMIN_PASSWORD", "a-strong-password")
	dir := t.TempDir()
	db, err := database.InitDB(filepath.Join(dir, "t.sqlite"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	svc := auth.NewService(db, nil)
	app := SetupRouter(Config{DB: db, AuthSvc: svc, UploadsDir: dir})

	post := func(path, token, ip, body string) int {
		req := httptest.NewRequest("POST", path, strings.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("Authorization", "Bearer "+token)
		req.Header.Set("CF-Connecting-IP", ip)
		if ip != "no-header" {
			req.Header.Set("X-Requested-With", "fetch")
		}
		res, err := app.Test(req, -1)
		if err != nil {
			t.Fatal(err)
		}
		return res.StatusCode
	}

	login := auth.LoginRequest{WhatsAppNumber: "081234567890", Password: "a-strong-password"}
	_, mine, err := svc.Login(login)
	if err != nil {
		t.Fatal(err)
	}
	_, other, err := svc.Login(login)
	if err != nil {
		t.Fatal(err)
	}

	// Tokens are stored hashed, and unsafe requests need the CSRF header.
	var n int
	if err := db.QueryRow("SELECT COUNT(*) FROM sessions WHERE session_token IN (?, ?)", mine, other).Scan(&n); err != nil || n != 0 {
		t.Fatal("raw session token stored:", n, err)
	}
	if code := post("/api/v1/auth/logout", "", "no-header", ""); code != 403 {
		t.Fatal("request without CSRF header:", code)
	}

	// A new password ends every session but the one that changed it.
	if code := post("/api/v1/auth/change-password", mine, "a", `{"current_password":"a-strong-password","new_password":"another-password"}`); code != 200 {
		t.Fatal("change password:", code)
	}
	if _, err := svc.ValidateSession(mine); err != nil {
		t.Fatal("own session ended:", err)
	}
	if _, err := svc.ValidateSession(other); err == nil {
		t.Fatal("other session still valid")
	}

	// Proof paths outside our upload folder are refused.
	for _, p := range []string{"https://evil.example/x.png", "/uploads/proofs/../qris/x.png"} {
		if code := post("/api/v1/transactions/x/proof", mine, "a", `{"file_path":"`+p+`"}`); code != 400 {
			t.Fatalf("proof %q: status %d", p, code)
		}
	}

	// Forging a new IP per request, in any phone format, does not avoid the limit.
	code := 0
	for i := 0; i < 11; i++ {
		phone := []string{"081234567890", "+62 812-3456-7890"}[i%2]
		code = post("/api/v1/auth/login", "", fmt.Sprint("ip", i), `{"whatsapp_number":"`+phone+`","password":"wrong"}`)
	}
	if code != 429 {
		t.Fatal("11th attempt:", code)
	}
}

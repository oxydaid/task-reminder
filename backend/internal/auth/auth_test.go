package auth

import (
	"path/filepath"
	"strings"
	"testing"

	"task-reminder/backend/internal/database"
	"task-reminder/backend/internal/outbox"
)

func TestAdminSeedAndResetLink(t *testing.T) {
	path := filepath.Join(t.TempDir(), "t.sqlite")
	t.Setenv("ADMIN_PHONE", "6281234567890")

	for _, weak := range []string{"", "adminpassword123"} {
		t.Setenv("ADMIN_PASSWORD", weak)
		if db, err := database.InitDB(path); err == nil {
			db.Close()
			t.Fatalf("admin seeded with password %q", weak)
		}
	}

	t.Setenv("ADMIN_PASSWORD", "a-strong-password")
	db, err := database.InitDB(path)
	if err != nil {
		t.Fatal(err)
	}
	db.Close()

	// Once an admin exists the password is no longer required.
	t.Setenv("ADMIN_PASSWORD", "")
	db, err = database.InitDB(path)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	s := NewService(db, outbox.NewService(db, nil))

	link := func() (msg string) {
		_ = db.QueryRow("SELECT message_text FROM message_outbox").Scan(&msg)
		return
	}

	t.Setenv("FRONTEND_URL", "")
	if err := s.ForgotPassword("081234567890"); err != nil || link() != "" {
		t.Fatalf("sent a link without FRONTEND_URL: %v %q", err, link())
	}

	t.Setenv("FRONTEND_URL", "https://app.example/")
	if err := s.ForgotPassword("081234567890"); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(link(), "https://app.example/reset-password?token=") {
		t.Fatalf("unexpected message: %q", link())
	}
}

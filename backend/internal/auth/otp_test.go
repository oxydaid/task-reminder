package auth

import (
	"errors"
	"path/filepath"
	"regexp"
	"testing"

	"task-reminder/backend/internal/database"
)

func TestOTP(t *testing.T) {
	t.Setenv("ADMIN_PASSWORD", "a-strong-password")
	db, err := database.InitDB(filepath.Join(t.TempDir(), "t.sqlite"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })

	s := NewService(db, nil)
	var code string
	sends := 0
	s.SendCode = func(_, text string) error {
		sends++
		code = regexp.MustCompile(`\d{6}`).FindString(text)
		return nil
	}
	login := func(phone, password, otp string) (string, error) {
		_, token, err := s.Login(LoginRequest{WhatsAppNumber: phone, Password: password, OTP: otp})
		return token, err
	}
	wrong := func() string {
		if code == "000000" {
			return "111111"
		}
		return "000000"
	}
	cooldownOver := func() { db.Exec("UPDATE verification_tokens SET created_at = '2000-01-01T00:00:00Z'") }

	req := RegisterRequest{Name: "a", WhatsAppNumber: "081111111111", Password: "first-password"}
	if err := s.Register(req); !errors.Is(err, ErrOTPRequired) || sends != 1 {
		t.Fatal("register:", err, sends)
	}
	// Signing up again replaces the unverified account without a second message.
	req.Password = "owner-password"
	if err := s.Register(req); !errors.Is(err, ErrOTPRequired) || sends != 1 {
		t.Fatal("register again:", err, sends)
	}
	if token, err := login("081111111111", "owner-password", ""); !errors.Is(err, ErrOTPRequired) || token != "" {
		t.Fatal("unverified account got a session:", err)
	}

	// Five wrong guesses burn the code, even the right one afterwards.
	for i := 0; i < 5; i++ {
		if _, err := login("081111111111", "owner-password", wrong()); err == nil {
			t.Fatal("wrong code accepted")
		}
	}
	if _, err := login("081111111111", "owner-password", code); err == nil {
		t.Fatal("code survived 5 wrong guesses")
	}

	cooldownOver()
	login("081111111111", "owner-password", "")
	if token, err := login("081111111111", "owner-password", code); err != nil || token == "" {
		t.Fatal("right code:", err)
	}
	if token, err := login("081111111111", "owner-password", ""); err != nil || token == "" {
		t.Fatal("verified user asked for a code again:", err)
	}
	if err := s.Register(req); err == nil || errors.Is(err, ErrOTPRequired) {
		t.Fatal("verified number registered again:", err)
	}

	// Admins need a code only when ADMIN_OTP is on.
	if token, err := login("081234567890", "a-strong-password", ""); err != nil || token == "" {
		t.Fatal("admin without ADMIN_OTP:", err)
	}
	t.Setenv("ADMIN_OTP", "true")
	if token, err := login("081234567890", "a-strong-password", ""); !errors.Is(err, ErrOTPRequired) || token != "" {
		t.Fatal("admin with ADMIN_OTP:", err)
	}
	if _, err := login("081234567890", "a-strong-password", code); err != nil {
		t.Fatal("admin code:", err)
	}
}

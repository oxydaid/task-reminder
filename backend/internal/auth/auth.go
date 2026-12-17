package auth

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"errors"
	"fmt"
	"log"
	"math/big"
	"os"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"task-reminder/backend/internal/database"
	"task-reminder/backend/internal/outbox"
	"task-reminder/backend/internal/utils"
)

type User struct {
	ID             string  `json:"id"`
	Name           string  `json:"name"`
	WhatsAppNumber string  `json:"whatsapp_number"`
	PasswordHash   string  `json:"-"`
	Role           string  `json:"role"`
	IsActive       bool    `json:"is_active"`
	IsVerified     bool    `json:"is_verified"`
	VerifiedAt     *string `json:"verified_at,omitempty"`
	CreatedAt      string  `json:"created_at"`
	UpdatedAt      string  `json:"updated_at"`
}

type UserSettings struct {
	UserID                       string `json:"user_id"`
	Timezone                     string `json:"timezone"`
	ReminderEnabled              bool   `json:"reminder_enabled"`
	DefaultReminderOffsetMinutes int    `json:"default_reminder_offset_minutes"`
	UpdatedAt                    string `json:"updated_at"`
}

type RegisterRequest struct {
	Name           string `json:"name"`
	WhatsAppNumber string `json:"whatsapp_number"`
	Password       string `json:"password"`
}

type LoginRequest struct {
	WhatsAppNumber string `json:"whatsapp_number"`
	Password       string `json:"password"`
	OTP            string `json:"otp"`
}

type ChangePasswordRequest struct {
	CurrentPassword string `json:"current_password"`
	NewPassword     string `json:"new_password"`
}

type ForgotPasswordRequest struct {
	WhatsAppNumber string `json:"whatsapp_number"`
}

type ResetPasswordRequest struct {
	Token       string `json:"token"`
	NewPassword string `json:"new_password"`
}

type VerifyRequest struct {
	Token string `json:"token"`
}

// MinPasswordLength applies to new passwords; existing ones keep working.
const MinPasswordLength = 8

// dummyHash makes a login for an unknown number take as long as a wrong password.
var dummyHash, _ = bcrypt.GenerateFromPassword([]byte("no-such-user"), bcrypt.DefaultCost)

type Service struct {
	db     *database.DB
	outbox *outbox.Service
	// SendCode delivers a one-time code at once; it is never queued or stored in clear.
	SendCode func(phone, text string) error
}

// ErrOTPRequired means the password was accepted and a code was sent to WhatsApp.
var ErrOTPRequired = errors.New("masukkan kode OTP yang dikirim ke WhatsApp Anda")

func NewService(db *database.DB, outboxSvc *outbox.Service) *Service {
	return &Service{db: db, outbox: outboxSvc}
}

// Register creates an unverified account and sends its code; success is ErrOTPRequired.
func (s *Service) Register(req RegisterRequest) error {
	name := strings.TrimSpace(req.Name)
	if name == "" {
		return errors.New("nama lengkap tidak boleh kosong")
	}

	phone, err := utils.NormalizePhoneNumber(req.WhatsAppNumber)
	if err != nil {
		return err
	}

	if len(req.Password) < MinPasswordLength {
		return errors.New("password minimal 8 karakter")
	}

	// Check if phone already registered
	var existingID string
	var verified int
	err = s.db.QueryRow("SELECT id, is_verified FROM users WHERE whatsapp_number = ?", phone).Scan(&existingID, &verified)
	exists := err == nil
	if exists && verified == 1 {
		return errors.New("nomor WhatsApp sudah terdaftar")
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return errors.New("gagal memproses password")
	}

	// Nobody has proven they own an unverified number, so a new sign-up replaces it.
	if exists {
		if _, err := s.db.Exec("UPDATE users SET name = ?, password_hash = ?, updated_at = ? WHERE id = ?",
			name, string(hash), time.Now().UTC().Format(time.RFC3339), existingID); err != nil {
			return err
		}
		return s.sendOTP(existingID, phone)
	}

	userID := uuid.New().String()
	now := time.Now().UTC().Format(time.RFC3339)

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	_, err = tx.Exec(`INSERT INTO users (id, name, whatsapp_number, password_hash, role, is_active, is_verified, verified_at, created_at, updated_at)
		VALUES (?, ?, ?, ?, 'user', 1, 0, NULL, ?, ?)`,
		userID, name, phone, string(hash), now, now)
	if err != nil {
		return err
	}

	// Default user settings
	_, err = tx.Exec(`INSERT INTO user_settings (user_id, timezone, reminder_enabled, default_reminder_offset_minutes, updated_at)
		VALUES (?, 'Asia/Jakarta', 1, 2880, ?)`, userID, now)
	if err != nil {
		return err
	}

	// Default subscription: Free
	var freePlanID string
	_ = tx.QueryRow("SELECT id FROM plans WHERE slug = 'free'").Scan(&freePlanID)
	if freePlanID != "" {
		subID := uuid.New().String()
		_, _ = tx.Exec(`INSERT INTO subscriptions (id, user_id, plan_id, status, subscription_type, started_at, expires_at, activated_at, created_at, updated_at)
			VALUES (?, ?, ?, 'active', 'free', ?, NULL, ?, ?, ?)`,
			subID, userID, freePlanID, now, now, now, now)
	}

	if err := tx.Commit(); err != nil {
		return err
	}

	return s.sendOTP(userID, phone)
}

// sendOTP sends a 6 digit code valid for 5 minutes, at most one per minute.
func (s *Service) sendOTP(userID, phone string) error {
	now := time.Now().UTC()

	var recent int
	if err := s.db.QueryRow("SELECT COUNT(*) FROM verification_tokens WHERE user_id = ? AND token_type = 'otp' AND created_at > ?",
		userID, now.Add(-time.Minute).Format(time.RFC3339)).Scan(&recent); err != nil {
		return err
	}
	if recent > 0 {
		return ErrOTPRequired
	}
	if s.SendCode == nil {
		return errors.New("pengiriman kode OTP belum tersedia")
	}

	n, err := rand.Int(rand.Reader, big.NewInt(1000000))
	if err != nil {
		return err
	}
	code := fmt.Sprintf("%06d", n.Int64())

	if _, err := s.db.Exec("DELETE FROM verification_tokens WHERE user_id = ? AND token_type = 'otp'", userID); err != nil {
		return err
	}
	if _, err := s.db.Exec(`INSERT INTO verification_tokens (id, user_id, token_hash, token_type, expires_at, created_at)
		VALUES (?, ?, ?, 'otp', ?, ?)`, uuid.New().String(), userID, HashToken(userID+":"+code),
		now.Add(5*time.Minute).Format(time.RFC3339), now.Format(time.RFC3339)); err != nil {
		return err
	}

	if err := s.SendCode(phone, fmt.Sprintf("Kode OTP Task Reminder: *%s*\n\nBerlaku 5 menit. Jangan berikan kode ini kepada siapa pun.", code)); err != nil {
		// Drop it so the user can retry at once.
		_, _ = s.db.Exec("DELETE FROM verification_tokens WHERE user_id = ? AND token_type = 'otp'", userID)
		log.Printf("[Auth] Gagal mengirim OTP: %v", err)
		return errors.New("gagal mengirim kode OTP, coba lagi beberapa saat lagi")
	}
	return ErrOTPRequired
}

// checkOTP consumes a code. Each code allows 5 guesses.
func (s *Service) checkOTP(userID, code string) error {
	invalid := errors.New("kode OTP salah atau kedaluwarsa")

	res, err := s.db.Exec("UPDATE verification_tokens SET attempts = attempts + 1 WHERE user_id = ? AND token_type = 'otp' AND expires_at > ? AND attempts < 5",
		userID, time.Now().UTC().Format(time.RFC3339))
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return invalid
	}
	res, err = s.db.Exec("DELETE FROM verification_tokens WHERE user_id = ? AND token_type = 'otp' AND token_hash = ?",
		userID, HashToken(userID+":"+strings.TrimSpace(code)))
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return invalid
	}
	return nil
}

func (s *Service) Login(req LoginRequest) (*User, string, error) {
	phone, err := utils.NormalizePhoneNumber(req.WhatsAppNumber)
	if err != nil {
		return nil, "", errors.New("nomor WhatsApp tidak valid")
	}

	var user User
	var isActiveInt, isVerifiedInt int
	var verifiedAt sql.NullString
	err = s.db.QueryRow(`SELECT id, name, whatsapp_number, password_hash, role, is_active, is_verified, verified_at, created_at, updated_at
		FROM users WHERE whatsapp_number = ?`, phone).Scan(
		&user.ID, &user.Name, &user.WhatsAppNumber, &user.PasswordHash, &user.Role, &isActiveInt, &isVerifiedInt, &verifiedAt, &user.CreatedAt, &user.UpdatedAt,
	)
	if err != nil {
		_ = bcrypt.CompareHashAndPassword(dummyHash, []byte(req.Password))
		return nil, "", errors.New("nomor WhatsApp atau password salah")
	}

	user.IsActive = isActiveInt == 1
	user.IsVerified = isVerifiedInt == 1
	if verifiedAt.Valid {
		user.VerifiedAt = &verifiedAt.String
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		return nil, "", errors.New("nomor WhatsApp atau password salah")
	}

	if !user.IsActive {
		return nil, "", errors.New("akun Anda telah dinonaktifkan oleh administrator")
	}

	if !user.IsVerified || (user.Role == "admin" && os.Getenv("ADMIN_OTP") == "true") {
		if strings.TrimSpace(req.OTP) == "" {
			return nil, "", s.sendOTP(user.ID, user.WhatsAppNumber)
		}
		if err := s.checkOTP(user.ID, req.OTP); err != nil {
			return nil, "", err
		}
		if !user.IsVerified {
			if err := s.verifyUser(&user); err != nil {
				return nil, "", err
			}
		}
	}

	token, err := s.CreateSession(user.ID)
	if err != nil {
		return nil, "", errors.New("gagal membuat sesi login")
	}

	return &user, token, nil
}

func (s *Service) verifyUser(user *User) error {
	now := time.Now().UTC().Format(time.RFC3339)
	if _, err := s.db.Exec("UPDATE users SET is_verified = 1, verified_at = ?, updated_at = ? WHERE id = ?", now, now, user.ID); err != nil {
		return err
	}
	user.IsVerified, user.VerifiedAt = true, &now

	if s.outbox != nil {
		msg := fmt.Sprintf(`Halo %s! 👋 Selamat datang di *Task Reminder*.

Akun kamu telah aktif dengan paket *Free*. Kamu bisa mulai mencatat mata kuliah dan tugas kuliahmu di website kami. Bot ini akan otomatis mengingatkan tugas-tugasmu sebelum tenggat waktu tiba.

Semangat belajarnya! 📚✨`, user.Name)
		_, _ = s.outbox.Enqueue(user.WhatsAppNumber, msg, "", fmt.Sprintf("welcome_%s", user.ID))
	}
	return nil
}

func (s *Service) ForgotPassword(phoneInput string) error {
	// Never derive this from request headers: the link carries the reset token.
	frontendURL := strings.TrimRight(os.Getenv("FRONTEND_URL"), "/")
	if frontendURL == "" {
		log.Println("[Auth] FRONTEND_URL belum diisi, tautan reset password tidak dikirim")
		return nil
	}

	phone, err := utils.NormalizePhoneNumber(phoneInput)
	if err != nil {
		return nil // Return generic success to prevent enumeration
	}

	var userID, userName string
	err = s.db.QueryRow("SELECT id, name FROM users WHERE whatsapp_number = ? AND is_active = 1", phone).Scan(&userID, &userName)
	if err != nil {
		return nil // User not found, silently succeed
	}

	// Generate secure token
	tokenBytes := make([]byte, 24)
	if _, err := rand.Read(tokenBytes); err != nil {
		return err
	}
	plainToken := hex.EncodeToString(tokenBytes)
	tokenHash := HashToken(plainToken)

	now := time.Now().UTC()
	nowStr := now.Format(time.RFC3339)
	expiresAt := now.Add(15 * time.Minute).Format(time.RFC3339)

	tokenID := uuid.New().String()
	_, err = s.db.Exec(`
		INSERT INTO verification_tokens (id, user_id, token_hash, token_type, expires_at, created_at)
		VALUES (?, ?, ?, 'password_reset', ?, ?)
	`, tokenID, userID, tokenHash, expiresAt, nowStr)
	if err != nil {
		return err
	}

	if s.outbox != nil {
		resetLink := fmt.Sprintf("%s/reset-password?token=%s", frontendURL, plainToken)

		msg := fmt.Sprintf(`Halo %s! 🔐 Kami menerima permintaan reset password untuk akun Task Reminder Anda.

Silakan klik tautan berikut untuk membuat password baru:
%s

⏱️ Tautan ini berlaku selama 15 menit.
Jika Anda tidak pernah meminta reset password, abaikan pesan ini dengan aman.`, userName, resetLink)

		_, _ = s.outbox.Enqueue(phone, msg, "", fmt.Sprintf("pwd_reset_%s", tokenID))
	}

	return nil
}

func (s *Service) ResetPassword(token, newPassword string) error {
	if len(newPassword) < MinPasswordLength {
		return errors.New("password baru minimal 8 karakter")
	}

	tokenHash := HashToken(token)
	nowStr := time.Now().UTC().Format(time.RFC3339)

	var tokenID, userID string
	var expiresAtStr string
	err := s.db.QueryRow(`
		SELECT id, user_id, expires_at FROM verification_tokens
		WHERE token_hash = ? AND token_type = 'password_reset' AND used_at IS NULL
	`, tokenHash).Scan(&tokenID, &userID, &expiresAtStr)
	if err != nil {
		return errors.New("token reset password tidak valid atau sudah digunakan")
	}

	expTime, err := time.Parse(time.RFC3339, expiresAtStr)
	if err != nil || time.Now().UTC().After(expTime) {
		return errors.New("token reset password telah kedaluwarsa")
	}

	newHash, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		return errors.New("gagal memproses password baru")
	}

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// Update password
	_, err = tx.Exec("UPDATE users SET password_hash = ?, is_verified = 1, updated_at = ? WHERE id = ?", string(newHash), nowStr, userID)
	if err != nil {
		return err
	}

	// Claim this token; zero rows means a concurrent request used it first.
	res, err := tx.Exec("UPDATE verification_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL", nowStr, tokenID)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return errors.New("token reset password tidak valid atau sudah digunakan")
	}
	if _, err := tx.Exec("DELETE FROM verification_tokens WHERE user_id = ? AND token_type = 'password_reset' AND id != ?", userID, tokenID); err != nil {
		return err
	}

	// Invalidate previous sessions for security
	_, _ = tx.Exec("DELETE FROM sessions WHERE user_id = ?", userID)

	return tx.Commit()
}

func (s *Service) VerifyAccount(token string) error {
	tokenHash := HashToken(token)
	nowStr := time.Now().UTC().Format(time.RFC3339)

	var tokenID, userID string
	var expiresAtStr string
	err := s.db.QueryRow(`
		SELECT id, user_id, expires_at FROM verification_tokens
		WHERE token_hash = ? AND token_type = 'verification' AND used_at IS NULL
	`, tokenHash).Scan(&tokenID, &userID, &expiresAtStr)
	if err != nil {
		return errors.New("token verifikasi tidak valid atau sudah digunakan")
	}

	expTime, err := time.Parse(time.RFC3339, expiresAtStr)
	if err != nil || time.Now().UTC().After(expTime) {
		return errors.New("token verifikasi telah kedaluwarsa")
	}

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	_, err = tx.Exec("UPDATE users SET is_verified = 1, verified_at = ?, updated_at = ? WHERE id = ?", nowStr, nowStr, userID)
	if err != nil {
		return err
	}

	_, err = tx.Exec("UPDATE verification_tokens SET used_at = ? WHERE id = ?", nowStr, tokenID)
	if err != nil {
		return err
	}

	return tx.Commit()
}

// HashToken is how session and reset tokens are stored.
func HashToken(token string) string {
	h := sha256.New()
	h.Write([]byte(token))
	return hex.EncodeToString(h.Sum(nil))
}

func (s *Service) CreateSession(userID string) (string, error) {
	bytes := make([]byte, 32)
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	token := hex.EncodeToString(bytes)

	id := uuid.New().String()
	now := time.Now().UTC().Format(time.RFC3339)
	expiresAt := time.Now().UTC().Add(30 * 24 * time.Hour).Format(time.RFC3339)

	_, err := s.db.Exec(`INSERT INTO sessions (id, user_id, session_token, expires_at, created_at, last_seen_at)
		VALUES (?, ?, ?, ?, ?, ?)`, id, userID, HashToken(token), expiresAt, now, now)
	if err != nil {
		return "", err
	}

	return token, nil
}

func (s *Service) ValidateSession(token string) (*User, error) {
	if token == "" {
		return nil, errors.New("sesi tidak ditemukan")
	}

	now := time.Now().UTC().Format(time.RFC3339)
	var user User
	var sessionID string
	var isActiveInt, isVerifiedInt int
	var verifiedAt sql.NullString

	query := `
		SELECT s.id, u.id, u.name, u.whatsapp_number, u.role, u.is_active, u.is_verified, u.verified_at, u.created_at, u.updated_at
		FROM sessions s
		JOIN users u ON s.user_id = u.id
		WHERE s.session_token = ? AND s.expires_at > ?
	`
	err := s.db.QueryRow(query, HashToken(token), now).Scan(
		&sessionID, &user.ID, &user.Name, &user.WhatsAppNumber, &user.Role, &isActiveInt, &isVerifiedInt, &verifiedAt, &user.CreatedAt, &user.UpdatedAt,
	)
	if err != nil {
		return nil, errors.New("sesi telah kedaluwarsa atau tidak valid")
	}

	user.IsActive = isActiveInt == 1
	user.IsVerified = isVerifiedInt == 1
	if verifiedAt.Valid {
		user.VerifiedAt = &verifiedAt.String
	}

	if !user.IsActive {
		return nil, errors.New("akun tidak aktif")
	}

	go func() {
		_, _ = s.db.Exec("UPDATE sessions SET last_seen_at = ? WHERE id = ?", now, sessionID)
	}()

	return &user, nil
}

func (s *Service) DeleteSession(token string) error {
	if token == "" {
		return nil
	}
	_, err := s.db.Exec("DELETE FROM sessions WHERE session_token = ?", HashToken(token))
	return err
}

func (s *Service) ChangePassword(userID, currentPassword, newPassword, keepToken string) error {
	if len(newPassword) < MinPasswordLength {
		return errors.New("password baru minimal 8 karakter")
	}

	var hash string
	err := s.db.QueryRow("SELECT password_hash FROM users WHERE id = ?", userID).Scan(&hash)
	if err != nil {
		return errors.New("pengguna tidak ditemukan")
	}

	if err := bcrypt.CompareHashAndPassword([]byte(hash), []byte(currentPassword)); err != nil {
		return errors.New("password lama salah")
	}

	newHash, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		return errors.New("gagal memproses password baru")
	}

	now := time.Now().UTC().Format(time.RFC3339)
	if _, err = s.db.Exec("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", string(newHash), now, userID); err != nil {
		return err
	}
	if _, err = s.db.Exec("DELETE FROM verification_tokens WHERE user_id = ? AND token_type = 'password_reset'", userID); err != nil {
		return err
	}
	_, err = s.db.Exec("DELETE FROM sessions WHERE user_id = ? AND session_token != ?", userID, HashToken(keepToken))
	return err
}

// Cookie helpers
func isRequestHTTPS(c *fiber.Ctx) bool {
	if v := os.Getenv("FORCE_SECURE_COOKIE"); v != "" {
		return strings.EqualFold(v, "true") || v == "1"
	}
	proto := strings.ToLower(c.Get("X-Forwarded-Proto"))
	if proto == "https" || strings.EqualFold(c.Get("X-Forwarded-Ssl"), "on") || strings.Contains(strings.ToLower(c.Get("Cf-Visitor")), `"scheme":"https"`) {
		return true
	}
	return c.Protocol() == "https"
}

func SetSessionCookie(c *fiber.Ctx, token string) {
	c.Cookie(&fiber.Cookie{
		Name:     "session_id",
		Value:    token,
		Path:     "/",
		Expires:  time.Now().Add(30 * 24 * time.Hour),
		HTTPOnly: true,
		Secure:   isRequestHTTPS(c),
		SameSite: "Lax",
	})
}

func ClearSessionCookie(c *fiber.Ctx) {
	c.Cookie(&fiber.Cookie{
		Name:     "session_id",
		Value:    "",
		Path:     "/",
		Expires:  time.Now().Add(-24 * time.Hour),
		HTTPOnly: true,
		Secure:   isRequestHTTPS(c),
		SameSite: "Lax",
	})
}

func (s *Service) AuthRequired() fiber.Handler {
	return func(c *fiber.Ctx) error {
		token := c.Cookies("session_id")
		if token == "" {
			authHeader := c.Get("Authorization")
			if strings.HasPrefix(authHeader, "Bearer ") {
				token = strings.TrimPrefix(authHeader, "Bearer ")
			}
		}

		if token == "" {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"success": false,
				"error": fiber.Map{
					"code":    "UNAUTHORIZED",
					"message": "Silakan login terlebih dahulu",
				},
			})
		}

		user, err := s.ValidateSession(token)
		if err != nil {
			ClearSessionCookie(c)
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"success": false,
				"error": fiber.Map{
					"code":    "UNAUTHORIZED",
					"message": err.Error(),
				},
			})
		}

		c.Locals("user", user)
		c.Locals("sessionToken", token)
		return c.Next()
	}
}

func AdminRequired() fiber.Handler {
	return func(c *fiber.Ctx) error {
		user, ok := c.Locals("user").(*User)
		if !ok || user == nil || user.Role != "admin" {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
				"success": false,
				"error": fiber.Map{
					"code":    "FORBIDDEN",
					"message": "Akses khusus administrator",
				},
			})
		}
		return c.Next()
	}
}

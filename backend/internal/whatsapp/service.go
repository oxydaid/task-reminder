// Package whatsapp talks to a GOWA (go-whatsapp-web-multidevice) gateway over HTTP.
// Devices are paired in GOWA's own dashboard, not here.
package whatsapp

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"task-reminder/backend/internal/database"
	"task-reminder/backend/internal/utils"
)

const deviceSettingKey = "gowa_device_id"

type StatusResponse struct {
	IsConnected bool   `json:"is_connected"`
	IsLoggedIn  bool   `json:"is_logged_in"`
	PhoneNumber string `json:"phone_number,omitempty"`
	LastError   string `json:"last_error,omitempty"`

	// Gateway configuration shown to the admin. The password is never sent.
	GatewayURL    string `json:"gateway_url"`
	DeviceID      string `json:"device_id"`       // the device messages are sent from
	SavedDeviceID string `json:"saved_device_id"` // what the admin filled in; may be empty
	Username      string `json:"username"`
	PasswordSet   bool   `json:"password_set"`
}

type Service struct {
	db       *database.DB
	baseURL  string
	username string
	password string
	client   *http.Client
}

type device struct {
	ID    string `json:"id"`
	JID   string `json:"jid"`
	State string `json:"state"`
}

// NewService reads GOWA_URL, GOWA_USERNAME and GOWA_PASSWORD.
func NewService(db *database.DB) (*Service, error) {
	s := &Service{
		db:       db,
		baseURL:  strings.TrimRight(os.Getenv("GOWA_URL"), "/"),
		username: os.Getenv("GOWA_USERNAME"),
		password: os.Getenv("GOWA_PASSWORD"),
		client:   &http.Client{Timeout: 20 * time.Second},
	}
	if s.baseURL == "" {
		return s, errors.New("GOWA_URL belum diisi")
	}
	return s, nil
}

func (s *Service) do(method, path, deviceID string, body any, idempotencyKey string) ([]byte, error) {
	if s.baseURL == "" {
		return nil, errors.New("GOWA_URL belum diisi")
	}

	var reader io.Reader
	if body != nil {
		raw, err := json.Marshal(body)
		if err != nil {
			return nil, err
		}
		reader = bytes.NewReader(raw)
	}

	req, err := http.NewRequest(method, s.baseURL+path, reader)
	if err != nil {
		return nil, err
	}
	req.SetBasicAuth(s.username, s.password)
	if deviceID != "" {
		req.Header.Set("X-Device-Id", url.PathEscape(deviceID))
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if idempotencyKey != "" {
		req.Header.Set("Idempotency-Key", idempotencyKey)
	}

	res, err := s.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()

	raw, err := io.ReadAll(io.LimitReader(res.Body, 2<<20))
	if err != nil {
		return nil, err
	}
	if res.StatusCode >= 300 {
		var e struct {
			Message string `json:"message"`
		}
		if json.Unmarshal(raw, &e) != nil || e.Message == "" {
			e.Message = http.StatusText(res.StatusCode)
		}
		return nil, fmt.Errorf("gowa %d: %s", res.StatusCode, e.Message)
	}
	return raw, nil
}

func (s *Service) savedDeviceID() (string, error) {
	var id string
	err := s.db.QueryRow(`SELECT value FROM app_settings WHERE key = ?`, deviceSettingKey).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return "", nil
	}
	return id, err
}

// SetDeviceID stores the optional device ID; empty means "the only device in GOWA".
func (s *Service) SetDeviceID(id string) error {
	_, err := s.db.Exec(`INSERT INTO app_settings (key, value) VALUES (?, ?)
		ON CONFLICT(key) DO UPDATE SET value = excluded.value`, deviceSettingKey, strings.TrimSpace(id))
	return err
}

// pickDevice returns the saved device, or the only device when none is saved.
// It never guesses between several devices.
func (s *Service) pickDevice(saved string) (device, error) {
	raw, err := s.do(http.MethodGet, "/devices", "", nil, "")
	if err != nil {
		return device{}, err
	}
	var out struct {
		Results struct {
			Data []device `json:"data"`
		} `json:"results"`
	}
	if err := json.Unmarshal(raw, &out); err != nil {
		return device{}, errors.New("respons GOWA tidak dikenali")
	}
	devices := out.Results.Data

	if saved != "" {
		for _, d := range devices {
			if d.ID == saved {
				return d, nil
			}
		}
		return device{}, fmt.Errorf("Device ID %q tidak ada di GOWA", saved)
	}
	switch len(devices) {
	case 0:
		return device{}, errors.New("belum ada perangkat di GOWA. Tambahkan lewat dashboard GOWA")
	case 1:
		return devices[0], nil
	}
	return device{}, fmt.Errorf("ada %d perangkat di GOWA. Isi Device ID", len(devices))
}

func (s *Service) GetStatus() StatusResponse {
	status := StatusResponse{
		GatewayURL:  s.baseURL,
		Username:    s.username,
		PasswordSet: s.password != "",
	}
	// Credentials written into the URL must not reach the browser either.
	if u, err := url.Parse(s.baseURL); err == nil && u.User != nil {
		u.User = nil
		status.GatewayURL = u.String()
	}

	saved, err := s.savedDeviceID()
	if err != nil {
		status.LastError = err.Error()
		return status
	}
	status.SavedDeviceID = saved

	d, err := s.pickDevice(saved)
	if err != nil {
		status.LastError = err.Error()
		return status
	}
	status.DeviceID = d.ID
	status.IsLoggedIn = d.State == "logged_in"
	status.IsConnected = status.IsLoggedIn || d.State == "connected"
	// jid looks like 628xxx:12@s.whatsapp.net
	user, _, _ := strings.Cut(d.JID, "@")
	status.PhoneNumber, _, _ = strings.Cut(user, ":")
	return status
}

// SendMessage sends a text. A repeated idempotencyKey is not delivered twice by GOWA.
func (s *Service) SendMessage(phone, text, idempotencyKey string) error {
	normalized, err := utils.NormalizePhoneNumber(phone)
	if err != nil {
		return err
	}
	deviceID, err := s.savedDeviceID()
	if err != nil {
		return err
	}
	if deviceID == "" {
		d, err := s.pickDevice("")
		if err != nil {
			return err
		}
		deviceID = d.ID
	}
	_, err = s.do(http.MethodPost, "/send/message", deviceID, map[string]string{
		"phone":   normalized + "@s.whatsapp.net",
		"message": strings.TrimSpace(text),
	}, idempotencyKey)
	return err
}

// Handler provides admin HTTP handlers for WhatsApp connection
type Handler struct {
	svc *Service
}

func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

func (h *Handler) GetStatus(c *fiber.Ctx) error {
	return c.JSON(fiber.Map{
		"success": true,
		"data":    h.svc.GetStatus(),
	})
}

func (h *Handler) UpdateDevice(c *fiber.Ctx) error {
	var req struct {
		DeviceID string `json:"device_id"`
	}
	if err := c.BodyParser(&req); err != nil || len(req.DeviceID) > 100 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"success": false,
			"error":   fiber.Map{"code": "INVALID_BODY", "message": "Device ID tidak valid"},
		})
	}
	if err := h.svc.SetDeviceID(req.DeviceID); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"success": false,
			"error":   fiber.Map{"code": "SERVER_ERROR", "message": "Gagal menyimpan Device ID"},
		})
	}
	return c.JSON(fiber.Map{"success": true, "data": h.svc.GetStatus()})
}

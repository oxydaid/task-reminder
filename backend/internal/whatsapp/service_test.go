package whatsapp

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"task-reminder/backend/internal/database"
)

func TestGatewayFlow(t *testing.T) {
	devices := `{"id":"one","jid":"62811:3@s.whatsapp.net","state":"logged_in"}`
	var sent map[string]string
	var key, usedDevice string

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if u, p, _ := r.BasicAuth(); u != "u" || p != "p" {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		switch r.Method + " " + r.URL.Path {
		case "GET /devices":
			w.Write([]byte(`{"code":"SUCCESS","results":{"data":[` + devices + `]}}`))
		case "POST /send/message":
			key = r.Header.Get("Idempotency-Key")
			usedDevice = r.Header.Get("X-Device-Id")
			json.NewDecoder(r.Body).Decode(&sent)
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer srv.Close()

	t.Setenv("ADMIN_PASSWORD", "a-strong-password")
	db, err := database.InitDB(filepath.Join(t.TempDir(), "t.sqlite"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()

	t.Setenv("GOWA_URL", srv.URL+"/")
	t.Setenv("GOWA_USERNAME", "u")
	t.Setenv("GOWA_PASSWORD", "p")
	s, err := NewService(db)
	if err != nil {
		t.Fatal(err)
	}

	// One device and no saved ID: it is used automatically.
	st := s.GetStatus()
	if st.DeviceID != "one" || !st.IsLoggedIn || st.PhoneNumber != "62811" || st.GatewayURL != srv.URL {
		t.Fatalf("unexpected status: %+v", st)
	}
	if err := s.SendMessage("0812345678", " hi ", "msg-1"); err != nil {
		t.Fatal(err)
	}
	if usedDevice != "one" || sent["phone"] != "62812345678@s.whatsapp.net" || sent["message"] != "hi" || key != "msg-1" {
		t.Fatalf("unexpected send: %v device=%q key=%q", sent, usedDevice, key)
	}

	// Several devices and no saved ID: refuse to guess.
	devices += `,{"id":"two","state":"disconnected"}`
	sent = nil
	if s.SendMessage("0812345678", "hi", "") == nil || sent != nil {
		t.Fatal("must not send when the device is ambiguous")
	}
	if !strings.Contains(s.GetStatus().LastError, "Isi Device ID") {
		t.Fatalf("unexpected status: %+v", s.GetStatus())
	}

	if err := s.SetDeviceID(" two "); err != nil {
		t.Fatal(err)
	}
	if st = s.GetStatus(); st.DeviceID != "two" || st.SavedDeviceID != "two" || st.IsLoggedIn {
		t.Fatalf("unexpected status: %+v", st)
	}
	if err := s.SendMessage("0812345678", "hi", ""); err != nil || usedDevice != "two" {
		t.Fatalf("saved device not used: %q %v", usedDevice, err)
	}

	s.password = "wrong"
	if s.SendMessage("0812345678", "hi", "") == nil || s.GetStatus().LastError == "" {
		t.Fatal("auth failure must surface as an error")
	}
}

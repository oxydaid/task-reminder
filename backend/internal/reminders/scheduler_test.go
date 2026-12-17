package reminders

import (
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"task-reminder/backend/internal/database"
	"task-reminder/backend/internal/outbox"
	"task-reminder/backend/internal/subscriptions"
	"task-reminder/backend/internal/whatsapp"
)

func TestMovedDeadlineAndSingleDelivery(t *testing.T) {
	var sends atomic.Int32
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/send/message" {
			sends.Add(1)
			time.Sleep(50 * time.Millisecond)
		}
		io.Copy(w, strings.NewReader(`{"results":{"data":[{"id":"bot","state":"logged_in"}]}}`))
	}))
	defer srv.Close()
	t.Setenv("GOWA_URL", srv.URL)
	t.Setenv("ADMIN_PASSWORD", "a-strong-password")

	db, err := database.InitDB(filepath.Join(t.TempDir(), "t.sqlite"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	wa, err := whatsapp.NewService(db)
	if err != nil {
		t.Fatal(err)
	}
	ob := outbox.NewService(db, wa)
	s := NewScheduler(db, ob, nil)

	var userID string
	if err := db.QueryRow("SELECT id FROM users").Scan(&userID); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`INSERT INTO tasks (id, user_id, title, deadline_at, created_at, updated_at) VALUES ('t1', ?, 'x', '', '', '')`, userID); err != nil {
		t.Fatal(err)
	}

	remind := func(deadline time.Time) {
		stage := getStagesForTask(deadline, 1440)[0]
		s.processSingleReminder("t1", userID, "x", "c", deadline, stage, "6281234567890", "n")
	}
	// Runs the scheduler's delivery alongside the immediate one, then counts sends.
	delivered := func() int32 {
		var wg sync.WaitGroup
		wg.Add(1)
		go func() { defer wg.Done(); ob.ProcessPending() }()
		wg.Wait()
		time.Sleep(200 * time.Millisecond)
		return sends.Load()
	}

	first := time.Now().UTC().Add(time.Hour)
	remind(first)
	remind(first)
	if n := delivered(); n != 1 {
		t.Fatalf("same deadline: %d sends, want 1", n)
	}
	remind(first.Add(7 * 24 * time.Hour))
	if n := delivered(); n != 2 {
		t.Fatalf("moved deadline: %d sends, want 2", n)
	}

	// Free plan allows 3 reminders: of 5 due tasks only the 3 nearest get one.
	s.subSvc = subscriptions.NewService(db, ob)
	if _, err := db.Exec("DELETE FROM tasks"); err != nil {
		t.Fatal(err)
	}
	for i := 1; i <= 5; i++ {
		deadline := time.Now().UTC().Add(time.Duration(i) * time.Hour).Format(time.RFC3339)
		if _, err := db.Exec(`INSERT INTO tasks (id, user_id, title, deadline_at, reminder_offset_minutes, created_at, updated_at) VALUES (?, ?, 'x', ?, 1440, '', '')`, fmt.Sprint("q", i), userID, deadline); err != nil {
			t.Fatal(err)
		}
	}
	s.CheckAndSend()
	var got string
	if err := db.QueryRow("SELECT group_concat(task_id) FROM (SELECT task_id FROM reminder_logs ORDER BY task_id)").Scan(&got); err != nil || got != "q1,q2,q3" {
		t.Fatalf("quota: reminded %q (%v)", got, err)
	}
}

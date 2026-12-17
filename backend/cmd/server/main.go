package main

import (
	"log"
	"os"
	"os/signal"
	"syscall"
	"time"

	"task-reminder/backend/internal/auth"
	"task-reminder/backend/internal/database"
	"task-reminder/backend/internal/http"
	"task-reminder/backend/internal/outbox"
	"task-reminder/backend/internal/reminders"
	"task-reminder/backend/internal/subscriptions"
	"task-reminder/backend/internal/whatsapp"
)

func main() {
	log.Println("=== Starting Task Reminder Backend (Go + Fiber + GOWA) ===")

	port := os.Getenv("BACKEND_PORT")
	if port == "" {
		port = os.Getenv("PORT")
		if port == "" {
			port = "8080"
		}
	}

	dbPath := os.Getenv("DATABASE_PATH")
	if dbPath == "" {
		dbPath = "./data/task-reminder.sqlite"
	}

	uploadsDir := os.Getenv("UPLOADS_DIR")
	if uploadsDir == "" {
		uploadsDir = "./data/uploads"
	}

	// 1. Initialize SQLite Database
	db, err := database.InitDB(dbPath)
	if err != nil {
		log.Fatalf("Failed to initialize database: %v", err)
	}
	defer db.Close()
	log.Printf("SQLite database initialized at: %s", dbPath)

	// 2. WhatsApp gateway (GOWA)
	waSvc, err := whatsapp.NewService(db)
	if err != nil {
		log.Printf("[Warning] WhatsApp gateway: %v", err)
	}

	// 3. Initialize Outbox and Subscription Services
	outboxSvc := outbox.NewService(db, waSvc)
	subSvc := subscriptions.NewService(db, outboxSvc)

	// 4. Initialize Auth Service
	authSvc := auth.NewService(db, outboxSvc)
	authSvc.SendCode = func(phone, text string) error { return waSvc.SendMessage(phone, text, "") }

	// 5. Initialize Scheduler (Deadline Reminders + Outbox Processor + Subscription Expirations)
	scheduler := reminders.NewScheduler(db, outboxSvc, subSvc)
	scheduler.Start()
	defer scheduler.Stop()

	// 6. Setup HTTP Router
	app := http.SetupRouter(http.Config{
		DB:             db,
		AuthSvc:        authSvc,
		WASvc:          waSvc,
		OutboxSvc:      outboxSvc,
		SubSvc:         subSvc,
		Scheduler:      scheduler,
		UploadsDir:     uploadsDir,
	})

	// 7. Graceful Shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, os.Interrupt, syscall.SIGTERM, syscall.SIGINT)

	go func() {
		addr := ":" + port
		log.Printf("Task Reminder API server listening on %s", addr)
		if err := app.Listen(addr); err != nil {
			log.Printf("Server listen error: %v", err)
		}
	}()

	<-quit
	log.Println("Shutting down Task Reminder server gracefully...")

	if err := app.ShutdownWithTimeout(5 * time.Second); err != nil {
		log.Printf("Fiber shutdown error: %v", err)
	}

	log.Println("Server stopped cleanly. Goodbye!")
}

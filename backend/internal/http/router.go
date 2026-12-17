package http

import (
	"errors"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/helmet"
	"github.com/gofiber/fiber/v2/middleware/limiter"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
	"task-reminder/backend/internal/admin_settings"
	"task-reminder/backend/internal/auth"
	"task-reminder/backend/internal/courses"
	"task-reminder/backend/internal/database"
	"task-reminder/backend/internal/outbox"
	"task-reminder/backend/internal/payment_methods"
	"task-reminder/backend/internal/plans"
	"task-reminder/backend/internal/reminders"
	"task-reminder/backend/internal/settings"
	"task-reminder/backend/internal/subscriptions"
	"task-reminder/backend/internal/tasks"
	"task-reminder/backend/internal/transactions"
	"task-reminder/backend/internal/uploads"
	"task-reminder/backend/internal/users"
	"task-reminder/backend/internal/utils"
	"task-reminder/backend/internal/whatsapp"
)

type Config struct {
	DB             *database.DB
	AuthSvc        *auth.Service
	WASvc          *whatsapp.Service
	OutboxSvc      *outbox.Service
	SubSvc         *subscriptions.Service
	Scheduler      *reminders.Scheduler
	UploadsDir     string
}

func SetupRouter(cfg Config) *fiber.App {
	app := fiber.New(fiber.Config{
		AppName:                 "Task Reminder API v1",
		ErrorHandler:            customErrorHandler,
		EnableTrustedProxyCheck: true,
		TrustedProxies: []string{
			"127.0.0.1",
			"::1",
			"10.0.0.0/8",    // ZeroTier & Private Class A
			"172.16.0.0/12",  // Docker & Private Class B
			"192.168.0.0/16", // Local LAN Class C
			"100.64.0.0/10",  // ZeroTier / Tailscale CGNAT
		},
		ProxyHeader: "X-Forwarded-For",
	})

	app.Use(recover.New())
	app.Use(helmet.New())
	app.Use(logger.New(logger.Config{
		Format: "[${time}] ${status} - ${latency} ${method} ${path}\n",
	}))

	// CSRF: the web app is same-origin and no CORS headers are sent, so another
	// site cannot add this header to a request that carries the user's cookie.
	app.Use(func(c *fiber.Ctx) error {
		switch c.Method() {
		case fiber.MethodGet, fiber.MethodHead, fiber.MethodOptions:
			return c.Next()
		}
		if c.Get("X-Requested-With") == "" && !strings.HasPrefix(c.Get("Authorization"), "Bearer ") {
			return fiber.NewError(fiber.StatusForbidden, "Permintaan ditolak. Muat ulang halaman lalu coba lagi.")
		}
		return c.Next()
	})

	// Static uploads directory (proofs, qris, etc.)
	uploadsDir := cfg.UploadsDir
	if uploadsDir == "" {
		uploadsDir = "./data/uploads"
	}
	app.Static("/uploads", uploadsDir)

	// Health check
	healthHandler := func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"status":  "healthy",
			"time":    fiber.Map{"utc": c.Context().Time().UTC()},
			"version": "1.0.0",
		})
	}
	app.Get("/health", healthHandler)
	app.Get("/api/v1/health", healthHandler)

	// Handlers
	courseHandler := courses.NewHandler(cfg.DB, cfg.SubSvc)
	taskHandler := tasks.NewHandler(cfg.DB, cfg.SubSvc)
	settingsHandler := settings.NewHandler(cfg.DB)
	plansHandler := plans.NewHandler(cfg.DB)
	usersHandler := users.NewHandler(cfg.DB)
	waHandler := whatsapp.NewHandler(cfg.WASvc)
	reminderHandler := reminders.NewHandler(cfg.DB)
	subHandler := subscriptions.NewHandler(cfg.SubSvc, cfg.DB)
	pmHandler := payment_methods.NewHandler(cfg.DB)
	txHandler := transactions.NewHandler(cfg.DB, cfg.OutboxSvc, cfg.SubSvc)
	uploadsHandler := uploads.NewHandler(uploadsDir)
	adminSettingsHandler := admin_settings.NewHandler(cfg.DB)

	api := app.Group("/api/v1")

	// Public routes
	api.Get("/plans", plansHandler.ListPublic)
	api.Get("/payment-methods", pmHandler.ListPublic)

	// Rate limiting on sensitive auth endpoints (prevent brute-force)
	authLimiter := limiter.New(limiter.Config{
		Max:        15,
		Expiration: 1 * time.Minute,
		KeyGenerator: func(c *fiber.Ctx) string {
			if cfIP := c.Get("CF-Connecting-IP"); cfIP != "" {
				return cfIP
			}
			return c.IP()
		},
		LimitReached: func(c *fiber.Ctx) error {
			return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
				"success": false,
				"error": fiber.Map{
					"code":    "RATE_LIMIT_EXCEEDED",
					"message": "Terlalu banyak percobaan. Harap tunggu 1 menit sebelum mencoba kembali.",
				},
			})
		},
	})

	// Per-account limit: the IP limiter trusts headers the caller can forge.
	phoneLimiter := limiter.New(limiter.Config{
		Max:        10,
		Expiration: 1 * time.Minute,
		KeyGenerator: func(c *fiber.Ctx) string {
			var req struct {
				Phone string `json:"whatsapp_number" form:"whatsapp_number"`
			}
			_ = c.BodyParser(&req)
			phone, err := utils.NormalizePhoneNumber(req.Phone)
			if err != nil {
				return "invalid"
			}
			return phone
		},
		LimitReached: func(c *fiber.Ctx) error {
			return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
				"success": false,
				"error": fiber.Map{
					"code":    "RATE_LIMIT_EXCEEDED",
					"message": "Terlalu banyak percobaan. Harap tunggu 1 menit sebelum mencoba kembali.",
				},
			})
		},
	})

	// Every sign-up sends a WhatsApp message, so cap them across all callers.
	// shortcut: a flood also blocks real sign-ups for a minute, add OTP or a captcha if it happens.
	registerLimiter := limiter.New(limiter.Config{
		Max:          20,
		Expiration:   1 * time.Minute,
		KeyGenerator: func(c *fiber.Ctx) string { return "all" },
	})

	// Auth routes
	authGroup := api.Group("/auth")
	authGroup.Post("/register", authLimiter, registerLimiter, func(c *fiber.Ctx) error {
		var req auth.RegisterRequest
		if err := c.BodyParser(&req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "INVALID_BODY", "message": "Format data tidak valid"},
			})
		}
		err := cfg.AuthSvc.Register(req)
		if errors.Is(err, auth.ErrOTPRequired) {
			return otpRequired(c)
		}
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"success": false,
			"error":   fiber.Map{"code": "REGISTER_FAILED", "message": err.Error()},
		})
	})

	authGroup.Post("/login", authLimiter, phoneLimiter, func(c *fiber.Ctx) error {
		var req auth.LoginRequest
		if err := c.BodyParser(&req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "INVALID_BODY", "message": "Format data tidak valid"},
			})
		}
		user, token, err := cfg.AuthSvc.Login(req)
		if errors.Is(err, auth.ErrOTPRequired) {
			return otpRequired(c)
		}
		if err != nil {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "LOGIN_FAILED", "message": err.Error()},
			})
		}
		auth.SetSessionCookie(c, token)
		return c.JSON(fiber.Map{
			"success": true,
			"data":    fiber.Map{"user": user},
		})
	})

	authGroup.Post("/logout", func(c *fiber.Ctx) error {
		token := c.Cookies("session_id")
		if token == "" {
			h := c.Get("Authorization")
			if strings.HasPrefix(h, "Bearer ") {
				token = strings.TrimPrefix(h, "Bearer ")
			}
		}
		_ = cfg.AuthSvc.DeleteSession(token)
		auth.ClearSessionCookie(c)
		return c.JSON(fiber.Map{
			"success": true,
			"message": "Berhasil logout",
		})
	})

	authGroup.Post("/forgot-password", authLimiter, phoneLimiter, func(c *fiber.Ctx) error {
		var req auth.ForgotPasswordRequest
		if err := c.BodyParser(&req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "INVALID_BODY", "message": "Format data tidak valid"},
			})
		}
		_ = cfg.AuthSvc.ForgotPassword(req.WhatsAppNumber)
		return c.JSON(fiber.Map{
			"success": true,
			"message": "Jika nomor WhatsApp terdaftar, tautan reset password telah dikirimkan melalui WhatsApp.",
		})
	})

	authGroup.Post("/reset-password", authLimiter, func(c *fiber.Ctx) error {
		var req auth.ResetPasswordRequest
		if err := c.BodyParser(&req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "INVALID_BODY", "message": "Format data tidak valid"},
			})
		}
		if err := cfg.AuthSvc.ResetPassword(req.Token, req.NewPassword); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "RESET_FAILED", "message": err.Error()},
			})
		}
		return c.JSON(fiber.Map{
			"success": true,
			"message": "Password berhasil direset. Silakan login kembali dengan password baru.",
		})
	})

	authGroup.Post("/verify", authLimiter, func(c *fiber.Ctx) error {
		var req auth.VerifyRequest
		if err := c.BodyParser(&req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "INVALID_BODY", "message": "Format data tidak valid"},
			})
		}
		if err := cfg.AuthSvc.VerifyAccount(req.Token); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "VERIFY_FAILED", "message": err.Error()},
			})
		}
		return c.JSON(fiber.Map{
			"success": true,
			"message": "Akun berhasil diverifikasi",
		})
	})

	// Protected user routes
	userProtected := api.Group("", cfg.AuthSvc.AuthRequired())

	userProtected.Get("/auth/me", func(c *fiber.Ctx) error {
		user := c.Locals("user").(*auth.User)
		return c.JSON(fiber.Map{
			"success": true,
			"data":    user,
		})
	})

	userProtected.Post("/auth/change-password", func(c *fiber.Ctx) error {
		user := c.Locals("user").(*auth.User)
		var req auth.ChangePasswordRequest
		if err := c.BodyParser(&req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "INVALID_BODY", "message": "Format data tidak valid"},
			})
		}
		if err := cfg.AuthSvc.ChangePassword(user.ID, req.CurrentPassword, req.NewPassword, c.Locals("sessionToken").(string)); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "PASSWORD_CHANGE_FAILED", "message": err.Error()},
			})
		}
		return c.JSON(fiber.Map{
			"success": true,
			"message": "Password berhasil diperbarui",
		})
	})

	// Courses
	userProtected.Get("/courses", courseHandler.List)
	userProtected.Post("/courses", courseHandler.Create)
	userProtected.Get("/courses/:id", courseHandler.GetByID)
	userProtected.Put("/courses/:id", courseHandler.Update)
	userProtected.Delete("/courses/:id", courseHandler.Delete)

	// Tasks
	userProtected.Get("/tasks", taskHandler.List)
	userProtected.Post("/tasks", taskHandler.Create)
	userProtected.Get("/tasks/:id", taskHandler.GetByID)
	userProtected.Put("/tasks/:id", taskHandler.Update)
	userProtected.Delete("/tasks/:id", taskHandler.Delete)
	userProtected.Patch("/tasks/:id/complete", taskHandler.ToggleComplete)

	// Dashboard
	userProtected.Get("/dashboard/summary", taskHandler.DashboardSummary)

	// Settings
	userProtected.Get("/settings", settingsHandler.Get)
	userProtected.Put("/settings", settingsHandler.Update)

	// Notifications / reminder logs
	userProtected.Get("/notifications", reminderHandler.List)

	// Subscriptions (User)
	userProtected.Get("/subscriptions/current", subHandler.GetCurrent)
	userProtected.Get("/subscriptions/history", subHandler.GetHistory)
	userProtected.Get("/subscriptions/downgrade-status", subHandler.GetDowngradeStatus)
	userProtected.Post("/subscriptions/select-active", subHandler.SelectActiveReminders)

	// Transactions (User)
	userProtected.Post("/transactions/checkout", txHandler.Checkout)
	userProtected.Get("/transactions", txHandler.ListUser)
	userProtected.Get("/transactions/:id", txHandler.GetByID)
	userProtected.Post("/transactions/:id/proof", txHandler.UploadProof)
	userProtected.Post("/transactions/:id/cancel", txHandler.Cancel)

	// Uploads (User)
	userProtected.Post("/uploads/proof", uploadsHandler.UploadProof)

	// Admin routes
	adminProtected := api.Group("/admin", cfg.AuthSvc.AuthRequired(), auth.AdminRequired())

	// Admin WhatsApp
	adminProtected.Get("/whatsapp/status", waHandler.GetStatus)
	adminProtected.Put("/whatsapp/device", waHandler.UpdateDevice)

	// Admin Users
	adminProtected.Get("/users", usersHandler.List)
	adminProtected.Post("/users", usersHandler.Create)
	adminProtected.Get("/users/:id", usersHandler.GetByID)
	adminProtected.Put("/users/:id", usersHandler.Update)
	adminProtected.Delete("/users/:id", usersHandler.Delete)
	adminProtected.Post("/users/:id/trial", subHandler.GrantTrial)
	adminProtected.Post("/users/:id/subscription/activate", subHandler.ManualActivate)
	adminProtected.Post("/users/:id/subscription/cancel", subHandler.ManualCancel)

	// Admin Plans
	adminProtected.Get("/plans", plansHandler.ListAdmin)
	adminProtected.Post("/plans", plansHandler.Create)
	adminProtected.Put("/plans/:id", plansHandler.Update)
	adminProtected.Delete("/plans/:id", plansHandler.Delete)

	// Admin Payment Methods
	adminProtected.Get("/payment-methods", pmHandler.ListAdmin)
	adminProtected.Post("/payment-methods", pmHandler.Create)
	adminProtected.Put("/payment-methods/:id", pmHandler.Update)
	adminProtected.Delete("/payment-methods/:id", pmHandler.Delete)
	adminProtected.Post("/payment-methods/upload-qris", uploadsHandler.UploadQRIS)

	// Admin Subscriptions
	adminProtected.Get("/subscriptions", subHandler.ListAdmin)

	// Admin Transactions
	adminProtected.Get("/transactions", txHandler.ListAdmin)
	adminProtected.Get("/transactions/:id", txHandler.GetByID)
	adminProtected.Post("/transactions/:id/approve", txHandler.Approve)
	adminProtected.Post("/transactions/:id/reject", txHandler.Reject)

	// Admin Notification Settings
	adminProtected.Get("/settings/notifications", adminSettingsHandler.GetSettings)
	adminProtected.Put("/settings/notifications", adminSettingsHandler.UpdateSettings)

	return app
}

func otpRequired(c *fiber.Ctx) error {
	return c.JSON(fiber.Map{"success": true, "data": fiber.Map{"otp_required": true}})
}

func customErrorHandler(c *fiber.Ctx, err error) error {
	code := fiber.StatusInternalServerError
	if e, ok := err.(*fiber.Error); ok {
		code = e.Code
	}

	return c.Status(code).JSON(fiber.Map{
		"success": false,
		"error": fiber.Map{
			"code":    "ERROR",
			"message": err.Error(),
		},
	})
}

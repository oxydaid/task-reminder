"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Smartphone,
  CheckCircle2,
  XCircle,
  BookOpen,
  ListTodo,
  SlidersHorizontal,
  X,
  RotateCcw,
  Gift,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { adminSubscriptionsApi, api } from "@/lib/api";
import { AdminUserItem, Plan } from "@/types";
import { formatDateWIB, formatRupiah } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Pagination } from "@/components/ui/pagination";

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (search.trim()) count++;
    if (roleFilter !== "all") count++;
    if (statusFilter !== "all") count++;
    return count;
  }, [search, roleFilter, statusFilter]);

  const resetFilters = useCallback(() => {
    setSearch("");
    setRoleFilter("all");
    setStatusFilter("all");
    setCurrentPage(1);
  }, []);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserItem | null>(null);
  const [deletingUser, setDeletingUser] = useState<AdminUserItem | null>(null);

  const [trialUser, setTrialUser] = useState<AdminUserItem | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [trialPlanId, setTrialPlanId] = useState<string>("");
  const [trialDurationDays, setTrialDurationDays] = useState<number>(7);
  const [trialReason, setTrialReason] = useState<string>("");
  const [grantingTrial, setGrantingTrial] = useState<boolean>(false);

  const [formData, setFormData] = useState({
    name: "",
    whatsapp_number: "",
    password: "",
    role: "user",
    is_active: true,
  });
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      const data = await api.get<AdminUserItem[]>("/admin/users");
      setUsers(data);
    } catch {
      toast.error("Gagal memuat daftar pengguna");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          u.name.toLowerCase().includes(q) ||
          u.whatsapp_number.includes(q) ||
          u.role.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (roleFilter !== "all" && u.role !== roleFilter) {
        return false;
      }
      if (statusFilter === "active" && !u.is_active) {
        return false;
      }
      if (statusFilter === "inactive" && u.is_active) {
        return false;
      }
      return true;
    });
  }, [users, search, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / ITEMS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
  };
  const handleRoleChange = (val: string) => {
    setRoleFilter(val);
    setCurrentPage(1);
  };
  const handleStatusChange = (val: string) => {
    setStatusFilter(val);
    setCurrentPage(1);
  };

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredUsers.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredUsers, currentPage, ITEMS_PER_PAGE]);

  const handleOpenCreate = () => {
    setFormData({
      name: "",
      whatsapp_number: "",
      password: "",
      role: "user",
      is_active: true,
    });
    setIsCreateOpen(true);
  };

  const handleOpenEdit = (target: AdminUserItem) => {
    setEditingUser(target);
    setFormData({
      name: target.name,
      whatsapp_number: target.whatsapp_number,
      password: "",
      role: target.role,
      is_active: target.is_active,
    });
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Nama pengguna wajib diisi");
      return;
    }
    if (!formData.whatsapp_number.trim()) {
      toast.error("Nomor WhatsApp wajib diisi");
      return;
    }
    if (formData.password.length < 8) {
      toast.error("Password minimal 8 karakter");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/admin/users", formData);
      toast.success("Pengguna baru berhasil ditambahkan!");
      setIsCreateOpen(false);
      loadUsers();
    } catch (err: any) {
      toast.error(err.message || "Gagal membuat pengguna");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!formData.name.trim()) {
      toast.error("Nama pengguna wajib diisi");
      return;
    }
    if (!formData.whatsapp_number.trim()) {
      toast.error("Nomor WhatsApp wajib diisi");
      return;
    }

    setSubmitting(true);
    try {
      const payload: any = {
        name: formData.name.trim(),
        whatsapp_number: formData.whatsapp_number.trim(),
        role: formData.role,
        is_active: formData.is_active,
      };
      if (formData.password) {
        payload.password = formData.password;
      }

      await api.put(`/admin/users/${editingUser.id}`, payload);
      toast.success("Data pengguna berhasil diperbarui!");
      setEditingUser(null);
      loadUsers();
    } catch (err: any) {
      toast.error(err.message || "Gagal memperbarui pengguna");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingUser) return;
    if (currentUser?.id === deletingUser.id) {
      toast.error("Anda tidak dapat menghapus akun Anda sendiri");
      return;
    }

    try {
      await api.delete(`/admin/users/${deletingUser.id}`);
      toast.success("Pengguna berhasil dihapus");
      setDeletingUser(null);
      loadUsers();
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus pengguna");
    }
  };

  const handleOpenTrial = async (targetUser: AdminUserItem) => {
    try {
      if (plans.length === 0) {
        const pData = await api.get<Plan[]>("/admin/plans");
        setPlans(pData || []);
        const paidPlans = (pData || []).filter((p) => p.price > 0);
        setTrialPlanId(paidPlans[0]?.id || pData?.[0]?.id || "");
      } else {
        const paidPlans = plans.filter((p) => p.price > 0);
        setTrialPlanId(paidPlans[0]?.id || plans[0]?.id || "");
      }
      setTrialUser(targetUser);
      setTrialDurationDays(7);
      setTrialReason("");
    } catch {
      toast.error("Gagal memuat paket");
    }
  };

  const handleTrialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trialUser || !trialPlanId) return;

    setGrantingTrial(true);
    try {
      await adminSubscriptionsApi.grantTrial(trialUser.id, {
        plan_id: trialPlanId,
        duration_days: Number(trialDurationDays),
        reason: trialReason || "Pemberian trial oleh admin di panel pengguna",
      });
      toast.success(`Masa trial berhasil diberikan ke ${trialUser.name}!`);
      setTrialUser(null);
    } catch (err: any) {
      toast.error(err.message || "Gagal memberikan trial");
    } finally {
      setGrantingTrial(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 flex justify-center text-sm text-muted-text">
        Memuat daftar pengguna...
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">
            Administrator
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
            Manajemen Pengguna
          </h1>
          <p className="text-xs sm:text-sm text-muted-text mt-1">
            Lihat daftar akun mahasiswa, tambah manual, ubah role, dan kelola status akses.
          </p>
        </div>

        <Button onClick={handleOpenCreate} className="w-full sm:w-auto">
          <Plus className="w-4 h-4" />
          <span>Tambah Pengguna</span>
        </Button>
      </div>

      {/* Desktop & Tablet Search & Filters */}
      <Card className="p-3.5 hidden md:block">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-muted-text" />
            <Input
              placeholder="Cari nama atau nomor WhatsApp..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-10 pr-9 h-10 text-xs"
            />
            {search ? (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                className="absolute right-3 top-3 text-muted-text hover:text-ink cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>

          <Select
            value={roleFilter}
            onChange={(e) => handleRoleChange(e.target.value)}
            className="h-10 text-xs"
          >
            <option value="all">Semua Role</option>
            <option value="admin">Administrator (Admin)</option>
            <option value="user">Pengguna (User)</option>
          </Select>

          <Select
            value={statusFilter}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="h-10 text-xs"
          >
            <option value="all">Semua Status Akun</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </Select>
        </div>
      </Card>

      {/* Mobile Active Filter Bar */}
      <div className="md:hidden flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-muted-text font-semibold">
            Total <strong className="text-ink">{filteredUsers.length}</strong> pengguna
          </span>

          {activeFilterCount > 0 ? (
            <Badge variant="default" className="text-[10px]">
              {activeFilterCount} filter aktif
            </Badge>
          ) : null}
        </div>

        {activeFilterCount > 0 ? (
          <button
            type="button"
            onClick={resetFilters}
            className="text-[11px] font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        ) : null}
      </div>

      {/* Mobile Floating Action Button */}
      <button
        type="button"
        onClick={() => setIsFilterModalOpen(true)}
        className="md:hidden fixed bottom-20 right-4 z-30 flex items-center gap-2 bg-sage-600 text-white px-4 py-2.5 rounded-full shadow-soft hover:bg-sage-700 active:scale-95 transition-all text-xs font-bold cursor-pointer"
        aria-label="Filter & Cari Pengguna"
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
        <span>Filter &amp; Cari</span>
        {activeFilterCount > 0 ? (
          <span className="w-4 h-4 bg-white text-sage-700 rounded-full text-[10px] font-extrabold flex items-center justify-center">
            {activeFilterCount}
          </span>
        ) : null}
      </button>

      {/* Mobile Search & Filter Modal Dialog */}
      <Dialog
        open={isFilterModalOpen}
        onOpenChange={setIsFilterModalOpen}
        title="Cari & Filter Pengguna"
        description="Filter akun berdasarkan nama, nomor WhatsApp, hak akses, atau status."
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-ink mb-1.5">Pencarian</label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-3.5 sm:top-3 text-muted-text" />
              <Input
                placeholder="Cari nama atau nomor WhatsApp..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10 pr-9"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="absolute right-3 top-3 text-muted-text hover:text-ink cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1.5">Hak Akses (Role)</label>
            <Select value={roleFilter} onChange={(e) => handleRoleChange(e.target.value)}>
              <option value="all">Semua Role</option>
              <option value="admin">Administrator (Admin)</option>
              <option value="user">Pengguna (User)</option>
            </Select>
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1.5">Status Akun</label>
            <Select value={statusFilter} onChange={(e) => handleStatusChange(e.target.value)}>
              <option value="all">Semua Status Akun</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </Select>
          </div>

          <div className="pt-3 flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              disabled={activeFilterCount === 0}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filter</span>
            </Button>

            <Button type="button" size="sm" onClick={() => setIsFilterModalOpen(false)}>
              Terapkan ({filteredUsers.length} Hasil)
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Mobile & Tablet View: Card List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:hidden gap-4">
        {filteredUsers.length === 0 ? (
          <Card className="text-center py-12 sm:col-span-2">
            <p className="text-xs text-muted-text">
              Tidak ada pengguna yang cocok dengan filter.
            </p>
          </Card>
        ) : (
          paginatedUsers.map((u) => {
            const isSelf = currentUser?.id === u.id;
            return (
              <Card key={u.id} className="p-4 sm:p-5 flex flex-col justify-between space-y-3">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-sm text-ink truncate">{u.name}</span>
                        {isSelf ? (
                          <span className="text-[10px] text-sage-700 font-bold bg-sage-100 px-2 py-0.5 rounded-full">
                            Anda
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1 text-xs text-muted-text mt-1 font-mono">
                        <Smartphone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>+{u.whatsapp_number}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {u.role === "admin" ? (
                        <Badge variant="warning" className="text-[10px]">
                          Admin
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">
                          User
                        </Badge>
                      )}

                      {u.is_active ? (
                        <Badge variant="success" className="text-[10px]">
                          Aktif
                        </Badge>
                      ) : (
                        <Badge variant="error" className="text-[10px]">
                          Nonaktif
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-sage-100 flex items-center justify-between text-[11px] text-muted-text flex-wrap gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <BookOpen className="w-3 h-3 text-sage-500" />
                        {u.course_count} Kuliah
                      </span>
                      <span className="flex items-center gap-1">
                        <ListTodo className="w-3 h-3 text-sage-500" />
                        {u.task_count} Tugas
                      </span>
                    </div>

                    <span>{formatDateWIB(u.created_at)}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-sage-100 flex items-center justify-end gap-2">
                  <Button variant="outline" size="xs" onClick={() => handleOpenTrial(u)}>
                    <Gift className="w-3.5 h-3.5 text-sage-700" />
                    <span>Trial</span>
                  </Button>
                  <Button variant="outline" size="xs" onClick={() => handleOpenEdit(u)}>
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </Button>
                  <Button
                    variant="destructive"
                    size="xs"
                    onClick={() => setDeletingUser(u)}
                    disabled={isSelf}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </Button>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Desktop View: Full Data Table */}
      <Card noPadding className="overflow-hidden hidden lg:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-sage-50/90 border-b border-sage-200/70 text-sage-700 font-bold uppercase text-[11px] tracking-[0.08em] whitespace-nowrap">
              <tr>
                <th className="py-3.5 px-5">Nama Pengguna</th>
                <th className="py-3.5 px-4">Nomor WhatsApp</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Data Tugas / Kuliah</th>
                <th className="py-3.5 px-4">Terdaftar</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sage-100 whitespace-nowrap">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-text">
                    Tidak ada pengguna yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  const initial = u.name?.trim()?.charAt(0)?.toUpperCase() || "U";
                  return (
                    <tr key={u.id} className="hover:bg-sage-50/50 transition-colors">
                      <td className="py-3.5 px-5 font-bold text-ink">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-100 text-xs font-extrabold text-sage-800">
                            {initial}
                          </span>
                          <span>{u.name}</span>
                          {isSelf ? (
                            <span className="text-[10px] text-sage-700 font-bold bg-sage-100 px-2 py-0.5 rounded-full">
                              Anda
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-ink font-mono">+{u.whatsapp_number}</td>
                      <td className="py-3.5 px-4">
                        {u.role === "admin" ? (
                          <Badge variant="warning">Admin</Badge>
                        ) : (
                          <Badge variant="outline">User</Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {u.is_active ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-600 font-bold text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-rose-600 font-bold text-[11px]">
                            <XCircle className="w-3.5 h-3.5" />
                            Nonaktif
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-muted-text tabular-nums">
                        <span className="inline-flex items-center gap-1.5 mr-3">
                          <BookOpen className="w-3.5 h-3.5 text-sage-500" />
                          {u.course_count} kuliah
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <ListTodo className="w-3.5 h-3.5 text-sage-500" />
                          {u.task_count} tugas
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-muted-text">{formatDateWIB(u.created_at)}</td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenTrial(u)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-sage-700 hover:bg-sage-100 transition-colors cursor-pointer"
                            title="Beri Masa Trial"
                          >
                            <Gift className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(u)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-muted-text hover:text-ink hover:bg-sage-100 transition-colors cursor-pointer"
                            title="Edit Pengguna"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingUser(u)}
                            disabled={isSelf}
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                              isSelf
                                ? "text-sage-300 cursor-not-allowed"
                                : "text-rose-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                            }`}
                            title={isSelf ? "Tidak dapat menghapus akun sendiri" : "Hapus Pengguna"}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredUsers.length}
        itemsPerPage={ITEMS_PER_PAGE}
        onPageChange={setCurrentPage}
        itemName="pengguna"
        className="mt-6"
      />

      {/* Create User Dialog */}
      <Dialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        title="Tambah Pengguna Baru"
        description="Buat akun pengguna atau admin secara manual"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-ink mb-1">
              Nama Lengkap <span className="text-rose-500">*</span>
            </label>
            <Input
              placeholder="Contoh: Rian Anggara"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">
              Nomor WhatsApp <span className="text-rose-500">*</span>
            </label>
            <Input
              placeholder="Contoh: 08123456789"
              value={formData.whatsapp_number}
              onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">
              Password Awal <span className="text-rose-500">*</span>
            </label>
            <Input
              type="password"
              placeholder="Minimal 8 karakter"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-ink mb-1">Role</label>
              <Select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              >
                <option value="user">User (Mahasiswa)</option>
                <option value="admin">Administrator</option>
              </Select>
            </div>

            <div>
              <label className="block font-semibold text-ink mb-1">Status Akun</label>
              <Select
                value={formData.is_active ? "active" : "inactive"}
                onChange={(e) =>
                  setFormData({ ...formData, is_active: e.target.value === "active" })
                }
              >
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3">
            <Button type="button" variant="secondary" onClick={() => setIsCreateOpen(false)}>
              Batal
            </Button>
            <Button type="submit" isLoading={submitting}>
              Simpan Pengguna
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog
        open={Boolean(editingUser)}
        onOpenChange={(open) => {
          if (!open) setEditingUser(null);
        }}
        title="Ubah Pengguna"
        description="Perbarui informasi data pengguna"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-ink mb-1">Nama Lengkap</label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">Nomor WhatsApp</label>
            <Input
              value={formData.whatsapp_number}
              onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">Reset Password (Opsional)</label>
            <Input
              type="password"
              placeholder="Kosongkan jika tidak ingin mengubah password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-ink mb-1">Role</label>
              <Select
                value={formData.role}
                disabled={currentUser?.id === editingUser?.id}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              >
                <option value="user">User (Mahasiswa)</option>
                <option value="admin">Administrator</option>
              </Select>
              {currentUser?.id === editingUser?.id ? (
                <span className="text-[10px] text-muted-text block mt-1">
                  Tidak dapat mengubah role sendiri
                </span>
              ) : null}
            </div>

            <div>
              <label className="block font-semibold text-ink mb-1">Status Akun</label>
              <Select
                value={formData.is_active ? "active" : "inactive"}
                disabled={currentUser?.id === editingUser?.id}
                onChange={(e) =>
                  setFormData({ ...formData, is_active: e.target.value === "active" })
                }
              >
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3">
            <Button type="button" variant="secondary" onClick={() => setEditingUser(null)}>
              Batal
            </Button>
            <Button type="submit" isLoading={submitting}>
              Perbarui Data
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Delete User Dialog */}
      <ConfirmDialog
        open={Boolean(deletingUser)}
        onOpenChange={(open) => !open && setDeletingUser(null)}
        title="Hapus Akun Pengguna?"
        description={
          <>
            Apakah Anda yakin ingin menghapus pengguna{" "}
            <strong className="text-ink">{deletingUser?.name}</strong> (+
            {deletingUser?.whatsapp_number})?
          </>
        }
        confirmText="Ya, Hapus Pengguna"
        onConfirm={handleDelete}
      >
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 text-xs text-rose-800">
          <strong>Perhatian:</strong> Seluruh mata kuliah, tugas, dan riwayat pengingat pengguna ini akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.
        </div>
      </ConfirmDialog>

      {/* Quick Grant Trial Dialog */}
      <Dialog
        open={Boolean(trialUser)}
        onOpenChange={(open) => {
          if (!open) setTrialUser(null);
        }}
        title="Beri Masa Trial Pengguna"
        description={`Aktifkan paket uji coba gratis untuk ${trialUser?.name} (+${trialUser?.whatsapp_number})`}
      >
        <form onSubmit={handleTrialSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-ink mb-1">Pilih Paket Trial</label>
            <Select value={trialPlanId} onChange={(e) => setTrialPlanId(e.target.value)}>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} - {formatRupiah(p.price)} ({p.course_limit} Matkul, {p.task_limit} Tugas,{" "}
                  {p.notification_limit} Notifikasi)
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">Durasi Trial (Hari)</label>
            <Input
              type="number"
              min="1"
              max="90"
              value={trialDurationDays}
              onChange={(e) => setTrialDurationDays(Math.max(1, parseInt(e.target.value) || 1))}
              required
            />
            <span className="text-[10px] text-muted-text block mt-1">
              Pengguna akan menerima pesan notifikasi WhatsApp resmi secara otomatis.
            </span>
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">Catatan / Alasan Admin</label>
            <Input
              type="text"
              placeholder="Contoh: Promo onboarding / request khusus mahasiswa"
              value={trialReason}
              onChange={(e) => setTrialReason(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3">
            <Button type="button" variant="secondary" onClick={() => setTrialUser(null)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" isLoading={grantingTrial}>
              <Gift className="w-3.5 h-3.5" />
              <span>Aktifkan Trial Sekarang</span>
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

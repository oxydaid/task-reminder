"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  BookOpen,
  User,
  Hash,
  Edit2,
  Trash2,
  Search,
  SlidersHorizontal,
  X,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Course } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const COLOR_PRESETS = [
  "#7C8B7D", // Sage
  "#627263", // Forest Sage
  "#3B82F6", // Blue
  "#06B6D4", // Cyan
  "#10B981", // Emerald
  "#84CC16", // Lime
  "#F59E0B", // Amber
  "#EF4444", // Red
  "#EC4899", // Pink
  "#64748B", // Slate
];

export default function CoursesPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const filteredCourses = useMemo(() => {
    if (!search.trim()) return courses;
    const q = search.toLowerCase();
    return courses.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.code && c.code.toLowerCase().includes(q)) ||
        (c.lecturer && c.lecturer.toLowerCase().includes(q))
    );
  }, [courses, search]);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [deletingCourse, setDeletingCourse] = useState<Course | null>(null);
  const [deleteWarning, setDeleteWarning] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    code: "",
    lecturer: "",
    color: "#7C8B7D",
  });
  const [submitting, setSubmitting] = useState(false);

  const loadCourses = useCallback(async () => {
    try {
      const data = await api.get<Course[]>("/courses");
      setCourses(data);
    } catch {
      toast.error("Gagal memuat mata kuliah");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user) {
      loadCourses();
    }
  }, [user, authLoading, router, loadCourses]);

  const handleOpenCreate = () => {
    setFormData({
      name: "",
      code: "",
      lecturer: "",
      color: "#7C8B7D",
    });
    setIsCreateOpen(true);
  };

  const handleOpenEdit = (c: Course) => {
    setEditingCourse(c);
    setFormData({
      name: c.name,
      code: c.code || "",
      lecturer: c.lecturer || "",
      color: c.color || "#7C8B7D",
    });
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Nama mata kuliah wajib diisi");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/courses", formData);
      toast.success("Mata kuliah berhasil ditambahkan!");
      setIsCreateOpen(false);
      loadCourses();
    } catch (err: any) {
      toast.error(err.message || "Gagal membuat mata kuliah");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    if (!formData.name.trim()) {
      toast.error("Nama mata kuliah wajib diisi");
      return;
    }

    setSubmitting(true);
    try {
      await api.put(`/courses/${editingCourse.id}`, formData);
      toast.success("Mata kuliah berhasil diperbarui!");
      setEditingCourse(null);
      loadCourses();
    } catch (err: any) {
      toast.error(err.message || "Gagal memperbarui mata kuliah");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (force = false) => {
    if (!deletingCourse) return;
    try {
      await api.delete(`/courses/${deletingCourse.id}${force ? "?force=true" : ""}`);
      toast.success("Mata kuliah berhasil dihapus");
      setDeletingCourse(null);
      setDeleteWarning(null);
      loadCourses();
    } catch (err: any) {
      if (err.code === "HAS_ATTACHED_TASKS") {
        setDeleteWarning(err.message);
      } else {
        toast.error(err.message || "Gagal menghapus mata kuliah");
      }
    }
  };

  if (authLoading || loading) {
    return (
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 flex justify-center text-sm text-muted-text">
        Memuat mata kuliah...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 pb-32 md:pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-700">
            Akademik
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
            Daftar Mata Kuliah
          </h1>
          <p className="text-xs sm:text-sm text-muted-text mt-1">
            Organisir penugasan Anda berdasarkan mata kuliah dan nama dosen.
          </p>
        </div>

        <Button onClick={handleOpenCreate} className="w-full sm:w-auto">
          <Plus className="w-4 h-4" />
          <span>Tambah Mata Kuliah</span>
        </Button>
      </div>

      {/* Desktop & Tablet Search Card */}
      <Card className="mb-6 p-3.5 hidden md:block">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-muted-text" />
          <Input
            placeholder="Cari nama mata kuliah, kode, atau nama dosen..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 pr-9 h-10 text-xs"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-3 text-muted-text hover:text-ink cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>
      </Card>

      {/* Mobile Active Search Chip */}
      {search ? (
        <div className="md:hidden flex items-center justify-between gap-2 mb-4">
          <Badge variant="default" className="text-[10px]">
            Pencarian: &quot;{search}&quot; ({filteredCourses.length})
          </Badge>
          <button
            type="button"
            onClick={() => setSearch("")}
            className="text-[11px] font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
      ) : null}

      {/* Mobile Floating Action Button */}
      <button
        type="button"
        onClick={() => setIsFilterModalOpen(true)}
        className="md:hidden fixed bottom-20 right-4 z-30 flex items-center gap-2 bg-sage-600 text-white px-4 py-2.5 rounded-full shadow-soft hover:bg-sage-700 active:scale-95 transition-all text-xs font-bold cursor-pointer"
        aria-label="Cari Mata Kuliah"
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
        <span>Cari Kuliah</span>
        {search ? (
          <span className="w-4 h-4 bg-white text-sage-700 rounded-full text-[10px] font-extrabold flex items-center justify-center">
            1
          </span>
        ) : null}
      </button>

      {/* Mobile Search Modal Dialog */}
      <Dialog
        open={isFilterModalOpen}
        onOpenChange={setIsFilterModalOpen}
        title="Cari Mata Kuliah"
        description="Temukan mata kuliah berdasarkan nama, kode, atau nama dosen."
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-ink mb-1.5">Kata Kunci Pencarian</label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-3.5 sm:top-3 text-muted-text" />
              <Input
                placeholder="Nama mata kuliah, kode, atau dosen..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 pr-9"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-3 text-muted-text hover:text-ink cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          <div className="pt-3 flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSearch("")}
              disabled={!search}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={() => setIsFilterModalOpen(false)}
            >
              Terapkan ({filteredCourses.length} Hasil)
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Courses Grid */}
      {filteredCourses.length === 0 ? (
        <div className="relative overflow-hidden rounded-3xl border border-white bg-white shadow-card">
          <div className="dot-pattern absolute inset-0 opacity-45" />
          <div className="relative text-center px-6 py-16">
            <div className="w-14 h-14 rounded-full bg-sage-100 ring-8 ring-sage-50 flex items-center justify-center mx-auto text-sage-700 mb-4">
              <BookOpen className="w-7 h-7" />
            </div>
            <h3 className="text-base font-extrabold text-ink">
              Tidak Ada Mata Kuliah Ditemukan
            </h3>
            <p className="text-xs sm:text-sm text-muted-text mt-1.5 max-w-sm mx-auto">
              {search
                ? "Coba kata kunci pencarian lain atau klik reset."
                : "Tambahkan mata kuliah yang Anda ambil semester ini untuk memudahkan kategorisasi tugas."}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {search ? (
                <Button size="sm" variant="outline" onClick={() => setSearch("")}>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Pencarian</span>
                </Button>
              ) : null}
              <Button size="sm" onClick={handleOpenCreate}>
                <Plus className="w-4 h-4" />
                <span>Tambah Sekarang</span>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredCourses.map((c) => (
            <Card key={c.id} className="relative overflow-hidden card-hover flex flex-col justify-between">
              <div
                className="absolute top-0 left-0 right-0 h-1.5"
                style={{ backgroundColor: c.color || "#7C8B7D" }}
              />

              <div className="pt-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-base text-ink truncate">{c.name}</h3>
                    {c.code ? (
                      <div className="flex items-center gap-1 text-xs text-muted-text mt-1">
                        <Hash className="w-3.5 h-3.5 text-sage-500" />
                        <span>{c.code}</span>
                      </div>
                    ) : null}
                  </div>

                  <span
                    className="w-4 h-4 rounded-full shrink-0 mt-1 ring-2 ring-sage-100"
                    style={{ backgroundColor: c.color || "#7C8B7D" }}
                    title={c.color}
                  />
                </div>

                {c.lecturer ? (
                  <div className="flex items-center gap-1.5 text-xs text-muted-text mt-3">
                    <User className="w-3.5 h-3.5 text-sage-500 shrink-0" />
                    <span className="truncate">Dosen: {c.lecturer}</span>
                  </div>
                ) : null}
              </div>

              <div className="mt-6 pt-3.5 border-t border-sage-100 flex items-center justify-between">
                <Badge variant="outline" className="text-[11px]">
                  {c.task_count || 0} Tugas Terhubung
                </Badge>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(c)}
                    className="flex h-8 w-8 items-center justify-center rounded-xl text-muted-text hover:text-ink hover:bg-sage-100 transition-colors cursor-pointer"
                    title="Edit"
                    aria-label="Edit Mata Kuliah"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeletingCourse(c);
                      setDeleteWarning(null);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-xl text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Hapus"
                    aria-label="Hapus Mata Kuliah"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        title="Tambah Mata Kuliah"
        description="Masukkan identitas mata kuliah semester ini"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-ink mb-1.5">
              Nama Mata Kuliah <span className="text-rose-500">*</span>
            </label>
            <Input
              placeholder="Contoh: Pemrograman Web Lanjut"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-ink mb-1.5">Kode Kuliah</label>
              <Input
                placeholder="Contoh: IF-301"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              />
            </div>
            <div>
              <label className="block font-semibold text-ink mb-1.5">Dosen Pengampu</label>
              <Input
                placeholder="Contoh: Dr. Ir. Anton"
                value={formData.lecturer}
                onChange={(e) => setFormData({ ...formData, lecturer: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-ink mb-2">Warna Identitas</label>
            <div className="flex items-center gap-2.5 flex-wrap">
              {COLOR_PRESETS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setFormData({ ...formData, color })}
                  className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                    formData.color === color
                      ? "ring-2 ring-offset-2 ring-sage-600 scale-110"
                      : "hover:scale-105"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsCreateOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" isLoading={submitting}>
              Simpan
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog
        open={Boolean(editingCourse)}
        onOpenChange={(open) => {
          if (!open) setEditingCourse(null);
        }}
        title="Ubah Mata Kuliah"
        description="Perbarui informasi mata kuliah"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-ink mb-1.5">
              Nama Mata Kuliah <span className="text-rose-500">*</span>
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-ink mb-1.5">Kode Kuliah</label>
              <Input
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              />
            </div>
            <div>
              <label className="block font-semibold text-ink mb-1.5">Dosen Pengampu</label>
              <Input
                value={formData.lecturer}
                onChange={(e) => setFormData({ ...formData, lecturer: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-ink mb-2">Warna Identitas</label>
            <div className="flex items-center gap-2.5 flex-wrap">
              {COLOR_PRESETS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setFormData({ ...formData, color })}
                  className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                    formData.color === color
                      ? "ring-2 ring-offset-2 ring-sage-600 scale-110"
                      : "hover:scale-105"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setEditingCourse(null)}
            >
              Batal
            </Button>
            <Button type="submit" isLoading={submitting}>
              Perbarui
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Delete Dialog */}
      <ConfirmDialog
        open={Boolean(deletingCourse)}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingCourse(null);
            setDeleteWarning(null);
          }
        }}
        title="Hapus Mata Kuliah?"
        description={
          <>
            Apakah Anda yakin ingin menghapus mata kuliah{" "}
            <strong className="text-ink">{deletingCourse?.name}</strong>?
          </>
        }
        confirmText={deleteWarning ? "Tetap Hapus & Lepas Relasi" : "Hapus"}
        cancelText="Batal"
        onConfirm={() => handleDelete(Boolean(deleteWarning))}
      >
        {deleteWarning ? (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200/80 text-xs text-amber-800 space-y-1.5 leading-relaxed">
            <p className="font-bold text-amber-900">Perhatian:</p>
            <p>{deleteWarning}</p>
            <p className="text-[11px] text-amber-700">
              Jika Anda memilih lanjutkan, relasi tugas terkait akan dilepaskan (menjadi tanpa mata kuliah) tanpa menghapus isi tugas tersebut.
            </p>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

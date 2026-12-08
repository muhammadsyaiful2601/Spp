import { Loader2, Pencil, Plus, X } from "lucide-react";
import type { Student } from "../types";

export function StudentModal({
  onSubmit,
  busy = false,
  classLevels,
  student,
  setModal,
}: {
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  busy?: boolean;
  classLevels: { id: number; name: string }[];
  student: Student | null;
  setModal: (value: "payment" | "student" | "receipt" | null) => void;
}) {
  const isEditing = student !== null;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) setModal(null);
      }}
    >
      <form
        key={student?.dbId ?? "new"}
        className="modal"
        onSubmit={onSubmit}
      >
        <div className="modal-head">
          <div>
            <div className="eyebrow">DATA SISWA</div>
            <h2>{isEditing ? "Edit data siswa" : "Tambah siswa baru"}</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Tutup"
            onClick={() => setModal(null)}
            disabled={busy}
          >
            <X size={19} />
          </button>
        </div>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="student-number">NIS</label>
            <input
              id="student-number"
              name="id"
              placeholder="Contoh: 2401008"
              defaultValue={student?.id ?? ""}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor="student-nisn">NISN</label>
            <input
              id="student-nisn"
              name="nisn"
              placeholder="10 digit NISN"
              defaultValue={student?.nisn ?? ""}
              required
            />
          </div>
          <div className="form-field full">
            <label htmlFor="student-name">Nama lengkap</label>
            <input
              id="student-name"
              name="name"
              placeholder="Nama siswa"
              defaultValue={student?.name ?? ""}
              required
            />
          </div>
          <div className="form-field full">
            <label htmlFor="student-class">Tingkat kelas</label>
            <select
              id="student-class"
              name="classLevelId"
              defaultValue={student?.classLevelId ?? classLevels[0]?.id ?? ""}
              required
            >
              {classLevels.length === 0 ? (
                <option value="">Belum ada tingkat kelas</option>
              ) : (
                classLevels.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>
        <div className="modal-actions">
          <button
            type="button"
            className="button button-outline"
            onClick={() => setModal(null)}
            disabled={busy}
          >
            Batal
          </button>
          <button
            className="button button-primary"
            type="submit"
            disabled={busy || classLevels.length === 0}
          >
            {busy ? (
              <>
                <Loader2 size={16} className="spin" /> Menyimpan...
              </>
            ) : isEditing ? (
              <>
                <Pencil size={16} /> Simpan perubahan
              </>
            ) : (
              <>
                <Plus size={16} /> Simpan siswa
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default StudentModal;

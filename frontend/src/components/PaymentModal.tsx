import type { Cost, ModalKind, Student } from "../types";
import { Check, Plus, X } from "lucide-react";
import { money } from "../lib/format";
import { monthNames } from "../constants";

type PositionCost = Cost & { rateId: number };

export function PaymentModal({
  paymentLines,
  payKind,
  payMonths,
  paidMonths,
  positionRates,
  sppAmountsByMonth,
  paymentBusy,
  paymentError,
  savePayment,
  selected,
  selectedSppAmount,
  paymentBillsLoading,
  paymentBillsError,
  setModal,
  setPaymentLines,
  setPayKind,
  setPayMonths,
  paymentMethod,
  setPaymentMethod,
}: {
  modal: ModalKind;
  paymentLines: { rateId: number; amount: number }[];
  payKind: "spp" | "non-spp";
  payMonths: number[];
  paidMonths: number[];
  positionRates: PositionCost[];
  sppAmountsByMonth: number[];
  paymentBusy: boolean;
  paymentError: string;
  /** Metode pembayaran yang dipilih petugas (Tunai / Transfer / QRIS). */
  paymentMethod: "tunai" | "transfer" | "qris" | null;
  setPaymentMethod: React.Dispatch<
    React.SetStateAction<"tunai" | "transfer" | "qris" | null>
  >;
  savePayment: () => void;
  selected: Student;
  selectedSppAmount: number;
  paymentBillsLoading: boolean;
  paymentBillsError: boolean;
  setModal: (value: ModalKind) => void;
  setPaymentLines: React.Dispatch<
    React.SetStateAction<{ rateId: number; amount: number }[]>
  >;
  setPayKind: (value: 'spp' | 'non-spp') => void;
  setPayMonths: React.Dispatch<React.SetStateAction<number[]>>;
}) {
  const paymentTotal = paymentLines.reduce((total, line) => {
    const cost = positionRates.find((item) => item.rateId === line.rateId);
    if (!cost) return total;
    return total + (cost.type === "Cicilan"
      ? Math.min(line.amount, cost.amount)
      : cost.amount);
  }, 0);
  const unusedRates = positionRates.filter(
    (cost) => !paymentLines.some((line) => line.rateId === cost.rateId),
  );
  const updatePaymentLines = (
    update: React.SetStateAction<{ rateId: number; amount: number }[]>,
  ) => {
    setPaymentLines(
      typeof update === "function" ? update(paymentLines) : update,
    );
  };

  return (
          <div
            className="modal-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setModal(null);
            }}
          >
            <section
              className="modal payment-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="payment-title"
            >
              <div className="modal-head">
                <div>
                  <div className="eyebrow">TRANSAKSI BARU</div>
                  <h2 id="payment-title">Catat pembayaran</h2>
                </div>
                <button
                  className="icon-button"
                  aria-label="Tutup"
                  onClick={() => setModal(null)}
                >
                  <X size={19} />
                </button>
              </div>
              <div className="student-mini">
                <div className="student-avatar">
                  {selected.name
                    .split(" ")
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join("")}
                </div>
                <div>
                  <strong>{selected.name}</strong>
                  <span>
                    {selected.id} <i /> {selected.className}
                  </span>
                </div>
              </div>
              <div className="segmented">
                <button
                  className={payKind === "spp" ? "selected" : ""}
                  onClick={() => setPayKind("spp")}
                >
                  SPP bulanan
                </button>
                {(positionRates.length > 0 || payKind === "non-spp") && (
                  <button
                    className={payKind === "non-spp" ? "selected" : ""}
                    onClick={() => setPayKind("non-spp")}
                    disabled={positionRates.length === 0 && payKind !== "non-spp"}
                  >
                    Biaya lainnya
                  </button>
                )}
              </div>
              {payKind === "spp" ? (
                <>
                  <div className="field-label-row">
                    <label>Pilih bulan yang akan dibayar</label>
                    <span>Tarif sesuai bulan · {money(selectedSppAmount)} / bulan</span>
                  </div>
                  <div className="month-grid">
                    {monthNames.map((month, index) => {
                      const isPaid = paidMonths.includes(index);
                      return (
                        <button
                          key={month}
                          disabled={isPaid}
                          className={`month-option ${isPaid ? "is-paid" : ""} ${payMonths.includes(index) ? "is-selected" : ""}`}
                          onClick={() =>
                            setPayMonths((items: number[]) =>
                              items.includes(index)
                                ? items.filter((item: number) => item !== index)
                                : [...items, index],
                            )
                          }
                        >
                          {isPaid ? <Check size={13} /> : null}
                          <span>{month}</span>
                          <small>
                            {isPaid ? "Lunas" : money(sppAmountsByMonth[index] ?? selectedSppAmount)}
                          </small>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="form-field">
                  {positionRates.length > 0 ? (
                    <>
                      <label>Pilih pos biaya</label>
                      <div className="payment-cost-list">
                        {paymentLines.map((line, index) => {
                          const cost = positionRates.find(
                            (item) => item.rateId === line.rateId,
                          );
                          const availableRates = positionRates.filter(
                            (item) =>
                              item.rateId === line.rateId ||
                              !paymentLines.some(
                                (other) => other.rateId === item.rateId,
                              ),
                          );
                          return (
                            <div className="payment-cost-item" key={line.rateId}>
                              <div className="payment-cost-row">
                                <select
                                  aria-label={`Pilih pos biaya ${index + 1}`}
                                  value={line.rateId}
                                  onChange={(event) => {
                                    const nextRateId = Number(event.target.value);
                                    const nextCost = positionRates.find(
                                      (item) => item.rateId === nextRateId,
                                    );
                                    updatePaymentLines((lines) =>
                                      lines.map((item) =>
                                        item.rateId === line.rateId
                                          ? {
                                              rateId: nextRateId,
                                              amount: nextCost?.amount ?? 0,
                                            }
                                          : item,
                                      ),
                                    );
                                  }}
                                >
                                  {availableRates.map((item) => (
                                    <option key={item.rateId} value={item.rateId}>
                                      {item.name} · Sisa {money(item.amount)}
                                    </option>
                                  ))}
                                </select>
                                {paymentLines.length > 1 && (
                                  <button
                                    className="icon-button payment-cost-remove"
                                    type="button"
                                    aria-label={`Hapus pos biaya ${index + 1}`}
                                    onClick={() =>
                                      updatePaymentLines((lines) =>
                                        lines.filter(
                                          (item) => item.rateId !== line.rateId,
                                        ),
                                      )
                                    }
                                  >
                                    <X size={15} />
                                  </button>
                                )}
                              </div>
                              {cost?.type === "Cicilan" && (
                                <div className="payment-cost-installment">
                                  <label htmlFor={`pay-amount-${line.rateId}`}>
                                    Jumlah cicilan
                                  </label>
                                  <input
                                    id={`pay-amount-${line.rateId}`}
                                    type="number"
                                    min="1"
                                    max={cost.amount}
                                    step="10000"
                                    value={Math.min(line.amount, cost.amount)}
                                    onChange={(event) =>
                                      updatePaymentLines((lines) =>
                                        lines.map((item) =>
                                          item.rateId === line.rateId
                                            ? {
                                                ...item,
                                                amount: Number(event.target.value),
                                              }
                                            : item,
                                        ),
                                      )
                                    }
                                  />
                                </div>
                              )}
                              <small className="field-hint">
                                {cost?.type === "Cicilan"
                                  ? `Sisa tagihan ${money(cost.amount)}.`
                                  : "Pembayaran dicatat sebagai pelunasan pos biaya terpilih."}
                              </small>
                            </div>
                          );
                        })}
                        {unusedRates.length > 0 && (
                          <button
                            className="button button-outline payment-add-cost"
                            type="button"
                            onClick={() => {
                              const nextCost = unusedRates[0];
                              updatePaymentLines((lines) => [
                                ...lines,
                                { rateId: nextCost.rateId, amount: nextCost.amount },
                              ]);
                            }}
                          >
                            <Plus size={15} /> Tambah biaya
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="field-hint" role="status">
                      {paymentBillsLoading
                        ? "Memuat tagihan biaya lainnya..."
                        : paymentBillsError
                          ? "Tagihan biaya lainnya gagal dimuat. Tutup lalu coba lagi."
                          : "Semua tagihan biaya lainnya sudah lunas."}
                    </p>
                  )}
                </div>
              )}
              <div className="payment-total">
                <span>Total pembayaran</span>
                <strong>
                  {money(
                    payKind === "spp"
                      ? payMonths.reduce(
                          (total, month) => total + (sppAmountsByMonth[month] ?? selectedSppAmount),
                          0,
                        )
                      : paymentTotal,
                  )}
                </strong>
              </div>
              <div className="form-field">
                <label htmlFor="payment-method">Metode pembayaran</label>
                <select
                  id="payment-method"
                  value={paymentMethod ?? ""}
                  onChange={(event) => {
                    setPaymentMethod(
                      (event.target.value as "tunai" | "transfer" | "qris") ||
                        null,
                    );
                  }}
                >
                  <option value="">Pilih metode</option>
                  <option value="tunai">Tunai</option>
                  <option value="transfer">Transfer</option>
                  <option value="qris">QRIS</option>
                </select>
              </div>
              {paymentError && (
                <div className="payment-bills-error" role="alert">{paymentError}</div>
              )}
              <div className="modal-actions">
                <button
                  className="button button-outline"
                  onClick={() => setModal(null)}
                >
                  Batal
                </button>
                <button
                  className="button button-primary"
                  onClick={savePayment}
                  disabled={
                    paymentBusy ||
                    (payKind === "non-spp" &&
                      (paymentLines.length === 0 || paymentTotal <= 0))
                  }
                >
                  <Check size={16} /> {paymentBusy ? "Menyimpan..." : "Simpan pembayaran"}
                </button>
              </div>
            </section>
          </div>
  );
}

export default PaymentModal;

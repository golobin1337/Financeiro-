import Link from "next/link";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { deleteRecurring, markRecurringPaid, toggleRecurringActive } from "@/lib/actions/recurring";
import { occurrenceInMonth } from "@/lib/recurring/materialize";
import { todayInBrazil } from "@/lib/dates";
import { formatCurrency, formatDate } from "@/lib/format";
import type { RecurringTransactionWithCategory } from "@/lib/types/database";

const FREQUENCY_LABEL: Record<string, string> = {
  weekly: "Semanal",
  monthly: "Mensal",
  yearly: "Anual",
};

function currentMonthBounds() {
  const [year, month] = todayInBrazil().split("-").map(Number);
  const pad = (n: number) => String(n).padStart(2, "0");
  const start = `${year}-${pad(month)}-01`;
  const end = month === 12 ? `${year + 1}-01-01` : `${year}-${pad(month + 1)}-01`;
  return { start, end };
}

export default async function RecorrenciasPage() {
  const supabase = await createClient();
  const { start: monthStart, end: monthEnd } = currentMonthBounds();

  const [{ data, error }, { data: paidData }] = await Promise.all([
    supabase
      .from("recurring_transactions")
      .select("*, category:categories(*)")
      .order("next_date", { ascending: true }),
    // Transações deste mês geradas por recorrências, para saber o que já foi pago.
    supabase
      .from("transactions")
      .select("recurring_id, date")
      .not("recurring_id", "is", null)
      .gte("date", monthStart)
      .lt("date", monthEnd),
  ]);

  const recurring = (data ?? []) as RecurringTransactionWithCategory[];
  const paidThisMonth = new Map<string, string>();
  for (const t of (paidData ?? []) as { recurring_id: string; date: string }[]) {
    if (!paidThisMonth.has(t.recurring_id)) paidThisMonth.set(t.recurring_id, t.date);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Recorrências</h1>
          <p className="text-muted">Assinaturas, contas fixas e receitas recorrentes</p>
        </div>
        <Link
          href="/recorrencias/nova"
          className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          <Plus size={16} />
          Nova recorrência
        </Link>
      </div>

      {error && (
        <p className="rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger">
          Não foi possível carregar as recorrências.
        </p>
      )}

      <div className="flex flex-col gap-3">
        {recurring.map((r) => {
          const paidDate = paidThisMonth.get(r.id);
          const dueThisMonth = occurrenceInMonth(r, monthStart, monthEnd);
          const isIncome = r.type === "income";
          return (
          <div
            key={r.id}
            className={`flex items-center gap-4 rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-8px_rgba(0,0,0,0.35)] p-4 ${
              r.active ? "" : "opacity-50"
            }`}
          >
            {r.category && (
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: r.category.color }}
              />
            )}
            <div className="flex-1">
              <p className="font-medium">{r.description || r.category?.name || "Recorrência"}</p>
              <p className="text-sm text-muted">
                {FREQUENCY_LABEL[r.frequency]} ·{" "}
                {paidDate
                  ? `${isIncome ? "recebido" : "pago"} em ${formatDate(paidDate)}`
                  : `próxima em ${formatDate(r.next_date)}`}
              </p>
            </div>
            <span
              className={`font-medium ${isIncome ? "text-success" : "text-danger"}`}
            >
              {isIncome ? "+" : "-"} {formatCurrency(r.amount)}
            </span>

            {r.active &&
              (paidDate ? (
                <span className="flex items-center gap-1 rounded-lg bg-success/10 px-3 py-1.5 text-xs font-medium text-success">
                  <Check size={12} />
                  {isIncome ? "Recebido" : "Pago"}
                </span>
              ) : dueThisMonth ? (
                <form action={markRecurringPaid}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="date" value={dueThisMonth} />
                  <button
                    type="submit"
                    title={`Lança a ocorrência de ${formatDate(dueThisMonth)}`}
                    className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium transition hover:border-success/50 hover:bg-success/10 hover:text-success"
                  >
                    <Check size={12} />
                    {isIncome ? "Marcar recebido" : "Marcar pago"}
                  </button>
                </form>
              ) : null)}

            <form action={toggleRecurringActive}>
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="active" value={String(r.active)} />
              <button
                type="submit"
                className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-hover"
              >
                {r.active ? "Pausar" : "Ativar"}
              </button>
            </form>

            <Link
              href={`/recorrencias/${r.id}/editar`}
              className="rounded-md p-1.5 text-muted hover:text-foreground"
            >
              <Pencil size={14} />
            </Link>
            <form action={deleteRecurring}>
              <input type="hidden" name="id" value={r.id} />
              <button type="submit" className="rounded-md p-1.5 text-muted hover:text-danger">
                <Trash2 size={14} />
              </button>
            </form>
          </div>
          );
        })}

        {recurring.length === 0 && !error && (
          <p className="rounded-lg border border-border bg-surface px-4 py-10 text-center text-sm text-muted">
            Nenhuma recorrência cadastrada.
          </p>
        )}
      </div>
    </div>
  );
}

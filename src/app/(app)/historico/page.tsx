import Link from "next/link";
import { Pencil, Repeat } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/format";
import { HistoricoFilters } from "@/components/historico/historico-filters";
import { DeleteTransactionButton } from "@/components/historico/delete-transaction-button";
import type { Category, TransactionWithCategory } from "@/lib/types/database";

function firstLine(text: string) {
  return text.split("\n")[0].trim();
}

export default async function HistoricoPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const type = params.type ?? "";
  const categoryId = params.category_id ?? "";
  const search = params.q ?? "";

  const supabase = await createClient();

  const { data: categoriesData } = await supabase
    .from("categories")
    .select("*")
    .order("name");
  const categories = (categoriesData ?? []) as Category[];

  let query = supabase
    .from("transactions")
    .select("*, category:categories(*)")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (type) query = query.eq("type", type);
  if (categoryId) query = query.eq("category_id", categoryId);
  if (search) query = query.ilike("description", `%${search}%`);

  const { data, error } = await query;
  const transactions = (data ?? []) as TransactionWithCategory[];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Histórico</h1>
        <p className="text-muted">Todas as suas transações</p>
      </div>

      <HistoricoFilters
        categories={categories}
        type={type}
        categoryId={categoryId}
        search={search}
      />

      {error && (
        <p className="rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger">
          Não foi possível carregar o histórico.
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-8px_rgba(0,0,0,0.35)]">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">Data</th>
              <th className="px-4 py-3 font-medium">Descrição</th>
              <th className="px-4 py-3 font-medium">Categoria</th>
              <th className="px-4 py-3 text-right font-medium">Valor</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr
                key={t.id}
                className="group border-b border-border last:border-0 hover:bg-surface-hover"
              >
                <td className="px-4 py-3 whitespace-nowrap text-muted">
                  {formatDate(t.date)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {/* max-w limita a descrição para a coluna de valor nunca ser empurrada para fora. */}
                    <span className="block max-w-[180px] truncate sm:max-w-[320px] xl:max-w-[520px]">
                      {firstLine(t.description) || "—"}
                    </span>
                    {t.recurring_id && (
                      <span
                        title="Lançada por uma recorrência"
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                      >
                        <Repeat size={11} />
                        Recorrência
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  {t.category ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-0.5 text-xs">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: t.category.color }}
                      />
                      {t.category.name}
                    </span>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td
                  className={`px-4 py-3 text-right font-medium whitespace-nowrap ${
                    t.type === "income" ? "text-success" : "text-danger"
                  }`}
                >
                  {t.type === "income" ? "+" : "-"} {formatCurrency(t.amount)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      href={`/transacao/${t.id}/editar`}
                      title="Editar transação"
                      className="rounded-md p-1.5 text-muted transition hover:bg-surface-hover hover:text-foreground"
                    >
                      <Pencil size={14} />
                    </Link>
                    <DeleteTransactionButton
                      id={t.id}
                      label={firstLine(t.description) || t.category?.name || "transação"}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {transactions.length === 0 && !error && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted">
                  Nenhuma transação encontrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

"use client";

import { Trash2 } from "lucide-react";
import { deleteTransaction } from "@/lib/actions/transactions";

export function DeleteTransactionButton({
  id,
  label,
}: {
  id: string;
  label: string;
}) {
  return (
    <form
      action={deleteTransaction}
      onSubmit={(e) => {
        if (!window.confirm(`Apagar a transação "${label}"? Isso não pode ser desfeito.`)) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        title="Apagar transação"
        className="rounded-md p-1.5 text-muted transition hover:bg-danger/10 hover:text-danger"
      >
        <Trash2 size={14} />
      </button>
    </form>
  );
}

import { AppLayout, PageHeader } from "@/components/layout";
import {
  useListTransactions,
  getListTransactionsQueryKey,
  useCreateTransaction,
  useDeleteTransaction,
  getGetLedgerSummaryQueryKey,
  getGetAccountsQueryKey,
} from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2 } from "lucide-react";

const CATEGORIES = [
  "Lebensmittel", "Miete & Wohnen", "Transport", "Freizeit",
  "Gesundheit", "Kleidung", "Restaurant", "Technik", "Sonstiges",
];

const CATEGORY_COLORS: Record<string, string> = {
  Lebensmittel: "bg-emerald-500/20 text-emerald-400",
  "Miete & Wohnen": "bg-blue-500/20 text-blue-400",
  Transport: "bg-yellow-500/20 text-yellow-400",
  Freizeit: "bg-purple-500/20 text-purple-400",
  Gesundheit: "bg-red-500/20 text-red-400",
  Kleidung: "bg-pink-500/20 text-pink-400",
  Restaurant: "bg-orange-500/20 text-orange-400",
  Technik: "bg-indigo-500/20 text-indigo-400",
};

const expenseSchema = z.object({
  konto: z.enum(["kasse", "bank"]),
  amount: z.coerce.number().positive(),
  category: z.string().min(1),
  note: z.string().optional(),
});

function getCat(note: string | null | undefined) {
  if (!note) return "Sonstiges";
  const i = note.indexOf(":");
  return i > 0 ? note.substring(0, i).trim() : note;
}

function getDesc(note: string | null | undefined) {
  if (!note) return "";
  const i = note.indexOf(":");
  return i > 0 ? note.substring(i + 1).trim() : "";
}

export default function Expenses() {
  const { data: transactions = [], isLoading } = useListTransactions(
    { limit: 200 },
    { query: { queryKey: getListTransactionsQueryKey({ limit: 200 }) } }
  );
  const deleteTx = useDeleteTransaction();
  const createTx = useCreateTransaction();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);

  const form = useForm<z.infer<typeof expenseSchema>>({
    resolver: zodResolver(expenseSchema),
    defaultValues: { konto: "kasse", category: "", note: "" },
  });

  const expenses = useMemo(
    () => transactions.filter((tx) => tx.type === "kasse_out" || tx.type === "bank_out"),
    [transactions]
  );

  const now = new Date();
  const thisMonth = useMemo(
    () => expenses.filter((tx) => {
      const d = new Date(tx.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }),
    [expenses]
  );

  const totalMonth = thisMonth.reduce((s, tx) => s + tx.amount, 0);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetLedgerSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetAccountsQueryKey() });
  };

  const onSubmit = (values: z.infer<typeof expenseSchema>) => {
    const type = values.konto === "kasse" ? "kasse_out" : "bank_out";
    const noteText = values.note ? `${values.category}: ${values.note}` : values.category;
    createTx.mutate(
      { data: { type, amount: values.amount, note: noteText } },
      {
        onSuccess: () => {
          invalidateAll();
          setAddOpen(false);
          form.reset();
          toast({ title: "Ausgabe gespeichert" });
        },
        onError: () => toast({ title: "Fehler beim Speichern", variant: "destructive" }),
      }
    );
  };

  const handleDelete = (id: number) => {
    if (confirm("Ausgabe löschen?")) {
      deleteTx.mutate({ id }, {
        onSuccess: () => { invalidateAll(); toast({ title: "Ausgabe gelöscht" }); },
      });
    }
  };

  const monthName = now.toLocaleDateString("de-DE", { month: "long", year: "numeric" });

  return (
    <AppLayout>
      <PageHeader
        title="Ausgaben"
        subtitle="Alle Ausgaben"
        action={
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <button className="w-9 h-9 bg-foreground text-background rounded-full flex items-center justify-center">
                <Plus className="w-5 h-5" />
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Neue Ausgabe</DialogTitle></DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <FormField control={form.control} name="konto" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Konto</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="kasse">Kasse</SelectItem>
                            <SelectItem value="bank">Bank</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="amount" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Betrag (€)</FormLabel>
                        <FormControl><Input type="number" step="0.01" placeholder="0,00" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="category" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kategorie</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Wählen..." /></SelectTrigger></FormControl>
                        <SelectContent>
                          {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="note" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Beschreibung (optional)</FormLabel>
                      <FormControl><Input placeholder="z.B. Wocheneinkauf" {...field} /></FormControl>
                    </FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={createTx.isPending}>
                    {createTx.isPending ? "Speichere..." : "Speichern"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="px-4 py-3">
        <div className="bg-destructive/10 border border-destructive/20 rounded-2xl p-4 flex items-center justify-between mb-4">
          <div>
            <p className="text-[11px] text-destructive/70 uppercase tracking-wide mb-1">{monthName}</p>
            <p className="text-2xl font-bold text-destructive font-mono">{formatCurrency(totalMonth)}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-muted-foreground mb-1">Gesamt</p>
            <p className="text-base font-semibold font-mono">{formatCurrency(expenses.reduce((s, t) => s + t.amount, 0))}</p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="bg-card border border-border rounded-2xl h-16 animate-pulse" />)}
          </div>
        ) : expenses.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground text-sm">Noch keine Ausgaben.</div>
        ) : (
          <div className="space-y-2">
            {expenses.map((tx) => {
              const cat = getCat(tx.note);
              const desc = getDesc(tx.note);
              const colorClass = CATEGORY_COLORS[cat] ?? "bg-muted text-muted-foreground";
              return (
                <div key={tx.id} className="bg-card border border-border rounded-2xl px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`text-[10px] font-medium px-2 py-1 rounded-lg flex-shrink-0 ${colorClass}`}>
                      {cat}
                    </span>
                    <div className="min-w-0">
                      {desc && <p className="text-sm text-foreground truncate">{desc}</p>}
                      <p className="text-[10px] text-muted-foreground">{formatDate(tx.createdAt)} · {tx.type === "kasse_out" ? "Kasse" : "Bank"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                    <p className="text-sm font-bold font-mono text-destructive">-{formatCurrency(tx.amount)}</p>
                    <button onClick={() => handleDelete(tx.id)} className="p-1.5 rounded-lg bg-muted">
                      <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

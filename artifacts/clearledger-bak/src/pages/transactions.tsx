import { AppLayout, PageHeader } from "@/components/layout";
import {
  useListTransactions,
  getListTransactionsQueryKey,
  useCreateTransaction,
  useDeleteTransaction,
  getGetLedgerSummaryQueryKey,
  getGetAccountsQueryKey,
} from "@workspace/api-client-react";
import { formatCurrency, formatDate, formatTransactionType } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2 } from "lucide-react";

const txSchema = z.object({
  type: z.enum(["kasse_in", "kasse_out", "bank_in", "bank_out"]),
  amount: z.coerce.number().positive(),
  note: z.string().optional(),
});

export default function Transactions() {
  const { data: transactions = [], isLoading } = useListTransactions(
    {},
    { query: { queryKey: getListTransactionsQueryKey({}) } }
  );
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createTx = useCreateTransaction();
  const deleteTx = useDeleteTransaction();

  const form = useForm<z.infer<typeof txSchema>>({
    resolver: zodResolver(txSchema),
    defaultValues: { type: "kasse_in", note: "" },
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetLedgerSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetAccountsQueryKey() });
  };

  const onSubmit = (values: z.infer<typeof txSchema>) => {
    createTx.mutate(
      { data: values },
      {
        onSuccess: () => {
          invalidateAll();
          setOpen(false);
          form.reset();
          toast({ title: "Transaction recorded" });
        },
        onError: () => toast({ title: "Failed", variant: "destructive" }),
      }
    );
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this transaction?")) {
      deleteTx.mutate({ id }, {
        onSuccess: () => { invalidateAll(); toast({ title: "Deleted" }); },
      });
    }
  };

  return (
    <AppLayout>
      <PageHeader
        title="Transactions"
        subtitle="All movements"
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="w-9 h-9 bg-foreground text-background rounded-full flex items-center justify-center">
                <Plus className="w-5 h-5" />
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Manual Transaction</DialogTitle></DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField control={form.control} name="type" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="kasse_in">Cash In</SelectItem>
                          <SelectItem value="kasse_out">Cash Out</SelectItem>
                          <SelectItem value="bank_in">Bank In</SelectItem>
                          <SelectItem value="bank_out">Bank Out</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="amount" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl><Input type="number" step="1" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="note" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Note (optional)</FormLabel>
                      <FormControl><Input placeholder="E.g. Groceries" {...field} /></FormControl>
                    </FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={createTx.isPending}>
                    {createTx.isPending ? "Saving..." : "Save"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="px-4 py-3">
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => <div key={i} className="bg-card border border-border rounded-2xl h-16 animate-pulse" />)}
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground text-sm">No transactions yet.</div>
        ) : (
          <div className="space-y-2">
            {transactions.map((tx) => {
              const isOut = tx.type.includes("out");
              return (
                <div key={tx.id} className="bg-card border border-border rounded-2xl px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${isOut ? "bg-destructive/20 text-destructive" : "bg-success/20 text-success"}`}>
                      {isOut ? "↓" : "↑"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{formatTransactionType(tx.type)}</p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {formatDate(tx.createdAt)}{tx.note ? ` · ${tx.note}` : ""}{tx.personName ? ` · ${tx.personName}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                    <p className={`text-sm font-bold font-mono ${isOut ? "text-destructive" : "text-success"}`}>
                      {isOut ? "-" : "+"}{formatCurrency(tx.amount)}
                    </p>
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

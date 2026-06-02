import { AppLayout, PageHeader } from "@/components/layout";
import {
  useListDebts,
  getListDebtsQueryKey,
  useCreateDebt,
  useUpdateDebt,
  useDeleteDebt,
  getGetLedgerSummaryQueryKey,
  getGetAccountsQueryKey,
  getListTransactionsQueryKey,
} from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2 } from "lucide-react";
import { PersonSelector } from "@/components/person-selector";

const debtSchema = z.object({
  personId: z.number().min(1, "Please select a person"),
  amount: z.coerce.number().positive(),
  reason: z.string().optional(),
});

const paySchema = z.object({
  paymentAmount: z.coerce.number().positive(),
});

export default function Debts() {
  const [filter, setFilter] = useState<"active" | "settled" | "all">("active");
  const { data: debts = [], isLoading } = useListDebts(
    { status: filter },
    { query: { queryKey: getListDebtsQueryKey({ status: filter }) } }
  );

  const [addOpen, setAddOpen] = useState(false);
  const [payId, setPayId] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createDebt = useCreateDebt();
  const updateDebt = useUpdateDebt();
  const deleteDebt = useDeleteDebt();

  const form = useForm<z.infer<typeof debtSchema>>({
    resolver: zodResolver(debtSchema),
    defaultValues: { reason: "" },
  });

  const payForm = useForm<z.infer<typeof paySchema>>({
    resolver: zodResolver(paySchema),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getListDebtsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetLedgerSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetAccountsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
  };

  const onSubmit = (values: z.infer<typeof debtSchema>) => {
    createDebt.mutate(
      { data: values },
      {
        onSuccess: () => {
          invalidateAll();
          setAddOpen(false);
          form.reset();
          toast({ title: "Debt recorded" });
        },
      }
    );
  };

  const onPay = (values: z.infer<typeof paySchema>) => {
    if (!payId) return;
    updateDebt.mutate(
      { id: payId, data: { paymentAmount: values.paymentAmount } },
      {
        onSuccess: () => {
          invalidateAll();
          setPayId(null);
          payForm.reset();
          toast({ title: "Payment recorded" });
        },
      }
    );
  };

  const handleSettle = (id: number) => {
    if (confirm("Mark this debt as fully settled?")) {
      updateDebt.mutate(
        { id, data: { status: "settled" } },
        { onSuccess: () => { invalidateAll(); toast({ title: "Debt settled" }); } }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this debt permanently?")) {
      deleteDebt.mutate(
        { id },
        { onSuccess: () => { invalidateAll(); toast({ title: "Debt deleted" }); } }
      );
    }
  };

  const activeDebts = debts.filter((d) => d.status === "active");
  const total = activeDebts.reduce((s, d) => s + d.remainingAmount, 0);

  return (
    <AppLayout>
      <PageHeader
        title="Debts"
        subtitle="Money you owe"
        action={
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <button className="w-9 h-9 bg-foreground text-background rounded-full flex items-center justify-center">
                <Plus className="w-5 h-5" />
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New Debt</DialogTitle></DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField control={form.control} name="personId" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Person</FormLabel>
                      <FormControl>
                        <PersonSelector value={field.value} onChange={field.onChange} error={!!form.formState.errors.personId} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="amount" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount (€)</FormLabel>
                      <FormControl><Input type="number" step="1" placeholder="0" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="reason" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reason (optional)</FormLabel>
                      <FormControl><Input placeholder="E.g. Dinner" {...field} /></FormControl>
                    </FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={createDebt.isPending}>
                    {createDebt.isPending ? "Saving..." : "Save Debt"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="px-4 py-3">
        {filter === "active" && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-2xl p-4 flex items-center justify-between mb-4">
            <div>
              <p className="text-[11px] text-destructive/70 uppercase tracking-wide mb-1">Total Owed</p>
              <p className="text-2xl font-bold text-destructive font-mono">{formatCurrency(total)}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-muted-foreground mb-1">Active</p>
              <p className="text-lg font-semibold">{activeDebts.length}</p>
            </div>
          </div>
        )}

        <div className="flex gap-2 mb-4">
          {(["active", "settled", "all"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${
                filter === f ? "bg-foreground text-background" : "bg-muted text-muted-foreground"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="bg-card border border-border rounded-2xl h-24 animate-pulse" />)}
          </div>
        ) : debts.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground text-sm">No debts found.</div>
        ) : (
          <div className="space-y-3">
            {debts.map((debt) => (
              <div
                key={debt.id}
                className={`bg-card border border-border rounded-2xl p-4 ${debt.status === "settled" ? "opacity-40" : ""}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                      {debt.personName?.[0] ?? "?"}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm">{debt.personName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">{debt.reason || "No reason"}</p>
                      <p className="text-[10px] text-muted-foreground/60 mt-1">{formatDate(debt.createdAt)}</p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-3">
                    <p className={`text-lg font-bold font-mono ${debt.status === "settled" ? "text-muted-foreground" : "text-destructive"}`}>
                      {formatCurrency(debt.remainingAmount)}
                    </p>
                    {debt.remainingAmount !== debt.originalAmount && (
                      <p className="text-[10px] text-muted-foreground mt-0.5">of {formatCurrency(debt.originalAmount)}</p>
                    )}
                  </div>
                </div>

                {debt.status === "active" && (
                  <div className="mt-3 pt-3 border-t border-border flex items-center gap-2">
                    <Dialog open={payId === debt.id} onOpenChange={(o) => {
                      if (o) { setPayId(debt.id); payForm.reset({ paymentAmount: debt.remainingAmount }); }
                      else setPayId(null);
                    }}>
                      <DialogTrigger asChild>
                        <button className="flex-1 py-2 rounded-xl bg-muted text-xs font-medium text-foreground">Pay</button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader><DialogTitle>Pay {debt.personName}</DialogTitle></DialogHeader>
                        <Form {...payForm}>
                          <form onSubmit={payForm.handleSubmit(onPay)} className="space-y-4">
                            <FormField control={payForm.control} name="paymentAmount" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Amount</FormLabel>
                                <FormControl><Input type="number" step="1" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <Button type="submit" className="w-full" disabled={updateDebt.isPending}>
                              {updateDebt.isPending ? "Processing..." : "Confirm Payment"}
                            </Button>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>

                    <button
                      onClick={() => handleSettle(debt.id)}
                      className="flex-1 py-2 rounded-xl bg-destructive/20 text-xs font-medium text-destructive"
                    >
                      Settle All
                    </button>

                    <button onClick={() => handleDelete(debt.id)} className="p-2 rounded-xl bg-muted">
                      <Trash2 className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </div>
                )}

                {debt.status === "settled" && (
                  <div className="mt-3 pt-3 border-t border-border flex justify-end">
                    <button onClick={() => handleDelete(debt.id)} className="p-2 rounded-xl bg-muted">
                      <Trash2 className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

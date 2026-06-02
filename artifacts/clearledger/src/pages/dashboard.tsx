import { AppLayout, PageHeader } from "@/components/layout";
import {
  useGetLedgerSummary,
  getGetLedgerSummaryQueryKey,
  useTransferBetweenAccounts,
  getGetAccountsQueryKey,
  getListTransactionsQueryKey,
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
import { ArrowRightLeft, TrendingUp, ChevronRight } from "lucide-react";
import { Link } from "wouter";

const transferSchema = z.object({
  amount: z.coerce.number().positive(),
  direction: z.enum(["kasse_to_bank", "bank_to_kasse"]),
  note: z.string().optional(),
});

export default function Dashboard() {
  const { data: summary, isLoading } = useGetLedgerSummary({
    query: { queryKey: getGetLedgerSummaryQueryKey() },
  });
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const transfer = useTransferBetweenAccounts();

  const form = useForm<z.infer<typeof transferSchema>>({
    resolver: zodResolver(transferSchema),
    defaultValues: { direction: "kasse_to_bank", note: "" },
  });

  const onTransfer = (values: z.infer<typeof transferSchema>) => {
    transfer.mutate(
      { data: values },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetLedgerSummaryQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetAccountsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
          setOpen(false);
          form.reset();
          toast({ title: "Transfer completed" });
        },
        onError: () => toast({ title: "Transfer failed", variant: "destructive" }),
      }
    );
  };

  return (
    <AppLayout>
      <div className="px-4 pt-10 pb-6">
        <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Net Worth</p>
        {isLoading ? (
          <div className="h-10 w-40 bg-muted rounded-lg animate-pulse" />
        ) : (
          <h1 className="text-4xl font-bold tracking-tight">{formatCurrency(summary?.netWorth ?? 0)}</h1>
        )}
        <p className="text-xs text-muted-foreground mt-1">ClearLedger</p>
      </div>

      <div className="px-4 pb-4">
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Cash", value: summary?.kasse ?? 0 },
            { label: "Bank", value: summary?.bank ?? 0 },
            { label: "Vinted", value: summary?.vinted ?? 0 },
          ].map(({ label, value }) => (
            <div key={label} className="bg-card border border-border rounded-2xl p-4">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide mb-2">{label}</p>
              {isLoading ? (
                <div className="h-5 w-16 bg-muted rounded animate-pulse" />
              ) : (
                <p className="text-base font-semibold font-mono">{formatCurrency(value)}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="px-4 pb-4">
        <div className="grid grid-cols-2 gap-2">
          <Link href="/claims">
            <div className="bg-card border border-border rounded-2xl p-4 cursor-pointer active:opacity-80">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Claims</p>
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
              </div>
              {isLoading ? (
                <div className="h-6 w-20 bg-muted rounded animate-pulse" />
              ) : (
                <p className="text-xl font-bold font-mono text-success">{formatCurrency(summary?.totalClaims ?? 0)}</p>
              )}
              <p className="text-[10px] text-muted-foreground mt-1">
                {summary?.activeClaims?.length ?? 0} active
              </p>
            </div>
          </Link>
          <Link href="/debts">
            <div className="bg-card border border-border rounded-2xl p-4 cursor-pointer active:opacity-80">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Debts</p>
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
              </div>
              {isLoading ? (
                <div className="h-6 w-20 bg-muted rounded animate-pulse" />
              ) : (
                <p className="text-xl font-bold font-mono text-destructive">{formatCurrency(summary?.totalDebts ?? 0)}</p>
              )}
              <p className="text-[10px] text-muted-foreground mt-1">
                {summary?.activeDebts?.length ?? 0} active
              </p>
            </div>
          </Link>
        </div>
      </div>

      <div className="px-4 pb-2 flex items-center justify-between">
        <p className="text-sm font-semibold">Recent Activity</p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-xs text-muted-foreground h-auto py-1">
              <ArrowRightLeft className="w-3.5 h-3.5 mr-1" /> Transfer
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Transfer Funds</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onTransfer)} className="space-y-4">
                <FormField control={form.control} name="direction" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Direction</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="kasse_to_bank">Cash → Bank</SelectItem>
                        <SelectItem value="bank_to_kasse">Bank → Cash</SelectItem>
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
                    <FormLabel>Note (Optional)</FormLabel>
                    <FormControl><Input placeholder="E.g. ATM" {...field} /></FormControl>
                  </FormItem>
                )} />
                <Button type="submit" className="w-full" disabled={transfer.isPending}>
                  {transfer.isPending ? "Processing..." : "Transfer"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="px-4 pb-6">
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          {isLoading ? (
            <div className="p-4 space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
                    <div className="space-y-1">
                      <div className="h-3 w-24 bg-muted rounded animate-pulse" />
                      <div className="h-2 w-16 bg-muted rounded animate-pulse" />
                    </div>
                  </div>
                  <div className="h-4 w-14 bg-muted rounded animate-pulse" />
                </div>
              ))}
            </div>
          ) : (summary?.recentTransactions ?? []).length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">No transactions yet.</div>
          ) : (
            <div className="divide-y divide-border">
              {(summary?.recentTransactions ?? []).map((tx) => {
                const isOut = tx.type.includes("out");
                const isClaim = tx.type === "claim_collected";
                const isDebt = tx.type === "debt_added";
                const color = isOut || isDebt ? "text-destructive" : "text-success";
                const prefix = isOut || isDebt ? "-" : "+";
                return (
                  <div key={tx.id} className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0 text-sm">
                        {isClaim ? "↑" : isOut ? "↓" : "↔"}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{formatTransactionType(tx.type)}</p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {formatDate(tx.createdAt)}{tx.personName ? ` · ${tx.personName}` : ""}
                        </p>
                      </div>
                    </div>
                    <p className={`text-sm font-semibold font-mono ml-3 flex-shrink-0 ${color}`}>
                      {prefix}{formatCurrency(tx.amount)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}

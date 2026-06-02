import { AppLayout } from "@/components/layout";
import {
  useGetAccounts,
  getGetAccountsQueryKey,
  useUpdateAccounts,
  getGetLedgerSummaryQueryKey,
} from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Pencil } from "lucide-react";

const editSchema = z.object({
  kasse: z.coerce.number().min(0),
  bank: z.coerce.number().min(0),
  vinted: z.coerce.number().min(0),
});

function EditBalancesDialog({ kasse, bank, vinted }: { kasse: number; bank: number; vinted: number }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const updateAccounts = useUpdateAccounts();

  const form = useForm<z.infer<typeof editSchema>>({
    resolver: zodResolver(editSchema),
    values: { kasse, bank, vinted },
  });

  const onSubmit = (values: z.infer<typeof editSchema>) => {
    updateAccounts.mutate(
      { data: values },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetAccountsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetLedgerSummaryQueryKey() });
          setOpen(false);
          toast({ title: "Balances updated" });
        },
        onError: () => {
          toast({ title: "Failed to update balances", variant: "destructive" });
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Pencil className="mr-2 h-4 w-4" /> Edit Balances
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Account Balances</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="kasse"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bargeld (Kasse)</FormLabel>
                  <FormControl>
                    <Input type="number" step="1" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bank"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bank</FormLabel>
                  <FormControl>
                    <Input type="number" step="1" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="vinted"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vinted</FormLabel>
                  <FormControl>
                    <Input type="number" step="1" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={updateAccounts.isPending}>
              {updateAccounts.isPending ? "Saving..." : "Save"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function Balance() {
  const { data: accounts, isLoading } = useGetAccounts({
    query: { queryKey: getGetAccountsQueryKey() },
  });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-36 w-full" />)}
          </div>
          <Skeleton className="h-36 w-full" />
        </div>
      </AppLayout>
    );
  }

  if (!accounts) return null;

  const total = accounts.kasse + accounts.bank + accounts.vinted;

  const cards = [
    {
      label: "Bargeld (Kasse)",
      value: accounts.kasse,
      description: "Physisches Bargeld",
      color: "text-primary",
    },
    {
      label: "Bank",
      value: accounts.bank,
      description: "Bankkonto",
      color: "text-primary",
    },
    {
      label: "Vinted",
      value: accounts.vinted,
      description: "Vinted-Guthaben",
      color: "text-primary",
    },
  ];

  return (
    <AppLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Balance</h2>
            <p className="text-muted-foreground mt-1">Übersicht aller Konten und Guthaben.</p>
          </div>
          <EditBalancesDialog kasse={accounts.kasse} bank={accounts.bank} vinted={accounts.vinted} />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {cards.map((card) => (
            <Card key={card.label}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{card.label}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-3xl font-bold font-mono ${card.color}`}>
                  {formatCurrency(card.value)}
                </div>
                <p className="text-xs text-muted-foreground mt-2">{card.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-2 border-primary/20 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Gesamtguthaben</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-mono text-primary">
              {formatCurrency(total)}
            </div>
            <div className="mt-4 space-y-2 border-t border-border pt-4">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Bargeld</span>
                <span className="font-mono">{formatCurrency(accounts.kasse)}</span>
              </div>
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Bank</span>
                <span className="font-mono">{formatCurrency(accounts.bank)}</span>
              </div>
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Vinted</span>
                <span className="font-mono">{formatCurrency(accounts.vinted)}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold pt-2 border-t border-border">
                <span>Gesamt</span>
                <span className="font-mono text-primary">{formatCurrency(total)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

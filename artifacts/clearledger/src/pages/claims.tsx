import { AppLayout, PageHeader } from "@/components/layout";
import {
  useListClaims,
  getListClaimsQueryKey,
  useCreateClaim,
  useUpdateClaim,
  useDeleteClaim,
  getGetLedgerSummaryQueryKey,
  getGetAccountsQueryKey,
  getListTransactionsQueryKey,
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
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2 } from "lucide-react";
import { PersonSelector } from "@/components/person-selector";

const claimSchema = z.object({
  personId: z.number().min(1, "Please select a person"),
  amount: z.coerce.number().positive(),
  reason: z.string().optional(),
});

const collectSchema = z.object({
  collectedAmount: z.coerce.number().positive(),
  toAccount: z.enum(["kasse", "bank"]),
});

export default function Claims() {
  const [filter, setFilter] = useState<"active" | "settled" | "all">("active");
  const { data: claims = [], isLoading } = useListClaims(
    { status: filter },
    { query: { queryKey: getListClaimsQueryKey({ status: filter }) } }
  );

  const [addOpen, setAddOpen] = useState(false);
  const [collectId, setCollectId] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createClaim = useCreateClaim();
  const updateClaim = useUpdateClaim();
  const deleteClaim = useDeleteClaim();

  const form = useForm<z.infer<typeof claimSchema>>({
    resolver: zodResolver(claimSchema),
    defaultValues: { reason: "" },
  });

  const collectForm = useForm<z.infer<typeof collectSchema>>({
    resolver: zodResolver(collectSchema),
    defaultValues: { toAccount: "kasse" },
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getListClaimsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetLedgerSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetAccountsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
  };

  const onSubmit = (values: z.infer<typeof claimSchema>) => {
    createClaim.mutate(
      { data: values },
      {
        onSuccess: () => {
          invalidateAll();
          setAddOpen(false);
          form.reset();
          toast({ title: "Claim recorded" });
        },
      }
    );
  };

  const onCollect = (values: z.infer<typeof collectSchema>) => {
    if (!collectId) return;
    updateClaim.mutate(
      { id: collectId, data: { collectedAmount: values.collectedAmount, toAccount: values.toAccount } },
      {
        onSuccess: () => {
          invalidateAll();
          setCollectId(null);
          collectForm.reset({ toAccount: "kasse" });
          toast({ title: "Collection recorded" });
        },
      }
    );
  };

  const handleSettle = (id: number) => {
    if (confirm("Mark as fully settled? Amount goes to Cash.")) {
      updateClaim.mutate(
        { id, data: { status: "settled", toAccount: "kasse" } },
        { onSuccess: () => { invalidateAll(); toast({ title: "Claim settled" }); } }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this claim permanently?")) {
      deleteClaim.mutate(
        { id },
        { onSuccess: () => { invalidateAll(); toast({ title: "Claim deleted" }); } }
      );
    }
  };

  const activeClaims = claims.filter((c) => c.status === "active");
  const total = activeClaims.reduce((s, c) => s + c.remainingAmount, 0);

  return (
    <AppLayout>
      <PageHeader
        title="Claims"
        subtitle="Money owed to you"
        action={
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <button className="w-9 h-9 bg-foreground text-background rounded-full flex items-center justify-center">
                <Plus className="w-5 h-5" />
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New Claim</DialogTitle></DialogHeader>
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
                      <FormControl><Input placeholder="E.g. Concert tickets" {...field} /></FormControl>
                    </FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={createClaim.isPending}>
                    {createClaim.isPending ? "Saving..." : "Save Claim"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="px-4 py-3">
        {filter === "active" && (
          <div className="bg-success/10 border border-success/20 rounded-2xl p-4 flex items-center justify-between mb-4">
            <div>
              <p className="text-[11px] text-success/70 uppercase tracking-wide mb-1">Outstanding</p>
              <p className="text-2xl font-bold text-success font-mono">{formatCurrency(total)}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-muted-foreground mb-1">Active</p>
              <p className="text-lg font-semibold">{activeClaims.length}</p>
            </div>
          </div>
        )}

        <div className="flex gap-2 mb-4">
          {(["active", "settled", "all"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${
                filter === f
                  ? "bg-foreground text-background"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card border border-border rounded-2xl h-24 animate-pulse" />
            ))}
          </div>
        ) : claims.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground text-sm">No claims found.</div>
        ) : (
          <div className="space-y-3">
            {claims.map((claim) => (
              <div
                key={claim.id}
                className={`bg-card border border-border rounded-2xl p-4 ${claim.status === "settled" ? "opacity-40" : ""}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                      {claim.personName?.[0] ?? "?"}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm">{claim.personName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">{claim.reason || "No reason"}</p>
                      <p className="text-[10px] text-muted-foreground/60 mt-1">{formatDate(claim.createdAt)}</p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-3">
                    <p className={`text-lg font-bold font-mono ${claim.status === "settled" ? "text-muted-foreground" : "text-success"}`}>
                      {formatCurrency(claim.remainingAmount)}
                    </p>
                    {claim.remainingAmount !== claim.originalAmount && (
                      <p className="text-[10px] text-muted-foreground mt-0.5">of {formatCurrency(claim.originalAmount)}</p>
                    )}
                  </div>
                </div>

                {claim.status === "active" && (
                  <div className="mt-3 pt-3 border-t border-border flex items-center gap-2">
                    <Dialog open={collectId === claim.id} onOpenChange={(o) => {
                      if (o) { setCollectId(claim.id); collectForm.reset({ collectedAmount: claim.remainingAmount, toAccount: "kasse" }); }
                      else setCollectId(null);
                    }}>
                      <DialogTrigger asChild>
                        <button className="flex-1 py-2 rounded-xl bg-muted text-xs font-medium text-foreground">Collect</button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader><DialogTitle>Collect from {claim.personName}</DialogTitle></DialogHeader>
                        <Form {...collectForm}>
                          <form onSubmit={collectForm.handleSubmit(onCollect)} className="space-y-4">
                            <FormField control={collectForm.control} name="collectedAmount" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Amount</FormLabel>
                                <FormControl><Input type="number" step="1" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={collectForm.control} name="toAccount" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Add money to</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                  <SelectContent>
                                    <SelectItem value="kasse">Cash (Kasse)</SelectItem>
                                    <SelectItem value="bank">Bank</SelectItem>
                                  </SelectContent>
                                </Select>
                              </FormItem>
                            )} />
                            <Button type="submit" className="w-full" disabled={updateClaim.isPending}>
                              {updateClaim.isPending ? "Processing..." : "Confirm Collection"}
                            </Button>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>

                    <button
                      onClick={() => handleSettle(claim.id)}
                      className="flex-1 py-2 rounded-xl bg-success/20 text-xs font-medium text-success"
                    >
                      Settle All
                    </button>

                    <button onClick={() => handleDelete(claim.id)} className="p-2 rounded-xl bg-muted">
                      <Trash2 className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </div>
                )}

                {claim.status === "settled" && (
                  <div className="mt-3 pt-3 border-t border-border flex justify-end">
                    <button onClick={() => handleDelete(claim.id)} className="p-2 rounded-xl bg-muted">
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

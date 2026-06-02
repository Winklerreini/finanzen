import { AppLayout } from "@/components/layout";
import {
  useGetAccounts,
  getGetAccountsQueryKey,
  useUpdateAccounts,
  getGetLedgerSummaryQueryKey,
  getListTransactionsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Link2, AppWindow, FileDown, HardDrive, ExternalLink, Download, Upload, AlertTriangle } from "lucide-react";

const accountsSchema = z.object({
  kasse: z.coerce.number().min(0, "Amount must be positive").optional(),
  bank: z.coerce.number().min(0, "Amount must be positive").optional(),
});

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadShortcut() {
  const appUrl = window.location.origin + "/";
  downloadBlob(`[InternetShortcut]\r\nURL=${appUrl}\r\n`, "ClearLedger.url", "text/plain");
}

function downloadAppLauncher() {
  const appUrl = window.location.origin + "/";
  const content = [
    "@echo off",
    `start "" "chrome" --app=${appUrl} --window-size=1300,800`,
  ].join("\r\n");
  downloadBlob(content, "ClearLedger.bat", "text/plain");
}

function DataBackupCard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  const handleExport = async () => {
    try {
      const res = await fetch("/api/data/export");
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const filename =
        res.headers
          .get("Content-Disposition")
          ?.match(/filename="([^"]+)"/)?.[1] ??
        `clearledger-export-${new Date().toISOString().slice(0, 10)}.json`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Daten exportiert" });
    } catch {
      toast({ title: "Export fehlgeschlagen", variant: "destructive" });
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const confirmed = confirm(
      "⚠️ Import überschreibt ALLE vorhandenen Daten unwiderruflich. Fortfahren?",
    );
    if (!confirmed) {
      e.target.value = "";
      return;
    }

    setImporting(true);
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      const res = await fetch("/api/data/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { error?: string }).error ?? "Import failed");
      }
      queryClient.invalidateQueries();
      toast({ title: "Import erfolgreich", description: "Alle Daten wurden wiederhergestellt." });
    } catch (err) {
      toast({
        title: "Import fehlgeschlagen",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "destructive",
      });
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="h-5 w-5 text-green-400" />
          Datensicherung
        </CardTitle>
        <CardDescription>
          Alle Daten exportieren oder aus einer Sicherung wiederherstellen.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            onClick={handleExport}
            className="group flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-4 text-left transition-colors hover:border-green-500/60 hover:bg-green-950/20"
          >
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-green-900/30 p-2">
                <Download className="h-4 w-4 text-green-400" />
              </div>
              <span className="font-semibold text-sm">Exportieren</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Alle Transaktionen, Schulden, Forderungen und Notizen als <span className="font-mono text-foreground/80">.json</span>-Datei herunterladen.
            </p>
            <span className="mt-auto text-xs font-medium text-green-400 group-hover:underline">
              clearledger-export.json →
            </span>
          </button>

          <button
            onClick={() => fileRef.current?.click()}
            disabled={importing}
            className="group flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-4 text-left transition-colors hover:border-yellow-500/60 hover:bg-yellow-950/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-yellow-900/30 p-2">
                <Upload className="h-4 w-4 text-yellow-400" />
              </div>
              <span className="font-semibold text-sm">
                {importing ? "Importiere..." : "Importieren"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Vorherigen Export wiederherstellen. Bestehende Daten werden vollständig ersetzt.
            </p>
            <span className="mt-auto text-xs font-medium text-yellow-400 group-hover:underline">
              .json-Datei auswählen →
            </span>
          </button>
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-yellow-500/20 bg-yellow-950/10 px-3 py-2.5">
          <AlertTriangle className="h-4 w-4 text-yellow-500 mt-0.5 shrink-0" />
          <p className="text-xs text-muted-foreground">
            Der Import <span className="font-medium text-foreground">überschreibt alle vorhandenen Daten</span> unwiderruflich. Vor dem Import erst exportieren!
          </p>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleImport}
        />
      </CardContent>
    </Card>
  );
}

export default function Settings() {
  const { data: accounts, isLoading } = useGetAccounts({
    query: { queryKey: getGetAccountsQueryKey() }
  });
  const updateAccounts = useUpdateAccounts();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof accountsSchema>>({
    resolver: zodResolver(accountsSchema),
    defaultValues: { kasse: 0, bank: 0 },
  });

  useEffect(() => {
    if (accounts) {
      form.reset({ kasse: accounts.kasse, bank: accounts.bank });
    }
  }, [accounts, form]);

  const onSubmit = (values: z.infer<typeof accountsSchema>) => {
    updateAccounts.mutate(
      { data: values },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetAccountsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetLedgerSummaryQueryKey() });
          toast({ title: "Accounts updated successfully" });
        },
        onError: () => {
          toast({ title: "Failed to update accounts", variant: "destructive" });
        }
      }
    );
  };

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto space-y-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Settings</h2>
          <p className="text-muted-foreground mt-2">Adjust your initial balances or correct discrepancies.</p>
        </div>

        {/* Datensicherung */}
        <DataBackupCard />

        {/* Lokale Installation */}
        <Card className="border-blue-600/30 bg-blue-950/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HardDrive className="h-5 w-5 text-blue-400" />
              Lokal auf dem PC installieren
            </CardTitle>
            <CardDescription>
              ClearLedger komplett offline auf deinem Windows-PC betreiben — kein Replit nötig.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <a
              href="/api/download/project-zip"
              download="ClearLedger-local.zip"
              className="flex items-center gap-3 w-full rounded-xl border border-blue-600/40 bg-blue-900/20 px-5 py-4 transition-colors hover:bg-blue-900/40 hover:border-blue-500/60"
            >
              <div className="rounded-lg bg-blue-800/40 p-2.5 shrink-0">
                <FileDown className="h-5 w-5 text-blue-300" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-foreground">ClearLedger-local.zip herunterladen</p>
                <p className="text-xs text-muted-foreground mt-0.5">Komplettes Projekt inkl. Docker-Setup und Start-Script</p>
              </div>
              <span className="text-xs text-blue-400 font-medium shrink-0">Download →</span>
            </a>

            <div className="rounded-lg bg-muted/40 p-4 space-y-3 text-sm">
              <p className="font-medium text-foreground">Nach dem Download:</p>
              <ol className="space-y-2 text-muted-foreground">
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-900/60 text-blue-300 text-xs flex items-center justify-center font-bold">1</span>
                  <span>
                    <a
                      href="https://www.docker.com/products/docker-desktop/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:underline inline-flex items-center gap-1"
                    >
                      Docker Desktop installieren
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    {" "}(kostenlos, einmalig)
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-900/60 text-blue-300 text-xs flex items-center justify-center font-bold">2</span>
                  <span>ZIP entpacken → <span className="font-mono text-xs bg-muted px-1 py-0.5 rounded text-foreground">start-clearledger.bat</span> doppelklicken</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-900/60 text-blue-300 text-xs flex items-center justify-center font-bold">3</span>
                  <span>Browser öffnet sich automatisch auf <span className="font-mono text-xs bg-muted px-1 py-0.5 rounded text-foreground">localhost:3000</span></span>
                </li>
              </ol>
            </div>
            <p className="text-xs text-muted-foreground/60">
              Daten bleiben lokal gespeichert. Zum Stoppen: <span className="font-mono">stop-clearledger.bat</span>.
            </p>
          </CardContent>
        </Card>

        {/* Download für Windows (Shortcuts) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileDown className="h-5 w-5 text-orange-400" />
              Online-Version: Schnellzugriff
            </CardTitle>
            <CardDescription>
              Verknüpfung auf den Desktop legen, um die Online-Version schnell zu öffnen.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                onClick={downloadShortcut}
                className="group flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-4 text-left transition-colors hover:border-orange-500/60 hover:bg-orange-950/20"
              >
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-orange-900/30 p-2">
                    <Link2 className="h-4 w-4 text-orange-400" />
                  </div>
                  <span className="font-semibold text-sm">Desktop-Verknüpfung</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <span className="font-mono text-foreground/80">.url</span>-Datei — Doppelklick öffnet die App im Browser.
                </p>
                <span className="mt-auto text-xs font-medium text-orange-400 group-hover:underline">
                  ClearLedger.url herunterladen →
                </span>
              </button>

              <button
                onClick={downloadAppLauncher}
                className="group flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-4 text-left transition-colors hover:border-orange-500/60 hover:bg-orange-950/20"
              >
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-orange-900/30 p-2">
                    <AppWindow className="h-4 w-4 text-orange-400" />
                  </div>
                  <span className="font-semibold text-sm">App-Fenster (Chrome)</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <span className="font-mono text-foreground/80">.bat</span>-Datei — öffnet die App ohne Browser-Leiste.
                </p>
                <span className="mt-auto text-xs font-medium text-orange-400 group-hover:underline">
                  ClearLedger.bat herunterladen →
                </span>
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Account Balances */}
        <Card>
          <CardHeader>
            <CardTitle>Account Balances</CardTitle>
            <CardDescription>Directly override the current amounts in your accounts.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-32 flex items-center justify-center text-sm text-muted-foreground">Loading...</div>
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid gap-6 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="kasse"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cash (Kasse)</FormLabel>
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
                          <FormLabel>Bank Account</FormLabel>
                          <FormControl>
                            <Input type="number" step="1" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <Button type="submit" disabled={updateAccounts.isPending}>
                    {updateAccounts.isPending ? "Saving..." : "Save Balances"}
                  </Button>
                </form>
              </Form>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

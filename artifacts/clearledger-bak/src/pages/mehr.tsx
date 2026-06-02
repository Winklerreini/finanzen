import { AppLayout, PageHeader } from "@/components/layout";
import { Link } from "wouter";
import {
  ArrowRightLeft,
  Wallet,
  Users,
  StickyNote,
  Settings,
  ChevronRight,
} from "lucide-react";

const MENU_SECTIONS = [
  {
    title: "Finance",
    items: [
      { label: "Transactions", desc: "All movements", icon: ArrowRightLeft, url: "/transactions" },
      { label: "Balance", desc: "Account balances", icon: Wallet, url: "/balance" },
    ],
  },
  {
    title: "Data",
    items: [
      { label: "People", desc: "Manage contacts", icon: Users, url: "/people" },
      { label: "Notes", desc: "Quick notes", icon: StickyNote, url: "/notes" },
    ],
  },
  {
    title: "App",
    items: [
      { label: "Settings", desc: "Adjust balances & more", icon: Settings, url: "/settings" },
    ],
  },
];

export default function Mehr() {
  return (
    <AppLayout>
      <PageHeader title="Mehr" subtitle="More options" />

      <div className="px-4 py-3 space-y-6">
        {MENU_SECTIONS.map((section) => (
          <div key={section.title}>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-2 px-1">
              {section.title}
            </p>
            <div className="bg-card border border-border rounded-2xl overflow-hidden divide-y divide-border">
              {section.items.map(({ label, desc, icon: Icon, url }) => (
                <Link key={url} href={url}>
                  <div className="flex items-center justify-between px-4 py-4 active:bg-muted transition-colors cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
                        <Icon className="w-4 h-4 text-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{label}</p>
                        <p className="text-[11px] text-muted-foreground">{desc}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </AppLayout>
  );
}

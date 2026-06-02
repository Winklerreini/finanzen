import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  Home,
  HandCoins,
  CreditCard,
  ShoppingCart,
  MoreHorizontal,
} from "lucide-react";

const BOTTOM_TABS = [
  { title: "Home", url: "/", icon: Home },
  { title: "Ausgaben", url: "/ausgaben", icon: ShoppingCart },
  { title: "Claims", url: "/claims", icon: HandCoins },
  { title: "Debts", url: "/debts", icon: CreditCard },
  { title: "Mehr", url: "/mehr", icon: MoreHorizontal },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const activeTab = BOTTOM_TABS.find((t) =>
    t.url === "/" ? location === "/" : location.startsWith(t.url)
  );

  return (
    <div className="flex flex-col min-h-screen w-full bg-background text-foreground">
      <main className="flex-1 overflow-auto pb-[72px]">
        <div className="max-w-lg mx-auto w-full min-h-full">
          {children}
        </div>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border h-[72px] flex items-center safe-pb">
        <div className="flex w-full max-w-lg mx-auto">
          {BOTTOM_TABS.map(({ title, url, icon: Icon }) => {
            const isActive = url === "/" ? location === "/" : location.startsWith(url);
            return (
              <Link
                key={url}
                href={url}
                className="flex-1 flex flex-col items-center justify-center gap-1 py-2 transition-colors"
              >
                <Icon
                  className={`w-5 h-5 transition-colors ${
                    isActive ? "text-foreground" : "text-muted-foreground"
                  }`}
                />
                <span
                  className={`text-[10px] font-medium transition-colors ${
                    isActive ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {title}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="sticky top-0 z-10 bg-background/90 backdrop-blur-sm border-b border-border/50 px-4 pt-10 pb-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
          )}
        </div>
        {action && <div>{action}</div>}
      </div>
    </div>
  );
}

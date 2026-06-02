import { Home, CreditCard, HandCoins, ArrowRightLeft, MoreHorizontal, TrendingUp, TrendingDown, ChevronRight } from "lucide-react";

export function Home() {
  return (
    <div className="w-[390px] h-[844px] bg-[#0f0f0f] text-white flex flex-col overflow-hidden font-['Inter']">
      <div className="pt-12 pb-4 px-6 bg-gradient-to-b from-[#1a1a2e] to-[#0f0f0f]">
        <p className="text-xs text-[#888] uppercase tracking-widest mb-1">Net Worth</p>
        <h1 className="text-4xl font-bold tracking-tight">€4.280,50</h1>
        <p className="text-sm text-emerald-400 mt-1 flex items-center gap-1">
          <TrendingUp className="w-3.5 h-3.5" /> +€120 this month
        </p>
      </div>

      <div className="px-4 pb-3">
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-[#1c1c1e] rounded-2xl p-4">
            <p className="text-[10px] text-[#666] uppercase tracking-wide mb-2">Cash</p>
            <p className="text-lg font-semibold">€850</p>
          </div>
          <div className="bg-[#1c1c1e] rounded-2xl p-4">
            <p className="text-[10px] text-[#666] uppercase tracking-wide mb-2">Bank</p>
            <p className="text-lg font-semibold">€3.100</p>
          </div>
          <div className="bg-[#1c1c1e] rounded-2xl p-4">
            <p className="text-[10px] text-[#666] uppercase tracking-wide mb-2">Vinted</p>
            <p className="text-lg font-semibold">€230</p>
          </div>
        </div>
      </div>

      <div className="px-4 pb-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-[#1c1c1e] rounded-2xl p-4 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <p className="text-[10px] text-[#666] uppercase tracking-wide">Claims</p>
              <ChevronRight className="w-3.5 h-3.5 text-[#444]" />
            </div>
            <p className="text-xl font-semibold text-emerald-400">€600</p>
            <p className="text-[10px] text-[#666]">3 active</p>
          </div>
          <div className="bg-[#1c1c1e] rounded-2xl p-4 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <p className="text-[10px] text-[#666] uppercase tracking-wide">Debts</p>
              <ChevronRight className="w-3.5 h-3.5 text-[#444]" />
            </div>
            <p className="text-xl font-semibold text-red-400">€500</p>
            <p className="text-[10px] text-[#666]">2 active</p>
          </div>
        </div>
      </div>

      <div className="px-4 flex-1">
        <div className="bg-[#1c1c1e] rounded-2xl p-4 h-full">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold">Recent Activity</p>
            <p className="text-xs text-[#666]">See all</p>
          </div>
          <div className="space-y-4">
            {[
              { label: "Claim from Lukas", sub: "Today · Claims", amount: "+€50", color: "text-emerald-400", icon: "↑" },
              { label: "Grocery Store", sub: "Yesterday · Ausgaben", amount: "-€32", color: "text-red-400", icon: "↓" },
              { label: "Bank transfer", sub: "Mon · Transfer", amount: "€200", color: "text-[#888]", icon: "⇄" },
              { label: "Claim from Anna", sub: "Sat · Claims", amount: "+€80", color: "text-emerald-400", icon: "↑" },
            ].map((tx, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#2c2c2e] flex items-center justify-center text-sm">
                    {tx.icon}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{tx.label}</p>
                    <p className="text-[11px] text-[#666]">{tx.sub}</p>
                  </div>
                </div>
                <p className={`text-sm font-semibold font-mono ${tx.color}`}>{tx.amount}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="h-[84px] bg-[#1c1c1e] border-t border-[#2c2c2e] flex items-center px-2 pb-4">
        {[
          { icon: Home, label: "Home", active: true },
          { icon: HandCoins, label: "Claims", active: false },
          { icon: CreditCard, label: "Debts", active: false },
          { icon: ArrowRightLeft, label: "History", active: false },
          { icon: MoreHorizontal, label: "More", active: false },
        ].map(({ icon: Icon, label, active }) => (
          <button key={label} className="flex-1 flex flex-col items-center gap-1 py-2">
            <Icon className={`w-5 h-5 ${active ? "text-white" : "text-[#555]"}`} />
            <span className={`text-[10px] ${active ? "text-white font-medium" : "text-[#555]"}`}>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

import { Home, CreditCard, HandCoins, ArrowRightLeft, MoreHorizontal, ChevronRight, Plus, ChevronLeft } from "lucide-react";

const claims = [
  { name: "Lukas M.", reason: "Concert tickets", amount: 80, remaining: 80, date: "2 days ago" },
  { name: "Anna K.", reason: "Dinner split", amount: 45, remaining: 25, date: "1 week ago" },
  { name: "Tom B.", reason: "Shared taxi", amount: 22, remaining: 22, date: "2 weeks ago" },
  { name: "Sophie R.", reason: "Movie night", amount: 18, remaining: 0, date: "3 weeks ago", settled: true },
];

export function ClaimsList() {
  return (
    <div className="w-[390px] h-[844px] bg-[#0f0f0f] text-white flex flex-col overflow-hidden font-['Inter']">
      <div className="pt-14 px-5 pb-4 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Claims</h2>
          <p className="text-xs text-[#888] mt-0.5">Money owed to you</p>
        </div>
        <button className="w-9 h-9 bg-white rounded-full flex items-center justify-center">
          <Plus className="w-5 h-5 text-black" />
        </button>
      </div>

      <div className="px-5 mb-4">
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-emerald-400/70 uppercase tracking-wide mb-1">Total Outstanding</p>
            <p className="text-2xl font-bold text-emerald-400">€127,00</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-[#666] mb-1">Active</p>
            <p className="text-lg font-semibold">3</p>
          </div>
        </div>
      </div>

      <div className="px-5 flex gap-2 mb-4">
        {["Active", "Settled", "All"].map((f, i) => (
          <button key={f} className={`px-4 py-1.5 rounded-full text-xs font-medium ${i === 0 ? "bg-white text-black" : "bg-[#1c1c1e] text-[#888]"}`}>
            {f}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto px-5 space-y-3">
        {claims.map((c, i) => (
          <div key={i} className={`bg-[#1c1c1e] rounded-2xl p-4 ${c.settled ? "opacity-40" : ""}`}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-sm font-bold">
                  {c.name[0]}
                </div>
                <div>
                  <p className="font-semibold text-sm">{c.name}</p>
                  <p className="text-xs text-[#666] mt-0.5">{c.reason}</p>
                  <p className="text-[10px] text-[#444] mt-1">{c.date}</p>
                </div>
              </div>
              <div className="text-right">
                <p className={`text-lg font-bold font-mono ${c.settled ? "text-[#555]" : "text-emerald-400"}`}>
                  €{c.remaining.toFixed(2).replace(".", ",")}
                </p>
                {c.remaining !== c.amount && (
                  <p className="text-[10px] text-[#555] mt-0.5">of €{c.amount}</p>
                )}
              </div>
            </div>
            {!c.settled && (
              <div className="mt-3 pt-3 border-t border-[#2c2c2e] flex gap-2">
                <button className="flex-1 py-2 rounded-xl bg-[#2c2c2e] text-xs font-medium text-[#bbb]">
                  Collect
                </button>
                <button className="flex-1 py-2 rounded-xl bg-emerald-500/20 text-xs font-medium text-emerald-400">
                  Settle All
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="h-[84px] bg-[#1c1c1e] border-t border-[#2c2c2e] flex items-center px-2 pb-4">
        {[
          { icon: Home, label: "Home", active: false },
          { icon: HandCoins, label: "Claims", active: true },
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

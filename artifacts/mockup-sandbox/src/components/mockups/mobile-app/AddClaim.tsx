import { ChevronLeft, ChevronDown, Check } from "lucide-react";

export function AddClaim() {
  return (
    <div className="w-[390px] h-[844px] bg-[#0f0f0f] text-white flex flex-col font-['Inter']">
      <div className="pt-14 px-5 pb-4 flex items-center gap-3">
        <button className="w-9 h-9 bg-[#1c1c1e] rounded-full flex items-center justify-center">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-lg font-semibold">New Claim</h2>
      </div>

      <div className="flex-1 px-5 space-y-4">
        <div>
          <p className="text-xs text-[#666] uppercase tracking-wide mb-2">Person</p>
          <button className="w-full bg-[#1c1c1e] rounded-2xl px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-orange-400 to-pink-500 flex items-center justify-center text-sm font-bold">
                L
              </div>
              <span className="font-medium">Lukas M.</span>
            </div>
            <ChevronDown className="w-4 h-4 text-[#555]" />
          </button>
        </div>

        <div>
          <p className="text-xs text-[#666] uppercase tracking-wide mb-2">Amount</p>
          <div className="bg-[#1c1c1e] rounded-2xl px-4 py-4 flex items-center justify-between">
            <span className="text-2xl font-bold text-emerald-400">€</span>
            <span className="text-3xl font-bold text-white flex-1 text-center">80,00</span>
            <span className="w-6" />
          </div>
        </div>

        <div>
          <p className="text-xs text-[#666] uppercase tracking-wide mb-2">Reason (optional)</p>
          <div className="bg-[#1c1c1e] rounded-2xl px-4 py-4">
            <span className="text-[#888]">Concert tickets</span>
          </div>
        </div>

        <div>
          <p className="text-xs text-[#666] uppercase tracking-wide mb-2">Quick numpad</p>
          <div className="grid grid-cols-3 gap-2">
            {["1","2","3","4","5","6","7","8","9",".",  "0","⌫"].map((k) => (
              <button key={k} className="bg-[#1c1c1e] rounded-2xl h-14 text-lg font-medium flex items-center justify-center hover:bg-[#2c2c2e]">
                {k}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="px-5 pb-10 pt-4">
        <button className="w-full bg-white text-black py-4 rounded-2xl font-semibold text-base flex items-center justify-center gap-2">
          <Check className="w-5 h-5" />
          Save Claim
        </button>
      </div>
    </div>
  );
}

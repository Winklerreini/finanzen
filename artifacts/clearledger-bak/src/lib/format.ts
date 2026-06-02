export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-DE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateString: string | undefined | null): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("en-DE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatTransactionType(type: string): string {
  const map: Record<string, string> = {
    kasse_in: "Cash In",
    kasse_out: "Cash Out",
    bank_in: "Bank In",
    bank_out: "Bank Out",
    transfer_kasse_to_bank: "Deposit to Bank",
    transfer_bank_to_kasse: "Withdraw from Bank",
    debt_added: "Debt Added",
    debt_paid: "Debt Paid",
    claim_added: "Claim Added",
    claim_collected: "Claim Collected",
  };
  return map[type] || type;
}

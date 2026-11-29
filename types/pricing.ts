export interface CostEstimate {
  inputCost: string | null;
  outputCost: string | null;
  requestFee: string | null;
  totalCost: string | null;
  requestCount: number;
  estimated: true;
  currency: "USD";
  limitations: string[];
}

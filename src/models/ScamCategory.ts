export enum ScamCategory {
  Phishing = "PHISHING",
  Lottery = "LOTTERY",
  FakeKyc = "FAKE_KYC",
  JobScam = "JOB_SCAM",
  DeliveryScam = "DELIVERY_SCAM",
  InvestmentScam = "INVESTMENT_SCAM",
  Others = "OTHERS",
}

export function parseScamCategory(value: string): ScamCategory {
  const normalized = value.trim().toUpperCase().replace(/[\s-]+/g, "_");
  const categories = Object.values(ScamCategory);
  if (categories.includes(normalized as ScamCategory)) {
    return normalized as ScamCategory;
  }

  return ScamCategory.Others;
}

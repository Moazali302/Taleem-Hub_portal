export interface SuperAdminRevenueTrendPoint {
  period: string;
  label: string;
  available: boolean;
  partial: boolean;
  expected: number;
  collected: number;
  collectionRate: number | null;
  assignmentCount: number;
}

export interface SuperAdminRevenueAnalytics {
  summary: {
    expected: number;
    collected: number;
    collectionRate: number | null;
    assignmentCount: number;
  };
  trend: SuperAdminRevenueTrendPoint[];
  currency: string;
  trackingStartedAt: string | null;
}

import { SeverityLevel } from '../types';

export interface PotholePhotoAnalysis {
  isRoadDamage: boolean;
  severity: SeverityLevel;
  estimatedCostINR: number;
  estimatedAreaSqM: number;
  recommendedMethod: string;
  summary: string;
}

export const potholeAnalysisService = {
  async analyzePhoto(
    image: string,
    context?: { roadName?: string; village?: string }
  ): Promise<PotholePhotoAnalysis> {
    const res = await fetch('/api/analyze-pothole', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image,
        roadName: context?.roadName,
        village: context?.village,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        data?.error || 'Could not analyze the uploaded photograph.'
      );
    }
    return data as PotholePhotoAnalysis;
  },
};

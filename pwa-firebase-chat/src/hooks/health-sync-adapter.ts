'use client';
import { HealthSyncResult } from '@/types/health-sync';
import { useSyncManager } from '@/utils/sync-manager';


export const useHealthSync = () => {
  const syncManager = useSyncManager();

  const submitHealthConditions = async (conditions: string[]): Promise<HealthSyncResult> => {
    const healthData = {
      title: 'Health Conditions Survey',
      amount: 0,
      category: 'Health',
      date: new Date().toISOString().split('T')[0],
      conditions: conditions, 
    };

    return await syncManager.submitData(healthData as any);
  };

  return {
    ...syncManager,
    submitHealthConditions,
  };
};
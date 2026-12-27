import { useCallback, useEffect, useRef } from 'react';
import * as api from '../api';
import { withSession } from '../session';
import type { Run } from './types';

/** Runs calls with the current login and reports when that login has ended. */
export function useRun(onExpired: () => void): Run {
  const onExpiredRef = useRef(onExpired);
  onExpiredRef.current = onExpired;
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  return useCallback<Run>(async (call) => {
    try {
      return await withSession(call);
    } catch (error) {
      // A late reply from before a sign out must not end the next login.
      if (api.isUnauthorized(error) && mountedRef.current) onExpiredRef.current();
      throw error;
    }
  }, []);
}

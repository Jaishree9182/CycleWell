import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import {
  getCycles as apiGetCycles,
  createCycle as apiCreateCycle,
  updateCycle as apiUpdateCycle,
  deleteCycle as apiDeleteCycle,
  getCycleInsights as apiGetCycleInsights,
} from '../services/api';
import { useAuth } from './AuthContext';

const CycleContext = createContext(null);

export function CycleProvider({ children }) {
  const { isAuthenticated, token, user } = useAuth();
  const [cycles, setCycles] = useState([]);
  const [pagination, setPagination] = useState({
    totalCycles: 0,
    totalPages: 0,
    currentPage: 1,
    limit: 10,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [insights, setInsights] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState(null);
  const insightsInFlightRef = useRef(false);

  /**
   * Fetch cycles list from backend
   * @param {{ page?: number, limit?: number }} [params]
   */
  const fetchCycles = useCallback(
    async (params = { page: 1, limit: 10 }) => {
      if (!isAuthenticated) {
        setCycles([]);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const response = await apiGetCycles(params, token);
        if (response?.data?.cycles) {
          setCycles(response.data.cycles);
          if (response.pagination) {
            setPagination(response.pagination);
          }
        }
      } catch (err) {
        setError(err.message || 'Failed to fetch cycles');
      } finally {
        setLoading(false);
      }
    },
    [isAuthenticated, token]
  );

  /**
   * Fetch CW-17 cycle predictions and anomaly alerts for authenticated user
   */
  const fetchCycleInsights = useCallback(
    async ({ force = false } = {}) => {
      if (!isAuthenticated) {
        setInsights(null);
        setInsightsError(null);
        setInsightsLoading(false);
        return null;
      }

      if (insightsInFlightRef.current && !force) {
        return null;
      }

      insightsInFlightRef.current = true;
      setInsightsLoading(true);
      setInsightsError(null);
      try {
        const response = await apiGetCycleInsights(token);
        if (response && response.success) {
          setInsights(response);
          return response;
        }
        setInsights(null);
        return null;
      } catch (err) {
        setInsightsError(err.message || 'Unable to load cycle insights.');
        return null;
      } finally {
        insightsInFlightRef.current = false;
        setInsightsLoading(false);
      }
    },
    [isAuthenticated, token]
  );

  // Auto-fetch cycles when user authenticates or clears state on sign out
  useEffect(() => {
    if (isAuthenticated) {
      fetchCycles();
    } else {
      setCycles([]);
      setError(null);
    }
  }, [isAuthenticated, fetchCycles]);

  // Auto-fetch insights when authenticated or user cycle/health preferences change
  const prefUpdatedAt = user?.healthPreferences?.updatedAt || '';
  const prefStatus = user?.healthPreferences?.preferenceStatus || '';
  const avgCycleSetting = user?.cycleSettings?.averageCycleLength ?? '';

  useEffect(() => {
    if (isAuthenticated) {
      fetchCycleInsights({ force: true });
    } else {
      setInsights(null);
      setInsightsError(null);
      setInsightsLoading(false);
    }
  }, [isAuthenticated, fetchCycleInsights, prefUpdatedAt, prefStatus, avgCycleSetting]);

  /**
   * Create a new cycle
   * @param {{ startDate: string|Date, periodEndDate?: string|Date, isOngoing?: boolean, notes?: string }} cycleData
   * @returns {Promise<object>} Created cycle object
   */
  const addCycle = useCallback(
    async (cycleData) => {
      setError(null);
      try {
        const response = await apiCreateCycle(cycleData, token);
        const newCycle = response?.data?.cycle;
        if (newCycle) {
          await Promise.all([fetchCycles(), fetchCycleInsights({ force: true })]);
        }
        return newCycle;
      } catch (err) {
        setError(err.message || 'Failed to create cycle');
        throw err;
      }
    },
    [token, fetchCycles, fetchCycleInsights]
  );

  /**
   * Update an existing cycle
   * @param {string} id
   * @param {object} updates
   * @returns {Promise<object>} Updated cycle object
   */
  const editCycle = useCallback(
    async (id, updates) => {
      setError(null);
      try {
        const response = await apiUpdateCycle(id, updates, token);
        const updatedCycle = response?.data?.cycle;
        if (updatedCycle) {
          await Promise.all([fetchCycles(), fetchCycleInsights({ force: true })]);
        }
        return updatedCycle;
      } catch (err) {
        setError(err.message || 'Failed to update cycle');
        throw err;
      }
    },
    [token, fetchCycles, fetchCycleInsights]
  );

  /**
   * Delete a cycle
   * @param {string} id
   */
  const removeCycle = useCallback(
    async (id) => {
      setError(null);
      try {
        await apiDeleteCycle(id, token);
        setCycles((prev) => prev.filter((c) => c._id !== id));
        setPagination((prev) => ({
          ...prev,
          totalCycles: Math.max(0, prev.totalCycles - 1),
        }));
        await fetchCycleInsights({ force: true });
      } catch (err) {
        setError(err.message || 'Failed to delete cycle');
        throw err;
      }
    },
    [token, fetchCycleInsights]
  );

  // Helper getter: current ongoing cycle if present
  const activeCycle = cycles.find((c) => c.isOngoing) || null;

  const value = {
    cycles,
    activeCycle,
    pagination,
    loading,
    error,
    insights,
    insightsLoading,
    insightsError,
    fetchCycles,
    fetchCycleInsights,
    createCycle: addCycle,
    updateCycle: editCycle,
    deleteCycle: removeCycle,
  };

  return <CycleContext.Provider value={value}>{children}</CycleContext.Provider>;
}

export function useCycles() {
  const context = useContext(CycleContext);
  if (!context) {
    throw new Error('useCycles must be used within a CycleProvider');
  }
  return context;
}

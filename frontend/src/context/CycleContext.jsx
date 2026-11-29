import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  getCycles as apiGetCycles,
  createCycle as apiCreateCycle,
  updateCycle as apiUpdateCycle,
  deleteCycle as apiDeleteCycle,
} from '../services/api';
import { useAuth } from './AuthContext';

const CycleContext = createContext(null);

export function CycleProvider({ children }) {
  const { isAuthenticated, token } = useAuth();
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

  // Auto-fetch when user logs in or cycles state requires initial population
  useEffect(() => {
    if (isAuthenticated) {
      fetchCycles();
    } else {
      setCycles([]);
      setError(null);
    }
  }, [isAuthenticated, fetchCycles]);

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
          // Re-fetch cycles to ensure calculated cycleLength and timeline ordering are fully synced
          await fetchCycles();
        }
        return newCycle;
      } catch (err) {
        setError(err.message || 'Failed to create cycle');
        throw err;
      }
    },
    [token, fetchCycles]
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
          // Refresh list to maintain calculated days and active state across records
          await fetchCycles();
        }
        return updatedCycle;
      } catch (err) {
        setError(err.message || 'Failed to update cycle');
        throw err;
      }
    },
    [token, fetchCycles]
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
      } catch (err) {
        setError(err.message || 'Failed to delete cycle');
        throw err;
      }
    },
    [token]
  );

  // Helper getter: current ongoing cycle if present
  const activeCycle = cycles.find((c) => c.isOngoing) || null;

  const value = {
    cycles,
    activeCycle,
    pagination,
    loading,
    error,
    fetchCycles,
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

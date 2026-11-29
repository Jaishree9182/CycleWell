import React, { createContext, useContext, useState, useCallback } from 'react';
import {
  getDailyLogs as apiGetDailyLogs,
  upsertDailyLog as apiUpsertDailyLog,
  updateDailyLog as apiUpdateDailyLog,
  deleteDailyLog as apiDeleteDailyLog,
} from '../services/api';
import { useAuth } from './AuthContext';

const DailyLogContext = createContext(null);

export function DailyLogProvider({ children }) {
  const { isAuthenticated, token } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Fetch daily logs for a given date range (YYYY-MM-DD)
   * @param {{ startDate: string, endDate: string }} range
   * @returns {Promise<Array>}
   */
  const fetchLogsByRange = useCallback(
    async ({ startDate, endDate }) => {
      if (!isAuthenticated) {
        setLogs([]);
        return [];
      }

      setLoading(true);
      setError(null);
      try {
        const response = await apiGetDailyLogs({ startDate, endDate }, token);
        const fetchedLogs = response?.data?.dailyLogs || [];
        setLogs(fetchedLogs);
        return fetchedLogs;
      } catch (err) {
        setError(err.message || 'Failed to fetch daily logs');
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [isAuthenticated, token]
  );

  /**
   * Create or update a daily log (atomic upsert)
   * @param {{ date: string|Date, flow?: string, symptoms?: string[], mood?: string, notes?: string, cycleId?: string }} logData
   * @returns {Promise<object>} Created or updated log
   */
  const saveLog = useCallback(
    async (logData) => {
      setError(null);
      try {
        const response = await apiUpsertDailyLog(logData, token);
        const savedLog = response?.data?.dailyLog;

        if (savedLog) {
          // Synchronize local logs state
          setLogs((prev) => {
            const index = prev.findIndex(
              (item) =>
                item._id === savedLog._id ||
                new Date(item.date).toISOString().slice(0, 10) ===
                  new Date(savedLog.date).toISOString().slice(0, 10)
            );
            if (index !== -1) {
              const updated = [...prev];
              updated[index] = savedLog;
              return updated;
            }
            return [...prev, savedLog].sort((a, b) => new Date(a.date) - new Date(b.date));
          });
        }
        return savedLog;
      } catch (err) {
        setError(err.message || 'Failed to save daily log');
        throw err;
      }
    },
    [token]
  );

  /**
   * Update an existing daily log by ID
   * @param {string} id
   * @param {object} updates
   * @returns {Promise<object>}
   */
  const editLog = useCallback(
    async (id, updates) => {
      setError(null);
      try {
        const response = await apiUpdateDailyLog(id, updates, token);
        const updatedLog = response?.data?.dailyLog;

        if (updatedLog) {
          setLogs((prev) => prev.map((l) => (l._id === id ? updatedLog : l)));
        }
        return updatedLog;
      } catch (err) {
        setError(err.message || 'Failed to update daily log');
        throw err;
      }
    },
    [token]
  );

  /**
   * Delete a daily log by ID
   * @param {string} id
   */
  const removeLog = useCallback(
    async (id) => {
      setError(null);
      try {
        await apiDeleteDailyLog(id, token);
        setLogs((prev) => prev.filter((l) => l._id !== id));
      } catch (err) {
        setError(err.message || 'Failed to delete daily log');
        throw err;
      }
    },
    [token]
  );

  /**
   * Helper to retrieve a single day's log from cached state by date string (YYYY-MM-DD)
   * @param {string|Date} targetDate
   * @returns {object|null}
   */
  const getLogByDate = useCallback(
    (targetDate) => {
      const targetStr = new Date(targetDate).toISOString().slice(0, 10);
      return logs.find((l) => new Date(l.date).toISOString().slice(0, 10) === targetStr) || null;
    },
    [logs]
  );

  const value = {
    logs,
    loading,
    error,
    fetchLogsByRange,
    upsertDailyLog: saveLog,
    updateDailyLog: editLog,
    deleteDailyLog: removeLog,
    getLogByDate,
  };

  return <DailyLogContext.Provider value={value}>{children}</DailyLogContext.Provider>;
}

export function useDailyLogs() {
  const context = useContext(DailyLogContext);
  if (!context) {
    throw new Error('useDailyLogs must be used within a DailyLogProvider');
  }
  return context;
}

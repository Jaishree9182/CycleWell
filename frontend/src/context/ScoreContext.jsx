import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { getBodyLiteracyScore } from '../services/api';
import { useAuth } from './AuthContext';

const ScoreContext = createContext(null);

export function ScoreProvider({ children }) {
  const { isAuthenticated, token } = useAuth();
  const [scoreData, setScoreData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Track the currently active token in a ref for async validation
  const currentTokenRef = useRef(token);
  // Store the active in-flight request Promise: { token, promise, generation }
  const inFlightRequestRef = useRef(null);
  // Monotonically increasing request-generation counter
  const requestCounterRef = useRef(0);
  // Stores the latest request generation initiated for the current session
  const latestGenerationRef = useRef(0);

  // Synchronize token ref and reset state when token or authentication changes
  useEffect(() => {
    currentTokenRef.current = token;
    // When logged out or token becomes null/undefined, reset score data, error, and in-flight tracking
    if (!token || !isAuthenticated) {
      setScoreData(null);
      setError(null);
      setLoading(false);
      inFlightRequestRef.current = null;
      // Invalidate all pending generations for prior sessions
      requestCounterRef.current += 1;
      latestGenerationRef.current = requestCounterRef.current;
    }
  }, [token, isAuthenticated]);

  /**
   * Fetch latest Body Literacy Score from API.
   *
   * Options:
   *  - force: boolean (if true, bypasses any currently in-flight request and initiates a fresh API call,
   *                    ensuring mutations do not reuse a request started before the mutation finished).
   */
  const refreshScore = useCallback(
    async (options = {}) => {
      const isForce = Boolean(options?.force);
      const activeToken = currentTokenRef.current;

      // 1. Safe Auth Guard: Don't request if not authenticated or no token
      if (!isAuthenticated || !activeToken) {
        setScoreData(null);
        setError(null);
        setLoading(false);
        inFlightRequestRef.current = null;
        return null;
      }

      // 2. Request deduplication:
      // If not forced, check if an existing in-flight request is already running for the current token
      if (!isForce && inFlightRequestRef.current && inFlightRequestRef.current.token === activeToken) {
        return inFlightRequestRef.current.promise;
      }

      // 3. Increment request-generation counter for every newly initiated request
      requestCounterRef.current += 1;
      const requestGeneration = requestCounterRef.current;
      latestGenerationRef.current = requestGeneration;

      setLoading(true);
      setError(null);

      const requestPromise = (async () => {
        try {
          const res = await getBodyLiteracyScore(activeToken);

          // 4. Concurrency Guard:
          // Check that the token hasn't changed AND that this is still the latest initiated generation.
          // If a newer forced request was initiated after this one, discard this result so it cannot
          // overwrite the newer score even if this older request finishes later.
          if (currentTokenRef.current !== activeToken || latestGenerationRef.current !== requestGeneration) {
            return null;
          }

          const data = res?.data || null;
          setScoreData(data);
          setError(null);
          return data;
        } catch (err) {
          // Only commit error if this request is still valid and current
          if (currentTokenRef.current === activeToken && latestGenerationRef.current === requestGeneration) {
            setError(err.message || 'Failed to load Body Literacy Score');
          }
          return null;
        } finally {
          // Clear in-flight tracker if this request was the registered in-flight one
          if (inFlightRequestRef.current?.promise === requestPromise) {
            inFlightRequestRef.current = null;
          }

          // Only clear loading state if this request is the latest active generation and the token remains valid.
          // This prevents an older request from clearing the loading indicator while a newer request is still in flight.
          if (currentTokenRef.current === activeToken && latestGenerationRef.current === requestGeneration) {
            setLoading(false);
          }
        }
      })();

      // Register the active in-flight request
      inFlightRequestRef.current = {
        token: activeToken,
        promise: requestPromise,
        generation: requestGeneration,
      };

      return requestPromise;
    },
    [isAuthenticated]
  );

  const value = {
    scoreData,
    loading,
    error,
    refreshScore,
  };

  return <ScoreContext.Provider value={value}>{children}</ScoreContext.Provider>;
}

export function useScore() {
  const context = useContext(ScoreContext);
  if (!context) {
    throw new Error('useScore must be used within a ScoreProvider');
  }
  return context;
}

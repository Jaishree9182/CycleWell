import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getDoctorReport } from '../services/api';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import '../styles/DoctorReports.css';

function formatLocalDateParam(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function DoctorReports() {
  const { token } = useAuth();

  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return formatLocalDateParam(d);
  });
  const [endDate, setEndDate] = useState(() => formatLocalDateParam(new Date()));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError(null);

    if (!startDate || !endDate) {
      setError('Please select both a start date and an end date.');
      return;
    }

    if (startDate > endDate) {
      setError('Start date cannot be after end date.');
      return;
    }

    setReport(null);
    setLoading(true);
    try {
      const res = await getDoctorReport({ startDate, endDate }, token);
      setReport(res?.data || null);
    } catch (err) {
      setError(err.message || 'Unable to generate report.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <Navbar />
      <div className="report-page">
        <div className="report-container">

        <section className="report-card report-hero-card report-no-print" aria-labelledby="doctor-report-heading">
          <div className="report-header-block">
            <span className="report-eyebrow">Clinical Summary · Print &amp; PDF Ready</span>
            <h1 id="doctor-report-heading" className="report-heading">
              Doctor-Ready Cycle &amp; Symptom Report
            </h1>
            <p className="report-subtitle">
              Select a date range to generate a structured summary of your cycles, symptoms, flow, mood, and notes to print or save as a PDF.
            </p>
          </div>

          <form className="report-controls" onSubmit={handleGenerate}>
            <div className="report-field">
              <label htmlFor="report-start-date" className="report-label">
                Start Date
              </label>
              <input
                id="report-start-date"
                type="date"
                className="report-input"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>

            <div className="report-field">
              <label htmlFor="report-end-date" className="report-label">
                End Date
              </label>
              <input
                id="report-end-date"
                type="date"
                className="report-input"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>

            <div className="report-control-actions">
              <button type="submit" className="report-btn-primary" disabled={loading}>
                {loading ? 'Generating...' : 'Generate Report'}
              </button>

              {report && (
                <button type="button" className="report-btn-secondary" onClick={handlePrint}>
                  Print / Save as PDF
                </button>
              )}
            </div>
          </form>

          {error && (
            <div className="report-error" role="alert">
              {error}
            </div>
          )}
        </section>

        {loading && (
          <section className="report-card report-status-card report-no-print" aria-live="polite">
            <p className="report-status-title">Generating your clinical summary...</p>
            <p className="report-muted">
              Compiling your cycle dates, symptom frequencies, flow logs, and notes for the selected period.
            </p>
          </section>
        )}

        {!loading && !report && !error && (
          <section className="report-card report-empty-card report-no-print" aria-label="Report overview">
            <h2 className="report-section-title">What this report includes</h2>
            <p className="report-muted">
              Choose your preferred dates above and click <strong>Generate Report</strong> to compile cycle metrics, data completeness, symptom and mood frequencies, flow history, chronological daily records, and personal notes in a printer-friendly layout.
            </p>
          </section>
        )}

        {report && (
          <>
            <section className="report-card">
              <div className="report-doc-banner">
                <div className="report-doc-brand">
                  <span className="report-doc-tag">CycleWell Summary Document</span>
                  <h2 className="report-section-title">Cycle Summary</h2>
                </div>
                <div className="report-meta-bar">
                  <span>
                    <strong>Reporting Period:</strong> {report.metadata.startDate} to {report.metadata.endDate}
                  </span>
                  <span>
                    <strong>Generated:</strong> {new Date(report.metadata.generatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div className="report-metrics-grid">
                <div className="report-metric-box">
                  <span className="report-metric-label">Recorded Cycles</span>
                  <span className="report-metric-value">{report.cycleSummary.totalCycles}</span>
                </div>
                <div className="report-metric-box">
                  <span className="report-metric-label">Avg Cycle Length</span>
                  <span className="report-metric-value">
                    {report.cycleSummary.averageCycleLength !== null
                      ? `${report.cycleSummary.averageCycleLength} days`
                      : 'Not available'}
                  </span>
                </div>
                <div className="report-metric-box">
                  <span className="report-metric-label">Avg Period Length</span>
                  <span className="report-metric-value">
                    {report.cycleSummary.averagePeriodLength !== null
                      ? `${report.cycleSummary.averagePeriodLength} days`
                      : 'Not available'}
                  </span>
                </div>
                <div className="report-metric-box">
                  <span className="report-metric-label">Ongoing Cycles</span>
                  <span className="report-metric-value">{report.cycleSummary.ongoingCount}</span>
                </div>
              </div>

              {report.cycleSummary.cycles.length === 0 ? (
                <p className="report-muted">No cycles recorded in this date range.</p>
              ) : (
                <div className="report-table-wrap">
                  <table className="report-table">
                    <thead>
                      <tr>
                        <th>Start Date</th>
                        <th>Period End</th>
                        <th>Period Length</th>
                        <th>Cycle Length</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.cycleSummary.cycles.map((c, idx) => (
                        <tr key={`${c.startDate}-${idx}`}>
                          <td>{c.startDate}</td>
                          <td>{c.periodEndDate || 'Not recorded'}</td>
                          <td>{c.periodLength !== null ? `${c.periodLength} days` : 'Not available'}</td>
                          <td>{c.cycleLength !== null ? `${c.cycleLength} days` : 'Not available'}</td>
                          <td>{c.isOngoing ? 'Ongoing' : 'Completed'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="report-card">
              <h2 className="report-section-title">Data Completeness</h2>
              <div className="report-metrics-grid">
                <div className="report-metric-box">
                  <span className="report-metric-label">Days in Period</span>
                  <span className="report-metric-value">{report.dataCompleteness.totalDaysInRange}</span>
                </div>
                <div className="report-metric-box">
                  <span className="report-metric-label">Logged Days</span>
                  <span className="report-metric-value">{report.dataCompleteness.loggedDaysCount}</span>
                </div>
                <div className="report-metric-box">
                  <span className="report-metric-label">Symptom-Free Days</span>
                  <span className="report-metric-value">{report.dataCompleteness.symptomFreeDaysCount}</span>
                </div>
                <div className="report-metric-box">
                  <span className="report-metric-label">Missing (Unlogged) Days</span>
                  <span className="report-metric-value">{report.dataCompleteness.missingDaysCount}</span>
                </div>
              </div>
            </section>

            <section className="report-card">
              <div className="report-two-col">
                <div>
                  <h2 className="report-section-title">Symptom Frequency</h2>
                  {report.symptomHistory.symptomFrequencies.length === 0 ? (
                    <p className="report-muted">No symptoms recorded in this period.</p>
                  ) : (
                    <ul className="report-list">
                      {report.symptomHistory.symptomFrequencies.map((item) => (
                        <li key={item.symptom}>
                          <strong>{item.symptom.replace(/_/g, ' ')}:</strong> {item.count} {item.count === 1 ? 'day' : 'days'}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <h2 className="report-section-title">Mood Frequency</h2>
                  {report.moodHistory.moodFrequencies.length === 0 ? (
                    <p className="report-muted">No moods recorded in this period.</p>
                  ) : (
                    <ul className="report-list">
                      {report.moodHistory.moodFrequencies.map((item) => (
                        <li key={item.mood}>
                          <strong>{item.mood}:</strong> {item.count} {item.count === 1 ? 'day' : 'days'}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>

            <section className="report-card">
              <h2 className="report-section-title">Menstrual Flow History</h2>
              <div className="report-two-col">
                {['spotting', 'light', 'medium', 'heavy'].map((level) => (
                  <div key={level} className="report-flow-box">
                    <strong>{level.charAt(0).toUpperCase() + level.slice(1)}</strong>
                    <span className="report-muted">
                      {report.flowHistory[level].length > 0
                        ? report.flowHistory[level].join(', ')
                        : 'None recorded'}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="report-card">
              <h2 className="report-section-title">Chronological Daily Records</h2>
              {report.dailyRecords.length === 0 ? (
                <p className="report-muted">No daily logs recorded in this date range.</p>
              ) : (
                <div className="report-table-wrap">
                  <table className="report-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Flow</th>
                        <th>Symptoms</th>
                        <th>Mood</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.dailyRecords.map((row) => (
                        <tr key={row.date}>
                          <td>{row.date}</td>
                          <td>{row.flow}</td>
                          <td>
                            {row.symptoms.length > 0
                              ? row.symptoms.map((s) => s.replace(/_/g, ' ')).join(', ')
                              : row.symptomFree
                              ? 'Symptom-free'
                              : 'None recorded'}
                          </td>
                          <td>{row.mood || 'Not recorded'}</td>
                          <td>{row.notes || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="report-card">
              <h2 className="report-section-title">Personal Notes</h2>
              {report.personalNotes.cycleNotes.length === 0 &&
              report.personalNotes.dailyLogNotes.length === 0 ? (
                <p className="report-muted">No personal notes recorded in this period.</p>
              ) : (
                <ul className="report-list">
                  {report.personalNotes.cycleNotes.map((n, i) => (
                    <li key={`c-${i}`}>
                      <strong>Cycle ({n.date}):</strong> {n.note}
                    </li>
                  ))}
                  {report.personalNotes.dailyLogNotes.map((n, i) => (
                    <li key={`d-${i}`}>
                      <strong>Log ({n.date}):</strong> {n.note}
                    </li>
                  ))}
                </ul>
              )}

              <p className="report-disclaimer">{report.disclaimer}</p>
            </section>
          </>
        )}
        </div>
      </div>
      <Footer />
    </>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/Footer.css';

export default function Footer() {
  const { isAuthenticated } = useAuth();

  return (
    <footer className="cw-footer">
      <div className="cw-footer-inner">
        <div className="cw-footer-brand-col">
          <Link to={isAuthenticated ? '/dashboard' : '/'} className="cw-footer-brand">
            <span className="cw-footer-logo" aria-hidden="true">
              <svg viewBox="0 0 28 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M14 2.5C11.4 7.5 11.4 13.8 14 18.5C16.6 13.8 16.6 7.5 14 2.5Z" fill="#F8DCD5" stroke="#D9A6A8" strokeWidth="1.3" strokeLinejoin="round" />
                <path d="M14 18.5C9.2 17.6 5.8 13.5 5 8.2C9 9 12.1 12.6 14 18.5Z" fill="#FFF1EF" stroke="#D9A6A8" strokeWidth="1.3" strokeLinejoin="round" />
                <path d="M14 18.5C18.8 17.6 22.2 13.5 23 8.2C19 9 15.9 12.6 14 18.5Z" fill="#FFF1EF" stroke="#D9A6A8" strokeWidth="1.3" strokeLinejoin="round" />
                <path d="M14 18.5C10.2 19.7 5.5 19 2.8 15.8C6.6 15 10.5 16.2 14 18.5Z" fill="#E5EDE3" stroke="#85A187" strokeWidth="1.15" strokeLinejoin="round" />
                <path d="M14 18.5C17.8 19.7 22.5 19 25.2 15.8C21.4 15 17.5 16.2 14 18.5Z" fill="#E5EDE3" stroke="#85A187" strokeWidth="1.15" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="cw-footer-wordmark">CycleWell</span>
          </Link>
          <p className="cw-footer-tagline">
            A calm, inclusive companion for understanding your menstrual cycle, daily symptoms, and everyday wellbeing.
          </p>
        </div>

        <nav className="cw-footer-links" aria-label="Footer navigation">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard">Home</Link>
              <Link to="/cycles">Cycles</Link>
              <Link to="/daily-log">Daily Log</Link>
              <Link to="/wellness-guidance">Wellness</Link>
              <Link to="/conditions">Health Preferences</Link>
              <Link to="/health-education">Health Education</Link>
              <Link to="/doctor-reports">Doctor Reports</Link>
            </>
          ) : (
            <>
              <Link to="/">Home</Link>
              <a href="/#about">About</a>
              <a href="/#features">Features</a>
              <Link to="/login">Sign In</Link>
              <Link to="/register">Get Started</Link>
            </>
          )}
        </nav>

        <div className="cw-footer-bottom">
          <p className="cw-footer-disclaimer">
            CycleWell provides self-reported cycle tracking and general educational wellness information only. It does not diagnose medical conditions or replace advice from a qualified healthcare professional.
          </p>
          <p className="cw-footer-copy">
            &copy; {new Date().getFullYear()} CycleWell. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

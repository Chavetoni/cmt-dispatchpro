import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { PasswordAuthProvider } from '@/contexts/PasswordAuthContext';
import { GoogleAuthProvider } from '@/contexts/GoogleAuthContext';
import { ProjectsProvider } from '@/contexts/ProjectsContext';
import { ToastProvider } from '@/contexts/ToastContext';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ThemeProvider>
      <ToastProvider>
        <PasswordAuthProvider>
          <GoogleAuthProvider>
            <ProjectsProvider>
              <App />
            </ProjectsProvider>
          </GoogleAuthProvider>
        </PasswordAuthProvider>
      </ToastProvider>
    </ThemeProvider>
  </React.StrictMode>
);

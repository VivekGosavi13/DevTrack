import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: '#111827',
              color: '#F8FAFC',
              fontSize: '13px',
              borderRadius: '8px',
              padding: '10px 14px',
              boxShadow: '0 12px 32px -12px rgba(15, 23, 42, 0.4)',
            },
            success: { iconTheme: { primary: '#16A34A', secondary: '#F8FAFC' } },
            error: { iconTheme: { primary: '#DC2626', secondary: '#F8FAFC' } },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);

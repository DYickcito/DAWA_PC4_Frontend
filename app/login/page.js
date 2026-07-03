"use client";

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { authAPI } from '../../lib/api.js';
import { setCookie } from '../../lib/cookies.js';
import styles from '../auth.module.css';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sessionExpiredMsg, setSessionExpiredMsg] = useState(false);

  useEffect(() => {
    if (searchParams.get('expired') === 'true') {
      setSessionExpiredMsg(true);
    }
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!email || !password) {
      setError('Por favor, ingresa todos los campos.');
      setLoading(false);
      return;
    }

    try {
      const response = await authAPI.login(email, password);
      
      // Guardar token y datos básicos del usuario en cookies para acceso del Middleware y Cliente
      setCookie('token', response.token, 1); // 1 día
      setCookie('user', JSON.stringify(response.user), 1);

      // Redirigir al panel de control
      router.push('/dashboard');
    } catch (err) {
      setError(err.message || 'Error al iniciar sesión. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.logoArea}>
        <span className={styles.logoDot}></span>
        <span>HelpDesk</span>
      </div>
      
      <h1 className={styles.title}>Bienvenido</h1>
      <p className={styles.subtitle}>Inicia sesión para dar seguimiento a tus incidencias</p>

      {sessionExpiredMsg && (
        <div className={`${styles.alert} ${styles.alertError}`} style={{ marginBottom: '1rem', color: '#0288d1', backgroundColor: 'var(--color-info-bg)', borderColor: 'rgba(2, 136, 209, 0.1)' }}>
          <span>ℹ️ Tu sesión ha expirado. Por favor, inicia sesión.</span>
        </div>
      )}

      {error && (
        <div className={`${styles.alert} ${styles.alertError}`} style={{ marginBottom: '1rem' }}>
          <span>⚠️ {error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.formGroup}>
          <label htmlFor="email" className={styles.label}>Correo Electrónico</label>
          <input
            id="email"
            type="email"
            placeholder="ejemplo@helpdesk.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={styles.input}
            required
          />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="password" className={styles.label}>Contraseña</label>
          <input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={styles.input}
            required
          />
        </div>

        <button type="submit" disabled={loading} className={styles.btnSubmit}>
          {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
        </button>
      </form>

      <p className={styles.footerText}>
        ¿No tienes una cuenta?{' '}
        <Link href="/register" className={styles.link}>
          Regístrate aquí
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className={styles.wrapper}>
      <Suspense fallback={<div className={styles.card}>Cargando...</div>}>
        <LoginFormContent />
      </Suspense>
    </div>
  );
}

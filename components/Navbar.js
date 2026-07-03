"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getCookie, removeCookie } from '../lib/cookies.js';
import styles from './Navbar.module.css';

export default function Navbar() {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userCookie = getCookie('user');
    if (userCookie) {
      try {
        setUser(JSON.parse(userCookie));
      } catch (e) {
        console.error('Error al decodificar usuario de cookie:', e);
      }
    }
  }, []);

  const handleLogout = () => {
    removeCookie('token');
    removeCookie('user');
    router.push('/login');
  };

  const getRoleLabel = (role) => {
    switch (role) {
      case 'admin': return 'Administrador';
      case 'soporte': return 'Soporte';
      case 'cliente': return 'Cliente';
      default: return 'Usuario';
    }
  };

  return (
    <header className={styles.navbar}>
      <div className={styles.container}>
        <div className={styles.left}>
          <Link href="/dashboard" className={styles.logo}>
            <span className={styles.logoDot}></span>
            <span>HelpDesk</span>
          </Link>
        </div>

        {user && (
          <div className={styles.right}>
            <div className={styles.userInfo}>
              <span className={styles.userName}>{user.name}</span>
              <span className={`${styles.roleBadge} ${styles[user.role]}`}>
                {getRoleLabel(user.role)}
              </span>
            </div>
            <button onClick={handleLogout} className={styles.btnLogout}>
              Cerrar Sesión
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

import Link from 'next/link';
import styles from './page.module.css';

export default function Home() {
  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.logo}>
          <span className={styles.logoDot}></span>
          <span>HelpDesk</span>
        </div>
        <nav className={styles.nav}>
          <Link href="/login" className={styles.btnSecondary}>
            Iniciar Sesión
          </Link>
          <Link href="/register" className={styles.btnPrimary}>
            Registrarse
          </Link>
        </nav>
      </header>

      <main className={`${styles.hero} fade-in`}>
        <span className={styles.badge}>Soporte Técnico Simplificado</span>
        <h1 className={styles.title}>
          Resolución rápida y eficiente de incidencias
        </h1>
        <p className={styles.description}>
          Una plataforma premium y minimalista diseñada para optimizar los tiempos de atención, 
          asignación de personal de soporte y el seguimiento detallado de cada caso.
        </p>
        
        <div className={styles.ctaGroup}>
          <Link href="/login" className={`${styles.btnPrimary} ${styles.ctaPrimary}`}>
            Acceder al Panel
          </Link>
          <Link href="/register" className={`${styles.btnSecondary} ${styles.ctaSecondary}`}>
            Crear una Cuenta
          </Link>
        </div>
      </main>

      <section className={styles.grid}>
        <div className={styles.card}>
          <div className={styles.cardIcon}>🎫</div>
          <h2 className={styles.cardTitle}>Tickets de Incidencias</h2>
          <p className={styles.cardDesc}>
            Reporta problemas técnicos y haz seguimiento de forma instantánea. Adjunta prioridad y detalles críticos del caso.
          </p>
        </div>
        <div className={styles.card}>
          <div className={styles.cardIcon}>⚙️</div>
          <h2 className={styles.cardTitle}>Control de Estados y Roles</h2>
          <p className={styles.cardDesc}>
            Clasifica tareas en Abierto, En Proceso, Resuelto o Cerrado. Permisos segmentados para Clientes, Soporte y Administradores.
          </p>
        </div>
        <div className={styles.card}>
          <div className={styles.cardIcon}>⏳</div>
          <h2 className={styles.cardTitle}>Historial de Atención</h2>
          <p className={styles.cardDesc}>
            Auditoría completa de cambios de estado, notas añadidas y asignaciones en tiempo real para mantener la transparencia.
          </p>
        </div>
      </section>

      <footer className={styles.footer}>
        <p>&copy; {new Date().getFullYear()} HelpDesk. Todos los derechos reservados. Diseñado de forma elegante y moderna.</p>
      </footer>
    </div>
  );
}

"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '../../components/Navbar.js';
import { getCookie } from '../../lib/cookies.js';
import { ticketsAPI, usersAPI } from '../../lib/api.js';
import styles from './dashboard.module.css';

export default function DashboardPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [filteredTickets, setFilteredTickets] = useState([]);
  const [users, setUsers] = useState([]); // Para administradores / soporte
  
  // Pestañas (solo para admin): 'tickets' | 'usuarios'
  const [activeTab, setActiveTab] = useState('tickets');
  
  // Filtros
  const [statusFilter, setStatusFilter] = useState('todos');
  const [scopeFilter, setScopeFilter] = useState('todos'); // 'todos' | 'asignados' (para soporte)
  
  // Estados de carga e interfaz
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Estado del Modal de crear ticket
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPriority, setNewPriority] = useState('media');

  // 1. Cargar datos del usuario y tickets iniciales
  useEffect(() => {
    const userCookie = getCookie('user');
    if (!userCookie) {
      router.push('/login');
      return;
    }
    
    try {
      const decodedUser = JSON.parse(userCookie);
      setCurrentUser(decodedUser);
      fetchTickets();

      // Si es admin, cargar la lista de todos los usuarios
      if (decodedUser.role === 'admin' || decodedUser.role === 'soporte') {
        fetchUsers();
      }
    } catch (e) {
      router.push('/login');
    }
  }, []);

  // 2. Filtrar tickets localmente cuando cambien los filtros o los tickets
  useEffect(() => {
    if (!currentUser) return;
    
    let result = [...tickets];

    // Filtro por Estado
    if (statusFilter !== 'todos') {
      result = result.filter((t) => t.status === statusFilter);
    }

    // Filtro de alcance para Soporte (Mis Asignados vs Todos)
    if (currentUser.role === 'soporte' && scopeFilter === 'asignados') {
      result = result.filter((t) => t.supportUserId === currentUser.id);
    }

    setFilteredTickets(result);
  }, [tickets, statusFilter, scopeFilter, currentUser]);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const data = await ticketsAPI.getAll();
      setTickets(data);
    } catch (err) {
      setError(err.message || 'Error al cargar los tickets.');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const data = await usersAPI.getAll();
      setUsers(data);
    } catch (err) {
      console.error('Error al cargar usuarios:', err);
    }
  };

  // Crear Ticket (Solo Clientes)
  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setError('');
    setActionLoading(true);

    if (!newTitle || !newDescription) {
      setError('Por favor completa todos los campos.');
      setActionLoading(false);
      return;
    }

    try {
      await ticketsAPI.create({
        title: newTitle,
        description: newDescription,
        priority: newPriority
      });
      
      setSuccess('¡Ticket creado con éxito!');
      setNewTitle('');
      setNewDescription('');
      setNewPriority('media');
      
      // Cerrar modal y refrescar tickets
      setIsModalOpen(false);
      await fetchTickets();

      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.message || 'No se pudo crear el ticket.');
    } finally {
      setActionLoading(false);
    }
  };

  // Asignar responsable (Admin/Soporte)
  const handleAssignSupport = async (ticketId, supportUserId) => {
    setError('');
    try {
      const payload = { supportUserId: supportUserId || null };
      
      // Si se asigna soporte, pasamos automáticamente el ticket a 'en_proceso' si estaba 'abierto'
      const ticket = tickets.find(t => t.id === ticketId);
      if (ticket && ticket.status === 'abierto' && supportUserId) {
        payload.status = 'en_proceso';
      }

      await ticketsAPI.update(ticketId, payload);
      await fetchTickets();
    } catch (err) {
      setError(err.message || 'Error al asignar el responsable.');
    }
  };

  // Modificar rol de usuario (Solo Admin)
  const handleRoleChange = async (userId, newRole) => {
    setError('');
    try {
      await usersAPI.updateRole(userId, newRole);
      setSuccess('Rol de usuario actualizado.');
      await fetchUsers();
      // Refrescar tickets también porque cambian los nombres/roles en la UI
      await fetchTickets();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el rol.');
    }
  };

  // Obtener estadísticas agregadas (para Admin y Soporte)
  const getStats = () => {
    const total = tickets.length;
    const abiertos = tickets.filter(t => t.status === 'abierto').length;
    const enProceso = tickets.filter(t => t.status === 'en_proceso').length;
    const resueltos = tickets.filter(t => t.status === 'resuelto' || t.status === 'cerrado').length;
    return { total, abiertos, enProceso, resueltos };
  };

  const stats = getStats();
  const supportAgents = users.filter(u => u.role === 'soporte' || u.role === 'admin');

  return (
    <>
      <Navbar />
      
      <main className={`${styles.dashboard} fade-in`}>
        {/* Cabecera del Dashboard */}
        <div className={styles.welcomeSection}>
          <div>
            <h1 className={styles.title}>
              Hola, {currentUser ? currentUser.name : 'Cargando...'}
            </h1>
            <p className={styles.subtitle}>
              {currentUser?.role === 'cliente' 
                ? 'Reporta y haz seguimiento a tus solicitudes de soporte técnico.' 
                : 'Panel de control para la gestión de incidencias de mesa de ayuda.'}
            </p>
          </div>
          
          {currentUser?.role === 'cliente' && (
            <button onClick={() => setIsModalOpen(true)} className={styles.btnAction}>
              <span>+</span> Crear Ticket
            </button>
          )}
        </div>

        {/* Mensajes de Alerta */}
        {error && (
          <div className={styles.alertError} style={{ padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem', border: '1px solid rgba(211,47,47,0.1)', color: 'var(--color-error)', backgroundColor: 'var(--color-error-bg)' }}>
            ⚠️ {error}
          </div>
        )}
        {success && (
          <div className={styles.alertSuccess} style={{ padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem', border: '1px solid rgba(46,125,50,0.1)', color: 'var(--color-success)', backgroundColor: 'var(--color-success-bg)' }}>
            ✅ {success}
          </div>
        )}

        {/* Sección de métricas para Admin y Soporte */}
        {currentUser && currentUser.role !== 'cliente' && (
          <section className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Total Incidencias</div>
              <div className={styles.statValue}>{stats.total}</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Abiertos</div>
              <div className={styles.statValue} style={{ color: 'var(--color-success)' }}>{stats.abiertos}</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>En Proceso</div>
              <div className={styles.statValue} style={{ color: 'var(--color-info)' }}>{stats.enProceso}</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Resueltos / Cerrados</div>
              <div className={styles.statValue} style={{ color: 'var(--text-secondary)' }}>{stats.resueltos}</div>
            </div>
          </section>
        )}

        {/* Pestañas para el Administrador */}
        {currentUser?.role === 'admin' && (
          <div className={styles.tabs}>
            <button 
              className={`${styles.tab} ${activeTab === 'tickets' ? styles.activeTab : ''}`}
              onClick={() => setActiveTab('tickets')}
            >
              Incidencias ({tickets.length})
            </button>
            <button 
              className={`${styles.tab} ${activeTab === 'usuarios' ? styles.activeTab : ''}`}
              onClick={() => setActiveTab('usuarios')}
            >
              Gestión de Usuarios ({users.length})
            </button>
          </div>
        )}

        {/* VISTA 1: LISTADO DE TICKETS */}
        {(currentUser?.role !== 'admin' || activeTab === 'tickets') && (
          <>
            {/* Barra de Filtros */}
            <div className={styles.filterBar}>
              <div className={styles.filtersLeft}>
                <button 
                  className={`${styles.filterBtn} ${statusFilter === 'todos' ? styles.filterBtnActive : ''}`}
                  onClick={() => setStatusFilter('todos')}
                >
                  Todos
                </button>
                <button 
                  className={`${styles.filterBtn} ${statusFilter === 'abierto' ? styles.filterBtnActive : ''}`}
                  onClick={() => setStatusFilter('abierto')}
                >
                  Abiertos
                </button>
                <button 
                  className={`${styles.filterBtn} ${statusFilter === 'en_proceso' ? styles.filterBtnActive : ''}`}
                  onClick={() => setStatusFilter('en_proceso')}
                >
                  En Proceso
                </button>
                <button 
                  className={`${styles.filterBtn} ${statusFilter === 'resuelto' ? styles.filterBtnActive : ''}`}
                  onClick={() => setStatusFilter('resuelto')}
                >
                  Resueltos
                </button>
                <button 
                  className={`${styles.filterBtn} ${statusFilter === 'cerrado' ? styles.filterBtnActive : ''}`}
                  onClick={() => setStatusFilter('cerrado')}
                >
                  Cerrados
                </button>
              </div>

              {/* Filtro extra solo para Soporte */}
              {currentUser?.role === 'soporte' && (
                <div>
                  <select 
                    value={scopeFilter} 
                    onChange={(e) => setScopeFilter(e.target.value)}
                    className={styles.selectAssign}
                  >
                    <option value="todos">Todos los tickets</option>
                    <option value="asignados">Asignados a mí</option>
                  </select>
                </div>
              )}
            </div>

            {/* Listado Principal de Tickets */}
            {loading ? (
              <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-secondary)' }}>
                Cargando incidencias...
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className={styles.noTickets}>
                <div className={styles.noTicketsTitle}>No se encontraron tickets</div>
                <p className={styles.noTicketsDesc}>
                  {statusFilter === 'todos' 
                    ? 'No hay incidencias registradas en este momento.' 
                    : `No hay incidencias en estado "${statusFilter.toUpperCase()}".`}
                </p>
              </div>
            ) : (
              <div className={styles.ticketsList}>
                {filteredTickets.map((ticket) => (
                  <div 
                    key={ticket.id} 
                    className={styles.ticketCard}
                    onClick={() => router.push(`/tickets/${ticket.id}`)}
                  >
                    <div className={styles.ticketMain}>
                      <div className={styles.ticketHeader}>
                        <span className={`${styles.badge} ${styles['status_' + ticket.status]}`}>
                          {ticket.status.replace('_', ' ')}
                        </span>
                        <span className={`${styles.badge} ${styles['priority_' + ticket.priority]}`}>
                          Prioridad {ticket.priority}
                        </span>
                        <h2 className={styles.ticketTitle}>{ticket.title}</h2>
                      </div>
                      
                      <div className={styles.ticketMeta}>
                        <div className={styles.metaItem}>
                          <strong>ID:</strong> {ticket.id}
                        </div>
                        <div className={styles.metaItem}>
                          <strong>Cliente:</strong> {ticket.clientName}
                        </div>
                        <div className={styles.metaItem}>
                          <strong>Responsable:</strong> {ticket.supportName}
                        </div>
                        <div className={styles.metaItem}>
                          <strong>Actualizado:</strong> {new Date(ticket.updatedAt).toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>

                    {/* Asignación rápida solo para Administradores / Soporte */}
                    {currentUser && currentUser.role !== 'cliente' && (
                      <div 
                        className={styles.assignSection}
                        onClick={(e) => e.stopPropagation()} // Evita redirigir al detalle al hacer clic en el select
                      >
                        <label htmlFor={`assign-${ticket.id}`} style={{ display: 'none' }}>Asignar Responsable</label>
                        <select
                          id={`assign-${ticket.id}`}
                          value={ticket.supportUserId || ''}
                          onChange={(e) => handleAssignSupport(ticket.id, e.target.value)}
                          className={styles.selectAssign}
                        >
                          <option value="">-- Sin Asignar --</option>
                          {supportAgents.map((agent) => (
                            <option key={agent.id} value={agent.id}>
                              {agent.name} ({agent.role === 'admin' ? 'Admin' : 'Soporte'})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* VISTA 2: GESTIÓN DE USUARIOS (SOLO ADMIN) */}
        {currentUser?.role === 'admin' && activeTab === 'usuarios' && (
          <section className={styles.usersTableContainer}>
            <table className={styles.usersTable}>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo Electrónico</th>
                  <th>ID de Usuario</th>
                  <th>Rol / Permisos</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.name}</strong> {u.id === currentUser.id && '(Tú)'}</td>
                    <td>{u.email}</td>
                    <td><code>{u.id}</code></td>
                    <td>
                      <label htmlFor={`role-${u.id}`} style={{ display: 'none' }}>Cambiar Rol</label>
                      <select
                        id={`role-${u.id}`}
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        disabled={u.id === currentUser.id} // El admin no puede quitarse a sí mismo
                        className={styles.roleSelect}
                      >
                        <option value="cliente">Cliente</option>
                        <option value="soporte">Soporte Técnico</option>
                        <option value="admin">Administrador</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

      </main>

      {/* MODAL PARA CREAR TICKETS (SOLO CLIENTE) */}
      {isModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>Reportar Nueva Incidencia</h2>
              <button onClick={() => setIsModalOpen(false)} className={styles.btnCloseModal} aria-label="Cerrar modal">
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className={styles.form} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label htmlFor="ticket-title" style={{ fontSize: '0.85rem', fontWeight: 600 }}>Asunto / Título</label>
                <input
                  id="ticket-title"
                  type="text"
                  placeholder="Ej. Problema con inicio de sesión en plataforma"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  style={{ padding: '0.6rem 0.8rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label htmlFor="ticket-desc" style={{ fontSize: '0.85rem', fontWeight: 600 }}>Descripción Detallada</label>
                <textarea
                  id="ticket-desc"
                  placeholder="Describe el problema que estás experimentando y los pasos para reproducirlo..."
                  rows={4}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  style={{ padding: '0.6rem 0.8rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', resize: 'vertical', fontFamily: 'inherit' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label htmlFor="ticket-priority" style={{ fontSize: '0.85rem', fontWeight: 600 }}>Prioridad</label>
                <select
                  id="ticket-priority"
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value)}
                  style={{ padding: '0.6rem 0.8rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', cursor: 'pointer' }}
                >
                  <option value="baja">Baja (Consultas o mejoras)</option>
                  <option value="media">Media (Afecta operaciones cotidianas)</option>
                  <option value="alta">Alta (Bloqueo crítico de negocio)</option>
                </select>
              </div>

              <button 
                type="submit" 
                disabled={actionLoading} 
                className={styles.btnAction}
                style={{ justifyContent: 'center', marginTop: '0.5rem', padding: '0.75rem' }}
              >
                {actionLoading ? 'Creando...' : 'Enviar Reporte'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

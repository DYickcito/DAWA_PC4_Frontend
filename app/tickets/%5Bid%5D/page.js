"use client";

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../../components/Navbar.js';
import { getCookie } from '../../../lib/cookies.js';
import { ticketsAPI, usersAPI } from '../../../lib/api.js';
import styles from './ticket.module.css';

export default function TicketDetailPage() {
  const router = useRouter();
  const { id } = useParams();
  
  const [currentUser, setCurrentUser] = useState(null);
  const [ticket, setTicket] = useState(null);
  const [users, setUsers] = useState([]); // Soporte y Admins
  
  // Estados de carga e interfaz
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Formulario de comentario
  const [commentText, setCommentText] = useState('');

  // 1. Verificar autenticación y cargar información
  useEffect(() => {
    const userCookie = getCookie('user');
    if (!userCookie) {
      router.push('/login');
      return;
    }
    
    try {
      const decodedUser = JSON.parse(userCookie);
      setCurrentUser(decodedUser);
      loadTicketDetails(decodedUser);
    } catch (e) {
      router.push('/login');
    }
  }, [id]);

  const loadTicketDetails = async (user) => {
    try {
      setLoading(true);
      const data = await ticketsAPI.getById(id);
      setTicket(data);
      
      // Si el usuario es de soporte o administrador, cargar el listado de agentes
      if (user.role === 'admin' || user.role === 'soporte') {
        const usersList = await usersAPI.getAll();
        setUsers(usersList);
      }
    } catch (err) {
      setError(err.message || 'Error al cargar el detalle de la incidencia.');
    } finally {
      setLoading(false);
    }
  };

  const refreshTicket = async () => {
    try {
      const data = await ticketsAPI.getById(id);
      setTicket(data);
    } catch (err) {
      console.error('Error al refrescar ticket:', err);
    }
  };

  // Agregar Comentario
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    
    setError('');
    setActionLoading(true);

    try {
      await ticketsAPI.update(id, { comment: commentText.trim() });
      setCommentText('');
      setSuccess('Comentario agregado.');
      await refreshTicket();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'No se pudo agregar el comentario.');
    } finally {
      setActionLoading(false);
    }
  };

  // Cambiar Estado (Soporte / Admin)
  const handleStatusChange = async (status) => {
    setError('');
    try {
      await ticketsAPI.update(id, { status });
      setSuccess(`Estado actualizado a ${status.toUpperCase()}.`);
      await refreshTicket();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Error al actualizar el estado.');
    }
  };

  // Cambiar Prioridad (Soporte / Admin)
  const handlePriorityChange = async (priority) => {
    setError('');
    try {
      await ticketsAPI.update(id, { priority });
      setSuccess(`Prioridad actualizada a ${priority.toUpperCase()}.`);
      await refreshTicket();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Error al cambiar la prioridad.');
    }
  };

  // Asignar Responsable (Soporte / Admin)
  const handleAssignSupport = async (supportUserId) => {
    setError('');
    try {
      const payload = { supportUserId: supportUserId || null };
      
      // Si se asigna y el estado está en 'abierto', pasarlo automáticamente a 'en_proceso'
      if (ticket && ticket.status === 'abierto' && supportUserId) {
        payload.status = 'en_proceso';
      }

      await ticketsAPI.update(id, payload);
      setSuccess('Responsable de soporte actualizado.');
      await refreshTicket();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Error al asignar soporte.');
    }
  };

  // Cliente resuelve o cierra su ticket
  const handleClientAction = async (status) => {
    setError('');
    try {
      await ticketsAPI.update(id, { status, comment: `El cliente marcó la incidencia como "${status.toUpperCase()}".` });
      setSuccess(`Has marcado la incidencia como "${status.toUpperCase()}".`);
      await refreshTicket();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el ticket.');
    }
  };

  const getRoleLabel = (role) => {
    switch (role) {
      case 'admin': return 'Admin';
      case 'soporte': return 'Soporte';
      case 'cliente': return 'Cliente';
      default: return 'Usuario';
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className={styles.container}>
          <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-secondary)' }}>
            Cargando detalles de la incidencia...
          </div>
        </div>
      </>
    );
  }

  if (error && !ticket) {
    return (
      <>
        <Navbar />
        <div className={styles.container}>
          <Link href="/dashboard" className={styles.backLink}>
            &larr; Volver al Dashboard
          </Link>
          <div className={styles.sidebarCard} style={{ borderColor: 'var(--color-error)' }}>
            <h2 style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }}>Ocurrió un error</h2>
            <p>{error}</p>
          </div>
        </div>
      </>
    );
  }

  const supportAgents = users.filter(u => u.role === 'soporte' || u.role === 'admin');

  return (
    <>
      <Navbar />
      
      <main className={`${styles.container} fade-in`}>
        {/* Enlace para volver */}
        <Link href="/dashboard" className={styles.backLink}>
          &larr; Volver al Dashboard
        </Link>

        {/* Notificaciones */}
        {error && (
          <div className={styles.sidebarCard} style={{ padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem', border: '1px solid rgba(211,47,47,0.1)', color: 'var(--color-error)', backgroundColor: 'var(--color-error-bg)' }}>
            ⚠️ {error}
          </div>
        )}
        {success && (
          <div className={styles.sidebarCard} style={{ padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem', border: '1px solid rgba(46,125,50,0.1)', color: 'var(--color-success)', backgroundColor: 'var(--color-success-bg)' }}>
            ✅ {success}
          </div>
        )}

        {/* Cabecera del Ticket */}
        {ticket && (
          <>
            <header className={styles.header}>
              <div className={styles.titleArea}>
                <div>
                  <h1 className={styles.title}>{ticket.title}</h1>
                  <div className={styles.badgeGroup}>
                    <span className={`${styles.roleBadge} ${styles['status_' + ticket.status]}`}>
                      Estado: {ticket.status.replace('_', ' ')}
                    </span>
                    <span className={`${styles.roleBadge} ${styles['priority_' + ticket.priority]}`}>
                      Prioridad {ticket.priority}
                    </span>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      ID: <code>{ticket.id}</code>
                    </span>
                  </div>
                </div>
              </div>
            </header>

            {/* Grid Principal */}
            <div className={styles.mainGrid}>
              
              {/* Columna Izquierda (Historial y Chat) */}
              <div className={styles.leftCol}>
                
                {/* Detalle / Descripción de la Incidencia */}
                <section className={styles.descriptionCard}>
                  <h2 className={styles.cardTitle}>Descripción del Cliente</h2>
                  <p className={styles.descriptionText}>{ticket.description}</p>
                </section>

                {/* Historial de Atención */}
                <section className={styles.timelineCard}>
                  <h2 className={styles.cardTitle}>Historial de Atención y Comentarios</h2>
                  
                  <div className={styles.timelineFeed}>
                    {ticket.history?.map((event) => {
                      // Renderizado diferente si es comentario vs evento del sistema
                      if (event.type === 'comment') {
                        return (
                          <div key={event.id} className={styles.timelineItem}>
                            <div className={styles.commentEvent}>
                              <div className={styles.commentHeader}>
                                <div className={styles.commentAuthorInfo}>
                                  <span className={styles.commentAuthor}>{event.userName}</span>
                                  <span className={`${styles.roleBadge} ${styles[event.userRole]}`}>
                                    {getRoleLabel(event.userRole)}
                                  </span>
                                </div>
                                <span className={styles.commentTime}>
                                  {new Date(event.createdAt).toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              <p className={styles.commentContent}>{event.description}</p>
                            </div>
                          </div>
                        );
                      } else {
                        // Eventos del sistema (cambio estado, asignación responsable, etc.)
                        return (
                          <div key={event.id} className={styles.timelineItem} style={{ paddingLeft: '1.5rem' }}>
                            <div className={styles.systemEvent}>
                              <strong>{event.userName}</strong> ({getRoleLabel(event.userRole)}): {event.description} 
                              <span style={{ marginLeft: '0.75rem', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                {new Date(event.createdAt).toLocaleString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          </div>
                        );
                      }
                    })}
                  </div>

                  {/* Formulario para agregar comentarios (Disponible para todos si no está cerrado) */}
                  {ticket.status !== 'cerrado' ? (
                    <form onSubmit={handleAddComment} className={styles.commentForm}>
                      <label htmlFor="comment-text" style={{ fontSize: '0.9rem', fontWeight: 600 }}>Escribir Comentario o Respuesta</label>
                      <textarea
                        id="comment-text"
                        placeholder="Escribe aquí tu mensaje de soporte o aclaración..."
                        rows={3}
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        className={styles.textarea}
                        required
                      />
                      <button 
                        type="submit" 
                        disabled={actionLoading || !commentText.trim()} 
                        className={styles.btnAction}
                        style={{ alignSelf: 'flex-end', width: 'auto' }}
                      >
                        {actionLoading ? 'Enviando...' : 'Enviar Mensaje'}
                      </button>
                    </form>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '1rem', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                      🔒 Esta incidencia está cerrada. No se pueden añadir más comentarios.
                    </div>
                  )}
                </section>
              </div>

              {/* Columna Derecha (Info de Ticket y Controles de Estado) */}
              <div className={styles.rightCol}>
                
                {/* Panel de Información */}
                <section className={styles.sidebarCard}>
                  <h2 className={styles.cardTitle} style={{ fontSize: '1rem', marginBottom: '1rem' }}>Detalles de la Incidencia</h2>
                  <div className={styles.infoList}>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Reportado por</span>
                      <span className={styles.infoValue}><strong>{ticket.clientName}</strong></span>
                      <span className={styles.infoValue} style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{ticket.clientEmail}</span>
                    </div>

                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Responsable asignado</span>
                      <span className={styles.infoValue}>
                        <strong>{ticket.supportName || 'Sin Asignar'}</strong>
                      </span>
                    </div>

                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Creado el</span>
                      <span className={styles.infoValue}>
                        {new Date(ticket.createdAt).toLocaleString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Última actualización</span>
                      <span className={styles.infoValue}>
                        {new Date(ticket.updatedAt).toLocaleString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                </section>

                {/* Panel de Controles / Acciones */}
                {currentUser && (
                  <section className={styles.sidebarCard}>
                    <h2 className={styles.cardTitle} style={{ fontSize: '1rem', marginBottom: '1.25rem' }}>Acciones y Control</h2>
                    
                    {/* Controles de Soporte y Administrador */}
                    {currentUser.role !== 'cliente' ? (
                      <div className={styles.controlForm}>
                        <div className={styles.formGroup}>
                          <label htmlFor="select-status" className={styles.label}>Actualizar Estado</label>
                          <select
                            id="select-status"
                            value={ticket.status}
                            onChange={(e) => handleStatusChange(e.target.value)}
                            className={styles.select}
                          >
                            <option value="abierto">Abierto</option>
                            <option value="en_proceso">En Proceso</option>
                            <option value="resuelto">Resuelto</option>
                            <option value="cerrado">Cerrado</option>
                          </select>
                        </div>

                        <div className={styles.formGroup}>
                          <label htmlFor="select-priority" className={styles.label}>Cambiar Prioridad</label>
                          <select
                            id="select-priority"
                            value={ticket.priority}
                            onChange={(e) => handlePriorityChange(e.target.value)}
                            className={styles.select}
                          >
                            <option value="baja">Baja</option>
                            <option value="media">Media</option>
                            <option value="alta">Alta</option>
                          </select>
                        </div>

                        {/* Asignación de Soporte */}
                        <div className={styles.formGroup}>
                          <label htmlFor="select-support" className={styles.label}>Reasignar Responsable</label>
                          <select
                            id="select-support"
                            value={ticket.supportUserId || ''}
                            onChange={(e) => handleAssignSupport(e.target.value)}
                            className={styles.select}
                          >
                            <option value="">-- Sin Asignar --</option>
                            {supportAgents.map((agent) => (
                              <option key={agent.id} value={agent.id}>
                                {agent.name} ({agent.role === 'admin' ? 'Admin' : 'Soporte'})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ) : (
                      /* Controles del Cliente */
                      <div>
                        {ticket.status !== 'cerrado' && ticket.status !== 'resuelto' ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                              Si tu problema técnico fue solucionado, por favor resuélvelo o ciérralo.
                            </p>
                            <button 
                              onClick={() => handleClientAction('resuelto')}
                              className={styles.btnAction}
                            >
                              Marcar como Resuelto
                            </button>
                            <button 
                              onClick={() => handleClientAction('cerrado')}
                              className={styles.btnSecondaryAction}
                              style={{ marginTop: 0 }}
                            >
                              Cerrar Ticket
                            </button>
                          </div>
                        ) : (
                          <div style={{ textAlign: 'center', padding: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 500 }}>
                            No hay acciones pendientes. El ticket está {ticket.status}.
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                )}

              </div>

            </div>
          </>
        )}
      </main>
    </>
  );
}

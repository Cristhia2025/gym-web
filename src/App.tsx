import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import './App.css'

type Trainer = {
  trainerId: number
  name: string
  email: string
  specialty: string
}

type GymClass = {
  idGymClass: number
  name: string
  capacity: number
  trainerId: number
  trainerName: string
}

type ResourceState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T }

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    })
  } catch {
    throw new Error('No se pudo conectar con la API. Comprueba que gym-api esté en ejecución.')
  }

  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message =
      typeof body === 'object' &&
      body !== null &&
      'error' in body &&
      typeof body.error === 'string'
        ? body.error
        : 'No se pudo completar la solicitud.'
    throw new Error(message)
  }

  return body as T
}

function useResource<T>(path: string): ResourceState<T> {
  const [state, setState] = useState<ResourceState<T>>({ status: 'loading' })

  useEffect(() => {
    let active = true
    request<T>(path)
      .then((data) => {
        if (active) setState({ status: 'success', data })
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            status: 'error',
            message: error instanceof Error ? error.message : 'Ocurrió un error inesperado.',
          })
        }
      })

    return () => {
      active = false
    }
  }, [path])

  return state
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/classes" aria-label="Pulso, inicio">
          <span className="brand-mark" aria-hidden="true">P</span>
          <span>PULSO<span className="brand-period">.</span></span>
        </a>
        <nav className="main-nav" aria-label="Navegación principal">
          <a href="/classes" className={window.location.pathname.startsWith('/classes') ? 'active' : ''}>
            Clases
          </a>
          <a href="/trainers" className={window.location.pathname.startsWith('/trainers') ? 'active' : ''}>
            Entrenadores
          </a>
        </nav>
        <span className="topbar-note"><span className="status-dot" /> Tu espacio para moverte</span>
      </header>
      <main>{children}</main>
      <footer className="footer">
        <span>PULSO<span className="brand-period">.</span> / FITNESS CLUB</span>
        <span>Entrena a tu ritmo.</span>
      </footer>
    </div>
  )
}

function PageIntro({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: ReactNode
  description: string
  action?: ReactNode
}) {
  return (
    <div className="page-intro">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page-description">{description}</p>
      </div>
      {action}
    </div>
  )
}

function MessagePanel({
  children,
  error = false,
}: {
  children: ReactNode
  error?: boolean
}) {
  return <div className={`message-panel${error ? ' error' : ''}`} role={error ? 'alert' : 'status'}>{children}</div>
}

function ClassesPage() {
  const classes = useResource<GymClass[]>('/classes')
  const [search, setSearch] = useState('')
  const filteredClasses =
    classes.status === 'success'
      ? classes.data.filter((gymClass) =>
          gymClass.name.toLocaleLowerCase('es').includes(search.trim().toLocaleLowerCase('es')),
        )
      : []

  return (
    <Shell>
      <section className="content">
        <PageIntro
          eyebrow="TU AGENDA DE ENTRENAMIENTO"
          title={<>Encuentra tu<br /><span className="title-accent">próxima clase.</span></>}
          description="Sesiones para todos los niveles, dirigidas por entrenadores que te impulsan."
          action={<a className="button button-primary" href="/classes/new"><span aria-hidden="true">＋</span> Nueva clase</a>}
        />

        <div className="list-toolbar">
          <div className="class-count" aria-live="polite">
            {classes.status === 'success'
              ? <><strong>{filteredClasses.length}</strong> {filteredClasses.length === 1 ? 'clase' : 'clases'}</>
              : 'Clases'}
          </div>
          <label className="search-box">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.5 4.5" />
            </svg>
            <span className="visually-hidden">Buscar clase por nombre</span>
            <input
              type="search"
              placeholder="Buscar por nombre..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>

        {classes.status === 'loading' && <MessagePanel>Cargando clases...</MessagePanel>}
        {classes.status === 'error' && <MessagePanel error>{classes.message}</MessagePanel>}
        {classes.status === 'success' && filteredClasses.length === 0 && (
          <MessagePanel>
            {search ? 'No encontramos clases con ese nombre.' : 'Todavía no hay clases. Crea la primera para empezar.'}
          </MessagePanel>
        )}
        {classes.status === 'success' && filteredClasses.length > 0 && (
          <div className="class-grid">
            {filteredClasses.map((gymClass, index) => (
              <article className="class-card" key={gymClass.idGymClass}>
                <div className={`card-art card-art-${index % 3}`}>
                  <span className="class-number">SESIÓN / {String(index + 1).padStart(2, '0')}</span>
                  <span className="art-shape" aria-hidden="true">{index % 3 === 1 ? '◒' : '✳'}</span>
                  <span className="capacity-badge">{gymClass.capacity} plazas</span>
                </div>
                <div className="class-card-body">
                  <h2>{gymClass.name}</h2>
                  <div className="card-details">
                    <span className="trainer-avatar" aria-hidden="true">
                      {gymClass.trainerName.trim().charAt(0).toLocaleUpperCase('es')}
                    </span>
                    <span className="trainer-label">Con <strong>{gymClass.trainerName}</strong></span>
                    <span className="detail-capacity">{gymClass.capacity} cupos</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </Shell>
  )
}

function ClassFormPage() {
  const trainers = useResource<Trainer[]>('/trainers')
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [capacity, setCapacity] = useState('')
  const [trainerId, setTrainerId] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function saveClass() {
    try {
      await request<GymClass>('/classes', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          capacity: Number(capacity),
          trainerId: Number(trainerId),
        }),
      })
      navigate('/classes')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'No se pudo crear la clase.')
      setSaving(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSaving(true)
    void saveClass()
  }

  return (
    <Shell>
      <section className="content form-content">
        <a className="back-link" href="/classes">← Volver a clases</a>
        <PageIntro
          eyebrow="AMPLÍA TU AGENDA"
          title={<>Crea una <span className="title-accent">clase.</span></>}
          description="Completa los detalles para añadir una nueva sesión al calendario."
        />
        <form className="form-card" onSubmit={handleSubmit}>
          <label className="field">
            <span>Nombre de la clase</span>
            <input
              name="name"
              type="text"
              placeholder="Ej. Yoga al amanecer"
              required
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Cupo máximo</span>
            <input
              name="capacity"
              type="number"
              placeholder="15"
              required
              min={1}
              max={30}
              value={capacity}
              onChange={(event) => setCapacity(event.target.value)}
            />
            <small>El cupo debe estar entre 1 y 30 personas.</small>
          </label>
          <label className="field">
            <span>Entrenador</span>
            {trainers.status === 'loading' && <select disabled><option>Cargando entrenadores...</option></select>}
            {trainers.status === 'error' && <MessagePanel error>{trainers.message}</MessagePanel>}
            {trainers.status === 'success' && (
              <select
                name="trainerId"
                required
                value={trainerId}
                onChange={(event) => setTrainerId(event.target.value)}
              >
                <option value="" disabled>Selecciona un entrenador</option>
                {trainers.data.map((trainer) => (
                  <option value={trainer.trainerId} key={trainer.trainerId}>{trainer.name}</option>
                ))}
              </select>
            )}
            {trainers.status === 'success' && trainers.data.length === 0 && (
              <small>Aún no hay entrenadores. <a href="/trainers/new">Crea uno primero.</a></small>
            )}
          </label>
          {error && <MessagePanel error>{error}</MessagePanel>}
          <div className="form-actions">
            <a className="button button-secondary" href="/classes">Cancelar</a>
            <button
              className="button button-primary"
              type="submit"
              disabled={saving || trainers.status !== 'success' || trainers.data.length === 0}
            >
              {saving ? 'Guardando...' : 'Crear clase'}
            </button>
          </div>
        </form>
      </section>
    </Shell>
  )
}

function TrainersPage() {
  const trainers = useResource<Trainer[]>('/trainers')

  return (
    <Shell>
      <section className="content">
        <PageIntro
          eyebrow="EL EQUIPO PULSO"
          title={<>Conoce a tus<br /><span className="title-accent">entrenadores.</span></>}
          description="Profesionales que hacen de cada entrenamiento una experiencia."
          action={<a className="button button-primary" href="/trainers/new"><span aria-hidden="true">＋</span> Nuevo entrenador</a>}
        />
        {trainers.status === 'loading' && <MessagePanel>Cargando entrenadores...</MessagePanel>}
        {trainers.status === 'error' && <MessagePanel error>{trainers.message}</MessagePanel>}
        {trainers.status === 'success' && trainers.data.length === 0 && (
          <MessagePanel>Todavía no hay entrenadores. Añade el primero para asignarlo a una clase.</MessagePanel>
        )}
        {trainers.status === 'success' && trainers.data.length > 0 && (
          <div className="trainer-grid">
            {trainers.data.map((trainer, index) => (
              <article className="trainer-card" key={trainer.trainerId}>
                <div className={`trainer-art trainer-art-${index % 3}`}>
                  <span className="trainer-avatar trainer-avatar-large" aria-hidden="true">
                    {trainer.name.trim().charAt(0).toLocaleUpperCase('es')}
                  </span>
                  <span className="trainer-index">COACH / {String(index + 1).padStart(2, '0')}</span>
                </div>
                <div className="trainer-card-body">
                  <h2>{trainer.name}</h2>
                  <p className="specialty">{trainer.specialty}</p>
                  <a className="trainer-email" href={`mailto:${trainer.email}`}>{trainer.email}</a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </Shell>
  )
}

function TrainerFormPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function saveTrainer() {
    try {
      await request<Trainer>('/trainers', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          specialty,
        }),
      })
      navigate('/trainers')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'No se pudo crear el entrenador.')
      setSaving(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSaving(true)
    void saveTrainer()
  }

  return (
    <Shell>
      <section className="content form-content">
        <a className="back-link" href="/trainers">← Volver a entrenadores</a>
        <PageIntro
          eyebrow="CRECE EL EQUIPO"
          title={<>Añade un <span className="title-accent">entrenador.</span></>}
          description="Registra sus datos para poder asignarlo a las clases."
        />
        <form className="form-card" onSubmit={handleSubmit}>
          <label className="field">
            <span>Nombre completo</span>
            <input
              name="name"
              type="text"
              placeholder="Ej. Alex Rivera"
              required
              minLength={3}
              maxLength={255}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <small>Debe tener al menos 3 caracteres.</small>
          </label>
          <label className="field">
            <span>Correo electrónico</span>
            <input
              name="email"
              type="email"
              placeholder="nombre@pulso.com"
              required
              maxLength={255}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Especialidad</span>
            <select
              name="specialty"
              required
              value={specialty}
              onChange={(event) => setSpecialty(event.target.value)}
            >
              <option value="" disabled>Selecciona una especialidad</option>
              <option value="yoga">Yoga</option>
              <option value="spinning">Spinning</option>
              <option value="funcional">Funcional</option>
            </select>
          </label>
          {error && <MessagePanel error>{error}</MessagePanel>}
          <div className="form-actions">
            <a className="button button-secondary" href="/trainers">Cancelar</a>
            <button className="button button-primary" type="submit" disabled={saving}>
              {saving ? 'Guardando...' : 'Crear entrenador'}
            </button>
          </div>
        </form>
      </section>
    </Shell>
  )
}

function NotFoundPage() {
  return (
    <Shell>
      <section className="content not-found">
        <p className="eyebrow">ERROR / 404</p>
        <h1>Esta página<br /><span className="title-accent">no existe.</span></h1>
        <p className="page-description">Puede que el enlace haya cambiado o que la página ya no esté disponible.</p>
        <a className="button button-primary" href="/classes">Ir a las clases</a>
      </section>
    </Shell>
  )
}

function App() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const path = pathname.replace(/\/+$/, '') || '/'

  useEffect(() => {
    if (path === '/') navigate('/classes', { replace: true })
  }, [navigate, path])

  if (path === '/') {
    return <MessagePanel>Abriendo las clases...</MessagePanel>
  }
  if (path === '/classes') return <ClassesPage />
  if (path === '/classes/new') return <ClassFormPage />
  if (path === '/trainers') return <TrainersPage />
  if (path === '/trainers/new') return <TrainerFormPage />
  return <NotFoundPage />
}

export default App

# Force Gym

Aplicación web para la inscripción presencial, membresías, control de entrada, rutinas, entrenadores y CRM de Force Gym.

## Desarrollo local

El monorepo utiliza Bun, Turborepo, React, Vite, Hono, Supabase y shadcn/ui.

```bash
bun install
bun run dev
```

El frontend está en [http://localhost:5173](http://localhost:5173) y la API en [http://localhost:3000](http://localhost:3000). Vite redirige las peticiones a `/api` al backend en desarrollo.

### Variables de entorno

Copia los archivos `.env.example` de cada aplicación a `apps/backend/.env` y `apps/web/.env.local`. Utiliza las claves del proyecto [gym](https://supabase.com/dashboard/project/umeocgxnyttiosntfdhh).

- El frontend utiliza la URL y la clave publicable de Supabase.
- El backend utiliza la URL, la clave publicable y la clave secreta. Esta última permite crear y vincular cuentas por invitación.
- En Supabase Auth, configura el Site URL con la URL del frontend y autoriza la ruta `/crear-contrasena` como Redirect URL.
- Deshabilita el registro público de Auth si el proyecto todavía lo permite. El personal crea las cuentas por invitación.
- Configura un [servidor SMTP personalizado](https://supabase.com/docs/guides/auth/auth-smtp) para entregar invitaciones y recuperaciones de contraseña a correos externos a la organización.

Para preparar una instalación nueva, desde `apps/backend` ejecuta una sola vez el siguiente comando con el correo del propietario. Envía una invitación y vincula la cuenta con el rol administrador.

```bash
bun run bootstrap:admin propietario@example.com Nombre
```

## Estructura

| Directorio | Función |
| --- | --- |
| `apps/web/src/pages` | Pantallas de visitantes, miembros, entrenadores y personal. |
| `apps/web/src/routes` | Rutas y acceso por rol. |
| `apps/web/src/components/shared` | Filtros, formularios, estados, historial y tarjetas reutilizables. |
| `apps/web/src/services` | Comunicación con la API. |
| `apps/backend/src/routes` | Rutas Hono. |
| `apps/backend/src/controllers` | Controladores HTTP. |
| `apps/backend/src/services` | Operaciones del negocio. |
| `apps/backend/src/repositories` | Consultas y acceso a Supabase. |
| `apps/backend/src/schemas` | Validación de datos con Zod. |
| `apps/backend/src/middlewares` | Autenticación y permisos. |
| `packages/ui` | Componentes shadcn/ui compartidos y tema Force Gym. |
| `supabase/migrations` | Esquema, políticas RLS, vistas y funciones transaccionales. |
| `supabase/tests` | Pruebas SQL con transacción revertida. |

## Listas reutilizables

`FilterLayout<T>` admite cualquier recurso paginado de la API o un cargador personalizado. Genera los controles a partir de `filters`, aplica `fixedFilters` para acotar el contexto y admite una presentación en lista, cuadrícula o tabla.

Los filtros disponen de búsqueda, texto, fecha, número y selección. Los cambios de filtro reinician la paginación y cancelan la consulta anterior. La lista solicita más registros al llegar al final del área de scroll, con un botón de carga manual y recuperación de errores.

```tsx
<FilterLayout<Member>
  title="Clientes"
  resource="miembros"
  filters={[
    { key: "q", type: "search", label: "Buscar persona" },
    { key: "estado", type: "select", label: "Membresía", options: statusOptions },
  ]}
  getKey={(member) => member.id}
  columns={[
    { key: "nombre", header: "Nombre", cell: (member) => member.nombre_completo },
    { key: "codigo", header: "Código", cell: (member) => member.codigo },
  ]}
/>
```

Para agregar componentes oficiales al monorepo, utiliza el CLI de shadcn desde la raíz.

```bash
bunx --bun shadcn@latest add nombre-del-componente -c apps/web
```

## Reglas de negocio y seguridad

- Se validan los tokens de Supabase Auth y los roles activos en Hono. Las consultas se ejecutan con el token del usuario y las políticas RLS se aplican en PostgreSQL.
- Los cobros, registros de entrada, congelamientos, cierres y rutinas emplean operaciones transaccionales. El cobro tiene un identificador de solicitud para evitar registros duplicados al reintentar.
- Los vencimientos se calculan con fechas de Costa Rica. El día de vencimiento es el primer día sin acceso.
- Las membresías mensuales, de parejas y de grupo tienen una duración inicial de 30 días. Se consideran próximas a vencer durante los últimos cinco días.
- Cada renovación empieza cuando vence el último período pagado de sus integrantes. El plan compartido espera a todos y conserva su duración completa. Durante la espera, solo puede ingresar quien tenga cobertura vigente. Los días de cierre y congelamiento que coinciden se computan una vez.
- El segundo apellido es obligatorio según el borrador del planeamiento. Los datos físicos se guardan por separado con permisos de lectura restringidos al miembro y su entrenador.

Revisa el [planeamiento](docs/planning.md) para los requisitos RF01–RF35.

## Verificación

```bash
bun run typecheck
bun run lint
bun run build
```

El archivo `supabase/tests/gym_transaction_and_rls.sql` verifica roles, aislamiento de datos, estado de membresías compartidas, cobros idempotentes y control de acceso. Los datos de la prueba se revierten al terminar.

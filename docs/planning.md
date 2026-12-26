# Force Gym: requisitos y planeamiento

Borrador · 22 de diciembre de 2026

## Objetivo

Sitio web adaptable a celular y computadora para Force Gym que atraiga inscripciones, permita a los miembros consultar rutinas, membresía y entrenadores, y dé al personal un CRM con control de entrada.

## Usuarios

| Usuario | Qué puede hacer |
| --- | --- |
| Visitante | Ver el inicio, planes y promociones; para inscribirse va al gimnasio |
| Miembro | Gestionar sus rutinas y ver su membresía, historial y entrenadores. La cuenta web es opcional |
| Entrenador | Tener perfil con planes y precios, agregar clientes y crear sus rutinas |
| Empleado | Registrar personas, controlar la entrada, renovar y congelar planes, usar el CRM |
| Guarda (opcional) | Registrar personas, controlar la entrada y renovar planes; no congela |
| Administrador (uno o varios dueños) | Todo lo del empleado, más empleados, planes, precios, promociones y cierre del gimnasio |

## Planes y promociones del gimnasio

| Plan | Precio | Personas |
| --- | --- | --- |
| Mensual | ₡15 000 | 1 |
| Quincenal | ₡10 000 | 1 |
| Semanal | ₡7 000 | 1 |
| Diario | ₡2 500 | 1 |
| Parejas | ₡28 000 en total (₡14 000 c/u) | 2 |
| Grupo | ₡50 000 en total (₡12 500 c/u) | 4 |

## Requisitos funcionales

### Sitio público y cuentas

- RF01: inicio público con planes, promociones activas y explicación de cómo inscribirse.
- RF02: inicio y cierre de sesión, con recuperación de contraseña.

### Registro

- RF03: la persona se registra en el gimnasio con nombre, dos apellidos y teléfono; el correo es opcional.
- RF04: el sistema genera al instante un código único de 6 dígitos.
- RF05: con nombre y código ya se verifica la membresía, sin necesidad de cuenta web.
- RF06: si da su correo, recibe un enlace para crear la contraseña (se propone de un solo uso, con vencimiento y reenvío).

### Membresías y pagos

- RF07: la persona ve estado, vencimiento e historial de membresía y pagos.
- RF08: el pago es en efectivo, SINPE Móvil o tarjeta en el gimnasio; no hay pago en línea.
- RF09: la membresía se activa cuando el personal confirma el pago.
- RF10: los planes de parejas y grupo requieren 2 o 4 personas registradas, buscadas por código, correo o nombre. Se cobra el total, que puede pagar una sola persona sin que las demás estén presentes.
- RF11: en un plan compartido, todos vencen el mismo día y cada uno tiene su código, rutinas e historial.
- RF12: el administrador crea, modifica y desactiva planes y promociones, con título, descripción, precio, imagen, duración y cantidad de personas.
- RF13: un cambio de precio no altera las membresías ya pagadas.

### Entrada y congelamiento

- RF14: el personal busca por código, correo o nombre y ve estado y vencimiento.
- RF15: en el chequeo rápido la persona digita su código. La pantalla solo se abre con sesión de personal.
- RF16: si la membresía está vencida se niega la entrada, sin días de gracia.
- RF17: administradores y empleados congelan y descongelan planes; los días congelados se suman al vencimiento. Un plan compartido se congela para todos.
- RF18: solo el administrador hace el cierre general, por unos días o hasta reabrir. Al reabrir se suman los días cerrados; los congelamientos individuales no cambian.
- Un plan congelado niega la entrada y la pantalla lo indica. Propuesto: anotar quién lo congeló y por qué.

### Rutinas

- RF19: lista de rutinas con nivel, duración y ejercicios.
- RF20: la rutina nueva se crea en una página aparte: título y, por ejercicio, nombre, series, repeticiones y video guía opcional (enlace).
- RF21: solo quien crea una rutina puede modificarla o eliminarla. La del entrenador la ven él y su cliente.

### Entrenadores

- RF22: los miembros buscan entrenadores y ven su perfil, foto, planes y precios.
- RF23: cada entrenador agrega a sus clientes y les crea rutinas.
- RF24: los planes del entrenador se le pagan directamente; el sitio no registra ni cobra esos pagos.
- Propuesto: cada entrenador edita su propio perfil, planes y precios.

### CRM y personal

- RF25: ficha del cliente con datos, código, membresía e historial de pagos y entradas.
- RF26: notas de seguimiento con fecha y autor.
- RF27: filtros por membresía activa, por vencer, vencida y congelada.
- RF28: contacto por WhatsApp o correo desde la ficha.
- RF29: cada dueño tiene su propia cuenta de administrador.
- RF30: el administrador gestiona las cuentas de empleados, entrenadores y, si hay, guardas.
- Propuesto: el personal no cambia precios y queda registrado quién hace cada cobro.

### Horario

- RF31: el administrador puede modificar el horario, incluidos feriados, y el inicio público muestra la versión vigente.
- Horario actual: lunes a viernes de 6:00 a. m. a 9:00 p. m., sábados de 9:00 a. m. a 2:00 p. m. y domingos cerrado.

### Ubicación

- RF32: el inicio muestra un mapa con el punto del gimnasio; al hacer clic abre Google Maps.
- Dirección: Carr. Esparza - Puntarenas, Esparza, Puntarenas, 06201.

### Roles de las cuentas

- RF33: el administrador puede cambiar el rol de una cuenta existente (miembro, empleado, guarda, entrenador o administrador). Siempre debe quedar un administrador activo. El cambio no borra su membresía ni su historial.

### Perfil físico

- RF34: cada miembro con cuenta tiene un perfil con su altura, peso actual e IMC orientativo.
- RF35: registra su peso por fecha y ve el historial y un gráfico de evolución (componente Chart de shadcn). Solo el miembro registra su peso; el entrenador no.
- Propuesto: solo el miembro y su entrenador ven estos datos.

## Requisitos no funcionales

- Diseño adaptable a celular, tableta y computadora.
- Tema claro y oscuro.
- Colores de la marca: carbón, rojo, plateado y blanco.
- Contraseñas cifradas y permisos validados en el servidor.
- Protección de los datos personales.
- Unos 200 miembros y 6 entrenadores, sin límite fijo.

## Arquitectura técnica

| Parte | Tecnología |
| --- | --- |
| Entorno y gestor de paquetes | Bun |
| Backend | Hono |
| Frontend | React y React Router DOM |
| Componentes | shadcn/ui |
| Base de datos | Supabase (PostgreSQL) |

### Estructura del proyecto

La estructura de carpetas es una propuesta.

```
force-gym/
  client/src/
    components/
      ui/          componentes de shadcn
      layout/      encabezado, menú y tema
    pages/         una pantalla por archivo
    routes/        rutas y protección por rol
    services/      llamadas a la API
    hooks/         lógica reutilizable de React
    lib/           utilidades
    types/         tipos de TypeScript
  server/src/
    config/        variables de entorno
    routes/        endpoints de Hono
    controllers/   reciben la solicitud y responden
    services/      reglas del negocio
    repositories/  acceso a datos
    middlewares/   autenticación, roles y errores
    schemas/       validación de entradas
    types/         tipos de TypeScript
```

- El flujo del backend es: ruta, controlador, servicio y repositorio.
- Las páginas no llaman a la API directamente; usan los servicios.
- Los permisos se validan siempre en el servidor.

### Autenticación con Supabase

- Supabase Auth maneja inicio de sesión, contraseñas, recuperación e invitaciones por correo.
- Las personas se guardan en una tabla propia de miembros, con nombre, apellidos, teléfono y código. La cuenta de Auth se enlaza solo si dan su correo.
- La invitación se envía desde Hono. La clave secreta (`sb_secret_...`) vive solo en el servidor; React usa la clave pública (`sb_publishable_...`).
- React envía el token de sesión a Hono, y Hono lo verifica y valida el rol.
- El rol se guarda en `app_metadata` o en una tabla protegida, nunca en `user_metadata`, porque el usuario puede editarlo.
- Activar Row Level Security en las tablas. La clave secreta la omite, así que Hono también debe validar los permisos.
- El código de 6 dígitos no es una contraseña: solo identifica a la persona en el chequeo y en los cobros.

## Modelo de datos

Propuesta inicial de tablas. Todas llevan `id` y fecha de creación.

| Tabla | Campos principales |
| --- | --- |
| usuarios | auth\_id (Supabase), rol, activo |
| miembros | nombre, apellido1, apellido2, telefono, correo (opcional), codigo (único), auth\_id (opcional) |
| planes | titulo, descripcion, precio, duracion\_dias, cantidad\_personas, imagen\_url, es\_promocion, activo |
| membresias | plan\_id, inicio, vence, precio\_cobrado |
| membresia\_miembros | membresia\_id, miembro\_id |
| pagos | membresia\_id, monto, metodo, pagador\_id, registrado\_por, fecha |
| entradas | miembro\_id, fecha\_hora, permitida, motivo, verificado\_por |
| congelamientos | membresia\_id, desde, hasta, motivo, registrado\_por, cierre\_id (opcional) |
| cierres | desde, hasta (vacío mientras siga cerrado), registrado\_por |
| notas\_crm | miembro\_id, texto, autor\_id |
| entrenadores | auth\_id, nombre, especialidad, informacion, foto\_url |
| planes\_entrenador | entrenador\_id, titulo, precio |
| entrenador\_clientes | entrenador\_id, miembro\_id |
| rutinas | titulo, miembro\_id, autor\_id |
| ejercicios | rutina\_id, nombre, series, repeticiones, video\_url (opcional), orden |
| horarios | dias, apertura, cierre, cerrado |
| feriados | fecha, apertura, cierre, cerrado |

### Reglas de los datos

- El estado de la membresía (activa, por vencer, vencida o congelada) se calcula; no se guarda.
- El precio cobrado queda en la membresía, para que un cambio de plan no altere lo ya pagado.
- Una membresía compartida tiene varias filas en `membresia_miembros`, tantas como personas permita el plan.
- El código de 6 dígitos tiene una restricción de unicidad en la base de datos.
- El registro del pago y la activación de la membresía se hacen en una sola transacción.

Para el perfil físico se agrega `altura_cm` en `miembros` y la tabla `mediciones` (miembro\_id, fecha, peso\_kg), con una sola medición por día. Al ser datos personales sensibles, Row Level Security debe limitar quién los lee.

## Estado actual

Hay un diseño con inicio, sesión, contraseña, membresía, rutinas, rutina nueva, directorio y panel de entrenadores, control de entrada, chequeo rápido, CRM y perfil físico, con horario, mapa y roles. Usa datos de ejemplo, no guarda información en una base de datos y todavía no aplica los permisos. El paso siguiente es crear el proyecto base.

## Plan de trabajo

| Fase | Actividades |
| --- | --- |
| 1. Diseño | Revisar y aprobar las pantallas |
| 2. Base | Base de datos, cuentas y permisos |
| 3. Funciones | Registro, membresías, entrada, rutinas, entrenadores y CRM |
| 4. Pruebas | Probar en celular y computadora |
| 5. Lanzamiento | Publicar, cargar datos y capacitar al personal |

## Alcance

La primera versión incluye RF01 a RF35. Para una segunda etapa se proponen los recordatorios de vencimiento, las campañas de promociones y los reportes de renovaciones.

Es un proyecto personal, sin fecha ni presupuesto definidos.

## Pendiente

- Datos y precios de los entrenadores, logo e imágenes.
- Confirmar si el segundo apellido puede ser opcional.

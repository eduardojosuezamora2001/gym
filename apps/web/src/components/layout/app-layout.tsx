import { Link, NavLink, Outlet } from "react-router-dom"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Separator } from "@workspace/ui/components/separator"
import { useAuth } from "@/components/auth-provider"
import { useTheme } from "@/components/theme-provider"
import { supabase } from "@/lib/supabase"
import { cn } from "@workspace/ui/lib/utils"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Dumbbell01Icon,
  Moon02Icon,
  Sun01Icon,
} from "@hugeicons/core-free-icons"
export function AppLayout() {
  const { info, session } = useAuth()
  const { theme, setTheme } = useTheme()
  const role = info?.account.rol
  const staff =
    role === "administrador" || role === "empleado" || role === "guarda"
  const links = [
    { to: "/", label: "Inicio" },
    ...(role === "miembro"
      ? [
          { to: "/membresia", label: "Mi membresía" },
          { to: "/rutinas", label: "Rutinas" },
          { to: "/perfil", label: "Mi perfil" },
          { to: "/entrenadores", label: "Entrenadores" },
        ]
      : []),
    ...(role === "entrenador"
      ? [
          { to: "/entrenador", label: "Mi panel" },
          { to: "/rutinas", label: "Rutinas" },
          { to: "/entrenadores", label: "Directorio" },
        ]
      : []),
    ...(staff
      ? [
          { to: "/entrada", label: "Control de entrada" },
          { to: "/chequeo", label: "Chequeo rápido" },
        ]
      : []),
    ...(role === "administrador" || role === "empleado"
      ? [{ to: "/crm", label: "CRM" }]
      : []),
  ]
  return (
    <div className="min-h-dvh">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-8">
          <Link
            to="/"
            className="flex items-center gap-2 font-heading text-3xl leading-none font-bold uppercase"
            aria-label="Force Gym, inicio"
          >
            <HugeiconsIcon
              icon={Dumbbell01Icon}
              className="size-8 text-primary"
            />
            <span>
              FORCE<span className="text-primary">GYM</span>
            </span>
          </Link>
          <nav
            aria-label="Navegación principal"
            className="order-3 flex w-full flex-wrap items-center gap-x-5 gap-y-2 lg:order-none lg:w-auto"
          >
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "py-2 text-sm font-semibold transition-colors hover:text-primary",
                    isActive ? "text-primary" : "text-muted-foreground"
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
            {!session ? (
              <>
                <Link
                  className="py-2 text-sm font-semibold text-muted-foreground hover:text-primary"
                  to="/rutinas"
                >
                  Rutinas
                </Link>
                <Link
                  className="py-2 text-sm font-semibold text-muted-foreground hover:text-primary"
                  to="/entrenadores"
                >
                  Entrenadores
                </Link>
                <Link
                  className="py-2 text-sm font-semibold text-muted-foreground hover:text-primary"
                  to="/#planes"
                >
                  Planes
                </Link>
                <Link
                  className="py-2 text-sm font-semibold text-muted-foreground hover:text-primary"
                  to="/#inscripcion"
                >
                  Cómo inscribirme
                </Link>
              </>
            ) : null}
          </nav>
          <div className="flex items-center gap-2">
            {role ? (
              <Badge
                variant="outline"
                className="hidden capitalize sm:inline-flex"
              >
                {role}
              </Badge>
            ) : null}
            <Button
              variant="outline"
              size="icon"
              aria-label="Cambiar tema"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              <HugeiconsIcon icon={theme === "dark" ? Sun01Icon : Moon02Icon} />
            </Button>
            {session ? (
              <Button
                variant="outline"
                onClick={() => void supabase.auth.signOut()}
              >
                Cerrar sesión
              </Button>
            ) : (
              <Button render={<Link to="/login" />} nativeButton={false}>
                Iniciar sesión
              </Button>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto flex max-w-[1200px] min-w-0 flex-col gap-12 px-4 py-8 sm:px-8 md:py-12">
        <Outlet />
      </main>
      <footer className="mx-auto max-w-[1200px] px-4 pb-8 sm:px-8">
        <Separator />
        <div className="mt-4 flex flex-wrap justify-between gap-3 text-sm text-muted-foreground">
          <span>Force Gym · Esparza, Puntarenas</span>
          <a
            className="hover:text-primary"
            href="https://wa.me/50661499911"
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp 6149-9911
          </a>
        </div>
      </footer>
    </div>
  )
}

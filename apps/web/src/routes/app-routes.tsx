import { lazy, Suspense } from "react"
import { BrowserRouter, Routes, Route } from "react-router-dom"
import { AuthProvider } from "@/components/auth-provider"
import { AppLayout } from "@/components/layout/app-layout"
import { LoadingList, NoData } from "@/components/shared/feedback"
import { Protected } from "./protected"
import HomePage from "@/pages/home"
import LoginPage from "@/pages/login"
import RecoveryPage from "@/pages/recovery"
import PasswordPage from "@/pages/password"
const MembershipPage = lazy(() => import("@/pages/membership"))
const EntryPage = lazy(() => import("@/pages/entry"))
const CheckInPage = lazy(() => import("@/pages/check-in"))
const CrmPage = lazy(() => import("@/pages/crm"))
const MemberDetailPage = lazy(() => import("@/pages/member-detail"))
const RoutinesPage = lazy(() => import("@/pages/routines"))
const RoutineEditorPage = lazy(() => import("@/pages/routine-editor"))
const TrainersPage = lazy(() => import("@/pages/trainers"))
const TrainerPanelPage = lazy(() => import("@/pages/trainer-panel"))
const TrainerClientPage = lazy(() => import("@/pages/trainer-client"))
const ProfilePage = lazy(() => import("@/pages/profile"))
export function AppRoutes() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<LoadingList />}>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<HomePage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="recuperar" element={<RecoveryPage />} />
              <Route path="crear-contrasena" element={<PasswordPage />} />
              <Route element={<Protected roles={["miembro"]} />}>
                <Route path="membresia" element={<MembershipPage />} />
                <Route path="perfil" element={<ProfilePage />} />
              </Route>
              <Route element={<Protected roles={["miembro", "entrenador"]} />}>
                <Route path="rutinas" element={<RoutinesPage />} />
                <Route path="rutinas/nueva" element={<RoutineEditorPage />} />
                <Route
                  path="rutinas/:id/editar"
                  element={<RoutineEditorPage />}
                />
                <Route path="entrenadores" element={<TrainersPage />} />
              </Route>
              <Route element={<Protected roles={["entrenador"]} />}>
                <Route path="entrenador" element={<TrainerPanelPage />} />
                <Route
                  path="entrenador/cliente/:id"
                  element={<TrainerClientPage />}
                />
              </Route>
              <Route
                element={
                  <Protected roles={["administrador", "empleado", "guarda"]} />
                }
              >
                <Route path="entrada" element={<EntryPage />} />
                <Route path="chequeo" element={<CheckInPage />} />
              </Route>
              <Route
                element={<Protected roles={["administrador", "empleado"]} />}
              >
                <Route path="crm" element={<CrmPage />} />
                <Route path="crm/miembros/:id" element={<MemberDetailPage />} />
              </Route>
              <Route
                path="*"
                element={
                  <NoData
                    title="Página no encontrada"
                    description="Usa el menú para volver al inicio."
                  />
                }
              />
            </Route>
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  )
}
